package com.senda.launcher

import android.Manifest
import android.annotation.SuppressLint
import android.app.ActivityOptions
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ActivityInfo
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.AlarmClock
import android.provider.Settings
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.*
import com.senda.launcher.data.AppRepository
import com.senda.launcher.data.LauncherPrefs
import com.senda.launcher.data.WeatherRepository
import com.senda.launcher.model.AppNotificationItem
import com.senda.launcher.model.InstalledApp
import com.senda.launcher.model.LauncherSettings
import com.senda.launcher.model.SavedWebShortcut
import com.senda.launcher.model.WeatherInfo
import com.senda.launcher.model.WeatherSourceMode
import com.senda.launcher.service.NotificationStore
import com.senda.launcher.ui.LauncherScreen
import com.senda.launcher.ui.SettingsScreen
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {

    private lateinit var repository: AppRepository
    private lateinit var prefs: LauncherPrefs
    private lateinit var weatherRepository: WeatherRepository

    private var receiversRegistered = false

    private var appsState by mutableStateOf<List<InstalledApp>>(emptyList())
    private var settingsState by mutableStateOf(LauncherSettings())
    private var pinnedState by mutableStateOf<Set<String>>(emptySet())
    private var recentPackagesState by mutableStateOf<List<String>>(emptyList())
    private var weatherState by mutableStateOf<WeatherInfo?>(null)
    private var weatherRefreshKey by mutableIntStateOf(0)
    private var notificationAccessGranted by mutableStateOf(false)
    private var locationPermissionGranted by mutableStateOf(false)
    private var isDefaultHomeGranted by mutableStateOf(false)
    private var settingsPageState by mutableStateOf<String?>(null)
    private var drawerOpenState by mutableStateOf(false)
    private var homeResetSignal by mutableIntStateOf(0)
    private var locationPermissionHint by mutableStateOf<String?>(null)
    private var webShortcutsState by mutableStateOf<List<SavedWebShortcut>>(emptyList())
    private var clockTickMillis by mutableLongStateOf(System.currentTimeMillis())
    private var deskModeActive by mutableStateOf(false)
    private var deskDimmed by mutableStateOf(false)

    companion object {
        private const val STATE_DESK_MODE = "senda_desk_mode"
        private const val STATE_DESK_DIMMED = "senda_desk_dimmed"
    }

    private val roleRequestLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            try {
                refreshPermissionStates()
            } catch (_: Throwable) {
            }
        }

    private val locationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            try {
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
            } catch (_: Throwable) {
            }
        }

    private val systemReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            try {
                when (intent?.action) {
                    Intent.ACTION_TIME_TICK,
                    Intent.ACTION_TIME_CHANGED,
                    Intent.ACTION_TIMEZONE_CHANGED -> {
                        clockTickMillis = System.currentTimeMillis()
                    }
                    Intent.ACTION_SCREEN_OFF -> {
                        exitDeskMode()
                    }
                    else -> {
                        reloadAppsList()
                    }
                }
            } catch (_: Throwable) {
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState != null) {
            deskModeActive = savedInstanceState.getBoolean(STATE_DESK_MODE, false)
            deskDimmed = savedInstanceState.getBoolean(STATE_DESK_DIMMED, false)
        }
        try {
            enableEdgeToEdge()
        } catch (_: Throwable) {
        }
        applyDeskWindowMode()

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
            if (!prefs.hasSanitizedPinnedV2()) {
                if (pinnedState.size > 12) {
                    pinnedState = emptySet()
                    prefs.savePinnedPackages(emptySet())
                    reloadAppsList()
                }
                prefs.markSanitizedPinnedV2()
            }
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
                    settingsPageState != null -> settingsPageState = null
                    drawerOpenState -> drawerOpenState = false
                    deskModeActive -> exitDeskMode()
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
                val clockFilter = IntentFilter().apply {
                    addAction(Intent.ACTION_TIME_TICK)
                    addAction(Intent.ACTION_TIME_CHANGED)
                    addAction(Intent.ACTION_TIMEZONE_CHANGED)
                    addAction(Intent.ACTION_SCREEN_OFF)
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    registerReceiver(systemReceiver, pkgFilter, Context.RECEIVER_EXPORTED)
                    registerReceiver(systemReceiver, clockFilter, Context.RECEIVER_EXPORTED)
                } else {
                    @Suppress("UnspecifiedRegisterReceiverFlag")
                    registerReceiver(systemReceiver, pkgFilter)
                    @Suppress("UnspecifiedRegisterReceiverFlag")
                    registerReceiver(systemReceiver, clockFilter)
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
                if (settingsState.showWeather) {
                    while (true) {
                        try {
                            val fresh = weatherRepository.fetchWeather(
                                cityQuery = settingsState.weatherCity,
                                source = settingsState.weatherSource
                            )
                            if (fresh != null) {
                                weatherState = fresh
                                prefs.saveCachedWeather(fresh)
                            }
                        } catch (e: Throwable) {
                            if (e is CancellationException) throw e
                        }
                        delay(30L * 60L * 1000L)
                    }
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

            if (settingsPageState != null) {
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
                    initialPage = settingsPageState ?: "main",
                    onUpdateSettings = { next ->
                        val focusChanged = next.focusMode != settingsState.focusMode
                        settingsState = next
                        prefs.saveSettings(next)
                        if (focusChanged) {
                            reloadAppsList()
                        }
                    },
                    onTogglePinned = { pkg -> togglePinnedPackage(pkg) },
                    onClearPinned = {
                        pinnedState = emptySet()
                        prefs.savePinnedPackages(emptySet())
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
                    onOpenDreamSettings = {
                        openDreamSettings()
                    },
                    onOpenDeskMode = {
                        settingsPageState = null
                        drawerOpenState = false
                        enterDeskMode()
                    },
                    onAddWebShortcut = { label, url ->
                        val cleanUrl = if (url.startsWith("http://") || url.startsWith("https://")) url else "https://$url"
                        val idKey = "webapp:${System.currentTimeMillis()}"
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
                    isDeskMode = deskModeActive,
                    isDeskDimmed = deskDimmed,
                    homeResetSignal = homeResetSignal,
                    clockTickMillis = clockTickMillis,
                    loadIcon = { pkg -> repository.getAppIcon(pkg) },
                    onDrawerOpenChange = { drawerOpenState = it },
                    onToggleDeskMode = { enable ->
                        if (enable) enterDeskMode() else exitDeskMode()
                    },
                    onToggleDeskDim = {
                        deskDimmed = !deskDimmed
                        applyDeskWindowMode()
                    },
                    onOpenSettings = { page ->
                        exitDeskMode()
                        drawerOpenState = false
                        settingsPageState = page
                    },
                    onSwapDockSlot = { slotIndex -> settingsPageState = "swap:$slotIndex" },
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
                    onClockClick = {
                        exitDeskMode()
                        openClockAndAlarms()
                    },
                    onWeatherClick = {
                        exitDeskMode()
                        openSelectedWeatherApp()
                    },
                    onOpenNotification = { item -> openNotificationItem(item) },
                    onDismissNotification = { key -> NotificationStore.dismiss(key) },
                    onClearNotifications = { NotificationStore.clearDismissible() },
                    onRequestNotificationAccess = {
                        NotificationStore.openPermissionSettings(this@MainActivity)
                    },
                    onOpenRestrictedSettings = {
                        NotificationStore.openAppDetailsSettings(this@MainActivity)
                    },
                    onTogglePinned = { pkg -> togglePinnedPackage(pkg) },
                    onLaunchApp = { pkg ->
                        exitDeskMode()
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
                exitDeskMode()
                settingsPageState = null
                drawerOpenState = false
                homeResetSignal++
            }
        } catch (_: Throwable) {
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean(STATE_DESK_MODE, deskModeActive)
        outState.putBoolean(STATE_DESK_DIMMED, deskDimmed)
    }

    override fun onResume() {
        super.onResume()
        clockTickMillis = System.currentTimeMillis()
        applyDeskWindowMode()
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
        } else if (settingsState.showWeather) {
            val lastUpdated = weatherState?.updatedAtMillis ?: 0L
            if (System.currentTimeMillis() - lastUpdated >= 20L * 60L * 1000L) {
                weatherRefreshKey++
            }
        }
    }

    override fun onStop() {
        super.onStop()
        if (!isChangingConfigurations) {
            exitDeskMode()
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
            locationPermissionLauncher.launch(Manifest.permission.ACCESS_COARSE_LOCATION)
        } catch (_: Throwable) {
            locationPermissionHint = "No se pudo abrir el diálogo del sistema. Activá Ubicación desde Ajustes."
        }
    }

    private fun togglePinnedPackage(pkg: String) {
        val updated = if (pinnedState.contains(pkg)) {
            pinnedState - pkg
        } else {
            (pinnedState + pkg).toCollection(LinkedHashSet())
        }
        pinnedState = updated
        prefs.savePinnedPackages(updated)
        reloadAppsList()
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
                        val scPkg = sc.`package` ?: return true
                        val scId = sc.id ?: return true
                        val idKey = "shortcut:$scPkg:$scId"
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
                    val idKey = "webapp:${label.lowercase()}_${uri.hashCode()}"
                    prefs.saveWebShortcut(SavedWebShortcut(idKey = idKey, label = label, launchUri = uri))
                    reloadAppsList()
                    return true
                }
            } catch (_: Throwable) {
            }
        }
        return false
    }

    private fun refreshPermissionStates() {
        notificationAccessGranted = NotificationStore.isPermissionGranted(this)
        locationPermissionGranted = weatherRepository.hasLocationPermission()
        isDefaultHomeGranted = checkIsDefaultLauncher()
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

    private fun openSettingsIntent(action: String) {
        try {
            startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Throwable) {
            NotificationStore.openAppDetailsSettings(this)
        }
    }

    private fun openDreamSettings() {
        try {
            startActivity(Intent(Settings.ACTION_DREAM_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Throwable) {
            openSettingsIntent(Settings.ACTION_DISPLAY_SETTINGS)
        }
    }

    private fun enterDeskMode() {
        deskModeActive = true
        applyDeskWindowMode()
    }

    private fun exitDeskMode() {
        if (deskModeActive || deskDimmed) {
            deskModeActive = false
            deskDimmed = false
            applyDeskWindowMode()
        }
    }

    @SuppressLint("SourceLockedOrientationActivity")
    private fun applyDeskWindowMode() {
        try {
            requestedOrientation = if (deskModeActive) {
                ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            } else {
                ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            }
            if (deskModeActive) {
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            } else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
            val lp = window.attributes
            lp.screenBrightness = if (deskDimmed) 0.05f else WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
            window.attributes = lp
        } catch (_: Throwable) {
        }
    }

    @Suppress("QueryPermissionsNeeded")
    private fun openClockAndAlarms() {
        val intentActions = listOf(
            AlarmClock.ACTION_SHOW_ALARMS,
            AlarmClock.ACTION_SHOW_TIMERS
        )
        for (action in intentActions) {
            try {
                val intent = Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (intent.resolveActivity(packageManager) != null) {
                    startActivity(intent)
                    return
                }
            } catch (_: Throwable) {
            }
        }
        val knownClockPackages = (
            listOf(
                "com.google.android.deskclock",
                "com.android.deskclock",
                "com.sec.android.app.clockpackage",
                "com.oneplus.deskclock"
            ) + appsState
                .filter {
                    it.packageName.contains("deskclock", ignoreCase = true) ||
                        it.label.equals("Reloj", ignoreCase = true) ||
                        it.label.equals("Clock", ignoreCase = true)
                }
                .map { it.packageName }
            ).distinct()
        for (pkg in knownClockPackages) {
            try {
                val launchIntent = packageManager.getLaunchIntentForPackage(pkg)
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(launchIntent)
                    return
                }
            } catch (_: Throwable) {
            }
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
        if (receiversRegistered) {
            try {
                unregisterReceiver(systemReceiver)
            } catch (_: Throwable) {
            }
            receiversRegistered = false
        }
    }
}
