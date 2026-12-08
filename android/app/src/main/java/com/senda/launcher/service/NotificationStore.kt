package com.senda.launcher.service

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.service.notification.NotificationListenerService
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.senda.launcher.model.AppNotificationItem
import com.senda.launcher.model.WeatherInfo
import java.lang.ref.WeakReference

object NotificationStore {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var serviceRef: WeakReference<SendaNotificationListener>? = null

    var notifications by mutableStateOf<List<AppNotificationItem>>(emptyList())
        private set

    var weatherFromAppNotification by mutableStateOf<WeatherInfo?>(null)
        private set

    fun attachService(service: SendaNotificationListener) {
        serviceRef = WeakReference(service)
    }

    fun detachService() {
        serviceRef = null
    }

    fun update(items: List<AppNotificationItem>, weatherInfo: WeatherInfo?) {
        mainHandler.post {
            notifications = items
            weatherFromAppNotification = weatherInfo
        }
    }

    fun dismiss(key: String) {
        try {
            serviceRef?.get()?.cancelNotification(key)
        } catch (_: Exception) {
        }
        mainHandler.post {
            notifications = notifications.filterNot { it.key == key }
        }
    }

    fun clearDismissible() {
        val keys = notifications.map { it.key }
        keys.forEach { key ->
            try {
                serviceRef?.get()?.cancelNotification(key)
            } catch (_: Exception) {
            }
        }
        mainHandler.post {
            notifications = emptyList()
        }
    }

    fun refreshFromListener() {
        try {
            serviceRef?.get()?.refreshActive()
        } catch (_: Exception) {
        }
    }

    fun requestRebind(context: Context) {
        try {
            if (serviceRef?.get() == null) {
                val cn = ComponentName(context, SendaNotificationListener::class.java)
                NotificationListenerService.requestRebind(cn)
            } else {
                refreshFromListener()
            }
        } catch (_: Exception) {
        }
    }

    fun isPermissionGranted(context: Context): Boolean {
        return try {
            val flat = Settings.Secure.getString(
                context.contentResolver,
                "enabled_notification_listeners"
            ) ?: return false
            val cn = ComponentName(context, SendaNotificationListener::class.java).flattenToString()
            val shortCn = ComponentName(context, SendaNotificationListener::class.java).flattenToShortString()
            flat.split(":").any {
                it.equals(cn, ignoreCase = true) ||
                    it.equals(shortCn, ignoreCase = true) ||
                    it.contains(context.packageName)
            }
        } catch (_: Exception) {
            false
        }
    }

    fun openPermissionSettings(context: Context) {
        try {
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Exception) {
            openAppDetailsSettings(context)
        }
    }

    fun openAppDetailsSettings(context: Context) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", context.packageName, null)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Exception) {
        }
    }
}
