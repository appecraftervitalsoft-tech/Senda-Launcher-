package com.senda.launcher.model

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
    val theme: LauncherThemeMode = LauncherThemeMode.AMOLED,
    val fontScale: FontScaleMode = FontScaleMode.GRANDE,
    val clockScale: ClockScaleMode = ClockScaleMode.MEDIANO,
    val iconStyle: IconStyleMode = IconStyleMode.ADAPTADO,
    val dockCount: Int = 4,
    val dockPackages: List<String> = emptyList(),
    val drawerMode: DrawerViewMode = DrawerViewMode.CATEGORIES,
    val customCards: List<CustomAppCard> = emptyList(),
    val showRecents: Boolean = true,
    val showNotificationsPanel: Boolean = true,
    val focusMode: Boolean = false,
    val lockScreenEnabled: Boolean = false,
    val fingerprintUnlock: Boolean = false,
    val lockClockStyle: LockClockStyleMode = LockClockStyleMode.IPHONE,
    val showWeather: Boolean = true,
    val weatherBesideClock: Boolean = false,
    val weatherCity: String = "",
    val weatherFahrenheit: Boolean = false,
    val weatherSource: WeatherSourceMode = WeatherSourceMode.AUTO,
    val weatherAppPackage: String = "de.wetteronline.wetterapp"
)
