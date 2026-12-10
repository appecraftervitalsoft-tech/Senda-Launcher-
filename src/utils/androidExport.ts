import type { LauncherApp, LauncherConfig } from '../types/launcher';

export interface AndroidProjectFile {
  path: string;
  title: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'yaml' | 'properties';
  description: string;
  content: string;
}

export function generateAndroidProjectFiles(
  config: LauncherConfig,
  apps: LauncherApp[]
): AndroidProjectFile[] {
  const ktEscape = (val: string) =>
    val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$');

  const pinnedPackages = apps
    .filter((a) => a.pinned)
    .map((a) => `"${ktEscape(a.packageName)}"`)
    .join(',\n            ');

  const dockPackages = (config.dockPackageNames || [])
    .map((p) => `"${ktEscape(p)}"`)
    .join(', ');

  const manualOverrides = apps
    .filter((a) => a.category !== a.autoCategory)
    .map((a) => `"${ktEscape(a.packageName)}" to AppCategory.${toKotlinEnum(a.category)}`)
    .join(',\n        ');

  const kotlinThemeEnum =
    config.theme === 'paper'
      ? 'LauncherThemeMode.CLARO'
      : config.theme === 'slate'
      ? 'LauncherThemeMode.PIZARRA'
      : config.theme === 'ereader'
      ? 'LauncherThemeMode.EREADER'
      : 'LauncherThemeMode.AMOLED';

  const kotlinFontEnum =
    config.fontScale === 'small'
      ? 'FontScaleMode.CHICA'
      : config.fontScale === 'medium'
      ? 'FontScaleMode.NORMAL'
      : config.fontScale === 'xlarge'
      ? 'FontScaleMode.EXTRA'
      : 'FontScaleMode.GRANDE';

  const kotlinIconEnum =
    config.iconStyle === 'text-only'
      ? 'IconStyleMode.SOLO_TEXTO'
      : config.iconStyle === 'original'
      ? 'IconStyleMode.ORIGINAL'
      : 'IconStyleMode.ADAPTADO';

  const kotlinWeatherSourceEnum =
    config.weatherSource === 'icon'
      ? 'WeatherSourceMode.DWD_ICON'
      : config.weatherSource === 'ecmwf'
      ? 'WeatherSourceMode.ECMWF'
      : config.weatherSource === 'gfs'
      ? 'WeatherSourceMode.NOAA_GFS'
      : config.weatherSource === 'metno'
      ? 'WeatherSourceMode.MET_NO'
      : 'WeatherSourceMode.AUTO';

  const kotlinClockEnum =
    config.clockScale === 'small'
      ? 'ClockScaleMode.CHICO'
      : config.clockScale === 'large'
      ? 'ClockScaleMode.GRANDE'
      : config.clockScale === 'xlarge'
      ? 'ClockScaleMode.EXTRA'
      : 'ClockScaleMode.MEDIANO';

  const kotlinLockClockEnum =
    config.lockClockStyle === 'minimal'
      ? 'LockClockStyleMode.MINIMAL'
      : config.lockClockStyle === 'editorial'
      ? 'LockClockStyleMode.EDITORIAL'
      : config.lockClockStyle === 'compact'
      ? 'LockClockStyleMode.COMPACTO'
      : 'LockClockStyleMode.IPHONE';

  const kotlinDrawerModeEnum =
    config.drawerMode === 'az'
      ? 'DrawerViewMode.ALPHABETICAL'
      : config.drawerMode === 'cards'
      ? 'DrawerViewMode.CARDS'
      : 'DrawerViewMode.CATEGORIES';

  const customCardsKt = (config.customCards || [])
    .filter((card) => card && card.id && card.title)
    .map((card) => {
      const pkgs = (card.packageNames || []).map((p) => `"${ktEscape(p)}"`).join(', ');
      return `CustomAppCard(id = "${ktEscape(card.id)}", title = "${ktEscape(card.title)}", packageNames = listOf(${pkgs}))`;
    })
    .join(',\n        ');

  const warmthAlpha = ((config.readingWarmth / 100) * 0.24).toFixed(2);
  const safeLockMessage = ktEscape(config.lockMessage || '');
  const safeWeatherCity = ktEscape(config.weatherCity || '');
  const safeWeatherAppPkg = ktEscape(config.weatherAppPackage || 'de.wetteronline.wetterapp');
  const safeTitleKt = ktEscape(config.launcherName.trim() || 'Senda Launcher');

  const displayTitle = config.launcherName.trim() || 'Senda Launcher';
  const safeXmlTitle = displayTitle.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const slugBase =
    displayTitle
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\blauncher\b/g, '')
      .replace(/[^a-z0-9]/g, '') || 'senda';
  const pkgId = `com.${slugBase}.launcher`;
  const pkgPath = `com/${slugBase}/launcher`;
  const pascalName =
    displayTitle
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '') || 'SendaLauncher';

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Necesario en Android 11+ para listar e indexar las apps instaladas -->
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />
    <!-- Clima minimalista en pantalla -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <!-- Desbloqueo por huella -->
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />
    <uses-permission android:name="android.permission.USE_FINGERPRINT" />
    <!-- Evita que el sistema bloquee abrir la pantalla de bloqueo al apagar desde otras apps -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />

    <application
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="${safeXmlTitle}"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:clearTaskOnLaunch="true"
            android:stateNotNeeded="true"
            android:windowSoftInputMode="adjustResize">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

            <intent-filter>
                <action android:name="android.content.pm.action.CONFIRM_PIN_SHORTCUT" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>

            <intent-filter>
                <action android:name="com.android.launcher.action.INSTALL_SHORTCUT" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>

        <service
            android:name=".service.SendaNotificationListener"
            android:exported="true"
            android:label="${safeXmlTitle} Notificaciones"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>
</manifest>
`;

  const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#111113</color>
</resources>
`;

  const iconForegroundXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#00000000"
        android:strokeColor="#F4F4F0"
        android:strokeWidth="5.5"
        android:strokeLineCap="round"
        android:strokeLineJoin="round"
        android:pathData="M34,74 C34,58 50,58 54,54 C58,50 74,50 74,34" />
    <path
        android:fillColor="#F4F4F0"
        android:pathData="M74,28 A6,6 0 1,1 73.99,28 Z" />
    <path
        android:fillColor="#00000000"
        android:strokeColor="#8E8E93"
        android:strokeWidth="3.5"
        android:strokeLineCap="round"
        android:pathData="M34,36 L48,36 M60,72 L74,72" />
</vector>
`;

  const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;

  const gradleFile = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "${pkgId}"
    compileSdk = 35

    defaultConfig {
        val ciRun = System.getenv("GITHUB_RUN_NUMBER")?.toIntOrNull() ?: 1
        val monotonicCode = ((System.currentTimeMillis() - 1700000000000L) / 10000L)
            .toInt()
            .coerceAtLeast(100 + ciRun)
        applicationId = "${pkgId}"
        minSdk = 26
        targetSdk = 35
        versionCode = monotonicCode
        versionName = "1.0.\$ciRun"
    }

    signingConfigs {
        getByName("debug") {
            val fixedDebugStore = file("debug.keystore")
            if (fixedDebugStore.exists()) {
                storeFile = fixedDebugStore
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
        val releaseStore = file("signing.jks")
        if (releaseStore.exists()) {
            create("release") {
                storeFile = releaseStore
                storePassword = System.getenv("SIGNING_STORE_PASSWORD") ?: "android"
                keyAlias = System.getenv("SIGNING_KEY_ALIAS") ?: "senda"
                keyPassword = System.getenv("SIGNING_KEY_PASSWORD") ?: storePassword
            }
        }
    }

    buildTypes {
        release {
            val releaseSigning = signingConfigs.findByName("release")
            if (releaseSigning != null) {
                signingConfig = releaseSigning
            }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.09.03")
    implementation(composeBom)
    implementation("androidx.activity:activity-compose:1.9.2")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.6")
    implementation("androidx.biometric:biometric:1.1.0")
}
`;

  const appInfoKt = `package ${pkgId}.model

import android.app.PendingIntent
import android.app.RemoteInput

enum class AppCategory(val labelEs: String) {
    COMUNICACION("Comunicación"),
    PRODUCTIVIDAD("Productividad"),
    FINANZAS("Finanzas"),
    MULTIMEDIA("Multimedia"),
    VIAJES("Viajes"),
    SALUD("Salud"),
    SOCIAL("Social"),
    COMPRAS("Compras"),
    UTILIDADES("Utilidades"),
    JUEGOS("Juegos"),
    SISTEMA("Sistema")
}

enum class LauncherThemeMode(val labelEs: String) {
    AMOLED("Oscuro"),
    CLARO("Claro"),
    PIZARRA("Pizarra"),
    EREADER("E-Reader")
}

enum class FontScaleMode(val labelEs: String, val itemSp: Int, val categorySp: Int) {
    CHICA("Chica", 13, 15),
    NORMAL("Normal", 17, 19),
    GRANDE("Grande", 22, 25),
    EXTRA("Extra", 28, 32)
}

enum class ClockScaleMode(val labelEs: String, val homeSp: Int, val lockSp: Int, val iphoneLockSp: Int) {
    CHICO("Chico", 32, 46, 118),
    MEDIANO("Mediano", 44, 60, 144),
    GRANDE("Grande", 58, 76, 166),
    EXTRA("Giga", 72, 92, 188)
}

enum class LockClockStyleMode(val labelEs: String) {
    IPHONE("iPhone"),
    MINIMAL("Minimal"),
    EDITORIAL("Editorial"),
    COMPACTO("Compacto")
}

enum class IconStyleMode(val labelEs: String) {
    ADAPTADO("Adaptados"),
    SOLO_TEXTO("Solo texto"),
    ORIGINAL("Originales")
}

enum class WeatherSourceMode(val labelEs: String, val apiModel: String?) {
    AUTO("Automático", null),
    DWD_ICON("DWD ICON", "icon_seamless"),
    ECMWF("ECMWF", "ecmwf_ifs025"),
    NOAA_GFS("NOAA GFS", "gfs_seamless"),
    MET_NO("MET Norway", "metno_seamless")
}

enum class DrawerViewMode(val labelEs: String) {
    CATEGORIES("Categorías"),
    ALPHABETICAL("A–Z"),
    CARDS("Tarjetas")
}

data class CustomAppCard(
    val id: String,
    val title: String,
    val packageNames: List<String>
)

data class InstalledApp(
    val label: String,
    val packageName: String,
    val category: AppCategory,
    val matchReason: String,
    val isPinned: Boolean = false,
    val isHidden: Boolean = false,
    val shortcutPackage: String? = null,
    val shortcutId: String? = null,
    val launchUri: String? = null
)

data class SavedWebShortcut(
    val idKey: String,
    val label: String,
    val shortcutPackage: String? = null,
    val shortcutId: String? = null,
    val launchUri: String? = null
)

data class WeatherInfo(
    val tempCelsius: Int,
    val condition: String,
    val city: String,
    val updatedAtMillis: Long = System.currentTimeMillis(),
    val feelsLikeCelsius: Int? = null,
    val humidityPercent: Int? = null,
    val windKmh: Int? = null,
    val pressureHpa: Int? = null,
    val tempMinCelsius: Int? = null,
    val tempMaxCelsius: Int? = null
)

data class AppNotificationItem(
    val key: String,
    val packageName: String,
    val appLabel: String,
    val title: String,
    val text: String,
    val bigText: String = "",
    val postTime: Long,
    val contentIntent: PendingIntent?,
    val replyIntent: PendingIntent? = null,
    val replyRemoteInput: RemoteInput? = null,
    val replyActionLabel: String? = null
)

data class LauncherSettings(
    val theme: LauncherThemeMode = ${kotlinThemeEnum},
    val fontScale: FontScaleMode = ${kotlinFontEnum},
    val clockScale: ClockScaleMode = ${kotlinClockEnum},
    val iconStyle: IconStyleMode = ${kotlinIconEnum},
    val dockCount: Int = ${config.dockCount},
    val dockPackages: List<String> = listOf(${dockPackages}),
    val drawerMode: DrawerViewMode = ${kotlinDrawerModeEnum},
    val customCards: List<CustomAppCard> = ${customCardsKt ? `listOf(\n        ${customCardsKt}\n    )` : 'emptyList()'},
    val showRecents: Boolean = ${config.showRecents},
    val showNotificationsPanel: Boolean = ${config.showNotificationsPanel},
    val focusMode: Boolean = ${config.focusMode},
    val lockScreenEnabled: Boolean = ${config.lockScreenEnabled},
    val fingerprintUnlock: Boolean = ${config.fingerprintUnlock},
    val lockClockStyle: LockClockStyleMode = ${kotlinLockClockEnum},
    val showWeather: Boolean = ${config.showWeather},
    val weatherBesideClock: Boolean = ${config.weatherBesideClock},
    val weatherCity: String = "${safeWeatherCity}",
    val weatherFahrenheit: Boolean = ${config.weatherUnit === 'F'},
    val weatherSource: WeatherSourceMode = ${kotlinWeatherSourceEnum},
    val weatherAppPackage: String = "${safeWeatherAppPkg}"
)
`;

  const categorizerKt = `package ${pkgId}.classifier

import android.content.pm.ApplicationInfo
import android.os.Build
import ${pkgId}.model.AppCategory

object AutoCategorizer {

    private val manualOverrides: Map<String, AppCategory> = mapOf(
        ${manualOverrides || '// Sin sobrescrituras manuales aún'}
    )

    private val packageRules: List<Pair<List<String>, AppCategory>> = listOf(
        listOf("com.whatsapp", "org.telegram", "org.thoughtcrime.securesms", "com.google.android.gm", "com.slack", "com.discord", "com.google.android.dialer") to AppCategory.COMUNICACION,
        listOf("com.bbva", "com.santander", "com.mercadopago", "com.revolut", "com.paypal", "com.nu.", "com.wise") to AppCategory.FINANZAS,
        listOf("notion.id", "com.google.android.keep", "com.google.android.calendar", "com.todoist", "md.obsidian", "com.google.android.apps.docs") to AppCategory.PRODUCTIVIDAD,
        listOf("com.spotify", "com.google.android.youtube", "com.netflix", "au.com.shiftyjelly.pocketcasts", "com.google.android.apps.photos") to AppCategory.MULTIMEDIA,
        listOf("com.google.android.apps.maps", "com.ubercab", "com.waze", "com.cabify", "com.airbnb") to AppCategory.VIAJES,
        listOf("com.strava", "com.xiaomi.hm.health", "com.google.android.apps.fitness", "com.calm") to AppCategory.SALUD,
        listOf("com.instagram", "com.twitter", "com.zhiliaoapp.musically", "com.linkedin", "com.reddit") to AppCategory.SOCIAL,
        listOf("com.amazon.mShop", "com.mercadolibre", "com.wallapop") to AppCategory.COMPRAS,
        listOf("com.android.settings", "com.google.android.deskclock", "com.android.vending") to AppCategory.SISTEMA
    )

    private val keywordRules: List<Pair<List<String>, AppCategory>> = listOf(
        listOf("whatsapp", "telegram", "mail", "correo", "mensajes", "phone", "chat", "zoom") to AppCategory.COMUNICACION,
        listOf("banco", "bank", "wallet", "billetera", "pay", "pago", "finanzas", "cripto") to AppCategory.FINANZAS,
        listOf("nota", "note", "docs", "calendar", "todo", "tarea", "pdf", "office", "agenda") to AppCategory.PRODUCTIVIDAD,
        listOf("music", "música", "podcast", "video", "cámara", "camera", "foto", "radio", "kindle") to AppCategory.MULTIMEDIA,
        listOf("maps", "mapa", "uber", "bus", "metro", "flight", "vuelo", "hotel", "gps") to AppCategory.VIAJES,
        listOf("fit", "salud", "health", "run", "gym", "sleep", "sueño", "medit") to AppCategory.SALUD,
        listOf("social", "instagram", "tiktok", "reddit", "threads", "twitter") to AppCategory.SOCIAL,
        listOf("shop", "tienda", "comprar", "amazon", "delivery", "pedidos") to AppCategory.COMPRAS,
        listOf("game", "juego", "chess", "ajedrez", "puzzle", "sudoku") to AppCategory.JUEGOS
    )

    fun classify(label: String, appInfo: ApplicationInfo): Pair<AppCategory, String> {
        val rawPkg = appInfo.packageName ?: ""
        val pkg = rawPkg.lowercase()
        val name = label.lowercase()

        manualOverrides[rawPkg]?.let {
            return it to "Preferencia manual"
        }

        for ((prefixes, category) in packageRules) {
            val match = prefixes.firstOrNull { pkg.startsWith(it) }
            if (match != null) {
                return category to "Paquete: \$match"
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                val apiCategory = when (appInfo.category) {
                    ApplicationInfo.CATEGORY_GAME -> AppCategory.JUEGOS
                    ApplicationInfo.CATEGORY_AUDIO,
                    ApplicationInfo.CATEGORY_VIDEO,
                    ApplicationInfo.CATEGORY_IMAGE -> AppCategory.MULTIMEDIA
                    ApplicationInfo.CATEGORY_SOCIAL -> AppCategory.SOCIAL
                    ApplicationInfo.CATEGORY_PRODUCTIVITY,
                    ApplicationInfo.CATEGORY_NEWS -> AppCategory.PRODUCTIVIDAD
                    ApplicationInfo.CATEGORY_MAPS -> AppCategory.VIAJES
                    else -> null
                }
                if (apiCategory != null) {
                    return apiCategory to "Android API"
                }
            } catch (_: Throwable) {
            }
        }

        for ((keywords, category) in keywordRules) {
            val kw = keywords.firstOrNull { name.contains(it) || pkg.contains(it) }
            if (kw != null) {
                return category to "Palabra clave: \$kw"
            }
        }

        return AppCategory.UTILIDADES to "General"
    }
}
`;

  const notificationStoreKt = `package ${pkgId}.service

import android.app.RemoteInput
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.service.notification.NotificationListenerService
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import ${pkgId}.model.AppNotificationItem
import ${pkgId}.model.WeatherInfo
import java.lang.ref.WeakReference

object NotificationStore {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var serviceRef: WeakReference<SendaNotificationListener>? = null

    var notifications by mutableStateOf<List<AppNotificationItem>>(emptyList())
        private set

    var weatherFromAppNotification by mutableStateOf<WeatherInfo?>(null)
        private set

    fun attachService(service: SendaNotificationListener) {
        serviceRef = WeakReference(service)
    }

    fun detachService() {
        serviceRef = null
    }

    fun update(items: List<AppNotificationItem>, weatherInfo: WeatherInfo?) {
        mainHandler.post {
            notifications = items
            weatherFromAppNotification = weatherInfo
        }
    }

    fun dismiss(key: String) {
        try {
            serviceRef?.get()?.cancelNotification(key)
        } catch (_: Throwable) {
        }
        mainHandler.post {
            notifications = notifications.filterNot { it.key == key }
        }
    }

    fun sendInlineReply(context: Context, item: AppNotificationItem, replyText: String): Boolean {
        val trimmed = replyText.trim()
        val remoteInput = item.replyRemoteInput ?: return false
        val replyIntent = item.replyIntent ?: return false
        if (trimmed.isEmpty()) return false
        return try {
            val fillInIntent = Intent()
            val results = Bundle()
            results.putCharSequence(remoteInput.resultKey, trimmed)
            RemoteInput.addResultsToIntent(arrayOf(remoteInput), fillInIntent, results)
            replyIntent.send(context, 0, fillInIntent)
            mainHandler.postDelayed({ refreshFromListener() }, 450L)
            true
        } catch (_: Throwable) {
            false
        }
    }

    fun clearDismissible() {
        val keys = notifications.map { it.key }
        keys.forEach { key ->
            try {
                serviceRef?.get()?.cancelNotification(key)
            } catch (_: Throwable) {
            }
        }
        mainHandler.post {
            notifications = emptyList()
        }
    }

    fun refreshFromListener() {
        try {
            serviceRef?.get()?.refreshActive()
        } catch (_: Throwable) {
        }
    }

    fun requestRebind(context: Context) {
        try {
            if (serviceRef?.get() == null) {
                val cn = ComponentName(context, SendaNotificationListener::class.java)
                NotificationListenerService.requestRebind(cn)
            } else {
                refreshFromListener()
            }
        } catch (_: Throwable) {
        }
    }

    fun isPermissionGranted(context: Context): Boolean {
        return try {
            val flat = Settings.Secure.getString(
                context.contentResolver,
                "enabled_notification_listeners"
            ) ?: return false
            val cn = ComponentName(context, SendaNotificationListener::class.java).flattenToString()
            val shortCn = ComponentName(context, SendaNotificationListener::class.java).flattenToShortString()
            flat.split(":").any {
                it.equals(cn, ignoreCase = true) ||
                    it.equals(shortCn, ignoreCase = true) ||
                    it.contains(context.packageName)
            }
        } catch (_: Throwable) {
            false
        }
    }

    fun openPermissionSettings(context: Context) {
        try {
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Throwable) {
            openAppDetailsSettings(context)
        }
    }

    fun openAppDetailsSettings(context: Context) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", context.packageName, null)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Throwable) {
        }
    }
}
`;

  const notificationListenerKt = `package ${pkgId}.service

import android.app.Notification
import android.app.PendingIntent
import android.app.RemoteInput
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import ${pkgId}.data.LauncherPrefs
import ${pkgId}.model.AppNotificationItem
import ${pkgId}.model.WeatherInfo

class SendaNotificationListener : NotificationListenerService() {

    private val tempRegex = Regex("""(-?\\d{1,2})\\s*°""")

    override fun onListenerConnected() {
        super.onListenerConnected()
        NotificationStore.attachService(this)
        refreshActive()
    }

    override fun onListenerDisconnected() {
        NotificationStore.detachService()
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        refreshActive()
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        refreshActive()
    }

    @Suppress("DEPRECATION")
    fun refreshActive() {
        try {
            val active = activeNotifications ?: emptyArray()
            val pm = packageManager
            val prefs = LauncherPrefs(this)
            val settings = prefs.loadSettings()
            val preferredWeatherPkg = settings.weatherAppPackage.trim()

            var extractedWeather: WeatherInfo? = null
            val list = mutableListOf<AppNotificationItem>()

            for (sbn in active) {
                val pkg = sbn.packageName ?: continue
                if (pkg == packageName) continue

                val notif = sbn.notification ?: continue
                val extras = notif.extras
                val title = extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
                val text = extras?.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
                val subText = extras?.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString()?.trim().orEmpty()
                val bigTextExtra = extras?.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()?.trim().orEmpty()
                val textLines = extras?.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
                    ?.mapNotNull { it?.toString()?.trim()?.takeIf { line -> line.isNotEmpty() } }
                    ?.joinToString("\\n")
                    .orEmpty()
                val messagingLines = try {
                    val rawMsgs = extras?.getParcelableArray(Notification.EXTRA_MESSAGES)
                    rawMsgs?.mapNotNull { item ->
                        val bundle = item as? Bundle ?: return@mapNotNull null
                        val msgText = bundle.getCharSequence("text")?.toString()?.trim().orEmpty()
                        if (msgText.isEmpty()) return@mapNotNull null
                        val sender = bundle.getCharSequence("sender")?.toString()?.trim().orEmpty()
                        if (sender.isNotEmpty() && sender != title) "\$sender: \$msgText" else msgText
                    }?.takeLast(5)?.joinToString("\\n").orEmpty()
                } catch (_: Throwable) {
                    ""
                }
                val expandedText = listOf(messagingLines, bigTextExtra, textLines, text)
                    .firstOrNull { it.isNotEmpty() }
                    .orEmpty()

                val isWeatherApp = (preferredWeatherPkg.isNotEmpty() && pkg == preferredWeatherPkg) ||
                    pkg.startsWith("de.wetteronline.wetterapp")
                if (isWeatherApp && extractedWeather == null) {
                    val combined = "\$title \$text \$subText"
                    val match = tempRegex.find(combined)
                    if (match != null) {
                        val tempVal = match.groupValues[1].toIntOrNull()
                        if (tempVal != null) {
                            val cleanedCond = text
                                .replace(tempRegex, "")
                                .replace("C", "")
                                .trim(' ', '·', '-', '|', ',')
                                .ifEmpty { "Tiempo & Radar" }
                            val cityLabel = subText.ifEmpty {
                                title.replace(tempRegex, "").trim(' ', '·', '-', '|', ',').ifEmpty { "Tiempo & Radar" }
                            }
                            extractedWeather = WeatherInfo(
                                tempCelsius = tempVal,
                                condition = cleanedCond,
                                city = cityLabel,
                                updatedAtMillis = System.currentTimeMillis()
                            )
                        }
                    }
                }

                if (sbn.isOngoing) continue
                if ((notif.flags and Notification.FLAG_GROUP_SUMMARY) != 0) continue
                if (title.isEmpty() && text.isEmpty() && expandedText.isEmpty()) continue

                var replyIntent: PendingIntent? = null
                var replyRemoteInput: RemoteInput? = null
                var replyLabel: String? = null
                val actions = notif.actions.orEmpty()
                for (action in actions) {
                    val inputs = action?.remoteInputs ?: continue
                    val freeForm = inputs.firstOrNull { it != null && it.allowFreeFormInput }
                        ?: inputs.firstOrNull { it != null }
                    if (freeForm != null && action.actionIntent != null) {
                        replyIntent = action.actionIntent
                        replyRemoteInput = freeForm
                        replyLabel = action.title?.toString()?.trim()?.ifEmpty { "Responder" } ?: "Responder"
                        break
                    }
                }

                val appLabel = try {
                    val info = pm.getApplicationInfo(pkg, 0)
                    pm.getApplicationLabel(info).toString()
                } catch (_: Throwable) {
                    pkg.substringAfterLast('.')
                }

                list.add(
                    AppNotificationItem(
                        key = sbn.key ?: "\${pkg}_\${sbn.postTime}",
                        packageName = pkg,
                        appLabel = appLabel,
                        title = title.ifEmpty { appLabel },
                        text = text.ifEmpty { expandedText },
                        bigText = expandedText,
                        postTime = sbn.postTime,
                        contentIntent = notif.contentIntent,
                        replyIntent = replyIntent,
                        replyRemoteInput = replyRemoteInput,
                        replyActionLabel = replyLabel
                    )
                )
            }

            val sorted = list
                .sortedByDescending { it.postTime }
                .distinctBy { "\${it.packageName}_\${it.title}_\${it.text}" }
                .take(12)

            NotificationStore.update(sorted, extractedWeather)
        } catch (_: Throwable) {
        }
    }
}
`;

  const prefsKt = `package ${pkgId}.data

import android.content.Context
import ${pkgId}.model.ClockScaleMode
import ${pkgId}.model.CustomAppCard
import ${pkgId}.model.DrawerViewMode
import ${pkgId}.model.FontScaleMode
import ${pkgId}.model.IconStyleMode
import ${pkgId}.model.LauncherSettings
import ${pkgId}.model.LauncherThemeMode
import ${pkgId}.model.LockClockStyleMode
import ${pkgId}.model.SavedWebShortcut
import ${pkgId}.model.WeatherInfo
import ${pkgId}.model.WeatherSourceMode
import org.json.JSONArray
import org.json.JSONObject

class LauncherPrefs(context: Context) {

    private val prefs = context.getSharedPreferences("${slugBase}_launcher_prefs", Context.MODE_PRIVATE)

    private fun safeString(key: String, default: String): String {
        return try {
            prefs.getString(key, default) ?: default
        } catch (_: Throwable) {
            default
        }
    }

    private fun safeNullableString(key: String): String? {
        return try {
            prefs.getString(key, null)
        } catch (_: Throwable) {
            null
        }
    }

    private fun safeInt(key: String, default: Int): Int {
        return try {
            prefs.getInt(key, default)
        } catch (_: Throwable) {
            default
        }
    }

    private fun safeLong(key: String, default: Long): Long {
        return try {
            prefs.getLong(key, default)
        } catch (_: Throwable) {
            default
        }
    }

    private fun safeBoolean(key: String, default: Boolean): Boolean {
        return try {
            prefs.getBoolean(key, default)
        } catch (_: Throwable) {
            default
        }
    }

    fun loadSettings(): LauncherSettings {
        val defaults = LauncherSettings()
        val themeName = safeString("theme", defaults.theme.name)
        val fontName = safeString("font_scale", defaults.fontScale.name)
        val clockName = safeString("clock_scale", defaults.clockScale.name)
        val lockStyleName = safeString("lock_clock_style", defaults.lockClockStyle.name)
        val iconName = safeString("icon_style", defaults.iconStyle.name)
        val sourceName = safeString("weather_source", defaults.weatherSource.name)
        val drawerModeName = safeString("drawer_mode", defaults.drawerMode.name)

        val theme = LauncherThemeMode.entries.firstOrNull { it.name == themeName } ?: defaults.theme
        val fontScale = FontScaleMode.entries.firstOrNull { it.name == fontName } ?: defaults.fontScale
        val clockScale = ClockScaleMode.entries.firstOrNull { it.name == clockName } ?: defaults.clockScale
        val lockClockStyle = LockClockStyleMode.entries.firstOrNull { it.name == lockStyleName } ?: defaults.lockClockStyle
        val iconStyle = IconStyleMode.entries.firstOrNull { it.name == iconName } ?: defaults.iconStyle
        val weatherSource = WeatherSourceMode.entries.firstOrNull { it.name == sourceName } ?: defaults.weatherSource
        val drawerMode = DrawerViewMode.entries.firstOrNull { it.name == drawerModeName } ?: defaults.drawerMode

        val dockRaw = safeNullableString("dock_packages")
        val dockList = if (dockRaw == null) {
            defaults.dockPackages
        } else {
            dockRaw.split("|").map { it.trim() }.filter { it.isNotEmpty() }
        }
        val rawDockCount = safeInt("dock_count", defaults.dockCount)
        val dockCount = if (rawDockCount in listOf(0, 3, 4, 5)) rawDockCount else defaults.dockCount
        val customCardsRaw = safeNullableString("custom_cards_json")
        val customCards = if (customCardsRaw == null) {
            defaults.customCards
        } else {
            parseCustomCards(customCardsRaw)
        }

        return LauncherSettings(
            theme = theme,
            fontScale = fontScale,
            clockScale = clockScale,
            iconStyle = iconStyle,
            dockCount = dockCount,
            dockPackages = dockList,
            drawerMode = drawerMode,
            customCards = customCards,
            showRecents = safeBoolean("show_recents", defaults.showRecents),
            showNotificationsPanel = safeBoolean("show_notifications_panel", defaults.showNotificationsPanel),
            focusMode = safeBoolean("focus_mode", defaults.focusMode),
            lockScreenEnabled = safeBoolean("lock_enabled", defaults.lockScreenEnabled),
            fingerprintUnlock = safeBoolean("fingerprint_unlock", defaults.fingerprintUnlock),
            lockClockStyle = lockClockStyle,
            showWeather = safeBoolean("show_weather", defaults.showWeather),
            weatherBesideClock = safeBoolean("weather_beside_clock", defaults.weatherBesideClock),
            weatherCity = safeString("weather_city", defaults.weatherCity),
            weatherFahrenheit = safeBoolean("weather_fahrenheit", defaults.weatherFahrenheit),
            weatherSource = weatherSource,
            weatherAppPackage = safeString("weather_app_package", defaults.weatherAppPackage)
        )
    }

    fun saveSettings(settings: LauncherSettings) {
        try {
            prefs.edit()
                .putString("theme", settings.theme.name)
                .putString("font_scale", settings.fontScale.name)
                .putString("clock_scale", settings.clockScale.name)
                .putString("lock_clock_style", settings.lockClockStyle.name)
                .putString("icon_style", settings.iconStyle.name)
                .putInt("dock_count", settings.dockCount)
                .putString("dock_packages", settings.dockPackages.joinToString("|"))
                .putString("drawer_mode", settings.drawerMode.name)
                .putString("custom_cards_json", serializeCustomCards(settings.customCards))
                .putBoolean("show_recents", settings.showRecents)
                .putBoolean("show_notifications_panel", settings.showNotificationsPanel)
                .putBoolean("focus_mode", settings.focusMode)
                .putBoolean("lock_enabled", settings.lockScreenEnabled)
                .putBoolean("fingerprint_unlock", settings.fingerprintUnlock)
                .putBoolean("show_weather", settings.showWeather)
                .putBoolean("weather_beside_clock", settings.weatherBesideClock)
                .putString("weather_city", settings.weatherCity)
                .putBoolean("weather_fahrenheit", settings.weatherFahrenheit)
                .putString("weather_source", settings.weatherSource.name)
                .putString("weather_app_package", settings.weatherAppPackage)
                .apply()
        } catch (_: Throwable) {
        }
    }

    private fun parseCustomCards(raw: String?): List<CustomAppCard> {
        if (raw.isNullOrBlank()) return emptyList()
        return try {
            val arr = JSONArray(raw)
            val list = mutableListOf<CustomAppCard>()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val id = obj.optString("id").trim()
                val title = obj.optString("title").trim()
                if (id.isEmpty() || title.isEmpty()) continue
                val pkgsArr = obj.optJSONArray("packageNames")
                val pkgs = mutableListOf<String>()
                if (pkgsArr != null) {
                    for (j in 0 until pkgsArr.length()) {
                        val pkg = pkgsArr.optString(j).trim()
                        if (pkg.isNotEmpty() && !pkgs.contains(pkg)) {
                            pkgs.add(pkg)
                        }
                    }
                }
                list.add(CustomAppCard(id = id, title = title, packageNames = pkgs))
            }
            list
        } catch (_: Throwable) {
            emptyList()
        }
    }

    private fun serializeCustomCards(cards: List<CustomAppCard>): String {
        val arr = JSONArray()
        cards.forEach { card ->
            val pkgsArr = JSONArray()
            card.packageNames.forEach { pkgsArr.put(it) }
            arr.put(
                JSONObject().apply {
                    put("id", card.id)
                    put("title", card.title)
                    put("packageNames", pkgsArr)
                }
            )
        }
        return arr.toString()
    }

    fun loadPinnedPackages(): Set<String> {
        val saved = try {
            prefs.getStringSet("pinned_packages", null)?.toSet()
        } catch (_: Throwable) {
            null
        }
        return saved ?: setOf(
            ${pinnedPackages || '"com.google.android.dialer"'}
        )
    }

    fun savePinnedPackages(packages: Set<String>) {
        try {
            prefs.edit().putStringSet("pinned_packages", packages.toSet()).apply()
        } catch (_: Throwable) {
        }
    }

    fun loadRecentPackages(): List<String> {
        val raw = safeString("recent_packages", "")
        return raw.split("|").map { it.trim() }.filter { it.isNotEmpty() }
    }

    fun recordLaunch(packageName: String): List<String> {
        val current = loadRecentPackages().filter { it != packageName }
        val updated = (listOf(packageName) + current).take(3)
        try {
            prefs.edit().putString("recent_packages", updated.joinToString("|")).apply()
        } catch (_: Throwable) {
        }
        return updated
    }

    fun loadCachedWeather(): WeatherInfo? {
        return try {
            if (!prefs.contains("wx_temp")) return null
            val condition = safeNullableString("wx_cond") ?: return null
            val city = safeNullableString("wx_city") ?: return null
            val ts = safeLong("wx_ts", 0L)
            WeatherInfo(
                tempCelsius = safeInt("wx_temp", 20),
                condition = condition,
                city = city,
                updatedAtMillis = ts,
                feelsLikeCelsius = if (prefs.contains("wx_feels")) safeInt("wx_feels", 20) else null,
                humidityPercent = if (prefs.contains("wx_hum")) safeInt("wx_hum", 50) else null,
                windKmh = if (prefs.contains("wx_wind")) safeInt("wx_wind", 0) else null,
                pressureHpa = if (prefs.contains("wx_press")) safeInt("wx_press", 1013) else null,
                tempMinCelsius = if (prefs.contains("wx_min")) safeInt("wx_min", 15) else null,
                tempMaxCelsius = if (prefs.contains("wx_max")) safeInt("wx_max", 25) else null
            )
        } catch (_: Throwable) {
            null
        }
    }

    fun saveCachedWeather(info: WeatherInfo) {
        try {
            val editor = prefs.edit()
                .putInt("wx_temp", info.tempCelsius)
                .putString("wx_cond", info.condition)
                .putString("wx_city", info.city)
                .putLong("wx_ts", info.updatedAtMillis)
            if (info.feelsLikeCelsius != null) editor.putInt("wx_feels", info.feelsLikeCelsius) else editor.remove("wx_feels")
            if (info.humidityPercent != null) editor.putInt("wx_hum", info.humidityPercent) else editor.remove("wx_hum")
            if (info.windKmh != null) editor.putInt("wx_wind", info.windKmh) else editor.remove("wx_wind")
            if (info.pressureHpa != null) editor.putInt("wx_press", info.pressureHpa) else editor.remove("wx_press")
            if (info.tempMinCelsius != null) editor.putInt("wx_min", info.tempMinCelsius) else editor.remove("wx_min")
            if (info.tempMaxCelsius != null) editor.putInt("wx_max", info.tempMaxCelsius) else editor.remove("wx_max")
            editor.apply()
        } catch (_: Throwable) {
        }
    }

    fun loadWebShortcuts(): List<SavedWebShortcut> {
        val raw = safeNullableString("web_shortcuts_json") ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val list = mutableListOf<SavedWebShortcut>()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val idKey = obj.optString("idKey").trim()
                val label = obj.optString("label").trim()
                if (idKey.isNotEmpty() && label.isNotEmpty()) {
                    list.add(
                        SavedWebShortcut(
                            idKey = idKey,
                            label = label,
                            shortcutPackage = obj.optString("shortcutPackage").ifBlank { null },
                            shortcutId = obj.optString("shortcutId").ifBlank { null },
                            launchUri = obj.optString("launchUri").ifBlank { null }
                        )
                    )
                }
            }
            list.distinctBy { it.idKey }
        } catch (_: Throwable) {
            emptyList()
        }
    }

    fun saveWebShortcut(item: SavedWebShortcut) {
        val current = loadWebShortcuts().filterNot { it.idKey == item.idKey }.toMutableList()
        current.add(item)
        persistWebShortcuts(current)
    }

    fun removeWebShortcut(idKey: String) {
        val updated = loadWebShortcuts().filterNot { it.idKey == idKey }
        persistWebShortcuts(updated)
    }

    private fun persistWebShortcuts(items: List<SavedWebShortcut>) {
        try {
            val arr = JSONArray()
            items.forEach { item ->
                arr.put(
                    JSONObject().apply {
                        put("idKey", item.idKey)
                        put("label", item.label)
                        put("shortcutPackage", item.shortcutPackage ?: "")
                        put("shortcutId", item.shortcutId ?: "")
                        put("launchUri", item.launchUri ?: "")
                    }
                )
            }
            prefs.edit().putString("web_shortcuts_json", arr.toString()).apply()
        } catch (_: Throwable) {
        }
    }
}
`;

  const weatherRepositoryKt = `package ${pkgId}.data

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import ${pkgId}.model.WeatherInfo
import ${pkgId}.model.WeatherSourceMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import kotlin.math.roundToInt

class WeatherRepository(private val context: Context) {

    fun hasLocationPermission(): Boolean {
        return context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
    }

    suspend fun fetchWeather(
        cityQuery: String,
        source: WeatherSourceMode = WeatherSourceMode.AUTO
    ): WeatherInfo? = withContext(Dispatchers.IO) {
        try {
            val cleanCity = cityQuery.trim()
            val (lat, lon, resolvedCity) = if (cleanCity.isNotEmpty()) {
                geocodeCity(cleanCity) ?: return@withContext null
            } else {
                val loc = getLastKnownLocation() ?: return@withContext null
                val cityName = reverseGeocodeCity(loc.latitude, loc.longitude) ?: "Tu ubicación"
                Triple(loc.latitude, loc.longitude, cityName)
            }

            val baseUrl =
                "https://api.open-meteo.com/v1/forecast?latitude=\$lat&longitude=\$lon&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto"
            val modelSuffix = source.apiModel?.let { "&models=\$it" } ?: ""
            val body = httpGet(baseUrl + modelSuffix) ?: httpGet(baseUrl) ?: return@withContext null

            val root = JSONObject(body)
            val current = root.getJSONObject("current")
            val tempC = current.getDouble("temperature_2m").roundToInt()
            val code = current.getInt("weather_code")
            val feelsLikeC = if (current.has("apparent_temperature") && !current.isNull("apparent_temperature")) {
                current.getDouble("apparent_temperature").roundToInt()
            } else null
            val humidity = if (current.has("relative_humidity_2m") && !current.isNull("relative_humidity_2m")) {
                current.getDouble("relative_humidity_2m").roundToInt()
            } else null
            val wind = if (current.has("wind_speed_10m") && !current.isNull("wind_speed_10m")) {
                current.getDouble("wind_speed_10m").roundToInt()
            } else null
            val pressure = if (current.has("surface_pressure") && !current.isNull("surface_pressure")) {
                current.getDouble("surface_pressure").roundToInt()
            } else null

            val daily = root.optJSONObject("daily")
            val minArr = daily?.optJSONArray("temperature_2m_min")
            val maxArr = daily?.optJSONArray("temperature_2m_max")
            val tempMinC = if (minArr != null && minArr.length() > 0 && !minArr.isNull(0)) {
                minArr.getDouble(0).roundToInt()
            } else null
            val tempMaxC = if (maxArr != null && maxArr.length() > 0 && !maxArr.isNull(0)) {
                maxArr.getDouble(0).roundToInt()
            } else null

            WeatherInfo(
                tempCelsius = tempC,
                condition = mapWmoCodeEs(code),
                city = resolvedCity,
                updatedAtMillis = System.currentTimeMillis(),
                feelsLikeCelsius = feelsLikeC,
                humidityPercent = humidity,
                windKmh = wind,
                pressureHpa = pressure,
                tempMinCelsius = tempMinC,
                tempMaxCelsius = tempMaxC
            )
        } catch (_: Throwable) {
            null
        }
    }

    private fun geocodeCity(city: String): Triple<Double, Double, String>? {
        val encoded = URLEncoder.encode(city, "UTF-8")
        val url = "https://geocoding-api.open-meteo.com/v1/search?name=\$encoded&count=1&language=es&format=json"
        val body = httpGet(url) ?: return null
        val results = JSONObject(body).optJSONArray("results") ?: return null
        if (results.length() == 0) return null
        val first = results.getJSONObject(0)
        return Triple(
            first.getDouble("latitude"),
            first.getDouble("longitude"),
            first.optString("name", city)
        )
    }

    private fun getLastKnownLocation(): Location? {
        if (!hasLocationPermission()) return null
        return try {
            val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            val providers = lm.getProviders(true)
            var best: Location? = null
            for (provider in providers) {
                @Suppress("MissingPermission")
                val loc = lm.getLastKnownLocation(provider) ?: continue
                if (best == null || loc.accuracy < best.accuracy) {
                    best = loc
                }
            }
            best
        } catch (_: Throwable) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun reverseGeocodeCity(lat: Double, lon: Double): String? {
        return try {
            val geocoder = Geocoder(context, Locale("es"))
            val list = geocoder.getFromLocation(lat, lon, 1)
            val addr = list?.firstOrNull()
            addr?.locality ?: addr?.subAdminArea ?: addr?.adminArea
        } catch (_: Throwable) {
            null
        }
    }

    private fun httpGet(urlString: String): String? {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            connectTimeout = 6000
            readTimeout = 6000
            requestMethod = "GET"
        }
        return try {
            if (conn.responseCode in 200..299) {
                conn.inputStream.bufferedReader().use { it.readText() }
            } else {
                null
            }
        } finally {
            conn.disconnect()
        }
    }

    private fun mapWmoCodeEs(code: Int): String = when {
        code == 0 -> "Despejado"
        code <= 2 -> "Algo nublado"
        code == 3 -> "Nublado"
        code == 45 || code == 48 -> "Niebla"
        code in 51..57 -> "Llovizna"
        code in 61..67 || code in 80..82 -> "Lluvia"
        code in 71..77 || code == 85 || code == 86 -> "Nieve"
        code >= 95 -> "Tormenta"
        else -> "Templado"
    }
}
`;

  const repositoryKt = `package ${pkgId}.data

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
import ${pkgId}.classifier.AutoCategorizer
import ${pkgId}.model.AppCategory
import ${pkgId}.model.InstalledApp
import ${pkgId}.model.SavedWebShortcut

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

        shortcutInfoMap.clear()
        try {
            if (launcherApps != null && launcherApps.hasShortcutHostPermission()) {
                val query = LauncherApps.ShortcutQuery().apply {
                    setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED)
                }
                val pinnedShortcuts = launcherApps.getShortcuts(query, Process.myUserHandle()).orEmpty()
                for (sc in pinnedShortcuts) {
                    try {
                        val scPkg = sc.\`package\` ?: continue
                        val scId = sc.id ?: continue
                        val key = "shortcut:\$scPkg:\$scId"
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

        try {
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
        } catch (_: Throwable) {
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
                        "https://\$launchUri"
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
`;

  const settingsScreenKt = `package ${pkgId}.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ${pkgId}.model.*

@Composable
fun SettingsScreen(
    settings: LauncherSettings,
    apps: List<InstalledApp>,
    pinnedPackages: Set<String>,
    dockApps: List<InstalledApp>,
    webShortcuts: List<SavedWebShortcut>,
    notificationPermissionGranted: Boolean,
    locationPermissionGranted: Boolean,
    locationPermissionHint: String? = null,
    isDefaultLauncher: Boolean,
    biometricAvailable: Boolean,
    overlayPermissionGranted: Boolean,
    initialPage: String = "main",
    onUpdateSettings: (LauncherSettings) -> Unit,
    onTogglePinned: (String) -> Unit,
    onSwapDockSlot: (Int, String) -> Unit,
    onRequestWeatherGps: () -> Unit,
    onRequestNotificationAccess: () -> Unit,
    onOpenRestrictedSettings: () -> Unit,
    onOpenDefaultHomeSettings: () -> Unit,
    onOpenSecuritySettings: () -> Unit,
    onOpenOverlaySettings: () -> Unit,
    onAddWebShortcut: (String, String) -> Unit,
    onRemoveWebShortcut: (String) -> Unit,
    onTestLock: () -> Unit,
    onClose: () -> Unit
) {
    var page by remember(initialPage) { mutableStateOf(initialPage) }
    var pickerQuery by remember(page) { mutableStateOf("") }
    var cityInput by remember(settings.weatherCity) { mutableStateOf(settings.weatherCity) }
    var webAppTitle by remember { mutableStateOf("") }
    var webAppUrl by remember { mutableStateOf("") }

    val (bgColor, surfaceColor, fgColor, mutedColor) = when (settings.theme) {
        LauncherThemeMode.CLARO -> listOf(Color(0xFFF7F7F3), Color(0xFFFFFFFF), Color(0xFF18181B), Color(0xFF71717A))
        LauncherThemeMode.PIZARRA -> listOf(Color(0xFF111317), Color(0xFF1B1E24), Color(0xFFF4F4F5), Color(0xFF94A3B8))
        LauncherThemeMode.EREADER -> listOf(Color(0xFFF0EEE6), Color(0xFFEAE6D9), Color(0xFF1D1C18), Color(0xFF5C584C))
        LauncherThemeMode.AMOLED -> listOf(Color(0xFF000000), Color(0xFF0E0E10), Color(0xFFF4F4F5), Color(0xFF71717A))
    }
    val fontFamily = if (settings.theme == LauncherThemeMode.EREADER) FontFamily.Serif else FontFamily.SansSerif
    val swapSlotIndex = if (page.startsWith("swap:")) page.removePrefix("swap:").toIntOrNull() else null

    val selectedWeatherAppLabel = remember(apps, settings.weatherAppPackage) {
        apps.firstOrNull { it.packageName == settings.weatherAppPackage }?.label
            ?: apps.firstOrNull { it.packageName.startsWith("de.wetteronline.wetterapp") }?.label
            ?: "Tiempo & Radar"
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgColor)
            .systemBarsPadding()
            .padding(horizontal = 24.dp, vertical = 20.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(bottom = 16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = when {
                    swapSlotIndex != null -> "Cambiar icono #\${swapSlotIndex + 1} del dock"
                    page == "pinned" -> "Editar fijadas (\${pinnedPackages.size})"
                    page == "dock" -> "Apps del dock (\${settings.dockCount})"
                    page == "weather_app" -> "App de clima al tocar"
                    else -> "Opciones de ${safeTitleKt}"
                },
                color = fgColor,
                fontSize = 20.sp,
                fontFamily = fontFamily,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                text = if (page == "main" || swapSlotIndex != null) "Cerrar" else "Volver",
                color = mutedColor,
                fontSize = 14.sp,
                fontFamily = fontFamily,
                modifier = Modifier
                    .clickable {
                        if (page == "main" || swapSlotIndex != null) onClose() else page = "main"
                    }
                    .padding(vertical = 6.dp, horizontal = 8.dp)
            )
        }

        HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

        val orderedApps = remember(apps, pinnedPackages) {
            apps.sortedByDescending { pinnedPackages.contains(it.packageName) || it.isPinned }
        }
        val filteredPickerApps = remember(orderedApps, pickerQuery) {
            val q = pickerQuery.trim()
            if (q.isEmpty()) {
                orderedApps
            } else {
                orderedApps.filter {
                    it.label.contains(q, ignoreCase = true) ||
                        it.category.labelEs.contains(q, ignoreCase = true) ||
                        it.packageName.contains(q, ignoreCase = true)
                }
            }
        }

        if (swapSlotIndex != null) {
            val currentPkg = dockApps.getOrNull(swapSlotIndex)?.packageName
            PickerSearchField(
                value = pickerQuery,
                onValueChange = { pickerQuery = it },
                placeholder = "Buscar aplicación...",
                fgColor = fgColor,
                surfaceColor = surfaceColor,
                mutedColor = mutedColor,
                fontFamily = fontFamily,
                modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)
            )
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredPickerApps, key = { "swap_\${it.packageName}" }) { app ->
                    val isCurrent = app.packageName == currentPkg
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onSwapDockSlot(swapSlotIndex, app.packageName) }
                            .padding(vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(text = app.label, color = fgColor, fontSize = 16.sp, fontFamily = fontFamily)
                            Text(text = app.category.labelEs, color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
                        }
                        if (isCurrent) {
                            Text(
                                text = "Actual",
                                color = fgColor,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.SemiBold,
                                fontFamily = fontFamily
                            )
                        }
                    }
                }
            }
        } else if (page == "weather_app") {
            PickerSearchField(
                value = pickerQuery,
                onValueChange = { pickerQuery = it },
                placeholder = "Buscar aplicación...",
                fgColor = fgColor,
                surfaceColor = surfaceColor,
                mutedColor = mutedColor,
                fontFamily = fontFamily,
                modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)
            )
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredPickerApps, key = { "wx_\${it.packageName}" }) { app ->
                    val isSelected = app.packageName == settings.weatherAppPackage
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                onUpdateSettings(settings.copy(weatherAppPackage = app.packageName))
                                page = "main"
                            }
                            .padding(vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(text = app.label, color = fgColor, fontSize = 16.sp, fontFamily = fontFamily)
                            Text(text = app.packageName, color = mutedColor, fontSize = 11.sp, fontFamily = fontFamily)
                        }
                        if (isSelected) {
                            Text(
                                text = "Elegida",
                                color = fgColor,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.SemiBold,
                                fontFamily = fontFamily
                            )
                        }
                    }
                }
            }
        } else if (page == "pinned") {
            PickerSearchField(
                value = pickerQuery,
                onValueChange = { pickerQuery = it },
                placeholder = "Buscar aplicación para fijar...",
                fgColor = fgColor,
                surfaceColor = surfaceColor,
                mutedColor = mutedColor,
                fontFamily = fontFamily,
                modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)
            )
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                if (filteredPickerApps.isEmpty()) {
                    item(key = "pinned_empty") {
                        Text(
                            text = "Sin coincidencias para \"\$pickerQuery\"",
                            color = mutedColor,
                            fontSize = 13.sp,
                            fontFamily = fontFamily,
                            modifier = Modifier.padding(vertical = 20.dp)
                        )
                    }
                } else {
                    items(filteredPickerApps, key = { it.packageName }) { app ->
                        val isPinned = pinnedPackages.contains(app.packageName)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onTogglePinned(app.packageName) }
                                .padding(vertical = 12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(text = app.label, color = fgColor, fontSize = 16.sp, fontFamily = fontFamily)
                                Text(text = app.category.labelEs, color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
                            }
                            Text(
                                text = if (isPinned) "Fijada" else "Fijar",
                                color = if (isPinned) fgColor else mutedColor,
                                fontSize = 13.sp,
                                fontWeight = if (isPinned) FontWeight.SemiBold else FontWeight.Normal,
                                fontFamily = fontFamily
                            )
                        }
                    }
                }
            }
        } else if (page == "dock") {
            PickerSearchField(
                value = pickerQuery,
                onValueChange = { pickerQuery = it },
                placeholder = "Buscar aplicación...",
                fgColor = fgColor,
                surfaceColor = surfaceColor,
                mutedColor = mutedColor,
                fontFamily = fontFamily,
                modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)
            )
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredPickerApps, key = { it.packageName }) { app ->
                    val inDock = settings.dockPackages.contains(app.packageName)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                val next = if (inDock) {
                                    settings.dockPackages.filter { it != app.packageName }
                                } else {
                                    val limit = if (settings.dockCount == 0) 4 else settings.dockCount
                                    (settings.dockPackages + app.packageName).takeLast(limit)
                                }
                                onUpdateSettings(settings.copy(dockPackages = next))
                            }
                            .padding(vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(text = app.label, color = fgColor, fontSize = 16.sp, fontFamily = fontFamily)
                        Text(
                            text = if (inDock) "En dock" else "Elegir",
                            color = if (inDock) fgColor else mutedColor,
                            fontSize = 13.sp,
                            fontWeight = if (inDock) FontWeight.SemiBold else FontWeight.Normal,
                            fontFamily = fontFamily
                        )
                    }
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(top = 16.dp),
                verticalArrangement = Arrangement.spacedBy(20.dp)
            ) {
                OptionSectionTitle("Tema visual", mutedColor, fontFamily)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    LauncherThemeMode.entries.forEach { mode ->
                        ChoiceChip(
                            label = mode.labelEs,
                            selected = settings.theme == mode,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            modifier = Modifier.weight(1f),
                            onClick = { onUpdateSettings(settings.copy(theme = mode)) }
                        )
                    }
                }

                OptionSectionTitle("Tamaño de letra de la lista", mutedColor, fontFamily)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FontScaleMode.entries.forEach { scale ->
                        ChoiceChip(
                            label = scale.labelEs,
                            selected = settings.fontScale == scale,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            modifier = Modifier.weight(1f),
                            onClick = { onUpdateSettings(settings.copy(fontScale = scale)) }
                        )
                    }
                }

                OptionSectionTitle("Tamaño del reloj", mutedColor, fontFamily)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ClockScaleMode.entries.forEach { scale ->
                        ChoiceChip(
                            label = scale.labelEs,
                            selected = settings.clockScale == scale,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            modifier = Modifier.weight(1f),
                            onClick = { onUpdateSettings(settings.copy(clockScale = scale)) }
                        )
                    }
                }

                OptionSectionTitle("Iconos de aplicaciones", mutedColor, fontFamily)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    IconStyleMode.entries.forEach { style ->
                        ChoiceChip(
                            label = style.labelEs,
                            selected = settings.iconStyle == style,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            modifier = Modifier.weight(1f),
                            onClick = { onUpdateSettings(settings.copy(iconStyle = style)) }
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OptionSectionTitle("Dock inferior (mantener pulsado para cambiar)", mutedColor, fontFamily)
                    Text(
                        text = "Elegir apps",
                        color = fgColor,
                        fontSize = 13.sp,
                        fontFamily = fontFamily,
                        modifier = Modifier.clickable { page = "dock" }.padding(4.dp)
                    )
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(0, 3, 4, 5).forEach { count ->
                        ChoiceChip(
                            label = if (count == 0) "No" else "\$count apps",
                            selected = settings.dockCount == count,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            modifier = Modifier.weight(1f),
                            onClick = { onUpdateSettings(settings.copy(dockCount = count)) }
                        )
                    }
                }

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                OptionSectionTitle("Permisos y sistema", mutedColor, fontFamily)
                SettingsActionRow(
                    title = "Launcher predeterminado",
                    value = if (isDefaultLauncher) "Activo" else "Elegir",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = onOpenDefaultHomeSettings
                )
                SettingsActionRow(
                    title = "Permiso de ubicación (clima GPS)",
                    value = if (locationPermissionGranted) "Concedido" else "Permitir",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = onRequestWeatherGps
                )
                if (!locationPermissionGranted && !locationPermissionHint.isNullOrBlank()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(surfaceColor, RoundedCornerShape(10.dp))
                            .border(1.dp, mutedColor.copy(alpha = 0.2f), RoundedCornerShape(10.dp))
                            .clickable(onClick = onOpenRestrictedSettings)
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = locationPermissionHint,
                            color = mutedColor,
                            fontSize = 12.sp,
                            fontFamily = fontFamily
                        )
                        Text(
                            text = "Abrir ajustes de la app → Permisos → Ubicación",
                            color = fgColor,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            fontFamily = fontFamily
                        )
                    }
                }
                SettingsSwitchRow(
                    title = "Sector de notificaciones en pantalla",
                    checked = settings.showNotificationsPanel,
                    fgColor = fgColor,
                    surfaceColor = surfaceColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onCheckedChange = { enabled ->
                        onUpdateSettings(settings.copy(showNotificationsPanel = enabled))
                    }
                )
                SettingsActionRow(
                    title = "Permiso de acceso a notificaciones",
                    value = if (notificationPermissionGranted) "Concedido" else "Activar",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = onRequestNotificationAccess
                )
                if (!notificationPermissionGranted) {
                    SettingsActionRow(
                        title = "Si Android bloquea el switch (ajustes restringidos)",
                        value = "Info app ⋮",
                        fgColor = fgColor,
                        mutedColor = mutedColor,
                        fontFamily = fontFamily,
                        onClick = onOpenRestrictedSettings
                    )
                }

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                SettingsSwitchRow(
                    title = "Clima en pantalla",
                    checked = settings.showWeather,
                    fgColor = fgColor,
                    surfaceColor = surfaceColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onCheckedChange = { enabled ->
                        onUpdateSettings(settings.copy(showWeather = enabled))
                    }
                )

                if (settings.showWeather) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        SettingsSwitchRow(
                            title = "Icono de clima grande junto al reloj",
                            checked = settings.weatherBesideClock,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            onCheckedChange = { enabled ->
                                onUpdateSettings(settings.copy(weatherBesideClock = enabled))
                            }
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .background(surfaceColor, RoundedCornerShape(10.dp))
                                    .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                    .padding(horizontal = 12.dp, vertical = 10.dp)
                            ) {
                                if (cityInput.isEmpty()) {
                                    Text(
                                        text = "Ciudad (ej. Santa Fe, Madrid)",
                                        color = mutedColor,
                                        fontSize = 13.sp,
                                        fontFamily = fontFamily
                                    )
                                }
                                BasicTextField(
                                    value = cityInput,
                                    onValueChange = { cityInput = it },
                                    singleLine = true,
                                    textStyle = TextStyle(color = fgColor, fontSize = 13.sp, fontFamily = fontFamily),
                                    cursorBrush = SolidColor(fgColor),
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }
                            ChoiceChip(
                                label = "Aplicar",
                                selected = cityInput.trim() != settings.weatherCity.trim(),
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                onClick = { onUpdateSettings(settings.copy(weatherCity = cityInput.trim())) }
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            ChoiceChip(
                                label = "Usar GPS",
                                selected = settings.weatherCity.isBlank(),
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f),
                                onClick = {
                                    cityInput = ""
                                    onRequestWeatherGps()
                                }
                            )
                            ChoiceChip(
                                label = if (settings.weatherFahrenheit) "°F" else "°C",
                                selected = false,
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(0.6f),
                                onClick = {
                                    onUpdateSettings(settings.copy(weatherFahrenheit = !settings.weatherFahrenheit))
                                }
                            )
                        }

                        OptionSectionTitle("Fuente meteorológica", mutedColor, fontFamily)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            WeatherSourceMode.entries.forEach { src ->
                                ChoiceChip(
                                    label = src.labelEs,
                                    selected = settings.weatherSource == src,
                                    fgColor = fgColor,
                                    surfaceColor = surfaceColor,
                                    mutedColor = mutedColor,
                                    fontFamily = fontFamily,
                                    onClick = { onUpdateSettings(settings.copy(weatherSource = src)) }
                                )
                            }
                        }

                        SettingsActionRow(
                            title = "App al tocar el clima",
                            value = selectedWeatherAppLabel,
                            fgColor = fgColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            onClick = { page = "weather_app" }
                        )
                    }
                }

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                SettingsActionRow(
                    title = "Editar aplicaciones fijadas",
                    value = "\${pinnedPackages.size} fijadas",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = { page = "pinned" }
                )
                SettingsSwitchRow(
                    title = "Mostrar 3 apps recientes junto a fijadas",
                    checked = settings.showRecents,
                    fgColor = fgColor,
                    surfaceColor = surfaceColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onCheckedChange = { enabled ->
                        onUpdateSettings(settings.copy(showRecents = enabled))
                    }
                )
                SettingsSwitchRow(
                    title = "Modo enfoque (ocultar Social y Juegos)",
                    checked = settings.focusMode,
                    fgColor = fgColor,
                    surfaceColor = surfaceColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onCheckedChange = { enabled ->
                        onUpdateSettings(settings.copy(focusMode = enabled))
                    }
                )

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                OptionSectionTitle("Apps web / instaladas desde el navegador", mutedColor, fontFamily)
                Text(
                    text = "Senda acepta accesos directos enviados desde el navegador al agregar a pantalla de inicio, o puedes añadir cualquier enlace web aquí:",
                    color = mutedColor,
                    fontSize = 12.sp,
                    fontFamily = fontFamily
                )
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(surfaceColor, RoundedCornerShape(10.dp))
                            .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp)
                    ) {
                        if (webAppTitle.isEmpty()) {
                            Text(
                                text = "Nombre (ej. Vino, YouTube Music)",
                                color = mutedColor,
                                fontSize = 13.sp,
                                fontFamily = fontFamily
                            )
                        }
                        BasicTextField(
                            value = webAppTitle,
                            onValueChange = { webAppTitle = it },
                            singleLine = true,
                            textStyle = TextStyle(color = fgColor, fontSize = 13.sp, fontFamily = fontFamily),
                            cursorBrush = SolidColor(fgColor),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .background(surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                .padding(horizontal = 12.dp, vertical = 10.dp)
                        ) {
                            if (webAppUrl.isEmpty()) {
                                Text(
                                    text = "URL (ej. https://...)",
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontFamily = fontFamily
                                )
                            }
                            BasicTextField(
                                value = webAppUrl,
                                onValueChange = { webAppUrl = it },
                                singleLine = true,
                                textStyle = TextStyle(color = fgColor, fontSize = 13.sp, fontFamily = fontFamily),
                                cursorBrush = SolidColor(fgColor),
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                        ChoiceChip(
                            label = "Agregar",
                            selected = webAppTitle.isNotBlank() && webAppUrl.isNotBlank(),
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            onClick = {
                                if (webAppTitle.isNotBlank() && webAppUrl.isNotBlank()) {
                                    onAddWebShortcut(webAppTitle.trim(), webAppUrl.trim())
                                    webAppTitle = ""
                                    webAppUrl = ""
                                }
                            }
                        )
                    }

                    webShortcuts.forEach { item ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.18f), RoundedCornerShape(10.dp))
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(text = item.label, color = fgColor, fontSize = 13.sp, fontFamily = fontFamily)
                                val sub = item.launchUri ?: item.shortcutPackage ?: "Acceso directo"
                                Text(text = sub, color = mutedColor, fontSize = 11.sp, fontFamily = fontFamily, maxLines = 1)
                            }
                            Text(
                                text = "Quitar",
                                color = mutedColor,
                                fontSize = 12.sp,
                                fontFamily = fontFamily,
                                modifier = Modifier
                                    .clickable { onRemoveWebShortcut(item.idKey) }
                                    .padding(horizontal = 6.dp, vertical = 4.dp)
                            )
                        }
                    }
                }

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                OptionSectionTitle("Pantalla de bloqueo y huella", mutedColor, fontFamily)
                SettingsSwitchRow(
                    title = "Pantalla de bloqueo de \${safeTitleKt}",
                    checked = settings.lockScreenEnabled,
                    fgColor = fgColor,
                    surfaceColor = surfaceColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onCheckedChange = { enabled ->
                        onUpdateSettings(settings.copy(lockScreenEnabled = enabled))
                    }
                )
                if (settings.lockScreenEnabled) {
                    OptionSectionTitle("Estilo del reloj de bloqueo", mutedColor, fontFamily)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        LockClockStyleMode.entries.forEach { style ->
                            ChoiceChip(
                                label = style.labelEs,
                                selected = settings.lockClockStyle == style,
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f),
                                onClick = { onUpdateSettings(settings.copy(lockClockStyle = style)) }
                            )
                        }
                    }

                    SettingsSwitchRow(
                        title = "Desbloqueo por huella",
                        subtitle = if (!biometricAvailable) "Configurar primero en ajustes del sistema" else null,
                        checked = biometricAvailable && settings.fingerprintUnlock,
                        fgColor = fgColor,
                        surfaceColor = surfaceColor,
                        mutedColor = mutedColor,
                        fontFamily = fontFamily,
                        onCheckedChange = { enabled ->
                            if (!biometricAvailable) {
                                onOpenSecuritySettings()
                            } else {
                                onUpdateSettings(settings.copy(fingerprintUnlock = enabled))
                            }
                        }
                    )
                    SettingsActionRow(
                        title = "Mostrar sobre otras apps (evita bloqueo de Motorola al salir de apps)",
                        value = if (overlayPermissionGranted) "Activo" else "Permitir",
                        fgColor = fgColor,
                        mutedColor = mutedColor,
                        fontFamily = fontFamily,
                        onClick = onOpenOverlaySettings
                    )
                    SettingsActionRow(
                        title = "Seguridad del sistema (huella o bloqueo nativo)",
                        value = "Ajustes",
                        fgColor = fgColor,
                        mutedColor = mutedColor,
                        fontFamily = fontFamily,
                        onClick = onOpenSecuritySettings
                    )
                    SettingsActionRow(
                        title = "Probar pantalla de bloqueo ahora",
                        value = "Bloquear",
                        fgColor = fgColor,
                        mutedColor = mutedColor,
                        fontFamily = fontFamily,
                        onClick = onTestLock
                    )
                    Text(
                        text = "Nota Android/Motorola: con pantalla apagada \${safeTitleKt} deja activo el sensor lateral del sistema para desbloquear en 1 toque (verifica en Ajustes → Seguridad → Huella → 'Tocar para desbloquear'). Al encender la pantalla con botón, \${safeTitleKt} ofrece Huella o Patrón; por regla de Android, si el patrón del sistema ya se activó, Android también validará el desbloqueo del sistema.",
                        color = mutedColor,
                        fontSize = 11.sp,
                        lineHeight = 15.sp,
                        fontFamily = fontFamily
                    )
                }
            }
        }
    }
}

@Composable
private fun OptionSectionTitle(title: String, mutedColor: Color, fontFamily: FontFamily) {
    Text(text = title, color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
}

@Composable
private fun ChoiceChip(
    label: String,
    selected: Boolean,
    fgColor: Color,
    surfaceColor: Color,
    mutedColor: Color,
    fontFamily: FontFamily,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Box(
        modifier = modifier
            .background(if (selected) fgColor else surfaceColor, RoundedCornerShape(10.dp))
            .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp, horizontal = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label,
            color = if (selected) surfaceColor else fgColor,
            fontSize = 12.sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
            fontFamily = fontFamily
        )
    }
}

@Composable
private fun SettingsActionRow(
    title: String,
    value: String,
    fgColor: Color,
    mutedColor: Color,
    fontFamily: FontFamily,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(text = title, color = fgColor, fontSize = 15.sp, fontFamily = fontFamily, modifier = Modifier.weight(1f))
        Text(text = value, color = mutedColor, fontSize = 13.sp, fontFamily = fontFamily)
    }
}

@Composable
private fun SettingsSwitchRow(
    title: String,
    checked: Boolean,
    fgColor: Color,
    surfaceColor: Color,
    mutedColor: Color,
    fontFamily: FontFamily,
    subtitle: String? = null,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onCheckedChange(!checked) }
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(text = title, color = fgColor, fontSize = 15.sp, fontFamily = fontFamily)
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    color = mutedColor,
                    fontSize = 12.sp,
                    fontFamily = fontFamily,
                    modifier = Modifier.padding(top = 2.dp)
                )
            }
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = surfaceColor,
                checkedTrackColor = fgColor,
                checkedBorderColor = fgColor,
                uncheckedThumbColor = mutedColor,
                uncheckedTrackColor = surfaceColor,
                uncheckedBorderColor = mutedColor.copy(alpha = 0.45f)
            )
        )
    }
}

@Composable
private fun PickerSearchField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    fgColor: Color,
    surfaceColor: Color,
    mutedColor: Color,
    fontFamily: FontFamily,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .background(surfaceColor, RoundedCornerShape(12.dp))
            .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(12.dp))
            .padding(horizontal = 14.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(modifier = Modifier.weight(1f)) {
            if (value.isEmpty()) {
                Text(
                    text = placeholder,
                    color = mutedColor,
                    fontSize = 14.sp,
                    fontFamily = fontFamily
                )
            }
            BasicTextField(
                value = value,
                onValueChange = onValueChange,
                singleLine = true,
                textStyle = TextStyle(color = fgColor, fontSize = 14.sp, fontFamily = fontFamily),
                cursorBrush = SolidColor(fgColor),
                modifier = Modifier.fillMaxWidth()
            )
        }
        if (value.isNotEmpty()) {
            Text(
                text = "×",
                color = mutedColor,
                fontSize = 18.sp,
                modifier = Modifier
                    .clickable { onValueChange("") }
                    .padding(start = 10.dp)
            )
        }
    }
}
`;

  const screenKt = `package ${pkgId}.ui

import android.content.res.Configuration
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import ${pkgId}.model.AppCategory
import ${pkgId}.model.AppNotificationItem
import ${pkgId}.model.CustomAppCard
import ${pkgId}.model.DrawerViewMode
import ${pkgId}.model.IconStyleMode
import ${pkgId}.model.InstalledApp
import ${pkgId}.model.LauncherSettings
import ${pkgId}.model.LauncherThemeMode
import ${pkgId}.model.WeatherInfo
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlinx.coroutines.delay

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun LauncherScreen(
    apps: List<InstalledApp>,
    recentApps: List<InstalledApp>,
    dockApps: List<InstalledApp>,
    settings: LauncherSettings,
    weather: WeatherInfo?,
    notifications: List<AppNotificationItem>,
    notificationPermissionGranted: Boolean,
    isDrawerOpen: Boolean,
    homeResetSignal: Int,
    clockTickMillis: Long = 0L,
    loadIcon: (String) -> ImageBitmap?,
    onDrawerOpenChange: (Boolean) -> Unit,
    onOpenSettings: (String) -> Unit,
    onSwapDockSlot: (Int) -> Unit,
    onReorderDock: (List<String>) -> Unit,
    onUpdateSettings: (LauncherSettings) -> Unit,
    onWeatherClick: () -> Unit,
    onOpenNotification: (AppNotificationItem) -> Unit,
    onDismissNotification: (String) -> Unit,
    onClearNotifications: () -> Unit,
    onRequestNotificationAccess: () -> Unit,
    onOpenRestrictedSettings: () -> Unit,
    onLockNow: () -> Unit,
    onLaunchApp: (String) -> Unit
) {
    val (bgColor, surfaceColor, fgColor, mutedColor) = when (settings.theme) {
        LauncherThemeMode.CLARO -> listOf(Color(0xFFF7F7F3), Color(0xFFFFFFFF), Color(0xFF18181B), Color(0xFF71717A))
        LauncherThemeMode.PIZARRA -> listOf(Color(0xFF111317), Color(0xFF1B1E24), Color(0xFFF4F4F5), Color(0xFF94A3B8))
        LauncherThemeMode.EREADER -> listOf(Color(0xFFF0EEE6), Color(0xFFEAE6D9), Color(0xFF1D1C18), Color(0xFF5C584C))
        LauncherThemeMode.AMOLED -> listOf(Color(0xFF000000), Color(0xFF0E0E10), Color(0xFFF4F4F5), Color(0xFF71717A))
    }
    val fontFamily = if (settings.theme == LauncherThemeMode.EREADER) FontFamily.Serif else FontFamily.SansSerif
    val warmthTint = Color(0xFFD99B3A).copy(alpha = if (settings.theme == LauncherThemeMode.EREADER) ${warmthAlpha}f else 0f)

    val itemSp = settings.fontScale.itemSp
    val categorySp = settings.fontScale.categorySp
    val clockSp = settings.clockScale.homeSp

    var query by remember { mutableStateOf("") }
    var expandedCategory by remember { mutableStateOf<AppCategory?>(null) }
    var editingCardId by remember { mutableStateOf<String?>(null) }
    var cardTitleDraft by remember { mutableStateOf("") }
    var cardAppsDraft by remember { mutableStateOf<List<String>>(emptyList()) }
    var cardSearchQuery by remember { mutableStateOf("") }
    val drawerMode = settings.drawerMode

    val homeListState = rememberLazyListState()
    val drawerListState = rememberLazyListState()
    val density = LocalDensity.current
    val longSwipeOpenThresholdPx = with(density) { 108.dp.toPx() }
    val swipeCloseThresholdPx = with(density) { 96.dp.toPx() }
    var homeDragUpPx by remember { mutableFloatStateOf(0f) }
    var drawerDragDownPx by remember { mutableFloatStateOf(0f) }

    LaunchedEffect(homeResetSignal) {
        if (homeResetSignal > 0) {
            query = ""
            expandedCategory = null
            editingCardId = null
            cardSearchQuery = ""
            homeDragUpPx = 0f
            drawerDragDownPx = 0f
            homeListState.scrollToItem(0)
        }
    }

    LaunchedEffect(isDrawerOpen) {
        homeDragUpPx = 0f
        drawerDragDownPx = 0f
        if (!isDrawerOpen) {
            query = ""
            editingCardId = null
            cardSearchQuery = ""
        } else {
            drawerListState.scrollToItem(0)
        }
    }

    val visibleApps = remember(apps, query) {
        apps
            .filter { !it.isHidden && (query.isBlank() || it.label.contains(query, ignoreCase = true)) }
            .sortedWith(compareByDescending<InstalledApp> { it.isPinned }.thenBy { it.label.lowercase() })
    }
    val allVisibleApps = remember(apps) {
        apps.filter { !it.isHidden }.sortedBy { it.label.lowercase() }
    }
    val appsByPkg = remember(allVisibleApps) {
        allVisibleApps.associateBy { it.packageName }
    }

    val pinnedApps = remember(apps) { apps.filter { !it.isHidden && it.isPinned } }
    val groupedByCategory = remember(visibleApps) {
        visibleApps.groupBy { it.category }.toSortedMap(compareBy { it.ordinal })
    }
    val isLandscape = LocalConfiguration.current.orientation == Configuration.ORIENTATION_LANDSCAPE

    val timeFormat = remember { SimpleDateFormat("${config.clock24h ? 'HH:mm' : 'hh:mm a'}", Locale.getDefault()) }
    val dateFormat = remember { SimpleDateFormat("EEEE, d MMMM", Locale("es")) }
    var currentTimeMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(clockTickMillis) {
        currentTimeMillis = System.currentTimeMillis()
    }
    LaunchedEffect(Unit) {
        while (true) {
            val nowMs = System.currentTimeMillis()
            currentTimeMillis = nowMs
            val msToNextMinute = 60_000L - (nowMs % 60_000L) + 50L
            delay(msToNextMinute.coerceIn(500L, 60_100L))
        }
    }
    val now = Date(currentTimeMillis)

    val homeNestedScroll = remember(isDrawerOpen, longSwipeOpenThresholdPx) {
        object : NestedScrollConnection {
            override fun onPostScroll(
                consumed: Offset,
                available: Offset,
                source: NestedScrollSource
            ): Offset {
                if (!isDrawerOpen && source == NestedScrollSource.UserInput) {
                    if (available.y < 0f) {
                        homeDragUpPx = (homeDragUpPx + -available.y).coerceAtMost(longSwipeOpenThresholdPx * 1.4f)
                        if (homeDragUpPx >= longSwipeOpenThresholdPx) {
                            homeDragUpPx = 0f
                            onDrawerOpenChange(true)
                        }
                    } else if (available.y > 0f && homeDragUpPx > 0f) {
                        homeDragUpPx = (homeDragUpPx - available.y).coerceAtLeast(0f)
                    }
                }
                return Offset.Zero
            }

            override suspend fun onPostFling(consumed: Velocity, available: Velocity): Velocity {
                if (!isDrawerOpen && homeDragUpPx >= longSwipeOpenThresholdPx * 0.65f && available.y < -1100f) {
                    homeDragUpPx = 0f
                    onDrawerOpenChange(true)
                } else {
                    homeDragUpPx = 0f
                }
                return Velocity.Zero
            }
        }
    }

    val drawerNestedScroll = remember(isDrawerOpen, swipeCloseThresholdPx) {
        object : NestedScrollConnection {
            override fun onPostScroll(
                consumed: Offset,
                available: Offset,
                source: NestedScrollSource
            ): Offset {
                if (isDrawerOpen && source == NestedScrollSource.UserInput) {
                    val atTop = drawerListState.firstVisibleItemIndex == 0 &&
                        drawerListState.firstVisibleItemScrollOffset == 0
                    if (atTop && available.y > 0f) {
                        drawerDragDownPx = (drawerDragDownPx + available.y).coerceAtMost(swipeCloseThresholdPx * 1.5f)
                        if (drawerDragDownPx >= swipeCloseThresholdPx) {
                            drawerDragDownPx = 0f
                            onDrawerOpenChange(false)
                        }
                    } else if (available.y < 0f && drawerDragDownPx > 0f) {
                        drawerDragDownPx = (drawerDragDownPx + available.y).coerceAtLeast(0f)
                    }
                }
                return Offset.Zero
            }

            override suspend fun onPostFling(consumed: Velocity, available: Velocity): Velocity {
                if (isDrawerOpen && drawerDragDownPx >= swipeCloseThresholdPx * 0.6f && available.y > 1000f) {
                    drawerDragDownPx = 0f
                    onDrawerOpenChange(false)
                } else {
                    drawerDragDownPx = 0f
                }
                return Velocity.Zero
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(bgColor)) {
        val timeText = runCatching { timeFormat.format(now) }.getOrDefault("--:--")
        val dateLabel = runCatching { dateFormat.format(now).replaceFirstChar { it.uppercase() } }.getOrDefault("")
        val tempValue = weather?.let {
            if (settings.weatherFahrenheit) {
                (it.tempCelsius * 9.0 / 5.0 + 32.0).roundToInt()
            } else {
                it.tempCelsius
            }
        }
        val feelsLikeValue = weather?.feelsLikeCelsius?.let {
            if (settings.weatherFahrenheit) (it * 9.0 / 5.0 + 32.0).roundToInt() else it
        }
        val minValue = weather?.tempMinCelsius?.let {
            if (settings.weatherFahrenheit) (it * 9.0 / 5.0 + 32.0).roundToInt() else it
        }
        val maxValue = weather?.tempMaxCelsius?.let {
            if (settings.weatherFahrenheit) (it * 9.0 / 5.0 + 32.0).roundToInt() else it
        }
        val tempUnit = if (settings.weatherFahrenheit) "°F" else "°C"

        if (isLandscape && !isDrawerOpen) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .systemBarsPadding()
                    .padding(horizontal = 28.dp, vertical = 18.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .align(Alignment.TopCenter),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "ESTACIÓN RELOJ & CLIMA",
                        color = mutedColor,
                        fontSize = 11.sp,
                        letterSpacing = 1.2.sp,
                        fontWeight = FontWeight.Medium,
                        fontFamily = fontFamily
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .background(surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                .clickable { onDrawerOpenChange(true) }
                                .padding(horizontal = 12.dp, vertical = 7.dp)
                        ) {
                            Text(
                                text = "Apps",
                                color = fgColor,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                                fontFamily = fontFamily
                            )
                        }
                        if (settings.lockScreenEnabled) {
                            Box(
                                modifier = Modifier
                                    .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                    .clickable(onClick = onLockNow)
                                    .padding(horizontal = 10.dp, vertical = 7.dp)
                            ) {
                                Text(text = "Bloquear", color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
                            }
                        }
                        Box(
                            modifier = Modifier
                                .background(surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.3f), RoundedCornerShape(10.dp))
                                .clickable { onOpenSettings("main") }
                                .padding(8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            SettingsGearIcon(tint = fgColor, size = 18.dp)
                        }
                    }
                }

                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(top = 24.dp),
                    horizontalArrangement = Arrangement.spacedBy(28.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.Center,
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = timeText,
                            color = fgColor,
                            fontSize = 86.sp,
                            lineHeight = 90.sp,
                            fontFamily = fontFamily,
                            fontWeight = FontWeight.Light,
                            letterSpacing = (-2.5).sp,
                            textAlign = TextAlign.Center,
                            maxLines = 1,
                            softWrap = false
                        )
                        Text(
                            text = dateLabel,
                            color = mutedColor,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Medium,
                            fontFamily = fontFamily,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(top = 6.dp)
                        )
                        if (settings.focusMode) {
                            Text(
                                text = "Modo enfoque activo",
                                color = mutedColor.copy(alpha = 0.8f),
                                fontSize = 12.sp,
                                fontFamily = fontFamily,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.padding(top = 4.dp)
                            )
                        }
                    }

                    Box(
                        modifier = Modifier
                            .width(1.dp)
                            .fillMaxHeight(0.68f)
                            .background(mutedColor.copy(alpha = 0.2f))
                    )

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clickable(onClick = onWeatherClick),
                        verticalArrangement = Arrangement.Center
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(18.dp)
                        ) {
                            WeatherStatusIcon(
                                condition = weather?.condition ?: "",
                                tint = fgColor.copy(alpha = 0.92f),
                                size = 68.dp
                            )
                            Column {
                                Text(
                                    text = if (tempValue != null) "\$tempValue\$tempUnit" else "--°",
                                    color = fgColor,
                                    fontSize = 46.sp,
                                    lineHeight = 48.sp,
                                    fontFamily = fontFamily,
                                    fontWeight = FontWeight.Light,
                                    maxLines = 1
                                )
                                Text(
                                    text = weather?.condition ?: "Toca para configurar clima",
                                    color = fgColor.copy(alpha = 0.9f),
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily,
                                    modifier = Modifier.padding(top = 2.dp)
                                )
                                if (weather != null && weather.city.isNotBlank()) {
                                    Text(
                                        text = weather.city,
                                        color = mutedColor,
                                        fontSize = 13.sp,
                                        fontFamily = fontFamily,
                                        modifier = Modifier.padding(top = 2.dp)
                                    )
                                }
                            }
                        }

                        HorizontalDivider(
                            modifier = Modifier.padding(vertical = 14.dp),
                            color = mutedColor.copy(alpha = 0.18f)
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(20.dp)
                        ) {
                            WeatherMetricCell(
                                label = "Sensación",
                                value = if (feelsLikeValue != null) "\$feelsLikeValue°" else "—",
                                fgColor = fgColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f)
                            )
                            WeatherMetricCell(
                                label = "Humedad",
                                value = weather?.humidityPercent?.let { "\$it%" } ?: "—",
                                fgColor = fgColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f)
                            )
                            WeatherMetricCell(
                                label = "Viento",
                                value = weather?.windKmh?.let { "\$it km/h" } ?: "—",
                                fgColor = fgColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f)
                            )
                        }
                        if (minValue != null && maxValue != null || weather?.pressureHpa != null) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
                                horizontalArrangement = Arrangement.spacedBy(20.dp)
                            ) {
                                if (minValue != null && maxValue != null) {
                                    WeatherMetricCell(
                                        label = "Mín / Máx",
                                        value = "\$minValue° / \$maxValue°",
                                        fgColor = fgColor,
                                        mutedColor = mutedColor,
                                        fontFamily = fontFamily,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                                if (weather?.pressureHpa != null) {
                                    WeatherMetricCell(
                                        label = "Presión",
                                        value = "\${weather.pressureHpa} hPa",
                                        fgColor = fgColor,
                                        mutedColor = mutedColor,
                                        fontFamily = fontFamily,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        } else {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = 24.dp, vertical = 18.dp)
                .nestedScroll(homeNestedScroll)
                .pointerInput(isDrawerOpen, longSwipeOpenThresholdPx) {
                    detectVerticalDragGestures(
                        onDragStart = { homeDragUpPx = 0f },
                        onDragEnd = {
                            if (!isDrawerOpen && homeDragUpPx >= longSwipeOpenThresholdPx) {
                                onDrawerOpenChange(true)
                            }
                            homeDragUpPx = 0f
                        },
                        onDragCancel = { homeDragUpPx = 0f },
                        onVerticalDrag = { _, dragAmount ->
                            if (!isDrawerOpen) {
                                if (dragAmount < 0f) {
                                    homeDragUpPx = (homeDragUpPx + -dragAmount).coerceAtMost(longSwipeOpenThresholdPx * 1.4f)
                                    if (homeDragUpPx >= longSwipeOpenThresholdPx) {
                                        homeDragUpPx = 0f
                                        onDrawerOpenChange(true)
                                    }
                                } else {
                                    homeDragUpPx = (homeDragUpPx - dragAmount).coerceAtLeast(0f)
                                }
                            }
                        }
                    )
                }
        ) {
            if (settings.showWeather && settings.weatherBesideClock) {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (weather != null && weather.city.isNotBlank()) {
                                "\$dateLabel · \${weather.city}"
                            } else {
                                dateLabel
                            },
                            color = mutedColor,
                            fontSize = 13.sp,
                            fontFamily = fontFamily,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f).padding(end = 8.dp)
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (settings.lockScreenEnabled) {
                                Box(
                                    modifier = Modifier
                                        .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                        .clickable(onClick = onLockNow)
                                        .padding(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    Text(text = "Bloquear", color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
                                }
                            }
                            Box(
                                modifier = Modifier
                                    .background(surfaceColor, RoundedCornerShape(10.dp))
                                    .border(1.dp, mutedColor.copy(alpha = 0.3f), RoundedCornerShape(10.dp))
                                    .clickable { onOpenSettings("main") }
                                    .padding(8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                SettingsGearIcon(tint = fgColor, size = 18.dp)
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val effectiveHomeSp = if (clockSp > 56) 56 else clockSp
                        Text(
                            text = timeText,
                            color = fgColor,
                            fontSize = effectiveHomeSp.sp,
                            lineHeight = (effectiveHomeSp + 4).sp,
                            fontFamily = fontFamily,
                            fontWeight = FontWeight.Light,
                            letterSpacing = (-1.5).sp,
                            maxLines = 1,
                            softWrap = false
                        )
                        Row(
                            modifier = Modifier
                                .clickable(onClick = onWeatherClick)
                                .padding(start = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            WeatherStatusIcon(
                                condition = weather?.condition ?: "",
                                tint = fgColor.copy(alpha = 0.92f),
                                size = 64.dp
                            )
                            Column(horizontalAlignment = Alignment.Start) {
                                Text(
                                    text = if (tempValue != null) "\$tempValue\$tempUnit" else "Clima",
                                    color = fgColor,
                                    fontSize = 28.sp,
                                    lineHeight = 30.sp,
                                    fontFamily = fontFamily,
                                    fontWeight = FontWeight.Light,
                                    maxLines = 1,
                                    softWrap = false
                                )
                                Text(
                                    text = weather?.condition ?: "Toca para ver",
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontFamily = fontFamily,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }
                    }
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                        Text(
                            text = timeText,
                            color = fgColor,
                            fontSize = clockSp.sp,
                            lineHeight = (clockSp + 4).sp,
                            fontFamily = fontFamily,
                            fontWeight = FontWeight.Light,
                            letterSpacing = (-1).sp
                        )
                        Text(
                            text = dateLabel,
                            color = mutedColor,
                            fontSize = 14.sp,
                            fontFamily = fontFamily,
                            modifier = Modifier.padding(top = 2.dp)
                        )
                        if (settings.showWeather) {
                            val weatherLabel = if (weather != null && tempValue != null) {
                                "\$tempValue\$tempUnit · \${weather.condition} · \${weather.city}"
                            } else {
                                "Clima · Toca para abrir o configurar"
                            }
                            Row(
                                modifier = Modifier
                                    .clickable(onClick = onWeatherClick)
                                    .padding(top = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                WeatherStatusIcon(
                                    condition = weather?.condition ?: "",
                                    tint = fgColor.copy(alpha = 0.8f),
                                    size = 16.dp
                                )
                                Text(
                                    text = weatherLabel,
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontFamily = fontFamily,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (settings.lockScreenEnabled) {
                            Box(
                                modifier = Modifier
                                    .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                    .clickable(onClick = onLockNow)
                                    .padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Text(text = "Bloquear", color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
                            }
                        }
                        Box(
                            modifier = Modifier
                                .background(surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.3f), RoundedCornerShape(10.dp))
                                .clickable { onOpenSettings("main") }
                                .padding(8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            SettingsGearIcon(
                                tint = fgColor,
                                size = 18.dp
                            )
                        }
                    }
                }
            }

            LazyColumn(
                state = homeListState,
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (query.isNotBlank()) {
                    items(visibleApps, key = { "home_search_\${it.packageName}" }) { app ->
                        AppRow(
                            app = app,
                            subtitle = app.category.labelEs,
                            itemSp = itemSp,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            iconStyle = settings.iconStyle,
                            fontFamily = fontFamily,
                            loadIcon = loadIcon,
                            onClick = { onLaunchApp(app.packageName) }
                        )
                    }
                } else {
                    if (pinnedApps.isNotEmpty() || settings.showRecents) {
                        item(key = "pinned_and_recents") {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(16.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(text = "Fijadas", color = mutedColor, fontSize = 12.sp, fontFamily = fontFamily)
                                        Text(
                                            text = "Editar",
                                            color = fgColor.copy(alpha = 0.8f),
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Medium,
                                            fontFamily = fontFamily,
                                            modifier = Modifier
                                                .clickable { onOpenSettings("pinned") }
                                                .padding(horizontal = 4.dp, vertical = 2.dp)
                                        )
                                    }

                                    if (pinnedApps.isEmpty()) {
                                        Text(
                                            text = "Toca Editar para fijar apps",
                                            color = mutedColor,
                                            fontSize = 13.sp,
                                            fontFamily = fontFamily,
                                            modifier = Modifier.clickable { onOpenSettings("pinned") }.padding(vertical = 8.dp)
                                        )
                                    } else {
                                        pinnedApps.forEach { app ->
                                            AppRow(
                                                app = app,
                                                itemSp = itemSp,
                                                fgColor = fgColor,
                                                surfaceColor = surfaceColor,
                                                mutedColor = mutedColor,
                                                iconStyle = settings.iconStyle,
                                                fontFamily = fontFamily,
                                                loadIcon = loadIcon,
                                                compact = true,
                                                onClick = { onLaunchApp(app.packageName) }
                                            )
                                        }
                                    }
                                }

                                if (settings.showRecents) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = "Recientes",
                                            color = mutedColor,
                                            fontSize = 12.sp,
                                            fontFamily = fontFamily,
                                            modifier = Modifier.padding(bottom = 6.dp)
                                        )
                                        val recentsToShow = recentApps.take(3)
                                        if (recentsToShow.isEmpty()) {
                                            Text(
                                                text = "Tus últimas 3 apps aparecerán aquí",
                                                color = mutedColor.copy(alpha = 0.75f),
                                                fontSize = 12.sp,
                                                fontFamily = fontFamily,
                                                modifier = Modifier.padding(vertical = 8.dp)
                                            )
                                        } else {
                                            recentsToShow.forEach { app ->
                                                AppRow(
                                                    app = app,
                                                    itemSp = itemSp,
                                                    fgColor = fgColor,
                                                    surfaceColor = surfaceColor,
                                                    mutedColor = mutedColor,
                                                    iconStyle = settings.iconStyle,
                                                    fontFamily = fontFamily,
                                                    loadIcon = loadIcon,
                                                    compact = true,
                                                    onClick = { onLaunchApp(app.packageName) }
                                                )
                                            }
                                        }
                                    }
                                }
                            }

                            HorizontalDivider(
                                modifier = Modifier.padding(vertical = 12.dp),
                                color = mutedColor.copy(alpha = 0.18f)
                            )
                        }
                    }

                    if (settings.showNotificationsPanel) {
                        item(key = "notifications_sector") {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = if (notificationPermissionGranted) {
                                            "Notificaciones (\${notifications.size})"
                                        } else {
                                            "Notificaciones"
                                        },
                                        color = mutedColor,
                                        fontSize = 12.sp,
                                        fontFamily = fontFamily
                                    )
                                    if (notificationPermissionGranted && notifications.isNotEmpty()) {
                                        Text(
                                            text = "Limpiar",
                                            color = fgColor.copy(alpha = 0.8f),
                                            fontSize = 12.sp,
                                            fontFamily = fontFamily,
                                            modifier = Modifier
                                                .clickable(onClick = onClearNotifications)
                                                .padding(horizontal = 4.dp, vertical = 2.dp)
                                        )
                                    }
                                }

                                if (!notificationPermissionGranted) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .background(surfaceColor, RoundedCornerShape(12.dp))
                                            .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(12.dp))
                                            .padding(horizontal = 14.dp, vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Column(modifier = Modifier.clickable(onClick = onRequestNotificationAccess)) {
                                            Text(
                                                text = "Activar acceso a notificaciones",
                                                color = fgColor,
                                                fontSize = 14.sp,
                                                fontWeight = FontWeight.Medium,
                                                fontFamily = fontFamily
                                            )
                                            Text(
                                                text = "1) Tocá aquí para habilitar las notificaciones.",
                                                color = mutedColor,
                                                fontSize = 12.sp,
                                                fontFamily = fontFamily,
                                                modifier = Modifier.padding(top = 2.dp)
                                            )
                                        }
                                        Box(
                                            modifier = Modifier
                                                .border(1.dp, mutedColor.copy(alpha = 0.28f), RoundedCornerShape(8.dp))
                                                .clickable(onClick = onOpenRestrictedSettings)
                                                .padding(horizontal = 10.dp, vertical = 6.dp)
                                        ) {
                                            Text(
                                                text = "Si sale bloqueado: Info app → ⋮ → Permitir ajustes restringidos",
                                                color = fgColor.copy(alpha = 0.85f),
                                                fontSize = 11.sp,
                                                fontFamily = fontFamily
                                            )
                                        }
                                    }
                                } else if (notifications.isEmpty()) {
                                    Text(
                                        text = "Sin notificaciones pendientes",
                                        color = mutedColor,
                                        fontSize = 13.sp,
                                        fontFamily = fontFamily,
                                        modifier = Modifier.padding(vertical = 4.dp)
                                    )
                                } else {
                                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        notifications.take(5).forEach { notif ->
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .background(surfaceColor, RoundedCornerShape(10.dp))
                                                    .border(1.dp, mutedColor.copy(alpha = 0.16f), RoundedCornerShape(10.dp))
                                                    .clickable { onOpenNotification(notif) }
                                                    .padding(horizontal = 12.dp, vertical = 8.dp),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Text(
                                                        text = "\${notif.appLabel} · \${notif.title}",
                                                        color = fgColor,
                                                        fontSize = 13.sp,
                                                        fontWeight = FontWeight.Medium,
                                                        fontFamily = fontFamily,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis
                                                    )
                                                    if (notif.text.isNotEmpty()) {
                                                        Text(
                                                            text = notif.text,
                                                            color = mutedColor,
                                                            fontSize = 12.sp,
                                                            fontFamily = fontFamily,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis
                                                        )
                                                    }
                                                }
                                                Text(
                                                    text = "×",
                                                    color = mutedColor,
                                                    fontSize = 16.sp,
                                                    modifier = Modifier
                                                        .clickable { onDismissNotification(notif.key) }
                                                        .padding(start = 10.dp, end = 2.dp)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            val pullProgress = (homeDragUpPx / longSwipeOpenThresholdPx).coerceIn(0f, 1f)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .clickable { onDrawerOpenChange(true) }
                    .padding(top = 6.dp, bottom = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (pullProgress > 0.05f) {
                    Box(
                        modifier = Modifier
                            .width(64.dp)
                            .height(3.dp)
                            .clip(RoundedCornerShape(2.dp))
                            .background(mutedColor.copy(alpha = 0.2f))
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxHeight()
                                .fillMaxWidth(pullProgress)
                                .background(fgColor.copy(alpha = 0.75f))
                        )
                    }
                }
                Text(
                    text = if (pullProgress > 0.15f) {
                        "↑ Sigue deslizando para abrir el cajón"
                    } else {
                        "↑ Desliza largo hacia arriba · Todas las apps"
                    },
                    color = mutedColor.copy(alpha = if (pullProgress > 0.15f) 0.95f else 0.75f),
                    fontSize = 11.sp,
                    fontFamily = fontFamily
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 4.dp)
                    .background(surfaceColor, RoundedCornerShape(14.dp))
                    .border(1.dp, mutedColor.copy(alpha = 0.16f), RoundedCornerShape(14.dp))
                    .padding(horizontal = 16.dp, vertical = 12.dp)
            ) {
                if (query.isEmpty()) {
                    Text(
                        text = "Buscar aplicación...",
                        color = mutedColor,
                        fontSize = itemSp.coerceAtMost(20).sp,
                        fontFamily = fontFamily
                    )
                }
                BasicTextField(
                    value = query,
                    onValueChange = { query = it },
                    singleLine = true,
                    textStyle = TextStyle(color = fgColor, fontSize = itemSp.coerceAtMost(20).sp, fontFamily = fontFamily),
                    cursorBrush = SolidColor(fgColor),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            if (settings.dockCount > 0 && dockApps.isNotEmpty()) {
                val dockIconStyle = if (settings.iconStyle == IconStyleMode.ORIGINAL) {
                    IconStyleMode.ORIGINAL
                } else {
                    IconStyleMode.ADAPTADO
                }
                val visibleDock = dockApps.take(settings.dockCount.coerceIn(0, 5))
                val latestDock by rememberUpdatedState(visibleDock)
                val haptics = LocalHapticFeedback.current
                var dockRowWidthPx by remember { mutableFloatStateOf(0f) }
                var draggingSlotIndex by remember { mutableIntStateOf(-1) }
                var dragOffsetX by remember { mutableFloatStateOf(0f) }
                var didSwapDuringDrag by remember { mutableStateOf(false) }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 12.dp)
                        .onSizeChanged { dockRowWidthPx = it.width.toFloat() }
                        .pointerInput(latestDock.size) {
                            detectDragGesturesAfterLongPress(
                                onDragStart = { startOffset ->
                                    val count = latestDock.size
                                    if (count > 0 && dockRowWidthPx > 0f) {
                                        val slotW = dockRowWidthPx / count
                                        val idx = (startOffset.x / slotW).toInt().coerceIn(0, count - 1)
                                        draggingSlotIndex = idx
                                        dragOffsetX = 0f
                                        didSwapDuringDrag = false
                                        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                    }
                                },
                                onDragEnd = {
                                    if (draggingSlotIndex >= 0 && !didSwapDuringDrag) {
                                        onSwapDockSlot(draggingSlotIndex)
                                    }
                                    draggingSlotIndex = -1
                                    dragOffsetX = 0f
                                    didSwapDuringDrag = false
                                },
                                onDragCancel = {
                                    draggingSlotIndex = -1
                                    dragOffsetX = 0f
                                    didSwapDuringDrag = false
                                },
                                onDrag = { change, dragAmount ->
                                    change.consume()
                                    val count = latestDock.size
                                    if (draggingSlotIndex in 0 until count && dockRowWidthPx > 0f) {
                                        val slotW = dockRowWidthPx / count
                                        dragOffsetX += dragAmount.x
                                        if (dragOffsetX > slotW * 0.48f && draggingSlotIndex < count - 1) {
                                            val next = latestDock.map { it.packageName }.toMutableList()
                                            val tmp = next[draggingSlotIndex]
                                            next[draggingSlotIndex] = next[draggingSlotIndex + 1]
                                            next[draggingSlotIndex + 1] = tmp
                                            onReorderDock(next)
                                            draggingSlotIndex += 1
                                            dragOffsetX -= slotW
                                            didSwapDuringDrag = true
                                        } else if (dragOffsetX < -slotW * 0.48f && draggingSlotIndex > 0) {
                                            val next = latestDock.map { it.packageName }.toMutableList()
                                            val tmp = next[draggingSlotIndex]
                                            next[draggingSlotIndex] = next[draggingSlotIndex - 1]
                                            next[draggingSlotIndex - 1] = tmp
                                            onReorderDock(next)
                                            draggingSlotIndex -= 1
                                            dragOffsetX += slotW
                                            didSwapDuringDrag = true
                                        }
                                        val maxLeft = -draggingSlotIndex * slotW
                                        val maxRight = (count - 1 - draggingSlotIndex) * slotW
                                        dragOffsetX = dragOffsetX.coerceIn(maxLeft, maxRight)
                                    }
                                }
                            )
                        },
                    horizontalArrangement = Arrangement.SpaceEvenly,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    visibleDock.forEachIndexed { slotIndex, app ->
                        val isDragging = draggingSlotIndex == slotIndex
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .zIndex(if (isDragging) 10f else 0f)
                                .graphicsLayer {
                                    if (isDragging) {
                                        translationX = dragOffsetX
                                        scaleX = 1.15f
                                        scaleY = 1.15f
                                    }
                                }
                                .clip(RoundedCornerShape(12.dp))
                                .clickable {
                                    if (draggingSlotIndex == -1) {
                                        onLaunchApp(app.packageName)
                                    }
                                }
                                .padding(horizontal = 6.dp, vertical = 4.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            LauncherAppIcon(
                                packageName = app.packageName,
                                fallbackInitial = app.label.take(1).uppercase(),
                                iconStyle = dockIconStyle,
                                size = 44.dp,
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                loadIcon = loadIcon
                            )
                        }
                    }
                }
            }
        }
        }

        AnimatedVisibility(
            visible = isDrawerOpen,
            enter = slideInVertically(initialOffsetY = { it / 2 }) + fadeIn(),
            exit = slideOutVertically(targetOffsetY = { it / 2 }) + fadeOut()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(bgColor)
                    .systemBarsPadding()
                    .padding(horizontal = 24.dp, vertical = 16.dp)
                    .nestedScroll(drawerNestedScroll)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .pointerInput(swipeCloseThresholdPx) {
                            detectVerticalDragGestures(
                                onDragStart = { drawerDragDownPx = 0f },
                                onDragEnd = {
                                    if (drawerDragDownPx >= swipeCloseThresholdPx) {
                                        onDrawerOpenChange(false)
                                    }
                                    drawerDragDownPx = 0f
                                },
                                onDragCancel = { drawerDragDownPx = 0f },
                                onVerticalDrag = { _, dragAmount ->
                                    if (dragAmount > 0f) {
                                        drawerDragDownPx += dragAmount
                                        if (drawerDragDownPx >= swipeCloseThresholdPx) {
                                            drawerDragDownPx = 0f
                                            onDrawerOpenChange(false)
                                        }
                                    }
                                }
                            )
                        }
                ) {
                    Box(
                        modifier = Modifier
                            .align(Alignment.CenterHorizontally)
                            .padding(bottom = 10.dp)
                            .width(42.dp)
                            .height(4.dp)
                            .clip(RoundedCornerShape(2.dp))
                            .background(mutedColor.copy(alpha = 0.35f))
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "Todas las apps",
                                color = fgColor,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.SemiBold,
                                fontFamily = fontFamily
                            )
                            Text(
                                text = "\${visibleApps.size} aplicaciones",
                                color = mutedColor,
                                fontSize = 12.sp,
                                fontFamily = fontFamily
                            )
                        }

                        Text(
                            text = "Cerrar",
                            color = mutedColor,
                            fontSize = 13.sp,
                            fontFamily = fontFamily,
                            modifier = Modifier
                                .clickable { onDrawerOpenChange(false) }
                                .padding(start = 8.dp, top = 6.dp, bottom = 6.dp)
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        DrawerViewMode.entries.forEach { mode ->
                            DrawerModePill(
                                label = mode.labelEs,
                                selected = drawerMode == mode,
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                onClick = {
                                    editingCardId = null
                                    cardSearchQuery = ""
                                    onUpdateSettings(settings.copy(drawerMode = mode))
                                }
                            )
                        }
                    }
                }

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                if (query.isNotBlank()) {
                    LazyColumn(
                        state = drawerListState,
                        modifier = Modifier.weight(1f).padding(top = 6.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(visibleApps, key = { "drawer_q_\${it.packageName}" }) { app ->
                            AppRow(
                                app = app,
                                subtitle = app.category.labelEs,
                                itemSp = itemSp,
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                iconStyle = settings.iconStyle,
                                fontFamily = fontFamily,
                                loadIcon = loadIcon,
                                onClick = {
                                    onDrawerOpenChange(false)
                                    onLaunchApp(app.packageName)
                                }
                            )
                        }
                    }
                } else if (drawerMode == DrawerViewMode.CARDS) {
                    if (editingCardId != null) {
                        val cardPickerApps = remember(allVisibleApps, cardSearchQuery, cardAppsDraft) {
                            val selectedSet = cardAppsDraft.toSet()
                            allVisibleApps
                                .filter {
                                    cardSearchQuery.isBlank() ||
                                        it.label.contains(cardSearchQuery, ignoreCase = true) ||
                                        it.category.labelEs.contains(cardSearchQuery, ignoreCase = true)
                                }
                                .sortedWith(compareByDescending<InstalledApp> { selectedSet.contains(it.packageName) }.thenBy { it.label.lowercase() })
                        }

                        Column(
                            modifier = Modifier.weight(1f).padding(top = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = if (editingCardId == "new") "Nueva tarjeta" else "Editar tarjeta",
                                    color = fgColor,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    fontFamily = fontFamily
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    DrawerModePill(
                                        label = "Cancelar",
                                        selected = false,
                                        fgColor = fgColor,
                                        surfaceColor = surfaceColor,
                                        mutedColor = mutedColor,
                                        fontFamily = fontFamily,
                                        onClick = {
                                            editingCardId = null
                                            cardSearchQuery = ""
                                        }
                                    )
                                    DrawerModePill(
                                        label = "Guardar",
                                        selected = true,
                                        fgColor = fgColor,
                                        surfaceColor = surfaceColor,
                                        mutedColor = mutedColor,
                                        fontFamily = fontFamily,
                                        onClick = {
                                            val cleanTitle = cardTitleDraft.trim().ifBlank {
                                                "Tarjeta \${settings.customCards.size + 1}"
                                            }
                                            val updatedCards = if (editingCardId == "new") {
                                                settings.customCards + CustomAppCard(
                                                    id = "card_\${System.currentTimeMillis()}",
                                                    title = cleanTitle,
                                                    packageNames = cardAppsDraft
                                                )
                                            } else {
                                                settings.customCards.map { c ->
                                                    if (c.id == editingCardId) {
                                                        c.copy(title = cleanTitle, packageNames = cardAppsDraft)
                                                    } else {
                                                        c
                                                    }
                                                }
                                            }
                                            onUpdateSettings(settings.copy(customCards = updatedCards))
                                            editingCardId = null
                                            cardSearchQuery = ""
                                        }
                                    )
                                }
                            }

                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(surfaceColor, RoundedCornerShape(12.dp))
                                    .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(12.dp))
                                    .padding(horizontal = 14.dp, vertical = 10.dp)
                            ) {
                                if (cardTitleDraft.isEmpty()) {
                                    Text(
                                        text = "Nombre de la tarjeta (ej. Trabajo, Banco)",
                                        color = mutedColor,
                                        fontSize = 14.sp,
                                        fontFamily = fontFamily
                                    )
                                }
                                BasicTextField(
                                    value = cardTitleDraft,
                                    onValueChange = { cardTitleDraft = it },
                                    singleLine = true,
                                    textStyle = TextStyle(color = fgColor, fontSize = 14.sp, fontFamily = fontFamily),
                                    cursorBrush = SolidColor(fgColor),
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }

                            if (editingCardId == "new") {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    listOf("Trabajo", "Finanzas", "Día a día", "Viajes").forEach { preset ->
                                        DrawerModePill(
                                            label = preset,
                                            selected = cardTitleDraft == preset,
                                            fgColor = fgColor,
                                            surfaceColor = surfaceColor,
                                            mutedColor = mutedColor,
                                            fontFamily = fontFamily,
                                            onClick = { cardTitleDraft = preset }
                                        )
                                    }
                                }
                            } else {
                                val currentIndex = settings.customCards.indexOfFirst { it.id == editingCardId }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        if (currentIndex > 0) {
                                            DrawerModePill(
                                                label = "↑ Subir",
                                                selected = false,
                                                fgColor = fgColor,
                                                surfaceColor = surfaceColor,
                                                mutedColor = mutedColor,
                                                fontFamily = fontFamily,
                                                onClick = {
                                                    val list = settings.customCards.toMutableList()
                                                    val item = list.removeAt(currentIndex)
                                                    list.add(currentIndex - 1, item)
                                                    onUpdateSettings(settings.copy(customCards = list))
                                                }
                                            )
                                        }
                                        if (currentIndex >= 0 && currentIndex < settings.customCards.lastIndex) {
                                            DrawerModePill(
                                                label = "↓ Bajar",
                                                selected = false,
                                                fgColor = fgColor,
                                                surfaceColor = surfaceColor,
                                                mutedColor = mutedColor,
                                                fontFamily = fontFamily,
                                                onClick = {
                                                    val list = settings.customCards.toMutableList()
                                                    val item = list.removeAt(currentIndex)
                                                    list.add(currentIndex + 1, item)
                                                    onUpdateSettings(settings.copy(customCards = list))
                                                }
                                            )
                                        }
                                    }
                                    Text(
                                        text = "Eliminar tarjeta",
                                        color = Color(0xFFEF4444),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        fontFamily = fontFamily,
                                        modifier = Modifier
                                            .clickable {
                                                val updated = settings.customCards.filterNot { it.id == editingCardId }
                                                onUpdateSettings(settings.copy(customCards = updated))
                                                editingCardId = null
                                                cardSearchQuery = ""
                                            }
                                            .padding(horizontal = 6.dp, vertical = 4.dp)
                                    )
                                }
                            }

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(surfaceColor, RoundedCornerShape(12.dp))
                                    .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(12.dp))
                                    .padding(horizontal = 14.dp, vertical = 10.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Box(modifier = Modifier.weight(1f)) {
                                    if (cardSearchQuery.isEmpty()) {
                                        Text(
                                            text = "Buscar app para esta tarjeta...",
                                            color = mutedColor,
                                            fontSize = 14.sp,
                                            fontFamily = fontFamily
                                        )
                                    }
                                    BasicTextField(
                                        value = cardSearchQuery,
                                        onValueChange = { cardSearchQuery = it },
                                        singleLine = true,
                                        textStyle = TextStyle(color = fgColor, fontSize = 14.sp, fontFamily = fontFamily),
                                        cursorBrush = SolidColor(fgColor),
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }
                                if (cardSearchQuery.isNotEmpty()) {
                                    Text(
                                        text = "×",
                                        color = mutedColor,
                                        fontSize = 18.sp,
                                        modifier = Modifier
                                            .clickable { cardSearchQuery = "" }
                                            .padding(start = 10.dp)
                                    )
                                }
                            }

                            Text(
                                text = "Apps seleccionadas: \${cardAppsDraft.size}",
                                color = mutedColor,
                                fontSize = 12.sp,
                                fontFamily = fontFamily
                            )

                            LazyColumn(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                items(cardPickerApps, key = { "card_pick_\${it.packageName}" }) { app ->
                                    val isSelected = cardAppsDraft.contains(app.packageName)
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable {
                                                cardAppsDraft = if (isSelected) {
                                                    cardAppsDraft.filterNot { it == app.packageName }
                                                } else {
                                                    cardAppsDraft + app.packageName
                                                }
                                            }
                                            .padding(vertical = 8.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Row(
                                            modifier = Modifier.weight(1f),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            if (settings.iconStyle != IconStyleMode.SOLO_TEXTO) {
                                                LauncherAppIcon(
                                                    packageName = app.packageName,
                                                    fallbackInitial = app.label.take(1).uppercase(),
                                                    iconStyle = settings.iconStyle,
                                                    size = 26.dp,
                                                    fgColor = fgColor,
                                                    surfaceColor = surfaceColor,
                                                    mutedColor = mutedColor,
                                                    loadIcon = loadIcon
                                                )
                                            }
                                            Text(
                                                text = app.label,
                                                color = fgColor,
                                                fontSize = 15.sp,
                                                fontFamily = fontFamily,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        Text(
                                            text = if (isSelected) "Elegida" else "Elegir",
                                            color = if (isSelected) fgColor else mutedColor,
                                            fontSize = 13.sp,
                                            fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal,
                                            fontFamily = fontFamily,
                                            modifier = Modifier.padding(start = 8.dp)
                                        )
                                    }
                                }
                            }
                        }
                    } else {
                        LazyColumn(
                            state = drawerListState,
                            modifier = Modifier.weight(1f).padding(top = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            item(key = "cards_header") {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = if (settings.customCards.isEmpty()) {
                                            "Organizá tus apps por tarjetas"
                                        } else {
                                            "\${settings.customCards.size} \${if (settings.customCards.size == 1) "tarjeta" else "tarjetas"}"
                                        },
                                        color = mutedColor,
                                        fontSize = 12.sp,
                                        fontFamily = fontFamily
                                    )
                                    DrawerModePill(
                                        label = "+ Nueva tarjeta",
                                        selected = false,
                                        fgColor = fgColor,
                                        surfaceColor = surfaceColor,
                                        mutedColor = mutedColor,
                                        fontFamily = fontFamily,
                                        onClick = {
                                            editingCardId = "new"
                                            cardTitleDraft = ""
                                            cardAppsDraft = emptyList()
                                            cardSearchQuery = ""
                                        }
                                    )
                                }
                            }

                            if (settings.customCards.isEmpty()) {
                                item(key = "cards_empty") {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(16.dp))
                                            .background(surfaceColor)
                                            .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(16.dp))
                                            .padding(18.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Text(
                                            text = "Elegí tus apps y armá tus tarjetas",
                                            color = fgColor,
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            fontFamily = fontFamily,
                                            textAlign = TextAlign.Center
                                        )
                                        Text(
                                            text = "Agrupá las apps que usás juntas en tarjetas personalizadas como Trabajo, Banco o Viajes.",
                                            color = mutedColor,
                                            fontSize = 13.sp,
                                            fontFamily = fontFamily,
                                            textAlign = TextAlign.Center
                                        )
                                        DrawerModePill(
                                            label = "+ Crear primera tarjeta",
                                            selected = true,
                                            fgColor = fgColor,
                                            surfaceColor = surfaceColor,
                                            mutedColor = mutedColor,
                                            fontFamily = fontFamily,
                                            onClick = {
                                                editingCardId = "new"
                                                cardTitleDraft = ""
                                                cardAppsDraft = emptyList()
                                                cardSearchQuery = ""
                                            }
                                        )
                                    }
                                }
                            } else {
                                items(settings.customCards, key = { "card_\${it.id}" }) { card ->
                                    val cardApps = card.packageNames.mapNotNull { appsByPkg[it] }
                                    val cols = if (settings.iconStyle == IconStyleMode.SOLO_TEXTO) 2 else 3
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(16.dp))
                                            .background(surfaceColor)
                                            .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(16.dp))
                                            .padding(14.dp),
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(
                                                    text = card.title,
                                                    color = fgColor,
                                                    fontSize = 15.sp,
                                                    fontWeight = FontWeight.SemiBold,
                                                    fontFamily = fontFamily,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis
                                                )
                                                Text(
                                                    text = "\${cardApps.size} \${if (cardApps.size == 1) "app" else "apps"}",
                                                    color = mutedColor,
                                                    fontSize = 11.sp,
                                                    fontFamily = fontFamily
                                                )
                                            }
                                            Text(
                                                text = "Editar",
                                                color = mutedColor,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.Medium,
                                                fontFamily = fontFamily,
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(8.dp))
                                                    .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(8.dp))
                                                    .clickable {
                                                        editingCardId = card.id
                                                        cardTitleDraft = card.title
                                                        cardAppsDraft = card.packageNames
                                                        cardSearchQuery = ""
                                                    }
                                                    .padding(horizontal = 10.dp, vertical = 5.dp)
                                            )
                                        }

                                        if (cardApps.isEmpty()) {
                                            Box(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clip(RoundedCornerShape(12.dp))
                                                    .border(1.dp, mutedColor.copy(alpha = 0.2f), RoundedCornerShape(12.dp))
                                                    .clickable {
                                                        editingCardId = card.id
                                                        cardTitleDraft = card.title
                                                        cardAppsDraft = card.packageNames
                                                        cardSearchQuery = ""
                                                    }
                                                    .padding(vertical = 14.dp),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Text(
                                                    text = "Tocá Editar para elegir apps",
                                                    color = mutedColor,
                                                    fontSize = 12.sp,
                                                    fontFamily = fontFamily
                                                )
                                            }
                                        } else {
                                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                                cardApps.chunked(cols).forEach { rowApps ->
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                                    ) {
                                                        rowApps.forEach { app ->
                                                            Column(
                                                                modifier = Modifier
                                                                    .weight(1f)
                                                                    .clip(RoundedCornerShape(12.dp))
                                                                    .background(bgColor.copy(alpha = 0.45f))
                                                                    .border(1.dp, mutedColor.copy(alpha = 0.16f), RoundedCornerShape(12.dp))
                                                                    .clickable {
                                                                        onDrawerOpenChange(false)
                                                                        onLaunchApp(app.packageName)
                                                                    }
                                                                    .padding(horizontal = 6.dp, vertical = 10.dp),
                                                                horizontalAlignment = Alignment.CenterHorizontally,
                                                                verticalArrangement = Arrangement.spacedBy(6.dp)
                                                            ) {
                                                                if (settings.iconStyle != IconStyleMode.SOLO_TEXTO) {
                                                                    LauncherAppIcon(
                                                                        packageName = app.packageName,
                                                                        fallbackInitial = app.label.take(1).uppercase(),
                                                                        iconStyle = settings.iconStyle,
                                                                        size = 32.dp,
                                                                        fgColor = fgColor,
                                                                        surfaceColor = surfaceColor,
                                                                        mutedColor = mutedColor,
                                                                        loadIcon = loadIcon
                                                                    )
                                                                }
                                                                Text(
                                                                    text = app.label,
                                                                    color = fgColor,
                                                                    fontSize = (itemSp - 3).coerceIn(11, 16).sp,
                                                                    fontWeight = FontWeight.Medium,
                                                                    fontFamily = fontFamily,
                                                                    maxLines = 1,
                                                                    overflow = TextOverflow.Ellipsis,
                                                                    textAlign = TextAlign.Center
                                                                )
                                                            }
                                                        }
                                                        repeat(cols - rowApps.size) {
                                                            Spacer(modifier = Modifier.weight(1f))
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                } else {
                    LazyColumn(
                        state = drawerListState,
                        modifier = Modifier.weight(1f).padding(top = 6.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (drawerMode == DrawerViewMode.ALPHABETICAL) {
                            items(visibleApps, key = { "drawer_\${it.packageName}" }) { app ->
                                AppRow(
                                    app = app,
                                    subtitle = app.category.labelEs,
                                    itemSp = itemSp,
                                    fgColor = fgColor,
                                    surfaceColor = surfaceColor,
                                    mutedColor = mutedColor,
                                    iconStyle = settings.iconStyle,
                                    fontFamily = fontFamily,
                                    loadIcon = loadIcon,
                                    onClick = {
                                        onDrawerOpenChange(false)
                                        onLaunchApp(app.packageName)
                                    }
                                )
                            }
                        } else {
                            groupedByCategory.forEach { (category, categoryApps) ->
                                val isExpanded = expandedCategory == category
                                item(key = "drawer_cat_\${category.name}") {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable { expandedCategory = if (isExpanded) null else category }
                                            .padding(vertical = 8.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = category.labelEs,
                                            color = fgColor,
                                            fontSize = categorySp.sp,
                                            fontFamily = fontFamily,
                                            fontWeight = if (isExpanded) FontWeight.SemiBold else FontWeight.Normal
                                        )
                                        Text(
                                            text = "\${categoryApps.size}",
                                            color = mutedColor,
                                            fontSize = 14.sp,
                                            fontFamily = fontFamily
                                        )
                                    }
                                    AnimatedVisibility(visible = isExpanded) {
                                        Column(modifier = Modifier.padding(start = 12.dp, bottom = 8.dp)) {
                                            categoryApps.forEach { app ->
                                                AppRow(
                                                    app = app,
                                                    itemSp = itemSp,
                                                    fgColor = fgColor.copy(alpha = 0.92f),
                                                    surfaceColor = surfaceColor,
                                                    mutedColor = mutedColor,
                                                    iconStyle = settings.iconStyle,
                                                    fontFamily = fontFamily,
                                                    loadIcon = loadIcon,
                                                    onClick = {
                                                        onDrawerOpenChange(false)
                                                        onLaunchApp(app.packageName)
                                                    }
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (!(drawerMode == DrawerViewMode.CARDS && editingCardId != null && query.isBlank())) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 10.dp)
                            .background(surfaceColor, RoundedCornerShape(14.dp))
                            .border(1.dp, mutedColor.copy(alpha = 0.16f), RoundedCornerShape(14.dp))
                            .padding(horizontal = 16.dp, vertical = 13.dp)
                    ) {
                        if (query.isEmpty()) {
                            Text(
                                text = "Buscar en todas las apps...",
                                color = mutedColor,
                                fontSize = itemSp.coerceAtMost(20).sp,
                                fontFamily = fontFamily
                            )
                        }
                        BasicTextField(
                            value = query,
                            onValueChange = { query = it },
                            singleLine = true,
                            textStyle = TextStyle(color = fgColor, fontSize = itemSp.coerceAtMost(20).sp, fontFamily = fontFamily),
                            cursorBrush = SolidColor(fgColor),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        }

        if (settings.theme == LauncherThemeMode.EREADER) {
            Box(modifier = Modifier.fillMaxSize().background(warmthTint))
        }
    }
}

@Composable
private fun DrawerModePill(
    label: String,
    selected: Boolean,
    fgColor: Color,
    surfaceColor: Color,
    mutedColor: Color,
    fontFamily: FontFamily,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(if (selected) fgColor else surfaceColor)
            .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(8.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 5.dp)
    ) {
        Text(
            text = label,
            color = if (selected) surfaceColor else fgColor,
            fontSize = 12.sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
            fontFamily = fontFamily
        )
    }
}

@Composable
private fun SettingsGearIcon(
    tint: Color,
    size: Dp = 18.dp
) {
    Canvas(modifier = Modifier.size(size)) {
        val cx = this.size.width / 2f
        val cy = this.size.height / 2f
        val stroke = (this.size.width * 0.11f).coerceAtLeast(1.6f)
        val innerR = this.size.width * 0.16f
        val ringR = this.size.width * 0.31f
        val toothInner = this.size.width * 0.35f
        val toothOuter = this.size.width * 0.46f

        drawCircle(
            color = tint,
            radius = innerR,
            center = Offset(cx, cy),
            style = Stroke(width = stroke)
        )
        drawCircle(
            color = tint,
            radius = ringR,
            center = Offset(cx, cy),
            style = Stroke(width = stroke)
        )
        for (i in 0 until 8) {
            val angle = Math.toRadians((i * 45).toDouble())
            drawLine(
                color = tint,
                start = Offset(cx + (toothInner * cos(angle)).toFloat(), cy + (toothInner * sin(angle)).toFloat()),
                end = Offset(cx + (toothOuter * cos(angle)).toFloat(), cy + (toothOuter * sin(angle)).toFloat()),
                strokeWidth = stroke,
                cap = StrokeCap.Round
            )
        }
    }
}

@Composable
private fun WeatherMetricCell(
    label: String,
    value: String,
    fgColor: Color,
    mutedColor: Color,
    fontFamily: FontFamily,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier) {
        Text(
            text = label,
            color = mutedColor,
            fontSize = 11.sp,
            fontFamily = fontFamily,
            maxLines = 1
        )
        Text(
            text = value,
            color = fgColor,
            fontSize = 15.sp,
            fontWeight = FontWeight.Medium,
            fontFamily = fontFamily,
            maxLines = 1,
            modifier = Modifier.padding(top = 2.dp)
        )
    }
}

@Composable
fun WeatherStatusIcon(
    condition: String,
    tint: Color,
    size: Dp = 16.dp
) {
    val c = condition.lowercase(Locale.getDefault())
    Canvas(modifier = Modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val stroke = (w * 0.068f).coerceIn(1.8f, 5.5f)
        val strokeStyle = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round)

        fun drawCleanCloud(offsetX: Float = 0f, offsetY: Float = 0f, scale: Float = 1f) {
            val sx = w * scale
            val sy = h * scale
            fun px(x: Float) = offsetX + sx * x
            fun py(y: Float) = offsetY + sy * y

            val cloudPath = Path().apply {
                moveTo(px(0.27f), py(0.74f))
                lineTo(px(0.75f), py(0.74f))
                cubicTo(px(0.87f), py(0.74f), px(0.91f), py(0.62f), px(0.86f), py(0.53f))
                cubicTo(px(0.82f), py(0.45f), px(0.73f), py(0.43f), px(0.67f), py(0.45f))
                cubicTo(px(0.65f), py(0.28f), px(0.50f), py(0.21f), px(0.37f), py(0.28f))
                cubicTo(px(0.29f), py(0.32f), px(0.26f), py(0.40f), px(0.26f), py(0.47f))
                cubicTo(px(0.16f), py(0.48f), px(0.12f), py(0.58f), px(0.15f), py(0.67f))
                cubicTo(px(0.17f), py(0.72f), px(0.22f), py(0.74f), px(0.27f), py(0.74f))
                close()
            }
            drawPath(path = cloudPath, color = tint, style = strokeStyle)
        }

        when {
            c.contains("tormenta") -> {
                drawCleanCloud(offsetX = w * 0.04f, offsetY = -h * 0.06f, scale = 0.88f)
                val bolt = Path().apply {
                    moveTo(w * 0.52f, h * 0.58f)
                    lineTo(w * 0.40f, h * 0.76f)
                    lineTo(w * 0.56f, h * 0.76f)
                    lineTo(w * 0.44f, h * 0.94f)
                }
                drawPath(path = bolt, color = tint, style = strokeStyle)
            }
            c.contains("lluvia") || c.contains("llovizna") -> {
                drawCleanCloud(offsetX = w * 0.04f, offsetY = -h * 0.08f, scale = 0.88f)
                drawLine(tint, Offset(w * 0.34f, h * 0.68f), Offset(w * 0.28f, h * 0.88f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.52f, h * 0.68f), Offset(w * 0.46f, h * 0.88f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.70f, h * 0.68f), Offset(w * 0.64f, h * 0.88f), stroke, StrokeCap.Round)
            }
            c.contains("nieve") -> {
                val cx = w / 2f
                val cy = h / 2f
                val r = w * 0.34f
                drawLine(tint, Offset(cx - r, cy), Offset(cx + r, cy), stroke, StrokeCap.Round)
                drawLine(tint, Offset(cx, cy - r), Offset(cx, cy + r), stroke, StrokeCap.Round)
                drawLine(tint, Offset(cx - r * 0.7f, cy - r * 0.7f), Offset(cx + r * 0.7f, cy + r * 0.7f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(cx - r * 0.7f, cy + r * 0.7f), Offset(cx + r * 0.7f, cy - r * 0.7f), stroke, StrokeCap.Round)
            }
            c.contains("niebla") -> {
                drawLine(tint, Offset(w * 0.16f, h * 0.32f), Offset(w * 0.84f, h * 0.32f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.24f, h * 0.52f), Offset(w * 0.76f, h * 0.52f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.16f, h * 0.72f), Offset(w * 0.84f, h * 0.72f), stroke, StrokeCap.Round)
            }
            c.contains("algo nublado") || c.contains("parcial") -> {
                val sunCx = w * 0.69f
                val sunCy = h * 0.30f
                val sunR = w * 0.14f
                drawCircle(
                    color = tint,
                    radius = sunR,
                    center = Offset(sunCx, sunCy),
                    style = strokeStyle
                )
                for (deg in listOf(-90.0, -45.0, 0.0, 45.0, 225.0)) {
                    val rad = Math.toRadians(deg)
                    val r1 = w * 0.21f
                    val r2 = w * 0.27f
                    drawLine(
                        color = tint,
                        start = Offset(sunCx + (r1 * cos(rad)).toFloat(), sunCy + (r1 * sin(rad)).toFloat()),
                        end = Offset(sunCx + (r2 * cos(rad)).toFloat(), sunCy + (r2 * sin(rad)).toFloat()),
                        strokeWidth = stroke,
                        cap = StrokeCap.Round
                    )
                }
                drawCleanCloud(offsetX = w * 0.02f, offsetY = h * 0.16f, scale = 0.84f)
            }
            c.contains("nublado") -> {
                drawCleanCloud(offsetX = w * 0.02f, offsetY = h * 0.05f, scale = 0.96f)
            }
            else -> {
                val cx = w / 2f
                val cy = h / 2f
                drawCircle(
                    color = tint,
                    radius = w * 0.20f,
                    center = Offset(cx, cy),
                    style = strokeStyle
                )
                for (i in 0 until 8) {
                    val angle = Math.toRadians((i * 45).toDouble())
                    val r1 = w * 0.30f
                    val r2 = w * 0.41f
                    drawLine(
                        color = tint,
                        start = Offset(cx + (r1 * cos(angle)).toFloat(), cy + (r1 * sin(angle)).toFloat()),
                        end = Offset(cx + (r2 * cos(angle)).toFloat(), cy + (r2 * sin(angle)).toFloat()),
                        strokeWidth = stroke,
                        cap = StrokeCap.Round
                    )
                }
            }
        }
    }
}

@Composable
private fun AppRow(
    app: InstalledApp,
    subtitle: String? = null,
    itemSp: Int,
    fgColor: Color,
    surfaceColor: Color,
    mutedColor: Color,
    iconStyle: IconStyleMode,
    fontFamily: FontFamily,
    loadIcon: (String) -> ImageBitmap?,
    compact: Boolean = false,
    onClick: () -> Unit
) {
    val adjustedSp = if (compact) (itemSp - 2).coerceAtLeast(12) else itemSp
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = if (compact) 7.dp else 9.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            modifier = Modifier.weight(1f),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (iconStyle != IconStyleMode.SOLO_TEXTO) {
                LauncherAppIcon(
                    packageName = app.packageName,
                    fallbackInitial = app.label.take(1).uppercase(),
                    iconStyle = iconStyle,
                    size = if (compact) 24.dp else 28.dp,
                    fgColor = fgColor,
                    surfaceColor = surfaceColor,
                    mutedColor = mutedColor,
                    loadIcon = loadIcon
                )
            }
            Text(
                text = app.label,
                color = fgColor,
                fontSize = adjustedSp.sp,
                fontFamily = fontFamily,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        if (subtitle != null) {
            Text(
                text = subtitle,
                color = mutedColor,
                fontSize = 12.sp,
                fontFamily = fontFamily,
                modifier = Modifier.padding(start = 8.dp)
            )
        }
    }
}

@Composable
fun LauncherAppIcon(
    packageName: String,
    fallbackInitial: String,
    iconStyle: IconStyleMode,
    size: Dp,
    fgColor: Color,
    surfaceColor: Color,
    mutedColor: Color,
    loadIcon: (String) -> ImageBitmap?
) {
    val bitmap = remember(packageName) {
        runCatching { loadIcon(packageName) }.getOrNull()?.takeIf { it.width > 0 && it.height > 0 }
    }
    val monoFilter = remember {
        ColorFilter.colorMatrix(ColorMatrix().apply { setToSaturation(0f) })
    }
    val shape = RoundedCornerShape(if (size >= 40.dp) 13.dp else 8.dp)

    if (iconStyle == IconStyleMode.ADAPTADO) {
        Box(
            modifier = Modifier
                .size(size)
                .clip(shape)
                .background(surfaceColor)
                .border(1.dp, mutedColor.copy(alpha = 0.25f), shape)
                .padding(if (size >= 40.dp) 8.dp else 4.dp),
            contentAlignment = Alignment.Center
        ) {
            if (bitmap != null) {
                Image(
                    bitmap = bitmap,
                    contentDescription = null,
                    colorFilter = monoFilter,
                    alpha = 0.9f,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                Text(text = fallbackInitial, color = fgColor, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    } else {
        Box(
            modifier = Modifier.size(size).clip(shape),
            contentAlignment = Alignment.Center
        ) {
            if (bitmap != null) {
                Image(bitmap = bitmap, contentDescription = null, modifier = Modifier.fillMaxSize())
            } else {
                Text(text = fallbackInitial, color = fgColor, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
`;

  const lockScreenKt = `package ${pkgId}.ui

import android.content.res.Configuration
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ${pkgId}.model.AppNotificationItem
import ${pkgId}.model.ClockScaleMode
import ${pkgId}.model.LauncherThemeMode
import ${pkgId}.model.LockClockStyleMode
import ${pkgId}.model.WeatherInfo
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt
import kotlinx.coroutines.delay

@Composable
fun LockScreen(
    theme: LauncherThemeMode,
    clockScale: ClockScaleMode,
    lockClockStyle: LockClockStyleMode = ${kotlinLockClockEnum},
    weather: WeatherInfo?,
    showWeather: Boolean,
    weatherFahrenheit: Boolean,
    notifications: List<AppNotificationItem>,
    notificationPermissionGranted: Boolean,
    fingerprintEnabled: Boolean,
    fingerprintHint: String?,
    clockTickMillis: Long = 0L,
    onOpenNotification: (AppNotificationItem) -> Unit,
    onDismissNotification: (String) -> Unit = {},
    onClearNotifications: () -> Unit = {},
    onReplyNotification: (AppNotificationItem, String) -> Boolean = { _, _ -> false },
    onRequestNotificationAccess: () -> Unit,
    onFingerprintUnlock: () -> Unit,
    onUnlock: () -> Unit,
    onQuickDialer: () -> Unit,
    onQuickCamera: () -> Unit
) {
    val (bgColor, surfaceColor, fgColor, mutedColor) = when (theme) {
        LauncherThemeMode.CLARO -> listOf(Color(0xFFF7F7F3), Color(0xFFFFFFFF), Color(0xFF18181B), Color(0xFF71717A))
        LauncherThemeMode.PIZARRA -> listOf(Color(0xFF111317), Color(0xFF1B1E24), Color(0xFFF4F4F5), Color(0xFF94A3B8))
        LauncherThemeMode.EREADER -> listOf(Color(0xFFF0EEE6), Color(0xFFEAE6D9), Color(0xFF1D1C18), Color(0xFF5C584C))
        LauncherThemeMode.AMOLED -> listOf(Color(0xFF000000), Color(0xFF0E0E10), Color(0xFFF4F4F5), Color(0xFF71717A))
    }
    val isEReader = theme == LauncherThemeMode.EREADER
    val fontFamily = if (isEReader) FontFamily.Serif else FontFamily.SansSerif
    val isCompact = lockClockStyle == LockClockStyleMode.COMPACTO
    val isIphone = lockClockStyle == LockClockStyleMode.IPHONE
    val isMinimal = lockClockStyle == LockClockStyleMode.MINIMAL
    val isEditorial = lockClockStyle == LockClockStyleMode.EDITORIAL
    val clockFont = if (isEditorial || isEReader) FontFamily.Serif else FontFamily.SansSerif
    val warmthTint = Color(0xFFD99B3A).copy(alpha = if (isEReader) ${warmthAlpha}f else 0f)

    val timeFormat = remember { SimpleDateFormat("${config.clock24h ? 'HH:mm' : 'hh:mm a'}", Locale.getDefault()) }
    val dateFormat = remember { SimpleDateFormat("EEEE, d MMMM", Locale("es")) }
    var currentTimeMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(clockTickMillis) {
        currentTimeMillis = System.currentTimeMillis()
    }
    LaunchedEffect(Unit) {
        while (true) {
            val nowMs = System.currentTimeMillis()
            currentTimeMillis = nowMs
            val msToNextMinute = 60_000L - (nowMs % 60_000L) + 50L
            delay(msToNextMinute.coerceIn(500L, 60_100L))
        }
    }
    val now = Date(currentTimeMillis)
    var showAllNotifications by remember { mutableStateOf(false) }
    var expandedNotifKey by remember { mutableStateOf<String?>(null) }
    var replyingNotifKey by remember { mutableStateOf<String?>(null) }
    var replyDraft by remember { mutableStateOf("") }
    var replyStatusFeedback by remember { mutableStateOf<Pair<String, String>?>(null) }
    var swipeUpAccumulator by remember { mutableFloatStateOf(0f) }
    val swipeThresholdPx = with(LocalDensity.current) { 72.dp.toPx() }
    val timeText = runCatching { timeFormat.format(now) }.getOrDefault("--:--")
    val dateText = runCatching { dateFormat.format(now).replaceFirstChar { it.uppercase() } }.getOrDefault("")
    val coreTime = timeText.substringBefore(" ")
    val amPmPart = timeText.substringAfter(" ", "").trim()
    val hourPart = coreTime.substringBefore(":", coreTime)
    val minutePart = coreTime.substringAfter(":", "")
    val tempValue = weather?.let {
        if (weatherFahrenheit) (it.tempCelsius * 9.0 / 5.0 + 32.0).roundToInt() else it.tempCelsius
    }
    val tempUnit = if (weatherFahrenheit) "°F" else "°C"
    val isLandscape = LocalConfiguration.current.orientation == Configuration.ORIENTATION_LANDSCAPE

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(bgColor)
            .pointerInput(fingerprintEnabled) {
                detectVerticalDragGestures(
                    onDragStart = { swipeUpAccumulator = 0f },
                    onDragEnd = { swipeUpAccumulator = 0f },
                    onDragCancel = { swipeUpAccumulator = 0f },
                    onVerticalDrag = { _, dragAmount ->
                        if (dragAmount < 0f) {
                            swipeUpAccumulator += -dragAmount
                            if (swipeUpAccumulator >= swipeThresholdPx) {
                                swipeUpAccumulator = 0f
                                if (fingerprintEnabled) onFingerprintUnlock() else onUnlock()
                            }
                        }
                    }
                )
            }
    ) {
        val clockHeaderBlock: @Composable (Modifier) -> Unit = { headerModifier ->
            Column(
                modifier = headerModifier,
                horizontalAlignment = if (isCompact) Alignment.Start else Alignment.CenterHorizontally
            ) {
                when {
                    isIphone -> {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = dateText,
                                color = mutedColor,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Medium,
                                fontFamily = fontFamily
                            )
                            if (showWeather && weather != null && tempValue != null) {
                                Text(
                                    text = "·",
                                    color = mutedColor,
                                    fontSize = 15.sp,
                                    fontFamily = fontFamily
                                )
                                WeatherStatusIcon(
                                    condition = weather.condition,
                                    tint = fgColor.copy(alpha = 0.82f),
                                    size = 16.dp
                                )
                                Text(
                                    text = "\$tempValue°",
                                    color = mutedColor,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        BoxWithConstraints(
                            modifier = Modifier.fillMaxWidth(),
                            contentAlignment = Alignment.Center
                        ) {
                            val condenseX = if (isLandscape) 0.74f else 0.68f
                            val stretchY = if (isLandscape) 1.32f else 1.58f
                            val charFactor = if (timeText.length > 5) 3.1f else 2.02f
                            val maxFitSp = ((maxWidth.value * 0.94f) / charFactor).roundToInt().coerceAtLeast(52)
                            val desiredSp = if (isLandscape) {
                                (clockScale.iphoneLockSp * 0.68f).roundToInt()
                            } else {
                                clockScale.iphoneLockSp
                            }
                            val effectiveIphoneSp = minOf(desiredSp, maxFitSp).coerceIn(52, 188)
                            val boxHeightDp = (effectiveIphoneSp * 0.84f * stretchY).dp

                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(boxHeightDp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = timeText,
                                    color = fgColor.copy(alpha = 0.90f),
                                    fontSize = effectiveIphoneSp.sp,
                                    lineHeight = effectiveIphoneSp.sp,
                                    fontFamily = clockFont,
                                    fontWeight = FontWeight.Light,
                                    letterSpacing = (-3.5).sp,
                                    maxLines = 1,
                                    softWrap = false,
                                    modifier = Modifier
                                        .wrapContentWidth(unbounded = true)
                                        .graphicsLayer(
                                            scaleX = condenseX,
                                            scaleY = stretchY
                                        )
                                )
                            }
                        }
                    }

                    isMinimal -> {
                        val stackSp = if (isLandscape) {
                            (clockScale.lockSp * 0.9f).roundToInt().coerceIn(48, 68)
                        } else {
                            (clockScale.lockSp + 26).coerceIn(66, 108)
                        }
                        val stackLineHeight = (stackSp * 0.88f).roundToInt()
                        Text(
                            text = dateText.uppercase(),
                            color = mutedColor,
                            fontSize = 11.sp,
                            letterSpacing = 1.8.sp,
                            fontWeight = FontWeight.Medium,
                            fontFamily = FontFamily.SansSerif
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = hourPart,
                            color = fgColor,
                            fontSize = stackSp.sp,
                            lineHeight = stackLineHeight.sp,
                            fontFamily = FontFamily.SansSerif,
                            fontWeight = FontWeight.ExtraLight,
                            letterSpacing = (-2).sp,
                            maxLines = 1,
                            softWrap = false
                        )
                        if (minutePart.isNotEmpty()) {
                            Text(
                                text = minutePart,
                                color = fgColor.copy(alpha = 0.72f),
                                fontSize = stackSp.sp,
                                lineHeight = stackLineHeight.sp,
                                fontFamily = FontFamily.SansSerif,
                                fontWeight = FontWeight.ExtraLight,
                                letterSpacing = (-2).sp,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                        if (amPmPart.isNotEmpty()) {
                            Text(
                                text = amPmPart.uppercase(),
                                color = mutedColor,
                                fontSize = 11.sp,
                                letterSpacing = 1.5.sp,
                                fontFamily = FontFamily.SansSerif
                            )
                        }
                        if (showWeather && weather != null && tempValue != null) {
                            Spacer(modifier = Modifier.height(8.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                WeatherStatusIcon(
                                    condition = weather.condition,
                                    tint = mutedColor,
                                    size = 15.dp
                                )
                                Text(
                                    text = "\$tempValue\$tempUnit · \${weather.condition}",
                                    color = mutedColor,
                                    fontSize = 12.sp,
                                    fontFamily = FontFamily.SansSerif
                                )
                            }
                        }
                    }

                    isEditorial -> {
                        val editorialSp = if (isLandscape) {
                            clockScale.lockSp.coerceAtMost(68)
                        } else {
                            (clockScale.lockSp + 12).coerceIn(58, 102)
                        }
                        Text(
                            text = dateText.uppercase(),
                            color = mutedColor,
                            fontSize = 11.sp,
                            letterSpacing = 2.0.sp,
                            fontWeight = FontWeight.Medium,
                            fontFamily = FontFamily.Serif
                        )
                        HorizontalDivider(
                            modifier = Modifier
                                .width(52.dp)
                                .padding(vertical = 8.dp),
                            color = mutedColor.copy(alpha = 0.4f)
                        )
                        Text(
                            text = timeText,
                            color = fgColor,
                            fontSize = editorialSp.sp,
                            lineHeight = (editorialSp + 4).sp,
                            fontFamily = FontFamily.Serif,
                            fontStyle = FontStyle.Italic,
                            fontWeight = FontWeight.Normal,
                            letterSpacing = (-1).sp,
                            maxLines = 1,
                            softWrap = false
                        )
                        if (showWeather && weather != null && tempValue != null) {
                            Spacer(modifier = Modifier.height(6.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                WeatherStatusIcon(
                                    condition = weather.condition,
                                    tint = fgColor.copy(alpha = 0.85f),
                                    size = 16.dp
                                )
                                Text(
                                    text = "\$tempValue\$tempUnit — \${weather.condition} · \${weather.city}",
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontStyle = FontStyle.Italic,
                                    fontFamily = FontFamily.Serif
                                )
                            }
                        }
                    }

                    else -> {
                        val compactSp = (clockScale.lockSp - 18).coerceIn(30, 50)
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = timeText,
                                    color = fgColor,
                                    fontSize = compactSp.sp,
                                    lineHeight = (compactSp + 2).sp,
                                    fontFamily = fontFamily,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = (-1).sp,
                                    maxLines = 1,
                                    softWrap = false
                                )
                                Text(
                                    text = dateText,
                                    color = mutedColor,
                                    fontSize = 12.sp,
                                    fontFamily = fontFamily,
                                    modifier = Modifier.padding(top = 2.dp)
                                )
                            }
                            if (showWeather && weather != null && tempValue != null) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    WeatherStatusIcon(
                                        condition = weather.condition,
                                        tint = fgColor.copy(alpha = 0.88f),
                                        size = 24.dp
                                    )
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = "\$tempValue\$tempUnit",
                                            color = fgColor,
                                            fontSize = 18.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            fontFamily = fontFamily
                                        )
                                        Text(
                                            text = weather.condition,
                                            color = mutedColor,
                                            fontSize = 11.sp,
                                            fontFamily = fontFamily,
                                            maxLines = 1
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                ${
                  safeLockMessage.trim().length > 0
                    ? `Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "${safeLockMessage}",
                    color = mutedColor,
                    fontSize = 12.sp,
                    fontStyle = if (isEditorial) FontStyle.Italic else FontStyle.Normal,
                    fontFamily = if (isEditorial) FontFamily.Serif else fontFamily,
                    textAlign = if (isCompact) TextAlign.Start else TextAlign.Center
                )`
                    : ''
                }
            }
        }

        val notificationsBlock: @Composable (Modifier) -> Unit = { notifModifier ->
            ${
              config.lockShowNotifications
                ? `Box(
                modifier = notifModifier,
                contentAlignment = Alignment.Center
            ) {
                if (!notificationPermissionGranted) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .background(surfaceColor)
                            .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(18.dp))
                            .clickable(onClick = onRequestNotificationAccess)
                            .padding(horizontal = 18.dp, vertical = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = "Notificaciones en bloqueo",
                            color = fgColor,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold,
                            fontFamily = fontFamily
                        )
                        Text(
                            text = "Tocá para activar el acceso a notificaciones",
                            color = mutedColor,
                            fontSize = 13.sp,
                            fontFamily = fontFamily
                        )
                    }
                } else if (notifications.isEmpty()) {
                    Text(
                        text = "Sin notificaciones pendientes",
                        color = mutedColor,
                        fontSize = 13.sp,
                        fontFamily = fontFamily,
                        textAlign = TextAlign.Center
                    )
                } else {
                    val visibleList = if (showAllNotifications) notifications else notifications.take(2)
                    val remaining = (notifications.size - visibleList.size).coerceAtLeast(0)
                    val isFeatured = notifications.size == 1

                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Notificaciones · \${notifications.size}",
                                color = mutedColor,
                                fontSize = 12.sp,
                                fontFamily = fontFamily
                            )
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                if (notifications.size > 2) {
                                    Text(
                                        text = if (showAllNotifications) "Ver menos" else "Ver todas",
                                        color = fgColor.copy(alpha = 0.85f),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        fontFamily = fontFamily,
                                        modifier = Modifier
                                            .clickable { showAllNotifications = !showAllNotifications }
                                            .padding(horizontal = 4.dp, vertical = 2.dp)
                                    )
                                }
                                Text(
                                    text = "Limpiar",
                                    color = mutedColor,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily,
                                    modifier = Modifier
                                        .clickable {
                                            expandedNotifKey = null
                                            replyingNotifKey = null
                                            onClearNotifications()
                                        }
                                        .padding(horizontal = 4.dp, vertical = 2.dp)
                                )
                            }
                        }

                        visibleList.forEach { notif ->
                            val timeLabel = remember(notif.postTime) {
                                runCatching { timeFormat.format(Date(notif.postTime)) }.getOrDefault("")
                            }
                            val isExpanded = expandedNotifKey == notif.key
                            val isReplying = replyingNotifKey == notif.key
                            val canReply = notif.replyIntent != null && notif.replyRemoteInput != null
                            val bodyText = notif.bigText.ifBlank { notif.text }
                            val sentMsg = if (replyStatusFeedback?.first == notif.key) replyStatusFeedback?.second else null

                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(surfaceColor)
                                    .border(1.dp, mutedColor.copy(alpha = if (isExpanded) 0.38f else 0.2f), RoundedCornerShape(18.dp))
                                    .clickable {
                                        if (isExpanded) {
                                            expandedNotifKey = null
                                            if (isReplying) {
                                                replyingNotifKey = null
                                                replyDraft = ""
                                            }
                                        } else {
                                            expandedNotifKey = notif.key
                                        }
                                    }
                                    .padding(horizontal = 16.dp, vertical = 14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(22.dp)
                                                .clip(RoundedCornerShape(6.dp))
                                                .background(fgColor.copy(alpha = 0.1f))
                                                .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(6.dp)),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(
                                                text = notif.appLabel.take(1).uppercase(),
                                                color = fgColor,
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                fontFamily = fontFamily
                                            )
                                        }
                                        Text(
                                            text = notif.appLabel,
                                            color = mutedColor,
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.Medium,
                                            fontFamily = fontFamily,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Text(
                                            text = timeLabel,
                                            color = mutedColor.copy(alpha = 0.85f),
                                            fontSize = 12.sp,
                                            fontFamily = fontFamily
                                        )
                                        Text(
                                            text = if (isExpanded) "▴" else "▾",
                                            color = mutedColor,
                                            fontSize = 12.sp
                                        )
                                        Text(
                                            text = "×",
                                            color = mutedColor,
                                            fontSize = 17.sp,
                                            modifier = Modifier
                                                .clickable {
                                                    if (expandedNotifKey == notif.key) expandedNotifKey = null
                                                    if (replyingNotifKey == notif.key) {
                                                        replyingNotifKey = null
                                                        replyDraft = ""
                                                    }
                                                    onDismissNotification(notif.key)
                                                }
                                                .padding(horizontal = 4.dp)
                                        )
                                    }
                                }

                                Text(
                                    text = notif.title,
                                    color = fgColor,
                                    fontSize = if (isFeatured) 17.sp else 16.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    fontFamily = fontFamily,
                                    maxLines = if (isExpanded) 3 else 1,
                                    overflow = TextOverflow.Ellipsis
                                )

                                if (bodyText.isNotEmpty()) {
                                    Text(
                                        text = bodyText,
                                        color = fgColor.copy(alpha = 0.84f),
                                        fontSize = if (isFeatured) 15.sp else 14.sp,
                                        lineHeight = if (isFeatured) 21.sp else 20.sp,
                                        fontFamily = fontFamily,
                                        maxLines = if (isExpanded) 12 else if (isFeatured) 3 else 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }

                                if (sentMsg != null) {
                                    Text(
                                        text = sentMsg,
                                        color = fgColor.copy(alpha = 0.78f),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        fontFamily = fontFamily
                                    )
                                }

                                if (isExpanded) {
                                    HorizontalDivider(
                                        modifier = Modifier.padding(top = 4.dp, bottom = 2.dp),
                                        color = mutedColor.copy(alpha = 0.16f)
                                    )
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(10.dp))
                                                .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                                .clickable { onOpenNotification(notif) }
                                                .padding(horizontal = 12.dp, vertical = 6.dp)
                                        ) {
                                            Text(
                                                text = "Abrir",
                                                color = fgColor,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.Medium,
                                                fontFamily = fontFamily
                                            )
                                        }
                                        if (canReply) {
                                            Box(
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(
                                                        if (isReplying) fgColor else Color.Transparent,
                                                        RoundedCornerShape(10.dp)
                                                    )
                                                    .border(1.dp, mutedColor.copy(alpha = 0.28f), RoundedCornerShape(10.dp))
                                                    .clickable {
                                                        if (isReplying) {
                                                            replyingNotifKey = null
                                                            replyDraft = ""
                                                        } else {
                                                            replyingNotifKey = notif.key
                                                            replyDraft = ""
                                                        }
                                                    }
                                                    .padding(horizontal = 12.dp, vertical = 6.dp)
                                            ) {
                                                Text(
                                                    text = notif.replyActionLabel ?: "Responder",
                                                    color = if (isReplying) surfaceColor else fgColor,
                                                    fontSize = 12.sp,
                                                    fontWeight = FontWeight.Medium,
                                                    fontFamily = fontFamily
                                                )
                                            }
                                        }
                                        Spacer(modifier = Modifier.weight(1f))
                                        Box(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(10.dp))
                                                .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(10.dp))
                                                .clickable {
                                                    expandedNotifKey = null
                                                    replyingNotifKey = null
                                                    replyDraft = ""
                                                    onDismissNotification(notif.key)
                                                }
                                                .padding(horizontal = 12.dp, vertical = 6.dp)
                                        ) {
                                            Text(
                                                text = "Descartar",
                                                color = mutedColor,
                                                fontSize = 12.sp,
                                                fontFamily = fontFamily
                                            )
                                        }
                                    }

                                    if (isReplying && canReply) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(top = 6.dp),
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .background(bgColor.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                                                    .border(1.dp, mutedColor.copy(alpha = 0.3f), RoundedCornerShape(10.dp))
                                                    .padding(horizontal = 12.dp, vertical = 9.dp)
                                            ) {
                                                if (replyDraft.isEmpty()) {
                                                    Text(
                                                        text = "Escribir respuesta...",
                                                        color = mutedColor,
                                                        fontSize = 13.sp,
                                                        fontFamily = fontFamily
                                                    )
                                                }
                                                BasicTextField(
                                                    value = replyDraft,
                                                    onValueChange = { replyDraft = it },
                                                    singleLine = true,
                                                    textStyle = TextStyle(
                                                        color = fgColor,
                                                        fontSize = 13.sp,
                                                        fontFamily = fontFamily
                                                    ),
                                                    cursorBrush = SolidColor(fgColor),
                                                    modifier = Modifier.fillMaxWidth()
                                                )
                                            }
                                            Box(
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(fgColor)
                                                    .clickable {
                                                        val ok = onReplyNotification(notif, replyDraft)
                                                        if (ok) {
                                                            replyStatusFeedback = notif.key to "✓ Respuesta enviada"
                                                            replyDraft = ""
                                                            replyingNotifKey = null
                                                        } else {
                                                            replyStatusFeedback = notif.key to "No se pudo enviar"
                                                        }
                                                    }
                                                    .padding(horizontal = 14.dp, vertical = 9.dp)
                                            ) {
                                                Text(
                                                    text = "Enviar",
                                                    color = surfaceColor,
                                                    fontSize = 12.sp,
                                                    fontWeight = FontWeight.SemiBold,
                                                    fontFamily = fontFamily
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (!showAllNotifications && remaining > 0) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(surfaceColor)
                                    .border(1.dp, mutedColor.copy(alpha = 0.18f), RoundedCornerShape(14.dp))
                                    .clickable { showAllNotifications = true }
                                    .padding(vertical = 10.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = if (remaining == 1) "+ 1 notificación más" else "+ \$remaining notificaciones más",
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily
                                )
                            }
                        }
                    }
                }
            }`
                : 'Spacer(modifier = notifModifier)'
            }
        }

        val unlockFooterBlock: @Composable () -> Unit = {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                val hintText = when {
                    !fingerprintHint.isNullOrBlank() -> fingerprintHint
                    fingerprintEnabled -> "Pon el dedo en el sensor o pulsa Huella"
                    else -> "Desliza hacia arriba o pulsa Desbloquear"
                }
                Text(
                    text = hintText,
                    color = mutedColor,
                    fontSize = 12.sp,
                    fontFamily = fontFamily,
                    textAlign = TextAlign.Center,
                    modifier = if (fingerprintEnabled) {
                        Modifier
                            .clickable(onClick = onFingerprintUnlock)
                            .padding(horizontal = 12.dp, vertical = 4.dp)
                    } else {
                        Modifier
                    }
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    ${
                      config.lockShowQuickActions
                        ? `Text(
                        text = "Teléfono",
                        color = mutedColor,
                        fontSize = 13.sp,
                        fontFamily = fontFamily,
                        modifier = Modifier.clickable(onClick = onQuickDialer).padding(12.dp)
                    )`
                        : 'Spacer(modifier = Modifier.width(64.dp))'
                    }

                    Column(
                        modifier = Modifier
                            .background(surfaceColor, RoundedCornerShape(18.dp))
                            .border(1.dp, mutedColor.copy(alpha = 0.35f), RoundedCornerShape(18.dp))
                            .clickable(onClick = if (fingerprintEnabled) onFingerprintUnlock else onUnlock)
                            .padding(horizontal = 22.dp, vertical = 12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        if (fingerprintEnabled) {
                            FingerprintGlyph(tint = fgColor)
                        }
                        Text(
                            text = if (fingerprintEnabled) "Huella · Desbloquear" else "Desbloquear",
                            color = fgColor,
                            fontSize = 13.sp,
                            fontFamily = fontFamily
                        )
                    }

                    ${
                      config.lockShowQuickActions
                        ? `Text(
                        text = "Cámara",
                        color = mutedColor,
                        fontSize = 13.sp,
                        fontFamily = fontFamily,
                        modifier = Modifier.clickable(onClick = onQuickCamera).padding(12.dp)
                    )`
                        : 'Spacer(modifier = Modifier.width(64.dp))'
                    }
                }
            }
        }

        if (isLandscape) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .systemBarsPadding()
                    .padding(horizontal = 28.dp, vertical = 18.dp),
                horizontalArrangement = Arrangement.spacedBy(24.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                clockHeaderBlock(Modifier.weight(0.45f))
                Column(
                    modifier = Modifier.weight(0.55f).fillMaxHeight(),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    notificationsBlock(Modifier.weight(1f).fillMaxWidth().padding(bottom = 8.dp))
                    unlockFooterBlock()
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .systemBarsPadding()
                    .padding(horizontal = 24.dp, vertical = 24.dp),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = if (isCompact) Alignment.Start else Alignment.CenterHorizontally
            ) {
                clockHeaderBlock(Modifier.fillMaxWidth().padding(top = 12.dp))
                notificationsBlock(Modifier.weight(1f).fillMaxWidth().padding(vertical = 16.dp))
                unlockFooterBlock()
            }
        }

        if (isEReader) {
            Box(modifier = Modifier.fillMaxSize().background(warmthTint))
        }
    }
}

@Composable
private fun FingerprintGlyph(tint: Color) {
    Canvas(modifier = Modifier.size(22.dp)) {
        val w = size.width
        val h = size.height
        val stroke = 2.2f
        drawArc(
            color = tint,
            startAngle = 195f,
            sweepAngle = 150f,
            useCenter = false,
            topLeft = Offset(w * 0.14f, h * 0.10f),
            size = Size(w * 0.72f, h * 0.72f),
            style = Stroke(width = stroke, cap = StrokeCap.Round)
        )
        drawArc(
            color = tint,
            startAngle = 185f,
            sweepAngle = 175f,
            useCenter = false,
            topLeft = Offset(w * 0.27f, h * 0.24f),
            size = Size(w * 0.46f, h * 0.46f),
            style = Stroke(width = stroke, cap = StrokeCap.Round)
        )
        drawArc(
            color = tint,
            startAngle = 180f,
            sweepAngle = 180f,
            useCenter = false,
            topLeft = Offset(w * 0.40f, h * 0.38f),
            size = Size(w * 0.20f, h * 0.26f),
            style = Stroke(width = stroke, cap = StrokeCap.Round)
        )
        drawLine(
            color = tint,
            start = Offset(w * 0.50f, h * 0.50f),
            end = Offset(w * 0.50f, h * 0.88f),
            strokeWidth = stroke,
            cap = StrokeCap.Round
        )
    }
}
`;

  const mainActivityKt = `package ${pkgId}

import android.Manifest
import android.app.ActivityOptions
import android.app.KeyguardManager
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.view.WindowManager
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.runtime.*
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import ${pkgId}.data.AppRepository
import ${pkgId}.data.LauncherPrefs
import ${pkgId}.data.WeatherRepository
import ${pkgId}.model.AppNotificationItem
import ${pkgId}.model.InstalledApp
import ${pkgId}.model.LauncherSettings
import ${pkgId}.model.SavedWebShortcut
import ${pkgId}.model.WeatherInfo
import ${pkgId}.model.WeatherSourceMode
import ${pkgId}.service.NotificationStore
import ${pkgId}.ui.LauncherScreen
import ${pkgId}.ui.LockScreen
import ${pkgId}.ui.SettingsScreen

class MainActivity : FragmentActivity() {

    private lateinit var repository: AppRepository
    private lateinit var prefs: LauncherPrefs
    private lateinit var weatherRepository: WeatherRepository

    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeBiometricPrompt: BiometricPrompt? = null
    private var biometricPromptInFlight = false
    private var biometricGeneration = 0
    private var dismissKeyguardInFlight = false
    private var sawSystemKeyguardLocked = false
    private var suppressAutoBiometricOnce = false
    private var receiversRegistered = false
    private var isResumedState = false
    private var pendingPostUnlockAction: (() -> Unit)? = null
    private var autoFingerprintRetries = 0
    private val autoFingerprintRunnable = Runnable { triggerFingerprintIfReady() }
    private val showLockOnScreenOnRunnable = Runnable {
        if (!isLockedState || !settingsState.lockScreenEnabled) return@Runnable
        val pm = getSystemService(PowerManager::class.java)
        if (pm?.isInteractive == false) return@Runnable
        if (sawSystemKeyguardLocked && !isSystemKeyguardLocked()) {
            sawSystemKeyguardLocked = false
            unlockScreen()
            return@Runnable
        }
        configureShowWhenLocked(true)
        if (!isResumedState || !hasWindowFocus()) {
            try {
                val showLock = Intent(this@MainActivity, MainActivity::class.java).apply {
                    addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or
                            Intent.FLAG_ACTIVITY_SINGLE_TOP or
                            Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                            Intent.FLAG_ACTIVITY_NO_ANIMATION
                    )
                }
                startActivity(showLock)
            } catch (_: Throwable) {
            }
        }
        scheduleFingerprintAutoStart(140L, resetRetries = true)
    }

    private var appsState by mutableStateOf<List<InstalledApp>>(emptyList())
    private var settingsState by mutableStateOf(LauncherSettings())
    private var pinnedState by mutableStateOf<Set<String>>(emptySet())
    private var recentPackagesState by mutableStateOf<List<String>>(emptyList())
    private var weatherState by mutableStateOf<WeatherInfo?>(null)
    private var weatherRefreshKey by mutableIntStateOf(0)
    private var notificationAccessGranted by mutableStateOf(false)
    private var locationPermissionGranted by mutableStateOf(false)
    private var isDefaultHomeGranted by mutableStateOf(false)
    private var biometricAvailable by mutableStateOf(false)
    private var overlayPermissionGranted by mutableStateOf(false)
    private var settingsPageState by mutableStateOf<String?>(null)
    private var drawerOpenState by mutableStateOf(false)
    private var homeResetSignal by mutableIntStateOf(0)
    private var isLockedState by mutableStateOf(false)
    private var lockErrorHint by mutableStateOf<String?>(null)
    private var locationPermissionHint by mutableStateOf<String?>(null)
    private var webShortcutsState by mutableStateOf<List<SavedWebShortcut>>(emptyList())
    private var clockTickMillis by mutableLongStateOf(System.currentTimeMillis())

    companion object {
        private const val REQUEST_CODE_LOCATION = 401
    }

    private val roleRequestLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            try {
                refreshPermissionStates()
            } catch (_: Throwable) {
            }
        }

    private val systemReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            try {
                when (intent?.action) {
                    Intent.ACTION_SCREEN_OFF -> {
                        clockTickMillis = System.currentTimeMillis()
                        suppressAutoBiometricOnce = false
                        autoFingerprintRetries = 0
                        mainHandler.removeCallbacks(autoFingerprintRunnable)
                        mainHandler.removeCallbacks(showLockOnScreenOnRunnable)
                        biometricGeneration++
                        biometricPromptInFlight = false
                        dismissKeyguardInFlight = false
                        pendingPostUnlockAction = null
                        activeBiometricPrompt?.cancelAuthentication()
                        activeBiometricPrompt = null
                        if (settingsState.lockScreenEnabled) {
                            isLockedState = true
                            sawSystemKeyguardLocked = isSystemKeyguardLocked()
                            // Mantener el Keyguard del sistema sin ocluir con pantalla apagada para que el sensor lateral desbloquee al tocarlo
                            configureShowWhenLocked(false)
                            mainHandler.postDelayed({
                                if (isLockedState && isSystemKeyguardLocked()) {
                                    sawSystemKeyguardLocked = true
                                }
                            }, 450L)
                        }
                    }
                    Intent.ACTION_SCREEN_ON -> {
                        clockTickMillis = System.currentTimeMillis()
                        suppressAutoBiometricOnce = false
                        val kmLockedNow = isSystemKeyguardLocked()
                        if (kmLockedNow) {
                            sawSystemKeyguardLocked = true
                        } else if (isLockedState && sawSystemKeyguardLocked) {
                            sawSystemKeyguardLocked = false
                            unlockScreen()
                            return
                        }
                        if (settingsState.lockScreenEnabled && isLockedState) {
                            mainHandler.removeCallbacks(showLockOnScreenOnRunnable)
                            mainHandler.postDelayed(showLockOnScreenOnRunnable, 90L)
                        }
                    }
                    Intent.ACTION_USER_PRESENT -> {
                        clockTickMillis = System.currentTimeMillis()
                        mainHandler.removeCallbacks(showLockOnScreenOnRunnable)
                        sawSystemKeyguardLocked = false
                        if (isLockedState) {
                            unlockScreen()
                        }
                    }
                    Intent.ACTION_TIME_TICK,
                    Intent.ACTION_TIME_CHANGED,
                    Intent.ACTION_TIMEZONE_CHANGED -> {
                        clockTickMillis = System.currentTimeMillis()
                    }
                    else -> {
                        reloadAppsList()
                    }
                }
            } catch (_: Throwable) {
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("is_locked", isLockedState)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        try {
            enableEdgeToEdge()
        } catch (_: Throwable) {
        }

        repository = AppRepository(this)
        prefs = LauncherPrefs(this)
        weatherRepository = WeatherRepository(this)

        try {
            settingsState = prefs.loadSettings()
            pinnedState = prefs.loadPinnedPackages()
            recentPackagesState = prefs.loadRecentPackages()
            weatherState = prefs.loadCachedWeather()
            webShortcutsState = prefs.loadWebShortcuts()
        } catch (_: Throwable) {
        }
        val restoredLocked = savedInstanceState?.getBoolean("is_locked") == true && settingsState.lockScreenEnabled
        isLockedState = restoredLocked
        try {
            configureShowWhenLocked(restoredLocked)
        } catch (_: Throwable) {
        }
        try {
            refreshPermissionStates()
        } catch (_: Throwable) {
        }
        try {
            reloadAppsList()
        } catch (_: Throwable) {
        }
        try {
            handleIncomingShortcutIntent(intent)
        } catch (_: Throwable) {
        }

        try {
            if (settingsState.dockPackages.isEmpty() && settingsState.dockCount > 0 && appsState.isNotEmpty()) {
                val initialDock = (appsState.filter { it.isPinned } + appsState)
                    .distinctBy { it.packageName }
                    .take(settingsState.dockCount)
                    .map { it.packageName }
                settingsState = settingsState.copy(dockPackages = initialDock)
                prefs.saveSettings(settingsState)
            }
        } catch (_: Throwable) {
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    isLockedState && settingsState.lockScreenEnabled -> Unit
                    settingsPageState != null -> settingsPageState = null
                    drawerOpenState -> drawerOpenState = false
                }
            }
        })

        if (!receiversRegistered) {
            try {
                val pkgFilter = IntentFilter().apply {
                    addAction(Intent.ACTION_PACKAGE_ADDED)
                    addAction(Intent.ACTION_PACKAGE_REMOVED)
                    addAction(Intent.ACTION_PACKAGE_CHANGED)
                    addDataScheme("package")
                }
                val screenFilter = IntentFilter().apply {
                    addAction(Intent.ACTION_SCREEN_OFF)
                    addAction(Intent.ACTION_SCREEN_ON)
                    addAction(Intent.ACTION_USER_PRESENT)
                    addAction(Intent.ACTION_TIME_TICK)
                    addAction(Intent.ACTION_TIME_CHANGED)
                    addAction(Intent.ACTION_TIMEZONE_CHANGED)
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    registerReceiver(systemReceiver, pkgFilter, Context.RECEIVER_EXPORTED)
                    registerReceiver(systemReceiver, screenFilter, Context.RECEIVER_EXPORTED)
                } else {
                    @Suppress("UnspecifiedRegisterReceiverFlag")
                    registerReceiver(systemReceiver, pkgFilter)
                    @Suppress("UnspecifiedRegisterReceiverFlag")
                    registerReceiver(systemReceiver, screenFilter)
                }
                receiversRegistered = true
            } catch (_: Throwable) {
            }
        }

        setContent {
            LaunchedEffect(
                settingsState.showWeather,
                settingsState.weatherCity,
                settingsState.weatherSource,
                weatherRefreshKey
            ) {
                try {
                    if (settingsState.showWeather) {
                        val fresh = weatherRepository.fetchWeather(
                            cityQuery = settingsState.weatherCity,
                            source = settingsState.weatherSource
                        )
                        if (fresh != null) {
                            weatherState = fresh
                            prefs.saveCachedWeather(fresh)
                        }
                    }
                } catch (_: Throwable) {
                }
            }

            val effectiveWeather = if (
                settingsState.weatherSource == WeatherSourceMode.AUTO &&
                NotificationStore.weatherFromAppNotification != null
            ) {
                NotificationStore.weatherFromAppNotification
            } else {
                weatherState
            }

            val recentApps = remember(appsState, recentPackagesState) {
                val byPkg = appsState.associateBy { it.packageName }
                recentPackagesState.mapNotNull { byPkg[it] }.take(3)
            }

            val dockApps = remember(appsState, settingsState.dockPackages, settingsState.dockCount) {
                if (settingsState.dockCount <= 0) {
                    emptyList()
                } else {
                    val byPkg = appsState.associateBy { it.packageName }
                    val selected = settingsState.dockPackages.mapNotNull { byPkg[it] }
                    val remaining = appsState.filter { candidate ->
                        selected.none { it.packageName == candidate.packageName }
                    }
                    (selected + remaining).take(settingsState.dockCount)
                }
            }

            if (isLockedState && settingsState.lockScreenEnabled) {
                LockScreen(
                    theme = settingsState.theme,
                    clockScale = settingsState.clockScale,
                    lockClockStyle = settingsState.lockClockStyle,
                    weather = effectiveWeather,
                    showWeather = settingsState.showWeather,
                    weatherFahrenheit = settingsState.weatherFahrenheit,
                    notifications = NotificationStore.notifications,
                    notificationPermissionGranted = notificationAccessGranted,
                    fingerprintEnabled = settingsState.fingerprintUnlock && biometricAvailable,
                    fingerprintHint = lockErrorHint,
                    clockTickMillis = clockTickMillis,
                    onOpenNotification = { item ->
                        authenticateAndUnlock(
                            promptReason = "Confirma tu huella para abrir \${item.appLabel}"
                        ) {
                            openNotificationItem(item)
                        }
                    },
                    onDismissNotification = { key ->
                        NotificationStore.dismiss(key)
                    },
                    onClearNotifications = {
                        NotificationStore.clearDismissible()
                    },
                    onReplyNotification = { item, replyText ->
                        NotificationStore.sendInlineReply(this@MainActivity, item, replyText)
                    },
                    onRequestNotificationAccess = {
                        authenticateAndUnlock {
                            NotificationStore.openPermissionSettings(this@MainActivity)
                        }
                    },
                    onFingerprintUnlock = {
                        authenticateAndUnlock {}
                    },
                    onUnlock = {
                        authenticateAndUnlock {}
                    },
                    onQuickDialer = {
                        try {
                            startActivity(Intent(Intent.ACTION_DIAL).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                        } catch (_: Throwable) {
                        }
                    },
                    onQuickCamera = {
                        try {
                            startActivity(
                                Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)
                                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            )
                        } catch (_: Throwable) {
                        }
                    }
                )
            } else if (settingsPageState != null) {
                SettingsScreen(
                    settings = settingsState,
                    apps = appsState,
                    pinnedPackages = pinnedState,
                    dockApps = dockApps,
                    webShortcuts = webShortcutsState,
                    notificationPermissionGranted = notificationAccessGranted,
                    locationPermissionGranted = locationPermissionGranted,
                    locationPermissionHint = locationPermissionHint,
                    isDefaultLauncher = isDefaultHomeGranted,
                    biometricAvailable = biometricAvailable,
                    overlayPermissionGranted = overlayPermissionGranted,
                    initialPage = settingsPageState ?: "main",
                    onUpdateSettings = { next ->
                        val focusChanged = next.focusMode != settingsState.focusMode
                        settingsState = next
                        prefs.saveSettings(next)
                        if (focusChanged) {
                            reloadAppsList()
                        }
                    },
                    onTogglePinned = { pkg ->
                        val updated = if (pinnedState.contains(pkg)) pinnedState - pkg else pinnedState + pkg
                        pinnedState = updated
                        prefs.savePinnedPackages(updated)
                        reloadAppsList()
                    },
                    onSwapDockSlot = { slotIndex, newPkg ->
                        val limit = if (settingsState.dockCount <= 0) 4 else settingsState.dockCount
                        val slots = dockApps.map { it.packageName }.toMutableList()
                        while (slots.size < limit) {
                            val nextApp = appsState.firstOrNull { a -> slots.none { it == a.packageName } }
                                ?: break
                            slots.add(nextApp.packageName)
                        }
                        if (slotIndex in slots.indices) {
                            val existingIdx = slots.indexOf(newPkg)
                            if (existingIdx >= 0 && existingIdx != slotIndex) {
                                slots[existingIdx] = slots[slotIndex]
                            }
                            slots[slotIndex] = newPkg
                            val next = settingsState.copy(dockPackages = slots.take(limit))
                            settingsState = next
                            prefs.saveSettings(next)
                        }
                        settingsPageState = null
                    },
                    onRequestWeatherGps = {
                        requestWeatherLocationSafely()
                    },
                    onRequestNotificationAccess = {
                        NotificationStore.openPermissionSettings(this@MainActivity)
                    },
                    onOpenRestrictedSettings = {
                        NotificationStore.openAppDetailsSettings(this@MainActivity)
                    },
                    onOpenDefaultHomeSettings = {
                        requestDefaultHomeRole()
                    },
                    onOpenSecuritySettings = {
                        openSettingsIntent(Settings.ACTION_SECURITY_SETTINGS)
                    },
                    onOpenOverlaySettings = {
                        openOverlayPermissionSettings()
                    },
                    onAddWebShortcut = { label, url ->
                        val cleanUrl = if (url.startsWith("http://") || url.startsWith("https://")) url else "https://\$url"
                        val idKey = "webapp:\${System.currentTimeMillis()}"
                        prefs.saveWebShortcut(SavedWebShortcut(idKey = idKey, label = label, launchUri = cleanUrl))
                        webShortcutsState = prefs.loadWebShortcuts()
                        reloadAppsList()
                    },
                    onRemoveWebShortcut = { idKey ->
                        prefs.removeWebShortcut(idKey)
                        webShortcutsState = prefs.loadWebShortcuts()
                        if (pinnedState.contains(idKey)) {
                            val updatedPinned = pinnedState - idKey
                            pinnedState = updatedPinned
                            prefs.savePinnedPackages(updatedPinned)
                        }
                        reloadAppsList()
                    },
                    onTestLock = {
                        settingsPageState = null
                        drawerOpenState = false
                        lockErrorHint = null
                        suppressAutoBiometricOnce = false
                        isLockedState = true
                        configureShowWhenLocked(true)
                        scheduleFingerprintAutoStart(180L, resetRetries = true)
                    },
                    onClose = { settingsPageState = null }
                )
            } else {
                LauncherScreen(
                    apps = appsState,
                    recentApps = recentApps,
                    dockApps = dockApps,
                    settings = settingsState,
                    weather = effectiveWeather,
                    notifications = NotificationStore.notifications,
                    notificationPermissionGranted = notificationAccessGranted,
                    isDrawerOpen = drawerOpenState,
                    homeResetSignal = homeResetSignal,
                    clockTickMillis = clockTickMillis,
                    loadIcon = { pkg -> repository.getAppIcon(pkg) },
                    onDrawerOpenChange = { drawerOpenState = it },
                    onOpenSettings = { page ->
                        drawerOpenState = false
                        settingsPageState = page
                    },
                    onSwapDockSlot = { slotIndex -> settingsPageState = "swap:\$slotIndex" },
                    onReorderDock = { nextOrder ->
                        val limit = if (settingsState.dockCount <= 0) 4 else settingsState.dockCount
                        val next = settingsState.copy(dockPackages = nextOrder.take(limit))
                        settingsState = next
                        prefs.saveSettings(next)
                    },
                    onUpdateSettings = { next ->
                        val focusChanged = next.focusMode != settingsState.focusMode
                        settingsState = next
                        prefs.saveSettings(next)
                        if (focusChanged) {
                            reloadAppsList()
                        }
                    },
                    onWeatherClick = { openSelectedWeatherApp() },
                    onOpenNotification = { item -> openNotificationItem(item) },
                    onDismissNotification = { key -> NotificationStore.dismiss(key) },
                    onClearNotifications = { NotificationStore.clearDismissible() },
                    onRequestNotificationAccess = {
                        NotificationStore.openPermissionSettings(this@MainActivity)
                    },
                    onOpenRestrictedSettings = {
                        NotificationStore.openAppDetailsSettings(this@MainActivity)
                    },
                    onLockNow = {
                        drawerOpenState = false
                        lockErrorHint = null
                        suppressAutoBiometricOnce = false
                        isLockedState = true
                        configureShowWhenLocked(true)
                        scheduleFingerprintAutoStart(180L, resetRetries = true)
                    },
                    onLaunchApp = { pkg ->
                        drawerOpenState = false
                        recentPackagesState = prefs.recordLaunch(pkg)
                        repository.launchApp(pkg)
                    }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        try {
            clockTickMillis = System.currentTimeMillis()
            setIntent(intent)
            syncSystemKeyguardState()
            if (handleIncomingShortcutIntent(intent)) {
                return
            }
            val isHomeGesture =
                (intent.action == Intent.ACTION_MAIN && (
                    intent.categories.isNullOrEmpty() ||
                        intent.hasCategory(Intent.CATEGORY_HOME) ||
                        intent.hasCategory(Intent.CATEGORY_LAUNCHER)
                    )) ||
                    intent.hasCategory(Intent.CATEGORY_HOME)
            if (isHomeGesture) {
                settingsPageState = null
                drawerOpenState = false
                homeResetSignal++
            }
            if (isLockedState && settingsState.lockScreenEnabled) {
                configureShowWhenLocked(true)
                scheduleFingerprintAutoStart(120L, resetRetries = true)
            }
        } catch (_: Throwable) {
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        try {
            if (hasFocus) {
                clockTickMillis = System.currentTimeMillis()
                syncSystemKeyguardState()
                if (isLockedState && settingsState.lockScreenEnabled) {
                    scheduleFingerprintAutoStart(100L, resetRetries = true)
                }
            }
        } catch (_: Throwable) {
        }
    }

    override fun onResume() {
        super.onResume()
        isResumedState = true
        clockTickMillis = System.currentTimeMillis()
        syncSystemKeyguardState()
        val prevLocation = locationPermissionGranted
        try {
            refreshPermissionStates()
        } catch (_: Throwable) {
        }
        try {
            reloadAppsList()
        } catch (_: Throwable) {
        }
        if (notificationAccessGranted) {
            try {
                NotificationStore.requestRebind(this)
            } catch (_: Throwable) {
            }
        }
        if (!prevLocation && locationPermissionGranted) {
            locationPermissionHint = null
            weatherRefreshKey++
        }
        val isScreenInteractive = try {
            getSystemService(PowerManager::class.java)?.isInteractive != false
        } catch (_: Throwable) {
            true
        }
        if (isLockedState && settingsState.lockScreenEnabled && isScreenInteractive) {
            try {
                configureShowWhenLocked(true)
            } catch (_: Throwable) {
            }
            scheduleFingerprintAutoStart(150L, resetRetries = true)
        }
    }

    override fun onPause() {
        super.onPause()
        isResumedState = false
    }

    override fun onStop() {
        super.onStop()
        mainHandler.removeCallbacks(autoFingerprintRunnable)
        if (biometricPromptInFlight) {
            biometricGeneration++
            biometricPromptInFlight = false
            try {
                activeBiometricPrompt?.cancelAuthentication()
            } catch (_: Throwable) {
            }
            activeBiometricPrompt = null
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        try {
            if (requestCode == REQUEST_CODE_LOCATION) {
                val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
                locationPermissionGranted = granted || weatherRepository.hasLocationPermission()
                if (locationPermissionGranted) {
                    locationPermissionHint = null
                    val updated = settingsState.copy(weatherCity = "")
                    settingsState = updated
                    prefs.saveSettings(updated)
                    weatherRefreshKey++
                } else {
                    locationPermissionHint = "Android bloqueó el permiso de ubicación para Senda. Tocá abajo para activarlo en Ajustes."
                }
            }
        } catch (_: Throwable) {
        }
    }

    private fun requestWeatherLocationSafely() {
        if (weatherRepository.hasLocationPermission()) {
            locationPermissionGranted = true
            locationPermissionHint = null
            val updated = settingsState.copy(weatherCity = "")
            settingsState = updated
            prefs.saveSettings(updated)
            weatherRefreshKey++
            return
        }
        try {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION),
                REQUEST_CODE_LOCATION
            )
        } catch (_: Throwable) {
            locationPermissionHint = "No se pudo abrir el diálogo del sistema. Activá Ubicación desde Ajustes."
        }
    }

    private fun reloadAppsList() {
        try {
            webShortcutsState = prefs.loadWebShortcuts()
            appsState = repository.loadLaunchableApps(
                pinnedPackages = pinnedState,
                focusMode = settingsState.focusMode,
                savedWebShortcuts = webShortcutsState
            )
        } catch (_: Throwable) {
        }
    }

    @Suppress("DEPRECATION")
    private fun handleIncomingShortcutIntent(intent: Intent?): Boolean {
        if (intent == null) return false
        if (intent.action == "android.content.pm.action.CONFIRM_PIN_SHORTCUT") {
            try {
                val launcherApps = getSystemService(LauncherApps::class.java)
                val request = launcherApps?.getPinItemRequest(intent)
                if (request != null && request.isValid &&
                    request.requestType == LauncherApps.PinItemRequest.REQUEST_TYPE_SHORTCUT
                ) {
                    val sc = request.shortcutInfo
                    request.accept()
                    if (sc != null) {
                        val scPkg = sc.\`package\` ?: return true
                        val scId = sc.id ?: return true
                        val idKey = "shortcut:\$scPkg:\$scId"
                        val label = (sc.shortLabel ?: sc.longLabel ?: scPkg).toString().trim()
                        if (label.isNotEmpty()) {
                            prefs.saveWebShortcut(
                                SavedWebShortcut(
                                    idKey = idKey,
                                    label = label,
                                    shortcutPackage = scPkg,
                                    shortcutId = scId
                                )
                            )
                            reloadAppsList()
                        }
                    }
                    return true
                }
            } catch (_: Throwable) {
            }
        } else if (intent.action == "com.android.launcher.action.INSTALL_SHORTCUT") {
            try {
                val label = intent.getStringExtra(Intent.EXTRA_SHORTCUT_NAME)?.trim().orEmpty()
                val scIntent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(Intent.EXTRA_SHORTCUT_INTENT, Intent::class.java)
                } else {
                    intent.getParcelableExtra(Intent.EXTRA_SHORTCUT_INTENT)
                }
                if (label.isNotEmpty() && scIntent != null) {
                    val uri = scIntent.toUri(Intent.URI_INTENT_SCHEME)
                    val idKey = "webapp:\${label.lowercase()}_\${uri.hashCode()}"
                    prefs.saveWebShortcut(SavedWebShortcut(idKey = idKey, label = label, launchUri = uri))
                    reloadAppsList()
                    return true
                }
            } catch (_: Throwable) {
            }
        }
        return false
    }

    private fun isSystemKeyguardLocked(): Boolean {
        return try {
            val km = getSystemService(KeyguardManager::class.java)
            km?.isKeyguardLocked == true
        } catch (_: Throwable) {
            false
        }
    }

    private fun isSystemKeyguardSecureAndLocked(): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val km = getSystemService(KeyguardManager::class.java)
                km != null && km.isKeyguardLocked && km.isKeyguardSecure
            } else {
                false
            }
        } catch (_: Throwable) {
            false
        }
    }

    private fun syncSystemKeyguardState() {
        try {
            val km = getSystemService(KeyguardManager::class.java)
            val lockedNow = km?.isKeyguardLocked == true
            if (lockedNow) {
                sawSystemKeyguardLocked = true
            } else if (isLockedState && sawSystemKeyguardLocked) {
                sawSystemKeyguardLocked = false
                unlockScreen()
            }
        } catch (_: Throwable) {
        }
    }

    private fun finishUnlockTransition(onUnlocked: (() -> Unit)? = null) {
        if (onUnlocked != null) {
            pendingPostUnlockAction = onUnlocked
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && isSystemKeyguardSecureAndLocked()) {
            try {
                val km = getSystemService(KeyguardManager::class.java)
                if (km != null && km.isKeyguardLocked && km.isKeyguardSecure) {
                    if (dismissKeyguardInFlight) return
                    dismissKeyguardInFlight = true
                    km.requestDismissKeyguard(
                        this,
                        object : KeyguardManager.KeyguardDismissCallback() {
                            override fun onDismissSucceeded() {
                                runOnUiThread {
                                    dismissKeyguardInFlight = false
                                    sawSystemKeyguardLocked = false
                                    unlockScreen()
                                }
                            }

                            override fun onDismissCancelled() {
                                runOnUiThread {
                                    dismissKeyguardInFlight = false
                                    pendingPostUnlockAction = null
                                    suppressAutoBiometricOnce = true
                                    lockErrorHint = null
                                }
                            }

                            override fun onDismissError() {
                                runOnUiThread {
                                    dismissKeyguardInFlight = false
                                    pendingPostUnlockAction = null
                                    lockErrorHint = "Desbloquea el sistema o desactiva el bloqueo nativo en Ajustes"
                                }
                            }
                        }
                    )
                    return
                }
            } catch (_: Throwable) {
                dismissKeyguardInFlight = false
            }
        }
        unlockScreen()
    }

    private fun authenticateAndUnlock(
        promptReason: String? = null,
        onUnlocked: () -> Unit
    ) {
        syncSystemKeyguardState()
        if (!isLockedState) {
            pendingPostUnlockAction = null
            onUnlocked()
            return
        }
        pendingPostUnlockAction = onUnlocked
        val useCredentialSheet = canUseBiometricOrCredential()
        if (settingsState.fingerprintUnlock && (biometricAvailable || useCredentialSheet)) {
            suppressAutoBiometricOnce = false
            promptFingerprintUnlock(
                subtitleOverride = promptReason ?: if (useCredentialSheet) {
                    "Usa tu huella o patrón para desbloquear"
                } else {
                    null
                },
                forceRestart = biometricPromptInFlight,
                allowDeviceCredential = useCredentialSheet
            ) {
                finishUnlockTransition()
            }
        } else {
            finishUnlockTransition()
        }
    }

    private fun scheduleFingerprintAutoStart(
        delayMs: Long = 140L,
        resetRetries: Boolean = false
    ) {
        if (resetRetries) {
            autoFingerprintRetries = 0
        }
        mainHandler.removeCallbacks(autoFingerprintRunnable)
        mainHandler.postDelayed(autoFingerprintRunnable, delayMs)
    }

    private fun triggerFingerprintIfReady() {
        try {
            syncSystemKeyguardState()
            if (!isLockedState || !settingsState.lockScreenEnabled) return
            val pm = getSystemService(PowerManager::class.java)
            val interactive = pm?.isInteractive ?: true
            val useCredentialSheet = canUseBiometricOrCredential()
            if (
                !interactive ||
                !settingsState.fingerprintUnlock ||
                (!biometricAvailable && !useCredentialSheet) ||
                biometricPromptInFlight ||
                dismissKeyguardInFlight ||
                suppressAutoBiometricOnce
            ) {
                return
            }
            if (!hasWindowFocus()) {
                if (autoFingerprintRetries < 6) {
                    autoFingerprintRetries++
                    scheduleFingerprintAutoStart(240L, resetRetries = false)
                }
                return
            }
            promptFingerprintUnlock(
                subtitleOverride = if (useCredentialSheet) "Usa tu huella o patrón para desbloquear" else null,
                allowDeviceCredential = useCredentialSheet
            ) {
                finishUnlockTransition()
            }
        } catch (_: Throwable) {
        }
    }

    @Suppress("DEPRECATION")
    private fun configureShowWhenLocked(locked: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(locked)
            setTurnScreenOn(false)
        } else {
            if (locked) {
                window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
                window.clearFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
            } else {
                window.clearFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                )
            }
        }
    }

    private fun refreshPermissionStates() {
        notificationAccessGranted = NotificationStore.isPermissionGranted(this)
        locationPermissionGranted = weatherRepository.hasLocationPermission()
        isDefaultHomeGranted = checkIsDefaultLauncher()
        biometricAvailable = checkBiometricAvailable()
        overlayPermissionGranted = try {
            Settings.canDrawOverlays(this)
        } catch (_: Throwable) {
            false
        }
    }

    private fun checkIsDefaultLauncher(): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val roleManager = getSystemService(RoleManager::class.java)
                if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                    return roleManager.isRoleHeld(RoleManager.ROLE_HOME)
                }
            }
            val intent = Intent(Intent.ACTION_MAIN).apply { addCategory(Intent.CATEGORY_HOME) }
            val resolved = packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
            resolved?.activityInfo?.packageName == packageName
        } catch (_: Throwable) {
            false
        }
    }

    private fun requestDefaultHomeRole() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val roleManager = getSystemService(RoleManager::class.java)
                if (roleManager != null &&
                    roleManager.isRoleAvailable(RoleManager.ROLE_HOME) &&
                    !roleManager.isRoleHeld(RoleManager.ROLE_HOME)
                ) {
                    roleRequestLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME))
                    return
                }
            }
        } catch (_: Throwable) {
        }
        openSettingsIntent(Settings.ACTION_HOME_SETTINGS)
    }

    private fun checkBiometricAvailable(): Boolean {
        return try {
            val manager = BiometricManager.from(this)
            val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.BIOMETRIC_WEAK
            manager.canAuthenticate(authenticators) == BiometricManager.BIOMETRIC_SUCCESS
        } catch (_: Throwable) {
            false
        }
    }

    private fun canUseBiometricOrCredential(): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val manager = BiometricManager.from(this)
                manager.canAuthenticate(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG or
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL
                ) == BiometricManager.BIOMETRIC_SUCCESS
            } else {
                false
            }
        } catch (_: Throwable) {
            false
        }
    }

    private fun promptFingerprintUnlock(
        subtitleOverride: String? = null,
        forceRestart: Boolean = false,
        allowDeviceCredential: Boolean = false,
        onUnlocked: () -> Unit
    ) {
        if (biometricPromptInFlight) {
            if (!forceRestart) return
            biometricGeneration++
            biometricPromptInFlight = false
            try {
                activeBiometricPrompt?.cancelAuthentication()
            } catch (_: Throwable) {
            }
            activeBiometricPrompt = null
        }
        val currentGen = ++biometricGeneration
        try {
            biometricPromptInFlight = true
            val executor = ContextCompat.getMainExecutor(this)
            val prompt = BiometricPrompt(
                this,
                executor,
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        super.onAuthenticationSucceeded(result)
                        if (currentGen != biometricGeneration) return
                        autoFingerprintRetries = 0
                        biometricPromptInFlight = false
                        activeBiometricPrompt = null
                        lockErrorHint = null
                        onUnlocked()
                    }

                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        super.onAuthenticationError(errorCode, errString)
                        if (currentGen != biometricGeneration) return
                        biometricPromptInFlight = false
                        activeBiometricPrompt = null
                        if (errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON && isSystemKeyguardSecureAndLocked()) {
                            suppressAutoBiometricOnce = true
                            lockErrorHint = null
                            finishUnlockTransition()
                        } else if (errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON ||
                            errorCode == BiometricPrompt.ERROR_USER_CANCELED
                        ) {
                            pendingPostUnlockAction = null
                            suppressAutoBiometricOnce = true
                            lockErrorHint = null
                        } else if (errorCode == BiometricPrompt.ERROR_TIMEOUT) {
                            lockErrorHint = "Sensor en espera · toca Huella o este aviso para reintentar"
                        } else if (
                            errorCode == BiometricPrompt.ERROR_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_HW_UNAVAILABLE ||
                            errorCode == BiometricPrompt.ERROR_UNABLE_TO_PROCESS
                        ) {
                            if (isLockedState && settingsState.lockScreenEnabled &&
                                !suppressAutoBiometricOnce && autoFingerprintRetries < 5
                            ) {
                                autoFingerprintRetries++
                                scheduleFingerprintAutoStart(340L, resetRetries = false)
                            }
                        } else {
                            lockErrorHint = errString.toString()
                        }
                    }

                    override fun onAuthenticationFailed() {
                        super.onAuthenticationFailed()
                        if (currentGen != biometricGeneration) return
                        lockErrorHint = "Huella no reconocida, intenta de nuevo"
                    }
                }
            )
            activeBiometricPrompt = prompt
            val useCredentialApi = allowDeviceCredential && canUseBiometricOrCredential()
            val infoBuilder = BiometricPrompt.PromptInfo.Builder()
                .setTitle("\${safeTitleKt}")
                .setSubtitle(
                    subtitleOverride ?: if (useCredentialApi) {
                        "Usa tu huella o patrón para desbloquear"
                    } else {
                        "Toca el sensor lateral o lector de huella"
                    }
                )
                .setConfirmationRequired(false)
            if (useCredentialApi && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                infoBuilder.setAllowedAuthenticators(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG or
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL
                )
            } else {
                infoBuilder
                    .setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG or
                            BiometricManager.Authenticators.BIOMETRIC_WEAK
                    )
                    .setNegativeButtonText(
                        if (isSystemKeyguardSecureAndLocked()) "Usar patrón" else "Cancelar"
                    )
            }
            prompt.authenticate(infoBuilder.build())
        } catch (_: Throwable) {
            if (currentGen == biometricGeneration) {
                biometricPromptInFlight = false
                activeBiometricPrompt = null
                unlockScreen()
            }
        }
    }

    private fun unlockScreen() {
        biometricGeneration++
        biometricPromptInFlight = false
        dismissKeyguardInFlight = false
        suppressAutoBiometricOnce = false
        sawSystemKeyguardLocked = false
        try {
            activeBiometricPrompt?.cancelAuthentication()
        } catch (_: Throwable) {
        }
        activeBiometricPrompt = null
        isLockedState = false
        lockErrorHint = null
        try {
            configureShowWhenLocked(false)
        } catch (_: Throwable) {
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val km = getSystemService(KeyguardManager::class.java)
                if (km != null && km.isKeyguardLocked && !km.isKeyguardSecure) {
                    km.requestDismissKeyguard(this, null)
                }
            }
        } catch (_: Throwable) {
        }
        val action = pendingPostUnlockAction
        pendingPostUnlockAction = null
        if (action != null) {
            mainHandler.postDelayed({
                try {
                    action()
                } catch (_: Throwable) {
                }
            }, 80L)
        }
    }

    private fun openSettingsIntent(action: String) {
        try {
            startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Throwable) {
            NotificationStore.openAppDetailsSettings(this)
        }
    }

    private fun openOverlayPermissionSettings() {
        try {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.fromParts("package", packageName, null)
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(intent)
        } catch (_: Throwable) {
            NotificationStore.openAppDetailsSettings(this)
        }
    }

    private fun openSelectedWeatherApp() {
        val candidates = listOf(
            settingsState.weatherAppPackage,
            "de.wetteronline.wetterapp",
            "de.wetteronline.wetterapp.pro"
        ).filter { it.isNotBlank() }.distinct()

        for (pkg in candidates) {
            try {
                val intent = packageManager.getLaunchIntentForPackage(pkg)
                if (intent != null) {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(intent)
                    return
                }
            } catch (_: Throwable) {
            }
        }
        settingsPageState = "main"
    }

    private fun openNotificationItem(item: AppNotificationItem) {
        val pi = item.contentIntent
        if (pi != null) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    val opts = ActivityOptions.makeBasic().apply {
                        setPendingIntentBackgroundActivityStartMode(
                            ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
                        )
                    }
                    pi.send(this, 0, null, null, null, null, opts.toBundle())
                } else {
                    pi.send()
                }
                return
            } catch (_: Throwable) {
            }
        }
        try {
            repository.launchApp(item.packageName)
        } catch (_: Throwable) {
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        mainHandler.removeCallbacksAndMessages(null)
        if (receiversRegistered) {
            try {
                unregisterReceiver(systemReceiver)
            } catch (_: Throwable) {
            }
            receiversRegistered = false
        }
    }
}
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.20" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.20" apply false
}
`;

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "${pascalName}"
include(":app")
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const proguardRules = `# Mantiene las clases del modelo y launcher intactas tras la minificación R8
-keep class ${pkgId}.** { *; }
-keep class androidx.activity.result.** { *; }
`;

  const githubWorkflowYml = `name: Compilar ${displayTitle} APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Descargar código del repositorio
        uses: actions/checkout@v4

      - name: Configurar Java 17
        uses: actions/setup-java@v5
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Configurar Android SDK 35
        run: |
          SDKMANAGER=$(find "\${ANDROID_HOME}/cmdline-tools" -name sdkmanager -type f | head -n 1)
          yes | "$SDKMANAGER" --licenses > /dev/null 2>&1 || true
          "$SDKMANAGER" "platforms;android-35" "build-tools;35.0.0"

      - name: Configurar Gradle 8.9
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Preparar firma fija del APK
        env:
          SIGNING_KEYSTORE_BASE64: \${{ secrets.SIGNING_KEYSTORE_BASE64 }}
          SIGNING_STORE_PASSWORD: \${{ secrets.SIGNING_STORE_PASSWORD }}
          SIGNING_KEY_ALIAS: \${{ secrets.SIGNING_KEY_ALIAS }}
          SIGNING_KEY_PASSWORD: \${{ secrets.SIGNING_KEY_PASSWORD }}
        run: |
          if [ -n "\${SIGNING_KEYSTORE_BASE64:-}" ]; then
            echo "$SIGNING_KEYSTORE_BASE64" | base64 -d > app/signing.jks
            echo "USE_RELEASE_SIGNING=true" >> "$GITHUB_ENV"
          else
            if [ ! -f app/debug.keystore ]; then
              echo "MIIKfgIBAzCCCjQGCSqGSIb3DQEHAaCCCiUEggohMIIKHTCCBGIGCSqGSIb3DQEHBqCCBFMwggRPAgEAMIIESAYJKoZIhvcNAQcBMFcGCSqGSIb3DQEFDTBKMCkGCSqGSIb3DQEFDDAcBAgvOfHNEzeTggICCAAwDAYIKoZIhvcNAgkFADAdBglghkgBZQMEASoEEBsU6G2qyZKi7i2OnMuFkJ6AggPgDMB1k7BebR0Jzt/JhW71lTJWwG3WnbVyaGajetN0n21OxtJNof3bolVi+jIaofuX2B7ccKoquf1SKFBKhEGxotjwz7dWEpQX/4lCW17GyVgwgBsnClUuaeQIv6X377vWJTd5SuDdYrRaN9ActdXxGTGN4x3cjenNYLolkUukpkZGNWnBDwrI8UTNxgkScqigwQTpxkHet/ib3wg1X55UeRUTnObfYlyyIjQOIexD6TsU56l6myhbsIW81uB4y/zGUNEA2oRvSYeqA1/72Os7kF16fimtvtfof/I8Vyx3/SUjrkQEwwFcLpJsUsIf0pVRtWyhUFYoAQUnAWwXG7I9DUd3eXI4vPef28QXm1LIOxWvRTt2NwFrwPvhgy6HSOU78JD5pTGpsBuvuBEMsyI9LkRjkD7UjYEJRSOFlDP4f+5v0/28gfkFy0SNoZpmhsaV5jf4EA3VUchW5bcxQxZDgVF6LjLk8L5EY6hWqpeNHBt7UNKhtGHOBxipeEpRGD7ob6hIFWQ+AF7Cq8SI3Cf8amZKCCbQ4ui5KnfaYr5IlNsJ8RKtuehzMCuIkHhDplBkwVF1W9afvYeu8zRQ1w6DqP8be3DwQF5Wr0hnw9262uP+KVXSdApQ5XnjQkEufAJe8Nw+MTpOKqw2nWSo0kkAXVSqKTJhUvjIO+uENoWV2Voq92rXM8KlZrDFzB/eKptv5jp4+yW9Xbak1saOAs1qxeJ/2F7S8MqU+hyLXOJ2G+Mzf4KNU8pdfS2r81Yp7w6mp9Umk6AhcbhRCaqSfkWswMvTDNa0sGukut2vLeFR4fcdetVNH2oTBox1NuLSUCqm+8oiQa+wAKrmzW+f3gARJ7m+zP+IPszsnoeNl4/LdPj/Pbql/SBw8dOU0FwmjY7d9xnb1+pYPoNbSv8wzw+GgS9BhTKGnqxp7s6heLndlHRmvZZ9kaHIGOr33Bhv9J8AhlSkiq+iMOnA84unmQlIjQQE2Y/rGeNq48prXnAROOFveUdO7UBuTQN6sPD80WdY5CM9oZdUnDjuWBlzqCYs34RPJqea2/jOIn+hS7zv4oIEZxchyMOIjgBR2NgwKdCP924Uzr6PcNI9xJO4YV4GwdpuySO66n9FM5iCtsP6rHFTzHfUW0TO4s/wNGmiSBKUTtprMs0rdqBfveaTODK7L6sqT1Hay22cvUmSj/LuD8siiY9ZSyZDiw38gfH0RnuRGKtC4ziJPiyF6YqMu7xvA7ZMnSmSaOgrGwJtFjC8nFLJL402NRh9vG+FAwJjY9W2aYPkW4wHbT3tvj/6p9OBDaGPh9DU0dcnOFSPlsKS2lMwggWzBgkqhkiG9w0BBwGgggWkBIIFoDCCBZwwggWYBgsqhkiG9w0BDAoBAqCCBTEwggUtMFcGCSqGSIb3DQEFDTBKMCkGCSqGSIb3DQEFDDAcBAhMJpEeh7uIbAICCAAwDAYIKoZIhvcNAgkFADAdBglghkgBZQMEASoEEEBvUXMn0hrMq9Us55AW3+MEggTQvAVDI3AbITu6OQFbLAcgACxFwMpxqtsEijmbg9ThZ2gF+G6u2ZE4AI24K2pHzWGADYATcnzQqziDj3kXazxkAC6LSeapJ5NLSiWR1JYmL+DqeHCEoUgDfi9YXlscdKUuO05TsApvqFtRdTEDNxLJkiG0F8E9M5uDlxxD3eyRDCUo+QqARmXMqKj7qZPB/tyu+HYskN3PhBZpcvwZkHkE8v3WL2Z6hl5ECjlf0iHVYdccA1srh8Thy3+LLIDou19ak1nZvkqYPXtzclV7q6ZYliLfU1+Ck7Pp3gHTRp6OQKjwA/NCzQ+V532jHQ6IqNmKUdPLXODN5fzT1Xi1e3YoBc7PSBWHm9MF5TrJrafqPmjnTXWDgj06bgsKAPkgE725Hzisy6fvgYxusR32FRaOWX+/VMw0xKZJzRC0/HnMjOQcMNdTtaDCQ41lb02BUsYq1tnCnDxCvhsBmaLuxuQ4eE6guw8BbFa0tuq0p92bje3gro9Y/IiIHYtlS7eE5h5OTB48voYdp091APjqbjqUpE7UTszHx915N8hfUCXcRfEd9uw8528SARa7xAyrHOl1Dgw82acbyWNuOyHrcjoZk2QHE9znD4Bwb8CblUnbTEpy3tLcm8NNUUpWPGjY/ziKk85xEABfgLYsnI9yrx8neZaQ0RLaK/bDbvNlaxg2WiF64+A5dbyTKrQqBzhsfq9JoY3CSgudGsbPruKFU+HdR4rxzomNqVybQ6zgW4pNB7R2nKAc12JjFVBOWUGidwZigtPCdoobqCkZVyQxsKrH4ON12MLEuBVL4idS/lpOZ/nxIJ93hSc2kU3DD53EIemSATArMtawjLPQGMW422THduALki+3mYlLVcfLyTgW9/ZJnWivzQyWlGMAh+NiRbN2wsM742GBtcpkpqVWnyuiLA24x4oKxzg0kKUSG44py3Qvsoj55GfGnlYjrHUPbBromdYyCjYoCjCpMw9V495z0PE1iKyGRGyxWxyFchs21nK0NEyBUSZeV5PpO3+eE3XV1BHUgS0toi2ivTyPBtMlkH9r4ghGNsnVfH6OqZTNNvWgxoPHQNSHnkn9F/Mh1gv8YKGB1Tfg+EX1MLsSQ539zL7439ZQ6oxMsSk3JWN5F7np/+QYbzOFbJRZdtH86SVGTC8lVeTMxI5aVADyHS5i/PB5VmS6dK/LE7aY/zq9gKdlp3KFCXdyKy4HHHxExBsgN8hqt+6MdHRIHzoGAfVknvJG/NSirD+Ru+39DHZwPiUZfEpjl6K+udSvYjY61dyWvcoqGght/OhgrpzvCgu8Z6qpYMqApr6svSMw/Bdbnr2dbG79SBQowLQyUCfyNdLBEuzGQ0KnqJOfY4V45n1mImk0/0JJmEr/QsLqsst34dKdxanlECpYS/9DrBexE4tX7CQra8/Jh3A88hbcO52mT5gLdt+7cRCBRbPsP+RFmdyR1kK3HtfrpOyskaVAWECQ4A9ESB9yJNbuMv9V58fH0EaeIsdwotgy17wcSaDjvMlJ2rBPsHvGGi1JZLwMn3Ul6YNnoF3hWC9Y8EayPvydcRxZaPR9bNpljOvpWH/PMNg7SBqWVfuKiLC8tNUuAZrQ5yytzG4blfTHl17o8kCrK93OOXvu8hPZjD0DzWMlIzwxVDAjBgkqhkiG9w0BCRUxFgQUe646CDth2BiwKM/jfjtCY+R9sZkwLQYJKoZIhvcNAQkUMSAeHgBhAG4AZAByAG8AaQBkAGQAZQBiAHUAZwBrAGUAeTBBMDEwDQYJYIZIAWUDBAIBBQAEIA+SoKok7wH9kwzsxaQMLlyIvMV7kgahOTANF9tKC9t/BAhkQoij7rgT6wICCAA=" | base64 -d > app/debug.keystore
            fi
            keytool -list -keystore app/debug.keystore -storepass android >/dev/null
            mkdir -p ~/.android
            cp app/debug.keystore ~/.android/debug.keystore
          fi

      - name: Compilar APK instalable
        env:
          SIGNING_STORE_PASSWORD: \${{ secrets.SIGNING_STORE_PASSWORD }}
          SIGNING_KEY_ALIAS: \${{ secrets.SIGNING_KEY_ALIAS }}
          SIGNING_KEY_PASSWORD: \${{ secrets.SIGNING_KEY_PASSWORD }}
        run: |
          if [ "\${USE_RELEASE_SIGNING:-}" = "true" ]; then
            gradle assembleRelease --no-daemon
          else
            gradle assembleDebug --no-daemon
          fi

      - name: Subir APK instalable
        uses: actions/upload-artifact@v4
        with:
          name: ${pascalName}-APK
          path: app/build/outputs/apk/*/*.apk
`;

  const readmeMd = `# ${displayTitle} (Android)

Launcher minimalista y ligero para Android escrito en **Kotlin + Jetpack Compose**, con sector de notificaciones reales, integración con Tiempo & Radar, selector de fuente meteorológica, iconos adaptados monocromáticos, modo claro/oscuro/E-Reader y dock intercambiable.

## Opción 1: Compilar el APK en GitHub (sin instalar Android Studio)
1. Crea un repositorio nuevo en GitHub y sube el contenido de esta carpeta (incluyendo \`.github/workflows/build-apk.yml\`).
2. Ve a la pestaña **Actions** de tu repositorio y espera ~2 minutos a que termine el flujo **Compilar ${displayTitle} APK**.
3. Descarga el artefacto **${pascalName}-APK**, pasa el APK a tu teléfono Android e instálalo.
4. Todas las compilaciones usan una firma fija determinista (o \`SIGNING_KEYSTORE_BASE64\` en Secrets) para que las futuras actualizaciones se instalen encima sin desinstalar.

## Opción 2: Compilar localmente en Android Studio
1. Abre esta carpeta directamente en **Android Studio** (Koala o superior).
2. Conecta tu teléfono por USB con **Depuración USB** activada y pulsa **Run**.
3. En tu teléfono, ve a **Ajustes > Aplicaciones > Aplicaciones predeterminadas > App de inicio** y selecciona **${displayTitle}**.
`;

  return [
    {
      path: `app/src/main/java/${pkgPath}/ui/LauncherScreen.kt`,
      title: 'LauncherScreen.kt',
      language: 'kotlin',
      description: 'Pantalla principal con reloj, clima (toca para Tiempo & Radar), sector de notificaciones, Fijadas + 3 Recientes y dock.',
      content: screenKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/ui/SettingsScreen.kt`,
      title: 'SettingsScreen.kt',
      language: 'kotlin',
      description: 'Menú de Opciones con selector de fuente meteorológica, app del clima, permisos de notificaciones, dock y tema.',
      content: settingsScreenKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/ui/LockScreen.kt`,
      title: 'LockScreen.kt',
      language: 'kotlin',
      description: 'Pantalla de bloqueo minimalista con clima y notificaciones reales.',
      content: lockScreenKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/service/SendaNotificationListener.kt`,
      title: 'SendaNotificationListener.kt',
      language: 'kotlin',
      description: 'Servicio NotificationListenerService para mostrar avisos reales y leer el clima desde Tiempo & Radar.',
      content: notificationListenerKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/service/NotificationStore.kt`,
      title: 'NotificationStore.kt',
      language: 'kotlin',
      description: 'Estado reactivo de notificaciones activas y acceso rápido a permisos de Android.',
      content: notificationStoreKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/data/WeatherRepository.kt`,
      title: 'WeatherRepository.kt',
      language: 'kotlin',
      description: 'Consulta Open-Meteo permitiendo elegir modelo (DWD ICON, ECMWF, NOAA GFS, MET Norway) por ciudad o GPS.',
      content: weatherRepositoryKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/data/LauncherPrefs.kt`,
      title: 'LauncherPrefs.kt',
      language: 'kotlin',
      description: 'Persistencia local de opciones, clima en caché, fijadas, dock y las últimas 3 recientes.',
      content: prefsKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/data/AppRepository.kt`,
      title: 'AppRepository.kt',
      language: 'kotlin',
      description: 'Carga aplicaciones instaladas, sus iconos en caché y gestiona el modo enfoque.',
      content: repositoryKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/classifier/AutoCategorizer.kt`,
      title: 'AutoCategorizer.kt',
      language: 'kotlin',
      description: 'Motor de clasificación automática en 4 niveles (overrides, prefijos, ApplicationInfo.category y palabras clave).',
      content: categorizerKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      title: 'MainActivity.kt',
      language: 'kotlin',
      description: 'Actividad HOME con carga de clima, lectura de notificaciones y permisos.',
      content: mainActivityKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/model/AppInfo.kt`,
      title: 'AppInfo.kt',
      language: 'kotlin',
      description: 'Modelos y enums de tema, letra, iconos, clima, notificaciones y configuración.',
      content: appInfoKt,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      title: 'AndroidManifest.xml',
      language: 'xml',
      description: 'Declara CATEGORY_HOME, icono adaptativo, permisos de red/ubicación y servicio de notificaciones.',
      content: manifestXml,
    },
    {
      path: 'app/src/main/res/drawable/ic_launcher_foreground.xml',
      title: 'ic_launcher_foreground.xml',
      language: 'xml',
      description: 'Emblema vectorial minimalista del icono del launcher.',
      content: iconForegroundXml,
    },
    {
      path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
      title: 'ic_launcher.xml',
      language: 'xml',
      description: 'Icono adaptativo principal de Android.',
      content: adaptiveIconXml,
    },
    {
      path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
      title: 'ic_launcher_round.xml',
      language: 'xml',
      description: 'Icono adaptativo redondo de Android.',
      content: adaptiveIconXml,
    },
    {
      path: 'app/src/main/res/values/colors.xml',
      title: 'colors.xml',
      language: 'xml',
      description: 'Color de fondo del icono adaptativo.',
      content: colorsXml,
    },
    {
      path: '.github/workflows/build-apk.yml',
      title: 'build-apk.yml (GitHub)',
      language: 'yaml',
      description: 'Flujo de GitHub Actions que compila el APK en la nube automáticamente.',
      content: githubWorkflowYml,
    },
    {
      path: 'app/build.gradle.kts',
      title: 'app/build.gradle.kts',
      language: 'gradle',
      description: 'Configuración de compilación del módulo app con Compose BOM y minificación R8.',
      content: gradleFile,
    },
    {
      path: 'build.gradle.kts',
      title: 'build.gradle.kts',
      language: 'gradle',
      description: 'Archivo Gradle raíz del proyecto Android.',
      content: rootBuildGradle,
    },
    {
      path: 'settings.gradle.kts',
      title: 'settings.gradle.kts',
      language: 'gradle',
      description: 'Repositorios de Google/Maven y definición del módulo :app.',
      content: settingsGradle,
    },
    {
      path: 'gradle.properties',
      title: 'gradle.properties',
      language: 'properties',
      description: 'Opciones de memoria JVM y AndroidX para Gradle.',
      content: gradleProperties,
    },
    {
      path: 'app/proguard-rules.pro',
      title: 'proguard-rules.pro',
      language: 'properties',
      description: 'Reglas de minificación R8 para mantener el APK compacto.',
      content: proguardRules,
    },
    {
      path: 'README.md',
      title: 'README.md',
      language: 'markdown',
      description: 'Guía rápida para compilar el APK en GitHub Actions o Android Studio.',
      content: readmeMd,
    },
  ];
}

function toKotlinEnum(cat: string): string {
  return cat
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}
