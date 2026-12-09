package com.senda.launcher.data

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import com.senda.launcher.model.WeatherInfo
import com.senda.launcher.model.WeatherSourceMode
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
                "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto"
            val modelSuffix = source.apiModel?.let { "&models=$it" } ?: ""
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
        val url = "https://geocoding-api.open-meteo.com/v1/search?name=$encoded&count=1&language=es&format=json"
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
