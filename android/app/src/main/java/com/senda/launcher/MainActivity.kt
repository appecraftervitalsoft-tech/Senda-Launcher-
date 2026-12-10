package com.senda.launcher

import android.Manifest
import android.app.ActivityOptions
import android.app.KeyguardManager
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.view.WindowManager
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.runtime.*
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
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
import com.senda.launcher.ui.LockScreen
import com.senda.launcher.ui.SettingsScreen

class MainActivity : FragmentActivity() {

    private lateinit var repository: AppRepository
    private lateinit var prefs: LauncherPrefs
    private lateinit var weatherRepository: WeatherRepository

    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeBiometricPrompt: BiometricPrompt? = null
    private var biometricPromptInFlight = false
    private var biometricGeneration = 0
    private var dismissKeyguardInFlight = false
    private var sawSystemKeyguardLocked = false
    private var suppressAutoBiometricOnce = false
    private var receiversRegistered = false
    private var isResumedState = false
    private var pendingPostUnlockAction: (() -> Unit)? = null
    private var autoFingerprintRetries = 0
    private val autoFingerprintRunnable = Runnable { triggerFingerprintIfReady() }
    private val showLockOnScreenOnRunnable = Runnable {
        if (!isLockedState || !settingsState.lockScreenEnabled) return@Runnable
        val pm = getSystemService(PowerManager::class.java)
        if (pm?.isInteractive == false) return@Runnable
        if (sawSystemKeyguardLocked && !isSystemKeyguardLocked()) {
            sawSystemKeyguardLocked = false
            unlockScreen()
            return@Runnable
        }
        configureShowWhenLocked(true)
        if (!isResumedState || !hasWindowFocus()) {
            try {
                val showLock = Intent(this@MainActivity, MainActivity::class.java).apply {
                    addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or
                            Intent.FLAG_ACTIVITY_SINGLE_TOP or
                            Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                            Intent.FLAG_ACTIVITY_NO_ANIMATION
                    )
                }
                startActivity(showLock)
            } catch (_: Throwable) {
            }
        }
        scheduleFingerprintAutoStart(140L, resetRetries = true)
    }

    private var appsState by mutableStateOf<List<InstalledApp>>(emptyList())
    private var settingsState by mutableStateOf(LauncherSettings())
    private var pinnedState by mutableStateOf<Set<String>>(emptySet())
    private var recentPackagesState by mutableStateOf<List<String>>(emptyList())
    private var weatherState by mutableStateOf<WeatherInfo?>(null)
    private var weatherRefreshKey by mutableIntStateOf(0)
    private var notificationAccessGranted by mutableStateOf(false)
    private var locationPermissionGranted by mutableStateOf(false)
    private var isDefaultHomeGranted by mutableStateOf(false)
    private var biometricAvailable by mutableStateOf(false)
    private var overlayPermissionGranted by mutableStateOf(false)
    private var settingsPageState by mutableStateOf<String?>(null)
    private var drawerOpenState by mutableStateOf(false)
    private var homeResetSignal by mutableIntStateOf(0)
    private var isLockedState by mutableStateOf(false)
    private var lockErrorHint by mutableStateOf<String?>(null)
    private var locationPermissionHint by mutableStateOf<String?>(null)
    private var webShortcutsState by mutableStateOf<List<SavedWebShortcut>>(emptyList())
    private var clockTickMillis by mutableLongStateOf(System.currentTimeMillis())

    companion object {
        private const val REQUEST_CODE_LOCATION = 401
    }

    private val roleRequestLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            try {
                refreshPermissionStates()
            } catch (_: Throwable) {
            }
        }

    private val systemReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            try {
                when (intent?.action) {
                    Intent.ACTION_SCREEN_OFF -> {
                        clockTickMillis = System.currentTimeMillis()
                        suppressAutoBiometricOnce = false
                        autoFingerprintRetries = 0
                        mainHandler.removeCallbacks(autoFingerprintRunnable)
                        mainHandler.removeCallbacks(showLockOnScreenOnRunnable)
                        biometricGeneration++
                        biometricPromptInFlight = false
                        dismissKeyguardInFlight = false
                        pendingPostUnlockAction = null
                        activeBiometricPrompt?.cancelAuthentication()
                        activeBiometricPrompt = null
                        if (settingsState.lockScreenEnabled) {
                            isLockedState = true
                            sawSystemKeyguardLocked = isSystemKeyguardLocked()
                            // Mantener el Keyguard del sistema sin ocluir con pantalla apagada para que el sensor lateral desbloquee al tocarlo
                            configureShowWhenLocked(false)
                            mainHandler.postDelayed({
                                if (isLockedState && isSystemKeyguardLocked()) {
                                    sawSystemKeyguardLocked = true
                                }
                            }, 450L)
                        }
                    }
                    Intent.ACTION_SCREEN_ON -> {
                        clockTickMillis = System.currentTimeMillis()
                        suppressAutoBiometricOnce = false
                        val kmLockedNow = isSystemKeyguardLocked()
                        if (kmLockedNow) {
                            sawSystemKeyguardLocked = true
                        } else if (isLockedState && sawSystemKeyguardLocked) {
                            sawSystemKeyguardLocked = false
                            unlockScreen()
                            return
                        }
                        if (settingsState.lockScreenEnabled && isLockedState) {
                            mainHandler.removeCallbacks(showLockOnScreenOnRunnable)
                            mainHandler.postDelayed(showLockOnScreenOnRunnable, 90L)
                        }
                    }
                    Intent.ACTION_USER_PRESENT -> {
                        // Si el sensor lateral o bloqueo del sistema desbloqueó el dispositivo, desbloqueamos Senda también
                        clockTickMillis = System.currentTimeMillis()
                        mainHandler.removeCallbacks(showLockOnScreenOnRunnable)
                        sawSystemKeyguardLocked = false
                        if (isLockedState) {
                            unlockScreen()
                        }
                    }
                    Intent.ACTION_TIME_TICK,
                    Intent.ACTION_TIME_CHANGED,
                    Intent.ACTION_TIMEZONE_CHANGED -> {
                        clockTickMillis = System.currentTimeMillis()
                    }
                    else -> {
                        reloadAppsList()
                    }
                }
            } catch (_: Throwable) {
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("is_locked", isLockedState)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        try {
            enableEdgeToEdge()
        } catch (_: Throwable) {
        }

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
        val restoredLocked = savedInstanceState?.getBoolean("is_locked") == true && settingsState.lockScreenEnabled
        isLockedState = restoredLocked
        try {
            configureShowWhenLocked(restoredLocked)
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
                    isLockedState && settingsState.lockScreenEnabled -> Unit
                    settingsPageState != null -> settingsPageState = null
                    drawerOpenState -> drawerOpenState = false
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
                val screenFilter = IntentFilter().apply {
                    addAction(Intent.ACTION_SCREEN_OFF)
                    addAction(Intent.ACTION_SCREEN_ON)
                    addAction(Intent.ACTION_USER_PRESENT)
                    addAction(Intent.ACTION_TIME_TICK)
                    addAction(Intent.ACTION_TIME_CHANGED)
                    addAction(Intent.ACTION_TIMEZONE_CHANGED)
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    registerReceiver(systemReceiver, pkgFilter, Context.RECEIVER_EXPORTED)
                    registerReceiver(systemReceiver, screenFilter, Context.RECEIVER_EXPORTED)
                } else {
                    @Suppress("UnspecifiedRegisterReceiverFlag")
                    registerReceiver(systemReceiver, pkgFilter)
                    @Suppress("UnspecifiedRegisterReceiverFlag")
                    registerReceiver(systemReceiver, screenFilter)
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
                try {
                    if (settingsState.showWeather) {
                        val fresh = weatherRepository.fetchWeather(
                            cityQuery = settingsState.weatherCity,
                            source = settingsState.weatherSource
                        )
                        if (fresh != null) {
                            weatherState = fresh
                            prefs.saveCachedWeather(fresh)
                        }
                    }
                } catch (_: Throwable) {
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

            if (isLockedState && settingsState.lockScreenEnabled) {
                LockScreen(
                    theme = settingsState.theme,
                    clockScale = settingsState.clockScale,
                    lockClockStyle = settingsState.lockClockStyle,
                    weather = effectiveWeather,
                    showWeather = settingsState.showWeather,
                    weatherFahrenheit = settingsState.weatherFahrenheit,
                    notifications = NotificationStore.notifications,
                    notificationPermissionGranted = notificationAccessGranted,
                    fingerprintEnabled = settingsState.fingerprintUnlock && biometricAvailable,
                    fingerprintHint = lockErrorHint,
                    clockTickMillis = clockTickMillis,
                    onOpenNotification = { item ->
                        authenticateAndUnlock(
                            promptReason = "Confirma tu huella para abrir ${item.appLabel}"
                        ) {
                            openNotificationItem(item)
                        }
                    },
                    onDismissNotification = { key ->
                        NotificationStore.dismiss(key)
                    },
                    onClearNotifications = {
                        NotificationStore.clearDismissible()
                    },
                    onReplyNotification = { item, replyText ->
                        NotificationStore.sendInlineReply(this@MainActivity, item, replyText)
                    },
                    onRequestNotificationAccess = {
                        authenticateAndUnlock {
                            NotificationStore.openPermissionSettings(this@MainActivity)
                        }
                    },
                    onFingerprintUnlock = {
                        authenticateAndUnlock {}
                    },
                    onUnlock = {
                        authenticateAndUnlock {}
                    },
                    onQuickDialer = {
                        try {
                            startActivity(Intent(Intent.ACTION_DIAL).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                        } catch (_: Throwable) {
                        }
                    },
                    onQuickCamera = {
                        try {
                            startActivity(
                                Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)
                                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            )
                        } catch (_: Throwable) {
                        }
                    }
                )
            } else if (settingsPageState != null) {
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
                    biometricAvailable = biometricAvailable,
                    overlayPermissionGranted = overlayPermissionGranted,
                    initialPage = settingsPageState ?: "main",
                    onUpdateSettings = { next ->
                        val focusChanged = next.focusMode != settingsState.focusMode
                        settingsState = next
                        prefs.saveSettings(next)
                        if (focusChanged) {
                            reloadAppsList()
                        }
                    },
                    onTogglePinned = { pkg ->
                        val updated = if (pinnedState.contains(pkg)) pinnedState - pkg else pinnedState + pkg
                        pinnedState = updated
                        prefs.savePinnedPackages(updated)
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
                    onOpenOverlaySettings = {
                        openOverlayPermissionSettings()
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
                    onTestLock = {
                        settingsPageState = null
                        drawerOpenState = false
                        lockErrorHint = null
                        suppressAutoBiometricOnce = false
                        isLockedState = true
                        configureShowWhenLocked(true)
                        scheduleFingerprintAutoStart(180L, resetRetries = true)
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
                    homeResetSignal = homeResetSignal,
                    clockTickMillis = clockTickMillis,
                    loadIcon = { pkg -> repository.getAppIcon(pkg) },
                    onDrawerOpenChange = { drawerOpenState = it },
                    onOpenSettings = { page ->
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
                    onWeatherClick = { openSelectedWeatherApp() },
                    onOpenNotification = { item -> openNotificationItem(item) },
                    onDismissNotification = { key -> NotificationStore.dismiss(key) },
                    onClearNotifications = { NotificationStore.clearDismissible() },
                    onRequestNotificationAccess = {
                        NotificationStore.openPermissionSettings(this@MainActivity)
                    },
                    onOpenRestrictedSettings = {
                        NotificationStore.openAppDetailsSettings(this@MainActivity)
                    },
                    onLockNow = {
                        drawerOpenState = false
                        lockErrorHint = null
                        suppressAutoBiometricOnce = false
                        isLockedState = true
                        configureShowWhenLocked(true)
                        scheduleFingerprintAutoStart(180L, resetRetries = true)
                    },
                    onLaunchApp = { pkg ->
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
            syncSystemKeyguardState()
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
                settingsPageState = null
                drawerOpenState = false
                homeResetSignal++
            }
            if (isLockedState && settingsState.lockScreenEnabled) {
                configureShowWhenLocked(true)
                scheduleFingerprintAutoStart(120L, resetRetries = true)
            }
        } catch (_: Throwable) {
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        try {
            if (hasFocus) {
                clockTickMillis = System.currentTimeMillis()
                syncSystemKeyguardState()
                if (isLockedState && settingsState.lockScreenEnabled) {
                    scheduleFingerprintAutoStart(100L, resetRetries = true)
                }
            }
        } catch (_: Throwable) {
        }
    }

    override fun onResume() {
        super.onResume()
        isResumedState = true
        clockTickMillis = System.currentTimeMillis()
        syncSystemKeyguardState()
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
        }
        val isScreenInteractive = try {
            getSystemService(PowerManager::class.java)?.isInteractive != false
        } catch (_: Throwable) {
            true
        }
        if (isLockedState && settingsState.lockScreenEnabled && isScreenInteractive) {
            try {
                configureShowWhenLocked(true)
            } catch (_: Throwable) {
            }
            scheduleFingerprintAutoStart(150L, resetRetries = true)
        }
    }

    override fun onPause() {
        super.onPause()
        isResumedState = false
    }

    override fun onStop() {
        super.onStop()
        mainHandler.removeCallbacks(autoFingerprintRunnable)
        if (biometricPromptInFlight) {
            biometricGeneration++
            biometricPromptInFlight = false
            try {
                activeBiometricPrompt?.cancelAuthentication()
            } catch (_: Throwable) {
            }
            activeBiometricPrompt = null
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        try {
            if (requestCode == REQUEST_CODE_LOCATION) {
                val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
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
            }
        } catch (_: Throwable) {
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
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION),
                REQUEST_CODE_LOCATION
            )
        } catch (_: Throwable) {
            locationPermissionHint = "No se pudo abrir el diálogo del sistema. Activá Ubicación desde Ajustes."
        }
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

    private fun isSystemKeyguardLocked(): Boolean {
        return try {
            val km = getSystemService(KeyguardManager::class.java)
            km?.isKeyguardLocked == true
        } catch (_: Throwable) {
            false
        }
    }

    private fun isSystemKeyguardSecureAndLocked(): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val km = getSystemService(KeyguardManager::class.java)
                km != null && km.isKeyguardLocked && km.isKeyguardSecure
            } else {
                false
            }
        } catch (_: Throwable) {
            false
        }
    }

    private fun syncSystemKeyguardState() {
        try {
            val km = getSystemService(KeyguardManager::class.java)
            val lockedNow = km?.isKeyguardLocked == true
            if (lockedNow) {
                sawSystemKeyguardLocked = true
            } else if (isLockedState && sawSystemKeyguardLocked) {
                sawSystemKeyguardLocked = false
                unlockScreen()
            }
        } catch (_: Throwable) {
        }
    }

    private fun finishUnlockTransition(onUnlocked: (() -> Unit)? = null) {
        if (onUnlocked != null) {
            pendingPostUnlockAction = onUnlocked
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && isSystemKeyguardSecureAndLocked()) {
            try {
                val km = getSystemService(KeyguardManager::class.java)
                if (km != null && km.isKeyguardLocked && km.isKeyguardSecure) {
                    if (dismissKeyguardInFlight) return
                    dismissKeyguardInFlight = true
                    km.requestDismissKeyguard(
                        this,
                        object : KeyguardManager.KeyguardDismissCallback() {
                            override fun onDismissSucceeded() {
                                runOnUiThread {
                                    dismissKeyguardInFlight = false
                                    sawSystemKeyguardLocked = false
                                    unlockScreen()
                                }
                            }

                            override fun onDismissCancelled() {
                                runOnUiThread {
                                    dismissKeyguardInFlight = false
                                    pendingPostUnlockAction = null
                                    suppressAutoBiometricOnce = true
                                    lockErrorHint = null
                                }
                            }

                            override fun onDismissError() {
                                runOnUiThread {
                                    dismissKeyguardInFlight = false
                                    pendingPostUnlockAction = null
                                    lockErrorHint = "Desbloquea el sistema o desactiva el bloqueo nativo en Ajustes"
                                }
                            }
                        }
                    )
                    return
                }
            } catch (_: Throwable) {
                dismissKeyguardInFlight = false
            }
        }
        unlockScreen()
    }

    private fun authenticateAndUnlock(
        promptReason: String? = null,
        onUnlocked: () -> Unit
    ) {
        syncSystemKeyguardState()
        if (!isLockedState) {
            pendingPostUnlockAction = null
            onUnlocked()
            return
        }
        pendingPostUnlockAction = onUnlocked
        val useCredentialSheet = canUseBiometricOrCredential()
        if (settingsState.fingerprintUnlock && (biometricAvailable || useCredentialSheet)) {
            suppressAutoBiometricOnce = false
            promptFingerprintUnlock(
                subtitleOverride = promptReason ?: if (useCredentialSheet) {
                    "Usa tu huella o patrón para desbloquear"
                } else {
                    null
                },
                forceRestart = biometricPromptInFlight,
                allowDeviceCredential = useCredentialSheet
            ) {
                finishUnlockTransition()
            }
        } else {
            finishUnlockTransition()
        }
    }

    private fun scheduleFingerprintAutoStart(
        delayMs: Long = 140L,
        resetRetries: Boolean = false
    ) {
        if (resetRetries) {
            autoFingerprintRetries = 0
        }
        mainHandler.removeCallbacks(autoFingerprintRunnable)
        mainHandler.postDelayed(autoFingerprintRunnable, delayMs)
    }

    private fun triggerFingerprintIfReady() {
        try {
            syncSystemKeyguardState()
            if (!isLockedState || !settingsState.lockScreenEnabled) return
            val pm = getSystemService(PowerManager::class.java)
            val interactive = pm?.isInteractive ?: true
            val useCredentialSheet = canUseBiometricOrCredential()
            if (
                !interactive ||
                !settingsState.fingerprintUnlock ||
                (!biometricAvailable && !useCredentialSheet) ||
                biometricPromptInFlight ||
                dismissKeyguardInFlight ||
                suppressAutoBiometricOnce
            ) {
                return
            }
            if (!hasWindowFocus()) {
                if (autoFingerprintRetries < 6) {
                    autoFingerprintRetries++
                    scheduleFingerprintAutoStart(240L, resetRetries = false)
                }
                return
            }
            promptFingerprintUnlock(
                subtitleOverride = if (useCredentialSheet) "Usa tu huella o patrón para desbloquear" else null,
                allowDeviceCredential = useCredentialSheet
            ) {
                finishUnlockTransition()
            }
        } catch (_: Throwable) {
        }
    }

    @Suppress("DEPRECATION")
    private fun configureShowWhenLocked(locked: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(locked)
            setTurnScreenOn(false)
        } else {
            if (locked) {
                window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
                window.clearFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
            } else {
                window.clearFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                )
            }
        }
    }

    private fun refreshPermissionStates() {
        notificationAccessGranted = NotificationStore.isPermissionGranted(this)
        locationPermissionGranted = weatherRepository.hasLocationPermission()
        isDefaultHomeGranted = checkIsDefaultLauncher()
        biometricAvailable = checkBiometricAvailable()
        overlayPermissionGranted = try {
            Settings.canDrawOverlays(this)
        } catch (_: Throwable) {
            false
        }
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

    private fun checkBiometricAvailable(): Boolean {
        return try {
            val manager = BiometricManager.from(this)
            val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.BIOMETRIC_WEAK
            manager.canAuthenticate(authenticators) == BiometricManager.BIOMETRIC_SUCCESS
        } catch (_: Throwable) {
            false
        }
    }

    private fun canUseBiometricOrCredential(): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val manager = BiometricManager.from(this)
                manager.canAuthenticate(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG or
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL
                ) == BiometricManager.BIOMETRIC_SUCCESS
            } else {
                false
            }
        } catch (_: Throwable) {
            false
        }
    }

    private fun promptFingerprintUnlock(
        subtitleOverride: String? = null,
        forceRestart: Boolean = false,
        allowDeviceCredential: Boolean = false,
        onUnlocked: () -> Unit
    ) {
        if (biometricPromptInFlight) {
            if (!forceRestart) return
            biometricGeneration++
            biometricPromptInFlight = false
            try {
                activeBiometricPrompt?.cancelAuthentication()
            } catch (_: Throwable) {
            }
            activeBiometricPrompt = null
        }
        val currentGen = ++biometricGeneration
        try {
            biometricPromptInFlight = true
            val executor = ContextCompat.getMainExecutor(this)
            val prompt = BiometricPrompt(
                this,
                executor,
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        super.onAuthenticationSucceeded(result)
                        if (currentGen != biometricGeneration) return
                        autoFingerprintRetries = 0
                        biometricPromptInFlight = false
                        activeBiometricPrompt = null
                        lockErrorHint = null
                        onUnlocked()
                    }

                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        super.onAuthenticationError(errorCode, errString)
                        if (currentGen != biometricGeneration) return
                        biometricPromptInFlight = false
                        activeBiometricPrompt = null
                        if (errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON && isSystemKeyguardSecureAndLocked()) {
                            suppressAutoBiometricOnce = true
                            lockErrorHint = null
                            finishUnlockTransition()
                        } else if (errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON ||
                            errorCode == BiometricPrompt.ERROR_USER_CANCELED
                        ) {
                            pendingPostUnlockAction = null
                            suppressAutoBiometricOnce = true
                            lockErrorHint = null
                        } else if (errorCode == BiometricPrompt.ERROR_TIMEOUT) {
                            lockErrorHint = "Sensor en espera · toca Huella o este aviso para reintentar"
                        } else if (
                            errorCode == BiometricPrompt.ERROR_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_HW_UNAVAILABLE ||
                            errorCode == BiometricPrompt.ERROR_UNABLE_TO_PROCESS
                        ) {
                            if (isLockedState && settingsState.lockScreenEnabled &&
                                !suppressAutoBiometricOnce && autoFingerprintRetries < 5
                            ) {
                                autoFingerprintRetries++
                                scheduleFingerprintAutoStart(340L, resetRetries = false)
                            }
                        } else {
                            lockErrorHint = errString.toString()
                        }
                    }

                    override fun onAuthenticationFailed() {
                        super.onAuthenticationFailed()
                        if (currentGen != biometricGeneration) return
                        lockErrorHint = "Huella no reconocida, intenta de nuevo"
                    }
                }
            )
            activeBiometricPrompt = prompt
            val useCredentialApi = allowDeviceCredential && canUseBiometricOrCredential()
            val infoBuilder = BiometricPrompt.PromptInfo.Builder()
                .setTitle("Senda Launcher")
                .setSubtitle(
                    subtitleOverride ?: if (useCredentialApi) {
                        "Usa tu huella o patrón para desbloquear"
                    } else {
                        "Toca el sensor lateral o lector de huella"
                    }
                )
                .setConfirmationRequired(false)
            if (useCredentialApi && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                infoBuilder.setAllowedAuthenticators(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG or
                        BiometricManager.Authenticators.DEVICE_CREDENTIAL
                )
            } else {
                infoBuilder
                    .setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG or
                            BiometricManager.Authenticators.BIOMETRIC_WEAK
                    )
                    .setNegativeButtonText(
                        if (isSystemKeyguardSecureAndLocked()) "Usar patrón" else "Cancelar"
                    )
            }
            prompt.authenticate(infoBuilder.build())
        } catch (_: Throwable) {
            if (currentGen == biometricGeneration) {
                biometricPromptInFlight = false
                activeBiometricPrompt = null
                unlockScreen()
            }
        }
    }

    private fun unlockScreen() {
        biometricGeneration++
        biometricPromptInFlight = false
        dismissKeyguardInFlight = false
        suppressAutoBiometricOnce = false
        sawSystemKeyguardLocked = false
        try {
            activeBiometricPrompt?.cancelAuthentication()
        } catch (_: Throwable) {
        }
        activeBiometricPrompt = null
        isLockedState = false
        lockErrorHint = null
        try {
            configureShowWhenLocked(false)
        } catch (_: Throwable) {
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val km = getSystemService(KeyguardManager::class.java)
                if (km != null && km.isKeyguardLocked && !km.isKeyguardSecure) {
                    km.requestDismissKeyguard(this, null)
                }
            }
        } catch (_: Throwable) {
        }
        val action = pendingPostUnlockAction
        pendingPostUnlockAction = null
        if (action != null) {
            mainHandler.postDelayed({
                try {
                    action()
                } catch (_: Throwable) {
                }
            }, 80L)
        }
    }

    private fun openSettingsIntent(action: String) {
        try {
            startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Throwable) {
            NotificationStore.openAppDetailsSettings(this)
        }
    }

    private fun openOverlayPermissionSettings() {
        try {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.fromParts("package", packageName, null)
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(intent)
        } catch (_: Throwable) {
            NotificationStore.openAppDetailsSettings(this)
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
        mainHandler.removeCallbacksAndMessages(null)
        if (receiversRegistered) {
            try {
                unregisterReceiver(systemReceiver)
            } catch (_: Throwable) {
            }
            receiversRegistered = false
        }
    }
}
