package com.senda.launcher.data

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.senda.launcher.classifier.AutoCategorizer
import com.senda.launcher.model.InstalledApp

class AppRepository(private val context: Context) {

    private val iconCache = mutableMapOf<String, ImageBitmap?>()

    fun loadLaunchableApps(
        pinnedPackages: Set<String>,
        focusMode: Boolean = false
    ): List<InstalledApp> {
        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }

        val resolveInfos = pm.queryIntentActivities(mainIntent, PackageManager.MATCH_ALL)
        val ownPackage = context.packageName

        return resolveInfos
            .asSequence()
            .filter { it.activityInfo.packageName != ownPackage }
            .map { info ->
                val pkg = info.activityInfo.packageName
                val label = info.loadLabel(pm).toString()
                val (category, reason) = AutoCategorizer.classify(label, info.activityInfo.applicationInfo)
                val hideInFocus = focusMode && (category.name == "SOCIAL" || category.name == "JUEGOS")

                InstalledApp(
                    label = label,
                    packageName = pkg,
                    category = category,
                    matchReason = reason,
                    isPinned = pinnedPackages.contains(pkg),
                    isHidden = hideInFocus
                )
            }
            .distinctBy { it.packageName }
            .sortedBy { it.label.lowercase() }
            .toList()
    }

    fun getAppIcon(packageName: String): ImageBitmap? {
        if (iconCache.containsKey(packageName)) {
            return iconCache[packageName]
        }
        val bitmap = try {
            val drawable = context.packageManager.getApplicationIcon(packageName)
            val bmp: Bitmap = if (drawable is BitmapDrawable && drawable.bitmap != null) {
                drawable.bitmap
            } else {
                val width = drawable.intrinsicWidth.coerceAtLeast(96)
                val height = drawable.intrinsicHeight.coerceAtLeast(96)
                val created = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(created)
                drawable.setBounds(0, 0, canvas.width, canvas.height)
                drawable.draw(canvas)
                created
            }
            bmp.asImageBitmap()
        } catch (_: Exception) {
            null
        }
        iconCache[packageName] = bitmap
        return bitmap
    }

    fun launchApp(packageName: String) {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
        launchIntent?.let {
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(it)
        }
    }
}
