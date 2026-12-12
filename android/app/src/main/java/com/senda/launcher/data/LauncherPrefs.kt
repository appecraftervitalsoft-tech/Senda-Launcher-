package com.senda.launcher.data

import android.content.Context
import com.senda.launcher.model.ClockScaleMode
import com.senda.launcher.model.CustomAppCard
import com.senda.launcher.model.DrawerViewMode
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
        val themeName = safeString("theme", LauncherThemeMode.AMOLED.name)
        val fontName = safeString("font_scale", FontScaleMode.GRANDE.name)
        val clockName = safeString("clock_scale", ClockScaleMode.MEDIANO.name)
        val lockStyleName = safeString("lock_clock_style", LockClockStyleMode.IPHONE.name)
        val iconName = safeString("icon_style", IconStyleMode.ADAPTADO.name)
        val sourceName = safeString("weather_source", WeatherSourceMode.AUTO.name)
        val drawerModeName = safeString("drawer_mode", DrawerViewMode.CATEGORIES.name)

        val theme = LauncherThemeMode.entries.firstOrNull { it.name == themeName } ?: LauncherThemeMode.AMOLED
        val fontScale = FontScaleMode.entries.firstOrNull { it.name == fontName } ?: FontScaleMode.GRANDE
        val clockScale = ClockScaleMode.entries.firstOrNull { it.name == clockName } ?: ClockScaleMode.MEDIANO
        val lockClockStyle = LockClockStyleMode.entries.firstOrNull { it.name == lockStyleName } ?: LockClockStyleMode.IPHONE
        val iconStyle = IconStyleMode.entries.firstOrNull { it.name == iconName } ?: IconStyleMode.ADAPTADO
        val weatherSource = WeatherSourceMode.entries.firstOrNull { it.name == sourceName } ?: WeatherSourceMode.AUTO
        val drawerMode = DrawerViewMode.entries.firstOrNull { it.name == drawerModeName } ?: DrawerViewMode.CATEGORIES

        val dockRaw = safeString("dock_packages", "")
        val dockList = dockRaw.split("|").map { it.trim() }.filter { it.isNotEmpty() }
        val rawDockCount = safeInt("dock_count", 4)
        val dockCount = if (rawDockCount in listOf(0, 3, 4, 5)) rawDockCount else 4
        val customCards = parseCustomCards(safeNullableString("custom_cards_json"))

        return LauncherSettings(
            theme = theme,
            fontScale = fontScale,
            clockScale = clockScale,
            iconStyle = iconStyle,
            dockCount = dockCount,
            dockPackages = dockList,
            drawerMode = drawerMode,
            customCards = customCards,
            showRecents = safeBoolean("show_recents", true),
            showNotificationsPanel = safeBoolean("show_notifications_panel", true),
            focusMode = safeBoolean("focus_mode", false),
            lockScreenEnabled = false,
            fingerprintUnlock = false,
            lockClockStyle = lockClockStyle,
            showWeather = safeBoolean("show_weather", true),
            weatherBesideClock = safeBoolean("weather_beside_clock", false),
            weatherCity = safeString("weather_city", ""),
            weatherFahrenheit = safeBoolean("weather_fahrenheit", false),
            weatherSource = weatherSource,
            weatherAppPackage = safeString("weather_app_package", "de.wetteronline.wetterapp")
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

    fun hasSanitizedPinnedV2(): Boolean = safeBoolean("pinned_sanitized_v2", false)

    fun markSanitizedPinnedV2() {
        try {
            prefs.edit().putBoolean("pinned_sanitized_v2", true).apply()
        } catch (_: Throwable) {
        }
    }

    fun loadPinnedPackages(): Set<String> {
        val v3 = safeNullableString("pinned_packages_v3")
        if (v3 != null) {
            return v3.split("|")
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .toCollection(LinkedHashSet())
        }
        val legacy = try {
            prefs.getStringSet("pinned_packages", null)?.toSet()
        } catch (_: Throwable) {
            null
        } ?: emptySet()
        val sanitized = if (legacy.size > 12) {
            emptySet()
        } else {
            legacy.toCollection(LinkedHashSet())
        }
        savePinnedPackages(sanitized)
        return sanitized
    }

    fun savePinnedPackages(packages: Set<String>) {
        try {
            val ordered = packages.map { it.trim() }.filter { it.isNotEmpty() }.distinct()
            prefs.edit()
                .putString("pinned_packages_v3", ordered.joinToString("|"))
                .putStringSet("pinned_packages", HashSet(ordered))
                .apply()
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
