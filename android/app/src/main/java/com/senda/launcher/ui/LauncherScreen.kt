package com.senda.launcher.ui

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
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.senda.launcher.model.AppCategory
import com.senda.launcher.model.AppNotificationItem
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
    loadIcon: (String) -> ImageBitmap?,
    onDrawerOpenChange: (Boolean) -> Unit,
    onOpenSettings: (String) -> Unit,
    onSwapDockSlot: (Int) -> Unit,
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
    val warmthTint = Color(0xFFD99B3A).copy(alpha = if (settings.theme == LauncherThemeMode.EREADER) 0.11f else 0f)

    val itemSp = settings.fontScale.itemSp
    val categorySp = settings.fontScale.categorySp
    val clockSp = settings.clockScale.homeSp

    var query by remember { mutableStateOf("") }
    var drawerMode by remember { mutableStateOf("categories") }
    var expandedCategory by remember { mutableStateOf<AppCategory?>(null) }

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
        } else {
            drawerListState.scrollToItem(0)
        }
    }

    val visibleApps = remember(apps, query) {
        apps.filter { !it.isHidden && (query.isBlank() || it.label.contains(query, ignoreCase = true)) }
    }

    val pinnedApps = remember(apps) { apps.filter { !it.isHidden && it.isPinned } }
    val groupedByCategory = remember(visibleApps) {
        visibleApps.groupBy { it.category }.toSortedMap(compareBy { it.ordinal })
    }

    val timeFormat = remember { SimpleDateFormat("HH:mm", Locale.getDefault()) }
    val dateFormat = remember { SimpleDateFormat("EEEE, d MMMM", Locale("es")) }
    val now = remember { Date() }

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
            Row(
                modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                    val dateLabel = dateFormat.format(now).replaceFirstChar { it.uppercase() }
                    val tempValue = weather?.let {
                        if (settings.weatherFahrenheit) {
                            (it.tempCelsius * 9.0 / 5.0 + 32.0).roundToInt()
                        } else {
                            it.tempCelsius
                        }
                    }
                    val tempUnit = if (settings.weatherFahrenheit) "°F" else "°C"

                    if (settings.showWeather && settings.weatherBesideClock) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Text(
                                text = timeFormat.format(now),
                                color = fgColor,
                                fontSize = clockSp.sp,
                                lineHeight = (clockSp + 4).sp,
                                fontFamily = fontFamily,
                                fontWeight = FontWeight.Light,
                                letterSpacing = (-1).sp,
                                maxLines = 1,
                                softWrap = false
                            )
                            Row(
                                modifier = Modifier
                                    .weight(1f, fill = false)
                                    .clickable(onClick = onWeatherClick),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                WeatherStatusIcon(
                                    condition = weather?.condition ?: "",
                                    tint = fgColor.copy(alpha = 0.88f),
                                    size = 36.dp
                                )
                                Column {
                                    Text(
                                        text = if (tempValue != null) "$tempValue$tempUnit" else "Clima",
                                        color = fgColor,
                                        fontSize = 20.sp,
                                        lineHeight = 22.sp,
                                        fontFamily = fontFamily,
                                        fontWeight = FontWeight.Light,
                                        maxLines = 1
                                    )
                                    Text(
                                        text = weather?.condition ?: "Toca para ver",
                                        color = mutedColor,
                                        fontSize = 11.sp,
                                        fontFamily = fontFamily,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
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
                            modifier = Modifier.padding(top = 4.dp)
                        )
                    } else {
                        Text(
                            text = timeFormat.format(now),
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
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (settings.lockScreenEnabled) {
                        Box(
                            modifier = Modifier
                                .border(1.dp, mutedColor.copy(alpha = 0.25f), RoundedCornerShape(10.dp))
                                .clickable(onClick = onLockNow)
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = "Bloquear",
                                color = mutedColor,
                                fontSize = 12.sp,
                                fontFamily = fontFamily
                            )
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

            LazyColumn(
                state = homeListState,
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (query.isNotBlank()) {
                    items(visibleApps, key = { "home_search_${it.packageName}" }) { app ->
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
                    // Fijadas + Recientes (2 columnas)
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

                                    if (pinnedApps.isEmpty()) {
                                        Text(
                                            text = "Toca Editar para fijar apps",
                                            color = mutedColor,
                                            fontSize = 13.sp,
                                            fontFamily = fontFamily,
                                            modifier = Modifier
                                                .clickable { onOpenSettings("pinned") }
                                                .padding(vertical = 8.dp)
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

            // Dock inferior de 3, 4 o 5 iconos (mantener pulsado para cambiar)
            if (settings.dockCount > 0 && dockApps.isNotEmpty()) {
                val dockIconStyle = if (settings.iconStyle == IconStyleMode.ORIGINAL) {
                    IconStyleMode.ORIGINAL
                } else {
                    IconStyleMode.ADAPTADO
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 12.dp),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    dockApps.take(settings.dockCount).forEachIndexed { slotIndex, app ->
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(12.dp))
                                .combinedClickable(
                                    onClick = { onLaunchApp(app.packageName) },
                                    onLongClick = { onSwapDockSlot(slotIndex) }
                                )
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
                        modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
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

                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                            DrawerModePill(
                                label = "Categorías",
                                selected = drawerMode == "categories",
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                onClick = { drawerMode = "categories" }
                            )
                            DrawerModePill(
                                label = "A–Z",
                                selected = drawerMode == "az",
                                fgColor = fgColor,
                                surfaceColor = surfaceColor,
                                mutedColor = mutedColor,
                                fontFamily = fontFamily,
                                onClick = { drawerMode = "az" }
                            )
                            Text(
                                text = "Cerrar",
                                color = mutedColor,
                                fontSize = 13.sp,
                                fontFamily = fontFamily,
                                modifier = Modifier
                                    .clickable { onDrawerOpenChange(false) }
                                    .padding(start = 6.dp, top = 6.dp, bottom = 6.dp)
                            )
                        }
                    }
                }

                HorizontalDivider(color = mutedColor.copy(alpha = 0.2f))

                LazyColumn(
                    state = drawerListState,
                    modifier = Modifier.weight(1f).padding(top = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(2.dp)
                ) {
                    if (query.isNotBlank() || drawerMode == "az") {
                        items(visibleApps, key = { "drawer_${it.packageName}" }) { app ->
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
                            item(key = "drawer_cat_${category.name}") {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable { expandedCategory = if (isExpanded) null else category }
                                        .padding(vertical = 10.dp),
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

                // Buscador en el cajón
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
fun WeatherStatusIcon(
    condition: String,
    tint: Color,
    size: Dp = 16.dp
) {
    val c = condition.lowercase(Locale.getDefault())
    Canvas(modifier = Modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val stroke = (w * 0.11f).coerceAtLeast(1.8f)

        fun drawCloud(topY: Float, scale: Float = 1f) {
            val cw = w * scale
            val ch = h * scale
            val left = (w - cw) / 2f
            drawCircle(
                color = tint,
                radius = cw * 0.22f,
                center = Offset(left + cw * 0.48f, topY + ch * 0.34f),
                style = Stroke(width = stroke)
            )
            drawCircle(
                color = tint,
                radius = cw * 0.16f,
                center = Offset(left + cw * 0.28f, topY + ch * 0.44f),
                style = Stroke(width = stroke)
            )
            drawLine(
                color = tint,
                start = Offset(left + cw * 0.22f, topY + ch * 0.58f),
                end = Offset(left + cw * 0.78f, topY + ch * 0.58f),
                strokeWidth = stroke,
                cap = StrokeCap.Round
            )
        }

        when {
            c.contains("tormenta") -> {
                drawCloud(topY = 0f, scale = 0.9f)
                drawLine(tint, Offset(w * 0.52f, h * 0.56f), Offset(w * 0.40f, h * 0.78f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.40f, h * 0.78f), Offset(w * 0.58f, h * 0.78f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.58f, h * 0.78f), Offset(w * 0.46f, h * 0.96f), stroke, StrokeCap.Round)
            }
            c.contains("lluvia") || c.contains("llovizna") -> {
                drawCloud(topY = 0f, scale = 0.9f)
                drawLine(tint, Offset(w * 0.34f, h * 0.68f), Offset(w * 0.28f, h * 0.9f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.52f, h * 0.68f), Offset(w * 0.46f, h * 0.9f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.70f, h * 0.68f), Offset(w * 0.64f, h * 0.9f), stroke, StrokeCap.Round)
            }
            c.contains("nieve") -> {
                val cx = w / 2f
                val cy = h / 2f
                val r = w * 0.36f
                drawLine(tint, Offset(cx - r, cy), Offset(cx + r, cy), stroke, StrokeCap.Round)
                drawLine(tint, Offset(cx, cy - r), Offset(cx, cy + r), stroke, StrokeCap.Round)
                drawLine(tint, Offset(cx - r * 0.7f, cy - r * 0.7f), Offset(cx + r * 0.7f, cy + r * 0.7f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(cx - r * 0.7f, cy + r * 0.7f), Offset(cx + r * 0.7f, cy - r * 0.7f), stroke, StrokeCap.Round)
            }
            c.contains("niebla") -> {
                drawLine(tint, Offset(w * 0.14f, h * 0.30f), Offset(w * 0.86f, h * 0.30f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.22f, h * 0.52f), Offset(w * 0.78f, h * 0.52f), stroke, StrokeCap.Round)
                drawLine(tint, Offset(w * 0.14f, h * 0.74f), Offset(w * 0.86f, h * 0.74f), stroke, StrokeCap.Round)
            }
            c.contains("algo nublado") || c.contains("parcial") -> {
                drawCircle(
                    color = tint,
                    radius = w * 0.18f,
                    center = Offset(w * 0.68f, h * 0.30f),
                    style = Stroke(width = stroke)
                )
                drawCloud(topY = h * 0.14f, scale = 0.88f)
            }
            c.contains("nublado") -> {
                drawCloud(topY = h * 0.12f, scale = 1f)
            }
            else -> {
                val cx = w / 2f
                val cy = h / 2f
                drawCircle(
                    color = tint,
                    radius = w * 0.22f,
                    center = Offset(cx, cy),
                    style = Stroke(width = stroke)
                )
                for (i in 0 until 8) {
                    val angle = Math.toRadians((i * 45).toDouble())
                    val r1 = w * 0.33f
                    val r2 = w * 0.44f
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
    val bitmap = remember(packageName) { loadIcon(packageName) }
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
