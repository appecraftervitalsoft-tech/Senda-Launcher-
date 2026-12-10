package com.senda.launcher.ui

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
import com.senda.launcher.model.AppNotificationItem
import com.senda.launcher.model.ClockScaleMode
import com.senda.launcher.model.LauncherThemeMode
import com.senda.launcher.model.LockClockStyleMode
import com.senda.launcher.model.WeatherInfo
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt
import kotlinx.coroutines.delay

@Composable
fun LockScreen(
    theme: LauncherThemeMode,
    clockScale: ClockScaleMode,
    lockClockStyle: LockClockStyleMode = LockClockStyleMode.IPHONE,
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
    val fontFamily = if (theme == LauncherThemeMode.EREADER) FontFamily.Serif else FontFamily.SansSerif
    val warmthTint = Color(0xFFD99B3A).copy(alpha = if (theme == LauncherThemeMode.EREADER) 0.11f else 0f)

    val timeFormat = remember { SimpleDateFormat("HH:mm", Locale.getDefault()) }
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
        val isCompact = lockClockStyle == LockClockStyleMode.COMPACTO
        val isIphone = lockClockStyle == LockClockStyleMode.IPHONE
        val isMinimal = lockClockStyle == LockClockStyleMode.MINIMAL
        val isEditorial = lockClockStyle == LockClockStyleMode.EDITORIAL
        val clockFont = if (isEditorial || theme == LauncherThemeMode.EREADER) {
            FontFamily.Serif
        } else {
            FontFamily.SansSerif
        }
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
                                    text = "$tempValue°",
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
                                    text = "$tempValue$tempUnit · ${weather.condition}",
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
                                    text = "$tempValue$tempUnit — ${weather.condition} · ${weather.city}",
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontStyle = FontStyle.Italic,
                                    fontFamily = FontFamily.Serif
                                )
                            }
                        }
                    }

                    else -> {
                        // Compacto: barra superior asimétrica (hora en negrita a la izquierda + clima a la derecha)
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
                                            text = "$tempValue$tempUnit",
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
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Menos pantalla, más foco",
                    color = mutedColor,
                    fontSize = 12.sp,
                    fontStyle = if (isEditorial) FontStyle.Italic else FontStyle.Normal,
                    fontFamily = if (isEditorial) FontFamily.Serif else fontFamily,
                    textAlign = if (isCompact) TextAlign.Start else TextAlign.Center
                )
            }
        }

        val notificationsBlock: @Composable (Modifier) -> Unit = { notifModifier ->
            Box(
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
                                text = "Notificaciones · ${notifications.size}",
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
                                    text = if (remaining == 1) "+ 1 notificación más" else "+ $remaining notificaciones más",
                                    color = mutedColor,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily
                                )
                            }
                        }
                    }
                }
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
                    Text(
                        text = "Teléfono",
                        color = mutedColor,
                        fontSize = 13.sp,
                        fontFamily = fontFamily,
                        modifier = Modifier.clickable(onClick = onQuickDialer).padding(12.dp)
                    )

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

                    Text(
                        text = "Cámara",
                        color = mutedColor,
                        fontSize = 13.sp,
                        fontFamily = fontFamily,
                        modifier = Modifier.clickable(onClick = onQuickCamera).padding(12.dp)
                    )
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

        if (theme == LauncherThemeMode.EREADER) {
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
