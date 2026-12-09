package com.senda.launcher.data

import android.content.Context
import android.content.Intent
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.content.pm.ShortcutInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.Process
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.senda.launcher.classifier.AutoCategorizer
import com.senda.launcher.model.AppCategory
import com.senda.launcher.model.InstalledApp
import com.senda.launcher.model.SavedWebShortcut

class AppRepository(private val context: Context) {

    private val iconCache = mutableMapOf<String, ImageBitmap?>()
    private val launchTargetMap = mutableMapOf<String, InstalledApp>()
    private val shortcutInfoMap = mutableMapOf<String, ShortcutInfo>()

    fun loadLaunchableApps(
        pinnedPackages: Set<String>,
        focusMode: Boolean = false,
        savedWebShortcuts: List<SavedWebShortcut> = emptyList()
    ): List<InstalledApp> {
        val pm = context.packageManager
        val ownPackage = context.packageName
        val launcherApps = try {
            context.getSystemService(LauncherApps::class.java)
        } catch (_: Throwable) {
            null
        }

        val appMap = linkedMapOf<String, InstalledApp>()

        // 1) Consulta estándar de LauncherApps (incluye apps nativas, WebAPKs del navegador y perfiles)
        try {
            val activityInfos = launcherApps?.getActivityList(null, Process.myUserHandle()).orEmpty()
            for (lai in activityInfos) {
                try {
                    val appInfo = lai?.applicationInfo ?: continue
                    val pkg = appInfo.packageName ?: continue
                    if (pkg == ownPackage || pkg.isBlank() || appMap.containsKey(pkg)) continue
                    val label = lai.label?.toString()?.trim().takeUnless { it.isNullOrEmpty() } ?: pkg
                    val (category, reason) = AutoCategorizer.classify(label, appInfo)
                    val hideInFocus = focusMode && (category.name == "SOCIAL" || category.name == "JUEGOS")
                    appMap[pkg] = InstalledApp(
                        label = label,
                        packageName = pkg,
                        category = category,
                        matchReason = reason,
                        isPinned = pinnedPackages.contains(pkg),
                        isHidden = hideInFocus
                    )
                } catch (_: Throwable) {
                }
            }
        } catch (_: Throwable) {
        }

        // 2) Respaldo con PackageManager.queryIntentActivities para WebAPKs o launchers alternativos
        try {
            val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }
            val resolveInfos = pm.queryIntentActivities(mainIntent, PackageManager.MATCH_ALL)
            for (info in resolveInfos) {
                try {
                    val activityInfo = info?.activityInfo ?: continue
                    val appInfo = activityInfo.applicationInfo ?: continue
                    val pkg = activityInfo.packageName ?: continue
                    if (pkg == ownPackage || pkg.isBlank() || appMap.containsKey(pkg)) continue
                    val label = info.loadLabel(pm)?.toString()?.trim().takeUnless { it.isNullOrEmpty() } ?: pkg
                    val (category, reason) = AutoCategorizer.classify(label, appInfo)
                    val hideInFocus = focusMode && (category.name == "SOCIAL" || category.name == "JUEGOS")
                    appMap[pkg] = InstalledApp(
                        label = label,
                        packageName = pkg,
                        category = category,
                        matchReason = reason,
                        isPinned = pinnedPackages.contains(pkg),
                        isHidden = hideInFocus
                    )
                } catch (_: Throwable) {
                }
            }
        } catch (_: Throwable) {
        }

        // 3) Accesos directos fijados de Android (PWA / Chrome / Edge / Brave) cuando Senda es el launcher activo
        shortcutInfoMap.clear()
        try {
            if (launcherApps != null && launcherApps.hasShortcutHostPermission()) {
                val query = LauncherApps.ShortcutQuery().apply {
                    setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED)
                }
                val pinnedShortcuts = launcherApps.getShortcuts(query, Process.myUserHandle()).orEmpty()
                for (sc in pinnedShortcuts) {
                    try {
                        val scPkg = sc.`package` ?: continue
                        val scId = sc.id ?: continue
                        val key = "shortcut:$scPkg:$scId"
                        shortcutInfoMap[key] = sc
                        if (!appMap.containsKey(key)) {
                            val label = (sc.shortLabel ?: sc.longLabel ?: scPkg).toString().trim()
                            if (label.isNotEmpty()) {
                                appMap[key] = InstalledApp(
                                    label = label,
                                    packageName = key,
                                    category = AppCategory.UTILIDADES,
                                    matchReason = "Acceso web / navegador",
                                    isPinned = pinnedPackages.contains(key),
                                    isHidden = false,
                                    shortcutPackage = scPkg,
                                    shortcutId = scId
                                )
                            }
                        }
                    } catch (_: Throwable) {
                    }
                }
            }
        } catch (_: Throwable) {
        }

        // 4) Accesos web guardados desde el navegador o manualmente en Senda
        for (saved in savedWebShortcuts) {
            if (saved.idKey.isBlank() || saved.label.isBlank() || appMap.containsKey(saved.idKey)) continue
            appMap[saved.idKey] = InstalledApp(
                label = saved.label,
                packageName = saved.idKey,
                category = AppCategory.UTILIDADES,
                matchReason = "App web / navegador",
                isPinned = pinnedPackages.contains(saved.idKey),
                isHidden = false,
                shortcutPackage = saved.shortcutPackage,
                shortcutId = saved.shortcutId,
                launchUri = saved.launchUri
            )
        }

        val sorted = appMap.values.sortedBy { it.label.lowercase() }
        launchTargetMap.clear()
        sorted.forEach { launchTargetMap[it.packageName] = it }
        return sorted
    }

    fun getAppIcon(packageName: String): ImageBitmap? {
        synchronized(iconCache) {
            if (iconCache.containsKey(packageName)) {
                return iconCache[packageName]
            }
        }
        val bitmap = try {
            val shortcutInfo = shortcutInfoMap[packageName]
            val drawable: Drawable? = if (shortcutInfo != null) {
                val launcherApps = context.getSystemService(LauncherApps::class.java)
                launcherApps?.getShortcutIconDrawable(
                    shortcutInfo,
                    context.resources.displayMetrics.densityDpi
                )
            } else if (packageName.startsWith("webapp:")) {
                null
            } else if (packageName.startsWith("shortcut:")) {
                val hostPkg = launchTargetMap[packageName]?.shortcutPackage
                if (!hostPkg.isNullOrBlank()) context.packageManager.getApplicationIcon(hostPkg) else null
            } else {
                context.packageManager.getApplicationIcon(packageName)
            }
            drawable?.let { drawableToBitmap(it)?.asImageBitmap() }
        } catch (_: Throwable) {
            null
        }
        synchronized(iconCache) {
            iconCache[packageName] = bitmap
        }
        return bitmap
    }

    private fun drawableToBitmap(drawable: Drawable): Bitmap? {
        return try {
            if (drawable is BitmapDrawable) {
                val bmp = drawable.bitmap
                if (bmp != null && !bmp.isRecycled && bmp.width > 0 && bmp.height > 0) {
                    if (bmp.config == Bitmap.Config.ARGB_8888 && bmp.width <= 192 && bmp.height <= 192) {
                        return bmp
                    }
                    if (bmp.config != Bitmap.Config.HARDWARE && bmp.width <= 192 && bmp.height <= 192) {
                        bmp.copy(Bitmap.Config.ARGB_8888, false)?.let { return it }
                    }
                }
            }
            val width = drawable.intrinsicWidth.let { if (it > 0) it else 96 }.coerceIn(96, 192)
            val height = drawable.intrinsicHeight.let { if (it > 0) it else 96 }.coerceIn(96, 192)
            val created = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(created)
            drawable.setBounds(0, 0, canvas.width, canvas.height)
            drawable.draw(canvas)
            created
        } catch (_: Throwable) {
            null
        }
    }

    fun launchApp(packageName: String) {
        val target = launchTargetMap[packageName]
        if (target?.shortcutPackage != null && target.shortcutId != null) {
            try {
                val launcherApps = context.getSystemService(LauncherApps::class.java)
                launcherApps?.startShortcut(
                    target.shortcutPackage,
                    target.shortcutId,
                    null,
                    null,
                    Process.myUserHandle()
                )
                return
            } catch (_: Throwable) {
            }
        }

        val launchUri = target?.launchUri
        if (!launchUri.isNullOrBlank()) {
            try {
                val intent = if (launchUri.startsWith("intent:") || launchUri.contains("#Intent")) {
                    Intent.parseUri(launchUri, Intent.URI_INTENT_SCHEME)
                } else {
                    val normalized = if (launchUri.startsWith("http://") || launchUri.startsWith("https://")) {
                        launchUri
                    } else {
                        "https://$launchUri"
                    }
                    Intent(Intent.ACTION_VIEW, Uri.parse(normalized))
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
                return
            } catch (_: Throwable) {
            }
        }

        try {
            val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(launchIntent)
                return
            }
        } catch (_: Throwable) {
        }

        try {
            val launcherApps = context.getSystemService(LauncherApps::class.java)
            val activity = launcherApps?.getActivityList(packageName, Process.myUserHandle())?.firstOrNull()
            if (activity != null) {
                launcherApps.startMainActivity(activity.componentName, Process.myUserHandle(), null, null)
            }
        } catch (_: Throwable) {
        }
    }
}
