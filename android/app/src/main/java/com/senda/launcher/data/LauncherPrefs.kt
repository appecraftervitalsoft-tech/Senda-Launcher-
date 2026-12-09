package com.senda.launcher.data

import android.content.Context
import com.senda.launcher.model.AppCardItem
import com.senda.launcher.model.ClockScaleMode
import com.senda.launcher.model.FontScaleMode
import com.senda.launcher.model.IconStyleMode
import com.senda.launcher.model.LauncherSettings
import com.senda.launcher.model.LauncherThemeMode
import com.senda.launcher.model.LockClockStyleMode
import com.senda.launcher.model.SavedWebShortcut
import com.senda.launcher.model.WeatherInfo
import com.senda.launcher.model.WeatherSourceMode
import org.json.JSONArray
import org.json.JSONObject

class LauncherPrefs(context: Context) {

    private val prefs = context.getSharedPreferences("senda_launcher_prefs", Context.MODE_PRIVATE)

    fun loadSettings(): LauncherSettings {
        val themeName = prefs.getString("theme", LauncherThemeMode.AMOLED.name) ?: LauncherThemeMode.AMOLED.name
        val fontName = prefs.getString("font_scale", FontScaleMode.GRANDE.name) ?: FontScaleMode.GRANDE.name
        val clockName = prefs.getString("clock_scale", ClockScaleMode.MEDIANO.name) ?: ClockScaleMode.MEDIANO.name
        val lockStyleName = prefs.getString("lock_clock_style", LockClockStyleMode.IPHONE.name) ?: LockClockStyleMode.IPHONE.name
        val iconName = prefs.getString("icon_style", IconStyleMode.ADAPTADO.name) ?: IconStyleMode.ADAPTADO.name
        val sourceName = prefs.getString("weather_source", WeatherSourceMode.AUTO.name) ?: WeatherSourceMode.AUTO.name

        val theme = LauncherThemeMode.entries.firstOrNull { it.name == themeName } ?: LauncherThemeMode.AMOLED
        val fontScale = FontScaleMode.entries.firstOrNull { it.name == fontName } ?: FontScaleMode.GRANDE
        val clockScale = ClockScaleMode.entries.firstOrNull { it.name == clockName } ?: ClockScaleMode.MEDIANO
        val lockClockStyle = LockClockStyleMode.entries.firstOrNull { it.name == lockStyleName } ?: LockClockStyleMode.IPHONE
        val iconStyle = IconStyleMode.entries.firstOrNull { it.name == iconName } ?: IconStyleMode.ADAPTADO
        val weatherSource = WeatherSourceMode.entries.firstOrNull { it.name == sourceName } ?: WeatherSourceMode.AUTO

        val dockRaw = prefs.getString("dock_packages", "") ?: ""
        val dockList = dockRaw.split("|").map { it.trim() }.filter { it.isNotEmpty() }
        val drawerModeRaw = prefs.getString("drawer_view_mode", "categories") ?: "categories"
        val drawerViewMode = if (drawerModeRaw in listOf("categories", "az", "cards")) drawerModeRaw else "categories"

        return LauncherSettings(
            theme = theme,
            fontScale = fontScale,
            clockScale = clockScale,
            iconStyle = iconStyle,
            dockCount = prefs.getInt("dock_count", 4),
            dockPackages = dockList,
            drawerViewMode = drawerViewMode,
            showRecents = prefs.getBoolean("show_recents", true),
            showNotificationsPanel = prefs.getBoolean("show_notifications_panel", true),
            focusMode = prefs.getBoolean("focus_mode", false),
            lockScreenEnabled = prefs.getBoolean("lock_enabled", true),
            fingerprintUnlock = prefs.getBoolean("fingerprint_unlock", true),
            lockClockStyle = lockClockStyle,
            showWeather = prefs.getBoolean("show_weather", true),
            weatherBesideClock = prefs.getBoolean("weather_beside_clock", false),
            weatherCity = prefs.getString("weather_city", "") ?: "",
            weatherFahrenheit = prefs.getBoolean("weather_fahrenheit", false),
            weatherSource = weatherSource,
            weatherAppPackage = prefs.getString("weather_app_package", "de.wetteronline.wetterapp")
                ?: "de.wetteronline.wetterapp"
        )
    }

    fun saveSettings(settings: LauncherSettings) {
        prefs.edit()
            .putString("theme", settings.theme.name)
            .putString("font_scale", settings.fontScale.name)
            .putString("clock_scale", settings.clockScale.name)
            .putString("lock_clock_style", settings.lockClockStyle.name)
            .putString("icon_style", settings.iconStyle.name)
            .putInt("dock_count", settings.dockCount)
            .putString("dock_packages", settings.dockPackages.joinToString("|"))
            .putString("drawer_view_mode", settings.drawerViewMode)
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
    }

    fun loadPinnedPackages(): Set<String> {
        val saved = prefs.getStringSet("pinned_packages", null)
        return saved ?: setOf(
            "com.google.android.dialer",
            "com.whatsapp",
            "notion.id",
            "com.google.android.calendar",
            "com.spotify.music",
            "com.android.camera2"
        )
    }

    fun savePinnedPackages(packages: Set<String>) {
        prefs.edit().putStringSet("pinned_packages", packages).apply()
    }

    fun loadRecentPackages(): List<String> {
        val raw = prefs.getString("recent_packages", "") ?: ""
        return raw.split("|").map { it.trim() }.filter { it.isNotEmpty() }
    }

    fun recordLaunch(packageName: String): List<String> {
        val current = loadRecentPackages().filter { it != packageName }
        val updated = (listOf(packageName) + current).take(3)
        prefs.edit().putString("recent_packages", updated.joinToString("|")).apply()
        return updated
    }

    fun loadCachedWeather(): WeatherInfo? {
        if (!prefs.contains("wx_temp")) return null
        val condition = prefs.getString("wx_cond", null) ?: return null
        val city = prefs.getString("wx_city", null) ?: return null
        val ts = prefs.getLong("wx_ts", 0L)
        return WeatherInfo(
            tempCelsius = prefs.getInt("wx_temp", 20),
            condition = condition,
            city = city,
            updatedAtMillis = ts,
            feelsLikeCelsius = if (prefs.contains("wx_feels")) prefs.getInt("wx_feels", 20) else null,
            humidityPercent = if (prefs.contains("wx_hum")) prefs.getInt("wx_hum", 50) else null,
            windKmh = if (prefs.contains("wx_wind")) prefs.getInt("wx_wind", 0) else null,
            pressureHpa = if (prefs.contains("wx_press")) prefs.getInt("wx_press", 1013) else null,
            tempMinCelsius = if (prefs.contains("wx_min")) prefs.getInt("wx_min", 15) else null,
            tempMaxCelsius = if (prefs.contains("wx_max")) prefs.getInt("wx_max", 25) else null
        )
    }

    fun saveCachedWeather(info: WeatherInfo) {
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
    }

    fun loadWebShortcuts(): List<SavedWebShortcut> {
        val raw = prefs.getString("web_shortcuts_json", null) ?: return emptyList()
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
            list
        } catch (_: Exception) {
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
    }

    fun loadAppCards(): List<AppCardItem> {
        val raw = prefs.getString("app_cards_json", null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val result = mutableListOf<AppCardItem>()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val id = obj.optString("id").trim()
                val title = obj.optString("title").trim()
                val pkgsJson = obj.optJSONArray("packageNames") ?: JSONArray()
                val pkgs = mutableListOf<String>()
                for (j in 0 until pkgsJson.length()) {
                    val pkg = pkgsJson.optString(j).trim()
                    if (pkg.isNotEmpty()) pkgs.add(pkg)
                }
                if (id.isNotEmpty() && title.isNotEmpty()) {
                    result.add(AppCardItem(id = id, title = title, packageNames = pkgs))
                }
            }
            result
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveAppCards(cards: List<AppCardItem>) {
        val arr = JSONArray()
        cards.forEach { card ->
            val pkgArr = JSONArray()
            card.packageNames.forEach { pkgArr.put(it) }
            arr.put(
                JSONObject().apply {
                    put("id", card.id)
                    put("title", card.title)
                    put("packageNames", pkgArr)
                }
            )
        }
        prefs.edit().putString("app_cards_json", arr.toString()).apply()
    }
}
