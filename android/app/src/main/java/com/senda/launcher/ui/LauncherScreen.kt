package com.senda.launcher.ui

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
import androidx.compose.foundation.combinedClickable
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
import com.senda.launcher.model.AppCategory
import com.senda.launcher.model.AppNotificationItem
import com.senda.launcher.model.CustomAppCard
import com.senda.launcher.model.DrawerViewMode
import com.senda.launcher.model.IconStyleMode
import com.senda.launcher.model.InstalledApp
import com.senda.launcher.model.LauncherSettings
import com.senda.launcher.model.LauncherThemeMode
import com.senda.launcher.model.WeatherInfo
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
    isDeskMode: Boolean = false,
    isDeskDimmed: Boolean = false,
    homeResetSignal: Int,
    clockTickMillis: Long = 0L,
    loadIcon: (String) -> ImageBitmap?,
    onDrawerOpenChange: (Boolean) -> Unit,
    onToggleDeskMode: (Boolean) -> Unit = {},
    onToggleDeskDim: () -> Unit = {},
    onOpenSettings: (String) -> Unit,
    onSwapDockSlot: (Int) -> Unit,
    onReorderDock: (List<String>) -> Unit,
    onUpdateSettings: (LauncherSettings) -> Unit,
    onClockClick: () -> Unit = {},
    onWeatherClick: () -> Unit,
    onOpenNotification: (AppNotificationItem) -> Unit,
    onDismissNotification: (String) -> Unit,
    onClearNotifications: () -> Unit,
    onRequestNotificationAccess: () -> Unit,
    onOpenRestrictedSettings: () -> Unit,
    onTogglePinned: (String) -> Unit = {},
    onLaunchApp: (String) -> Unit
) {
    val (bgColor, surfaceColor, fgColor, mutedColor) = when (settings.theme) {
        LauncherThemeMode.CLARO -> listOf(Color(0xFFF7F7F3), Color(0xFFFFFFFF), Color(0xFF18181B), Color(0xFF71717A))
        LauncherThemeMode.PIZARRA -> listOf(Color(0xFF111317), Color(0xFF1B1E24), Color(0xFFF4F4F5), Color(0xFF94A3B8))
        LauncherThemeMode.EREADER -> listOf(Color(0xFFF0EEE6), Color(0xFFEAE6D9), Color(0xFF1D1C18), Color(0xFF5C584C))
        LauncherThemeMode.AMOLED -> listOf(Color(0xFF000000), Color(0xFF0E0E10), Color(0xFFF4F4F5), Color(0xFF71717A))
    }
    val fontFamily = if (settings.theme == LauncherThemeMode.EREADER) FontFamily.Serif else FontFamily.SansSerif
    val warmthTint = Color(0xFFD99B3A).copy(alpha = if (settings.theme == LauncherThemeMode.EREADER) 0.11f else 0f)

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
    val haptics = LocalHapticFeedback.current
    val longSwipeOpenThresholdPx = with(density) { 108.dp.toPx() }
    val swipeCloseThresholdPx = with(density) { 96.dp.toPx() }
    var homeDragUpPx by remember { mutableFloatStateOf(0f) }
    var drawerDragDownPx by remember { mutableFloatStateOf(0f) }
    var pinFeedbackMessage by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(pinFeedbackMessage) {
        if (pinFeedbackMessage != null) {
            delay(1800L)
            pinFeedbackMessage = null
        }
    }

    val handleLongPressPin: (InstalledApp) -> Unit = { target ->
        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
        onTogglePinned(target.packageName)
        pinFeedbackMessage = if (target.isPinned) {
            "${target.label} quitada de fijadas"
        } else {
            "${target.label} fijada en inicio"
        }
    }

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

        if ((isLandscape || isDeskMode) && !isDrawerOpen) {
            // Modo horizontal: Estación reloj & clima a pantalla completa
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .systemBarsPadding()
                    .padding(horizontal = 28.dp, vertical = 18.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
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
                                .background(if (isDeskDimmed) fgColor else surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                .clickable { onToggleDeskDim() }
                                .padding(horizontal = 12.dp, vertical = 7.dp)
                        ) {
                            Text(
                                text = if (isDeskDimmed) "Brillo normal" else "Atenuar",
                                color = if (isDeskDimmed) surfaceColor else fgColor,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                                fontFamily = fontFamily
                            )
                        }
                        if (isDeskMode) {
                            Box(
                                modifier = Modifier
                                    .background(surfaceColor, RoundedCornerShape(10.dp))
                                    .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                    .clickable { onToggleDeskMode(false) }
                                    .padding(horizontal = 12.dp, vertical = 7.dp)
                            ) {
                                Text(
                                    text = "Salir",
                                    color = fgColor,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily
                                )
                            }
                        }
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
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(top = 12.dp)
                        .graphicsLayer { alpha = if (isDeskDimmed) 0.45f else 1f },
                    horizontalArrangement = Arrangement.spacedBy(28.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Columna izquierda: Gran reloj y fecha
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
                            softWrap = false,
                            modifier = Modifier.clickable(onClick = onClockClick)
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

                    // Columna derecha: Estación meteorológica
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
                                    text = if (tempValue != null) "$tempValue$tempUnit" else "--°",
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
                                value = if (feelsLikeValue != null) "$feelsLikeValue°" else "—",
                                fgColor = fgColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f)
                            )
                            WeatherMetricCell(
                                label = "Humedad",
                                value = weather?.humidityPercent?.let { "$it%" } ?: "—",
                                fgColor = fgColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                modifier = Modifier.weight(1f)
                            )
                            WeatherMetricCell(
                                label = "Viento",
                                value = weather?.windKmh?.let { "$it km/h" } ?: "—",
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
                                        value = "$minValue° / $maxValue°",
                                        fgColor = fgColor,
                                        mutedColor = mutedColor,
                                        fontFamily = fontFamily,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                                if (weather?.pressureHpa != null) {
                                    WeatherMetricCell(
                                        label = "Presión",
                                        value = "${weather.pressureHpa} hPa",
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
        // Pantalla Principal Limpia (sin categorías)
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
            // Cabecera: Reloj + Fecha + Clima + Opciones y Bloquear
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
                                "$dateLabel · ${weather.city}"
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
                            Box(
                                modifier = Modifier
                                    .background(surfaceColor, RoundedCornerShape(10.dp))
                                    .border(1.dp, mutedColor.copy(alpha = 0.3f), RoundedCornerShape(10.dp))
                                    .clickable { onToggleDeskMode(true) }
                                    .padding(8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                DeskStationIcon(tint = fgColor, size = 18.dp)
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
                            softWrap = false,
                            modifier = Modifier.clickable(onClick = onClockClick)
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
                                    text = if (tempValue != null) "$tempValue$tempUnit" else "Clima",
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
                            letterSpacing = (-1).sp,
                            modifier = Modifier.clickable(onClick = onClockClick)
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
                                "$tempValue$tempUnit · ${weather.condition} · ${weather.city}"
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
                        Box(
                            modifier = Modifier
                                .background(surfaceColor, RoundedCornerShape(10.dp))
                                .border(1.dp, mutedColor.copy(alpha = 0.3f), RoundedCornerShape(10.dp))
                                .clickable { onToggleDeskMode(true) }
                                .padding(8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            DeskStationIcon(
                                tint = fgColor,
                                size = 18.dp
                            )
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
                    items(visibleApps, key = { "home_search_${it.packageName}" }) { app ->
                        AppRow(
                            app = app,
                            subtitle = if (app.isPinned) "Fijada · ${app.category.labelEs}" else app.category.labelEs,
                            itemSp = itemSp,
                            fgColor = fgColor,
                            surfaceColor = surfaceColor,
                            mutedColor = mutedColor,
                            iconStyle = settings.iconStyle,
                            fontFamily = fontFamily,
                            loadIcon = loadIcon,
                            onLongClick = { handleLongPressPin(app) },
                            onClick = { onLaunchApp(app.packageName) }
                        )
                    }
                } else {
                    // Fijadas (solo si hay apps fijadas) + Recientes
                    if (pinnedApps.isNotEmpty() || settings.showRecents) {
                        item(key = "pinned_and_recents") {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(16.dp),
                                verticalAlignment = Alignment.Top
                            ) {
                                if (pinnedApps.isNotEmpty()) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = "Fijadas",
                                                color = mutedColor,
                                                fontSize = 12.sp,
                                                fontFamily = fontFamily
                                            )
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

                                        pinnedApps.take(6).forEach { app ->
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
                                                onLongClick = { handleLongPressPin(app) },
                                                onClick = { onLaunchApp(app.packageName) }
                                            )
                                        }
                                    }
                                }

                                if (settings.showRecents) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = "Recientes",
                                                color = mutedColor,
                                                fontSize = 12.sp,
                                                fontFamily = fontFamily
                                            )
                                            if (pinnedApps.isEmpty()) {
                                                Text(
                                                    text = "Fijar apps",
                                                    color = fgColor.copy(alpha = 0.8f),
                                                    fontSize = 12.sp,
                                                    fontWeight = FontWeight.Medium,
                                                    fontFamily = fontFamily,
                                                    modifier = Modifier
                                                        .clickable { onOpenSettings("pinned") }
                                                        .padding(horizontal = 4.dp, vertical = 2.dp)
                                                )
                                            }
                                        }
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
                                                    onLongClick = { handleLongPressPin(app) },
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
                    } else {
                        item(key = "pin_apps_shortcut") {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onOpenSettings("pinned") }
                                    .padding(vertical = 6.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Fijadas",
                                    color = mutedColor,
                                    fontSize = 12.sp,
                                    fontFamily = fontFamily
                                )
                                Text(
                                    text = "Fijar apps",
                                    color = fgColor.copy(alpha = 0.8f),
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium,
                                    fontFamily = fontFamily
                                )
                            }
                            HorizontalDivider(
                                modifier = Modifier.padding(vertical = 8.dp),
                                color = mutedColor.copy(alpha = 0.18f)
                            )
                        }
                    }

                    // Sector aparte de Notificaciones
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
                                            "Notificaciones (${notifications.size})"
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
                                                text = "1) Tocá aquí para habilitar Senda Notificaciones.",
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
                                                        text = "${notif.appLabel} · ${notif.title}",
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

            // Indicador sutil del cajón de apps (desliz largo hacia arriba o toque)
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

            // Búsqueda rápida en zona del pulgar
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
                    textStyle = TextStyle(
                        color = fgColor,
                        fontSize = itemSp.coerceAtMost(20).sp,
                        fontFamily = fontFamily
                    ),
                    cursorBrush = SolidColor(fgColor),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // Dock inferior de 3, 4 o 5 iconos (mantener y deslizar para reordenar, mantener sin mover para cambiar)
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

        // Cajón de apps con todas las categorías (desliz largo hacia arriba)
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
                // Cabecera del cajón + arrastre hacia abajo para cerrar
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
                                text = "${visibleApps.size} aplicaciones",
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
                        items(visibleApps, key = { "drawer_q_${it.packageName}" }) { app ->
                            AppRow(
                                app = app,
                                subtitle = if (app.isPinned) "Fijada · ${app.category.labelEs}" else app.category.labelEs,
                                itemSp = itemSp,
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                iconStyle = settings.iconStyle,
                                fontFamily = fontFamily,
                                loadIcon = loadIcon,
                                onLongClick = { handleLongPressPin(app) },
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
                                                "Tarjeta ${settings.customCards.size + 1}"
                                            }
                                            val updatedCards = if (editingCardId == "new") {
                                                settings.customCards + CustomAppCard(
                                                    id = "card_${System.currentTimeMillis()}",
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
                                text = "Apps seleccionadas: ${cardAppsDraft.size}",
                                color = mutedColor,
                                fontSize = 12.sp,
                                fontFamily = fontFamily
                            )

                            LazyColumn(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                items(cardPickerApps, key = { "card_pick_${it.packageName}" }) { app ->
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
                                            "${settings.customCards.size} ${if (settings.customCards.size == 1) "tarjeta" else "tarjetas"}"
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
                                items(settings.customCards, key = { "card_${it.id}" }) { card ->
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
                                                    text = "${cardApps.size} ${if (cardApps.size == 1) "app" else "apps"}",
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
                            items(visibleApps, key = { "drawer_${it.packageName}" }) { app ->
                                AppRow(
                                    app = app,
                                    subtitle = if (app.isPinned) "Fijada · ${app.category.labelEs}" else app.category.labelEs,
                                    itemSp = itemSp,
                                    fgColor = fgColor,
                                    surfaceColor = surfaceColor,
                                    mutedColor = mutedColor,
                                    iconStyle = settings.iconStyle,
                                    fontFamily = fontFamily,
                                    loadIcon = loadIcon,
                                    onLongClick = { handleLongPressPin(app) },
                                    onClick = {
                                        onDrawerOpenChange(false)
                                        onLaunchApp(app.packageName)
                                    }
                                )
                            }
                        } else {
                            groupedByCategory.forEach { (category, categoryApps) ->
                                val isExpanded = expandedCategory == category
                                item(key = "drawer_cat_${category.name}") {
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
                                            text = "${categoryApps.size}",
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
                                                    subtitle = if (app.isPinned) "Fijada" else null,
                                                    itemSp = itemSp,
                                                    fgColor = fgColor.copy(alpha = 0.92f),
                                                    surfaceColor = surfaceColor,
                                                    mutedColor = mutedColor,
                                                    iconStyle = settings.iconStyle,
                                                    fontFamily = fontFamily,
                                                    loadIcon = loadIcon,
                                                    onLongClick = { handleLongPressPin(app) },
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

                // Buscador en el cajón (oculto mientras se edita una tarjeta)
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
                            textStyle = TextStyle(
                                color = fgColor,
                                fontSize = itemSp.coerceAtMost(20).sp,
                                fontFamily = fontFamily
                            ),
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

        if (pinFeedbackMessage != null) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .systemBarsPadding()
                    .padding(bottom = 86.dp)
                    .background(fgColor, RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 8.dp)
            ) {
                Text(
                    text = pinFeedbackMessage.orEmpty(),
                    color = surfaceColor,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                    fontFamily = fontFamily
                )
            }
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
private fun DeskStationIcon(
    tint: Color,
    size: Dp = 18.dp
) {
    Canvas(modifier = Modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val stroke = (w * 0.11f).coerceAtLeast(1.6f)
        val strokeStyle = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round)
        val frame = Path().apply {
            moveTo(w * 0.14f, h * 0.24f)
            lineTo(w * 0.86f, h * 0.24f)
            lineTo(w * 0.86f, h * 0.72f)
            lineTo(w * 0.14f, h * 0.72f)
            close()
        }
        drawPath(path = frame, color = tint, style = strokeStyle)
        // Base del reloj de mesa
        drawLine(tint, Offset(w * 0.34f, h * 0.84f), Offset(w * 0.66f, h * 0.84f), stroke, StrokeCap.Round)
        drawLine(tint, Offset(w * 0.50f, h * 0.72f), Offset(w * 0.50f, h * 0.84f), stroke, StrokeCap.Round)
        // Agujas del reloj en el centro izquierdo + línea clima a la derecha
        val cx = w * 0.36f
        val cy = h * 0.48f
        drawLine(tint, Offset(cx, cy), Offset(cx, cy - h * 0.12f), stroke, StrokeCap.Round)
        drawLine(tint, Offset(cx, cy), Offset(cx + w * 0.09f, cy + h * 0.04f), stroke, StrokeCap.Round)
        drawCircle(color = tint, radius = stroke * 1.15f, center = Offset(w * 0.66f, h * 0.45f), style = strokeStyle)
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

@OptIn(ExperimentalFoundationApi::class)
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
    onLongClick: (() -> Unit)? = null,
    onClick: () -> Unit
) {
    val adjustedSp = if (compact) (itemSp - 2).coerceAtLeast(12) else itemSp
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .combinedClickable(
                onClick = onClick,
                onLongClick = onLongClick
            )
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
                Image(
                    bitmap = bitmap,
                    contentDescription = null,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                Text(text = fallbackInitial, color = fgColor, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
