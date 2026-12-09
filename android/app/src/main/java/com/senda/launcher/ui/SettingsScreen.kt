package com.senda.launcher.ui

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
import com.senda.launcher.model.*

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
    initialPage: String = "main",
    onUpdateSettings: (LauncherSettings) -> Unit,
    onTogglePinned: (String) -> Unit,
    onSwapDockSlot: (Int, String) -> Unit,
    onRequestWeatherGps: () -> Unit,
    onRequestNotificationAccess: () -> Unit,
    onOpenRestrictedSettings: () -> Unit,
    onOpenDefaultHomeSettings: () -> Unit,
    onOpenSecuritySettings: () -> Unit,
    onAddWebShortcut: (String, String) -> Unit,
    onRemoveWebShortcut: (String) -> Unit,
    onTestLock: () -> Unit,
    onClose: () -> Unit
) {
    var page by remember(initialPage) { mutableStateOf(initialPage) }
    var pickerQuery by remember(initialPage) { mutableStateOf("") }
    var cityInput by remember(settings.weatherCity) { mutableStateOf(settings.weatherCity) }
    var webAppTitle by remember { mutableStateOf("") }
    var webAppUrl by remember { mutableStateOf("") }

    LaunchedEffect(page) {
        pickerQuery = ""
    }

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
                    swapSlotIndex != null -> "Cambiar icono #${swapSlotIndex + 1} del dock"
                    page == "pinned" -> "Editar fijadas (${pinnedPackages.size})"
                    page == "dock" -> "Apps del dock (${settings.dockCount})"
                    page == "weather_app" -> "App de clima al tocar"
                    else -> "Opciones de Senda"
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
        val filteredOrderedApps = remember(orderedApps, pickerQuery) {
            if (pickerQuery.isBlank()) {
                orderedApps
            } else {
                orderedApps.filter {
                    it.label.contains(pickerQuery, ignoreCase = true) ||
                        it.category.labelEs.contains(pickerQuery, ignoreCase = true) ||
                        it.packageName.contains(pickerQuery, ignoreCase = true)
                }
            }
        }

        if (swapSlotIndex != null || page == "weather_app" || page == "pinned" || page == "dock") {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp, bottom = 4.dp)
                    .background(surfaceColor, RoundedCornerShape(12.dp))
                    .border(1.dp, mutedColor.copy(alpha = 0.22f), RoundedCornerShape(12.dp))
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(modifier = Modifier.weight(1f)) {
                    if (pickerQuery.isEmpty()) {
                        Text(
                            text = "Buscar aplicación...",
                            color = mutedColor,
                            fontSize = 14.sp,
                            fontFamily = fontFamily
                        )
                    }
                    BasicTextField(
                        value = pickerQuery,
                        onValueChange = { pickerQuery = it },
                        singleLine = true,
                        textStyle = TextStyle(color = fgColor, fontSize = 14.sp, fontFamily = fontFamily),
                        cursorBrush = SolidColor(fgColor),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                if (pickerQuery.isNotEmpty()) {
                    Text(
                        text = "×",
                        color = mutedColor,
                        fontSize = 16.sp,
                        modifier = Modifier
                            .clickable { pickerQuery = "" }
                            .padding(start = 8.dp)
                    )
                }
            }
        }

        if (swapSlotIndex != null) {
            val currentPkg = dockApps.getOrNull(swapSlotIndex)?.packageName
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredOrderedApps, key = { "swap_${it.packageName}" }) { app ->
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
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredOrderedApps, key = { "wx_${it.packageName}" }) { app ->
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
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredOrderedApps, key = { it.packageName }) { app ->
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
        } else if (page == "dock") {
            LazyColumn(modifier = Modifier.weight(1f).padding(top = 4.dp)) {
                items(filteredOrderedApps, key = { it.packageName }) { app ->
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
                            label = if (count == 0) "No" else "$count apps",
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
                    value = if (isDefaultLauncher) "Activo" else "Elegir Senda",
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
                SettingsActionRow(
                    title = "Sector de notificaciones en pantalla",
                    value = if (settings.showNotificationsPanel) "Visible" else "Oculto",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = {
                        onUpdateSettings(settings.copy(showNotificationsPanel = !settings.showNotificationsPanel))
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

                // Clima en pantalla
                SettingsActionRow(
                    title = "Clima en pantalla",
                    value = if (settings.showWeather) "Activo" else "Oculto",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = { onUpdateSettings(settings.copy(showWeather = !settings.showWeather)) }
                )

                if (settings.showWeather) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        SettingsActionRow(
                            title = "Icono de clima grande junto al reloj",
                            value = if (settings.weatherBesideClock) "Activado" else "Desactivado",
                            fgColor = fgColor,
                            mutedColor = mutedColor,
                            fontFamily = fontFamily,
                            onClick = {
                                onUpdateSettings(settings.copy(weatherBesideClock = !settings.weatherBesideClock))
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
                    value = "${pinnedPackages.size} fijadas",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = { page = "pinned" }
                )
                SettingsActionRow(
                    title = "Mostrar 3 apps recientes junto a fijadas",
                    value = if (settings.showRecents) "Activado" else "Desactivado",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = { onUpdateSettings(settings.copy(showRecents = !settings.showRecents)) }
                )
                SettingsActionRow(
                    title = "Modo enfoque (ocultar Social y Juegos)",
                    value = if (settings.focusMode) "Activado" else "Desactivado",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = { onUpdateSettings(settings.copy(focusMode = !settings.focusMode)) }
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
                SettingsActionRow(
                    title = "Pantalla de bloqueo de Senda",
                    value = if (settings.lockScreenEnabled) "Activa" else "Inactiva",
                    fgColor = fgColor,
                    mutedColor = mutedColor,
                    fontFamily = fontFamily,
                    onClick = { onUpdateSettings(settings.copy(lockScreenEnabled = !settings.lockScreenEnabled)) }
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

                    SettingsActionRow(
                        title = "Desbloqueo por huella",
                        value = if (!biometricAvailable) {
                            "Configurar en tel."
                        } else if (settings.fingerprintUnlock) {
                            "Activado"
                        } else {
                            "Desactivado"
                        },
                        fgColor = fgColor,
                        mutedColor = mutedColor,
                        fontFamily = fontFamily,
                        onClick = {
                            if (!biometricAvailable) {
                                onOpenSecuritySettings()
                            } else {
                                onUpdateSettings(settings.copy(fingerprintUnlock = !settings.fingerprintUnlock))
                            }
                        }
                    )
                    SettingsActionRow(
                        title = "Seguridad del sistema (huella o quitar bloqueo nativo)",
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
