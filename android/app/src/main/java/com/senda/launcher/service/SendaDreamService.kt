package com.senda.launcher.service

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.os.Handler
import android.os.Looper
import android.service.dreams.DreamService
import android.text.format.DateFormat
import android.util.TypedValue
import android.view.View
import com.senda.launcher.data.LauncherPrefs
import com.senda.launcher.model.LauncherSettings
import com.senda.launcher.model.LauncherThemeMode
import com.senda.launcher.model.WeatherInfo
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

class SendaDreamService : DreamService() {

    private val handler = Handler(Looper.getMainLooper())
    private var dreamView: DreamClockWeatherView? = null
    private lateinit var prefs: LauncherPrefs
    private var currentSettings = LauncherSettings()
    private var cachedWeather: WeatherInfo? = null
    private var tickCount = 0

    private val tickRunnable = object : Runnable {
        override fun run() {
            tickCount++
            try {
                currentSettings = prefs.loadSettings()
                cachedWeather = prefs.loadCachedWeather()
            } catch (_: Throwable) {
            }
            dreamView?.updateState(currentSettings, cachedWeather, tickCount)
            handler.postDelayed(this, 15_000L)
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isInteractive = false
        isFullscreen = true
        isScreenBright = false

        prefs = LauncherPrefs(this)
        try {
            currentSettings = prefs.loadSettings()
            cachedWeather = prefs.loadCachedWeather()
        } catch (_: Throwable) {
        }

        val view = DreamClockWeatherView(this).apply {
            updateState(currentSettings, cachedWeather, tickCount)
        }
        dreamView = view
        setContentView(view)
    }

    override fun onDreamingStarted() {
        super.onDreamingStarted()
        handler.removeCallbacks(tickRunnable)
        handler.post(tickRunnable)
    }

    override fun onDreamingStopped() {
        handler.removeCallbacks(tickRunnable)
        super.onDreamingStopped()
    }

    override fun onDetachedFromWindow() {
        handler.removeCallbacks(tickRunnable)
        dreamView = null
        super.onDetachedFromWindow()
    }

    private class DreamClockWeatherView(context: Context) : View(context) {
        private var settings = LauncherSettings()
        private var weather: WeatherInfo? = null
        private var step = 0

        private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val dividerPaint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val iconPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
        }
        private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG)

        fun updateState(nextSettings: LauncherSettings, nextWeather: WeatherInfo?, tick: Int) {
            settings = nextSettings
            weather = nextWeather
            step = tick
            invalidate()
        }

        private fun dp(value: Float): Float =
            TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, resources.displayMetrics)

        private fun sp(value: Float): Float =
            TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, value, resources.displayMetrics)

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return

            val (bgColor, fgColor, mutedColor) = when (settings.theme) {
                LauncherThemeMode.CLARO -> Triple(0xFFF7F7F3.toInt(), 0xFF18181B.toInt(), 0xFF71717A.toInt())
                LauncherThemeMode.PIZARRA -> Triple(0xFF111317.toInt(), 0xFFF4F4F5.toInt(), 0xFF94A3B8.toInt())
                LauncherThemeMode.EREADER -> Triple(0xFFF0EEE6.toInt(), 0xFF1D1C18.toInt(), 0xFF5C584C.toInt())
                LauncherThemeMode.AMOLED -> Triple(0xFF000000.toInt(), 0xFFE4E4E7.toInt(), 0xFF71717A.toInt())
            }
            val typeface = if (settings.theme == LauncherThemeMode.EREADER) Typeface.SERIF else Typeface.SANS_SERIF
            val lightTypeface = Typeface.create(typeface, Typeface.NORMAL)

            bgPaint.color = bgColor
            canvas.drawRect(0f, 0f, w, h, bgPaint)

            // Desplazamiento sutil anti-quemado OLED
            val driftX = ((step % 5) - 2) * dp(4f)
            val driftY = (((step / 5) % 3) - 1) * dp(4f)
            canvas.save()
            canvas.translate(driftX, driftY)

            val now = Date()
            val pattern = if (DateFormat.is24HourFormat(context)) "HH:mm" else "hh:mm a"
            val timeText = runCatching { SimpleDateFormat(pattern, Locale.getDefault()).format(now) }.getOrDefault("--:--")
            val dateText = runCatching {
                SimpleDateFormat("EEEE, d MMMM", Locale("es")).format(now).replaceFirstChar { it.uppercase() }
            }.getOrDefault("")

            val wx = weather
            val tempValue = wx?.let {
                if (settings.weatherFahrenheit) (it.tempCelsius * 9.0 / 5.0 + 32.0).roundToInt() else it.tempCelsius
            }
            val tempUnit = if (settings.weatherFahrenheit) "°F" else "°C"

            val isHorizontal = w > h

            if (isHorizontal) {
                // Diseño horizontal Estación Reloj & Clima
                val leftCenterX = w * 0.27f
                val centerY = h * 0.50f

                textPaint.typeface = lightTypeface
                textPaint.color = fgColor
                textPaint.alpha = 225
                textPaint.textAlign = Paint.Align.CENTER
                textPaint.textSize = min(sp(84f), h * 0.25f)
                canvas.drawText(timeText, leftCenterX, centerY + dp(8f), textPaint)

                textPaint.color = mutedColor
                textPaint.alpha = 215
                textPaint.textSize = sp(16f)
                canvas.drawText(dateText, leftCenterX, centerY + dp(40f), textPaint)

                // Divisor vertical central
                dividerPaint.color = mutedColor
                dividerPaint.alpha = 55
                dividerPaint.strokeWidth = dp(1f)
                val divX = w * 0.50f
                canvas.drawLine(divX, h * 0.20f, divX, h * 0.80f, dividerPaint)

                // Panel derecho: Clima
                val rightStartX = w * 0.56f
                val iconSize = dp(60f)
                iconPaint.color = fgColor
                iconPaint.alpha = 215
                drawWeatherGlyph(
                    canvas = canvas,
                    condition = wx?.condition.orEmpty(),
                    left = rightStartX,
                    top = centerY - dp(54f),
                    size = iconSize
                )

                val infoX = rightStartX + iconSize + dp(18f)
                textPaint.textAlign = Paint.Align.LEFT
                textPaint.color = fgColor
                textPaint.alpha = 225
                textPaint.textSize = sp(42f)
                val tempLabel = if (tempValue != null) "$tempValue$tempUnit" else "--°"
                canvas.drawText(tempLabel, infoX, centerY - dp(16f), textPaint)

                textPaint.color = fgColor
                textPaint.alpha = 200
                textPaint.textSize = sp(16f)
                canvas.drawText(wx?.condition ?: "Sin datos recientes", infoX, centerY + dp(8f), textPaint)

                if (wx != null && wx.city.isNotBlank()) {
                    textPaint.color = mutedColor
                    textPaint.alpha = 200
                    textPaint.textSize = sp(13f)
                    canvas.drawText(wx.city, infoX, centerY + dp(28f), textPaint)
                }

                // Métricas inferiores
                val metricsY = centerY + dp(66f)
                val feelsValue = wx?.feelsLikeCelsius?.let {
                    if (settings.weatherFahrenheit) "${(it * 9.0 / 5.0 + 32.0).roundToInt()}°" else "$it°"
                } ?: "—"
                val humValue = wx?.humidityPercent?.let { "$it%" } ?: "—"
                val windValue = wx?.windKmh?.let { "$it km/h" } ?: "—"
                val colW = (w * 0.38f) / 3f

                drawMetric(canvas, "Sensación", feelsValue, rightStartX, metricsY, fgColor, mutedColor, typeface)
                drawMetric(canvas, "Humedad", humValue, rightStartX + colW, metricsY, fgColor, mutedColor, typeface)
                drawMetric(canvas, "Viento", windValue, rightStartX + colW * 2f, metricsY, fgColor, mutedColor, typeface)
            } else {
                // Diseño vertical compacto si el salvapantallas arranca en vertical
                val cx = w * 0.50f
                val cy = h * 0.43f

                textPaint.typeface = lightTypeface
                textPaint.color = fgColor
                textPaint.alpha = 225
                textPaint.textAlign = Paint.Align.CENTER
                textPaint.textSize = min(sp(74f), w * 0.21f)
                canvas.drawText(timeText, cx, cy, textPaint)

                textPaint.color = mutedColor
                textPaint.alpha = 210
                textPaint.textSize = sp(15f)
                canvas.drawText(dateText, cx, cy + dp(30f), textPaint)

                val summary = if (wx != null && tempValue != null) {
                    val cityPart = if (wx.city.isNotBlank()) " · ${wx.city}" else ""
                    "$tempValue$tempUnit · ${wx.condition}$cityPart"
                } else {
                    "Estación Reloj & Clima"
                }
                textPaint.color = fgColor
                textPaint.alpha = 185
                textPaint.textSize = sp(14f)
                canvas.drawText(summary, cx, cy + dp(68f), textPaint)
            }

            // Sugerencia discreta al pie
            textPaint.typeface = typeface
            textPaint.textAlign = Paint.Align.CENTER
            textPaint.color = mutedColor
            textPaint.alpha = 120
            textPaint.textSize = sp(11f)
            canvas.drawText("Toca la pantalla para salir del salvapantallas", w * 0.50f, h - dp(24f), textPaint)

            canvas.restore()
        }

        private fun drawMetric(
            canvas: Canvas,
            label: String,
            value: String,
            x: Float,
            y: Float,
            fgColor: Int,
            mutedColor: Int,
            typeface: Typeface
        ) {
            textPaint.typeface = typeface
            textPaint.textAlign = Paint.Align.LEFT
            textPaint.color = mutedColor
            textPaint.alpha = 185
            textPaint.textSize = sp(11f)
            canvas.drawText(label, x, y, textPaint)

            textPaint.color = fgColor
            textPaint.alpha = 215
            textPaint.textSize = sp(14f)
            canvas.drawText(value, x, y + dp(18f), textPaint)
        }

        private fun drawWeatherGlyph(canvas: Canvas, condition: String, left: Float, top: Float, size: Float) {
            val c = condition.lowercase(Locale.getDefault())
            iconPaint.strokeWidth = (size * 0.068f).coerceIn(dp(2f), dp(5f))

            fun drawCloud(offsetX: Float = 0f, offsetY: Float = 0f, scale: Float = 1f) {
                val sx = size * scale
                val sy = size * scale
                fun px(x: Float) = left + offsetX + sx * x
                fun py(y: Float) = top + offsetY + sy * y
                val path = Path().apply {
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
                canvas.drawPath(path, iconPaint)
            }

            when {
                c.contains("tormenta") -> {
                    drawCloud(size * 0.04f, -size * 0.06f, 0.88f)
                    val bolt = Path().apply {
                        moveTo(left + size * 0.52f, top + size * 0.58f)
                        lineTo(left + size * 0.40f, top + size * 0.76f)
                        lineTo(left + size * 0.56f, top + size * 0.76f)
                        lineTo(left + size * 0.44f, top + size * 0.94f)
                    }
                    canvas.drawPath(bolt, iconPaint)
                }
                c.contains("lluvia") || c.contains("llovizna") -> {
                    drawCloud(size * 0.04f, -size * 0.08f, 0.88f)
                    canvas.drawLine(left + size * 0.34f, top + size * 0.68f, left + size * 0.28f, top + size * 0.88f, iconPaint)
                    canvas.drawLine(left + size * 0.52f, top + size * 0.68f, left + size * 0.46f, top + size * 0.88f, iconPaint)
                    canvas.drawLine(left + size * 0.70f, top + size * 0.68f, left + size * 0.64f, top + size * 0.88f, iconPaint)
                }
                c.contains("nieve") -> {
                    val cx = left + size / 2f
                    val cy = top + size / 2f
                    val r = size * 0.34f
                    canvas.drawLine(cx - r, cy, cx + r, cy, iconPaint)
                    canvas.drawLine(cx, cy - r, cx, cy + r, iconPaint)
                    canvas.drawLine(cx - r * 0.7f, cy - r * 0.7f, cx + r * 0.7f, cy + r * 0.7f, iconPaint)
                    canvas.drawLine(cx - r * 0.7f, cy + r * 0.7f, cx + r * 0.7f, cy - r * 0.7f, iconPaint)
                }
                c.contains("niebla") -> {
                    canvas.drawLine(left + size * 0.16f, top + size * 0.32f, left + size * 0.84f, top + size * 0.32f, iconPaint)
                    canvas.drawLine(left + size * 0.24f, top + size * 0.52f, left + size * 0.76f, top + size * 0.52f, iconPaint)
                    canvas.drawLine(left + size * 0.16f, top + size * 0.72f, left + size * 0.84f, top + size * 0.72f, iconPaint)
                }
                c.contains("algo nublado") || c.contains("parcial") -> {
                    val sunCx = left + size * 0.69f
                    val sunCy = top + size * 0.30f
                    canvas.drawCircle(sunCx, sunCy, size * 0.14f, iconPaint)
                    for (deg in listOf(-90.0, -45.0, 0.0, 45.0, 225.0)) {
                        val rad = Math.toRadians(deg)
                        val r1 = size * 0.21f
                        val r2 = size * 0.27f
                        canvas.drawLine(
                            sunCx + (r1 * cos(rad)).toFloat(),
                            sunCy + (r1 * sin(rad)).toFloat(),
                            sunCx + (r2 * cos(rad)).toFloat(),
                            sunCy + (r2 * sin(rad)).toFloat(),
                            iconPaint
                        )
                    }
                    drawCloud(size * 0.02f, size * 0.16f, 0.84f)
                }
                c.contains("nublado") -> {
                    drawCloud(size * 0.02f, size * 0.05f, 0.96f)
                }
                else -> {
                    val cx = left + size / 2f
                    val cy = top + size / 2f
                    canvas.drawCircle(cx, cy, size * 0.20f, iconPaint)
                    for (i in 0 until 8) {
                        val angle = Math.toRadians((i * 45).toDouble())
                        val r1 = size * 0.30f
                        val r2 = size * 0.41f
                        canvas.drawLine(
                            cx + (r1 * cos(angle)).toFloat(),
                            cy + (r1 * sin(angle)).toFloat(),
                            cx + (r2 * cos(angle)).toFloat(),
                            cy + (r2 * sin(angle)).toFloat(),
                            iconPaint
                        )
                    }
                }
            }
        }
    }
}
