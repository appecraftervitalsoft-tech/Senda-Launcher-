package com.senda.launcher.service

import android.app.Notification
import android.app.PendingIntent
import android.app.RemoteInput
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.senda.launcher.data.LauncherPrefs
import com.senda.launcher.model.AppNotificationItem
import com.senda.launcher.model.WeatherInfo

class SendaNotificationListener : NotificationListenerService() {

    private val tempRegex = Regex("""(-?\d{1,2})\s*°""")

    override fun onListenerConnected() {
        super.onListenerConnected()
        NotificationStore.attachService(this)
        refreshActive()
    }

    override fun onListenerDisconnected() {
        NotificationStore.detachService()
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        refreshActive()
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        refreshActive()
    }

    @Suppress("DEPRECATION")
    fun refreshActive() {
        try {
            val active = activeNotifications ?: emptyArray()
            val pm = packageManager
            val prefs = LauncherPrefs(this)
            val settings = prefs.loadSettings()
            val preferredWeatherPkg = settings.weatherAppPackage.trim()

            var extractedWeather: WeatherInfo? = null
            val list = mutableListOf<AppNotificationItem>()

            for (sbn in active) {
                val pkg = sbn.packageName ?: continue
                if (pkg == packageName) continue

                val notif = sbn.notification ?: continue
                val extras = notif.extras
                val title = extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
                val text = extras?.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
                val subText = extras?.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString()?.trim().orEmpty()
                val bigTextExtra = extras?.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()?.trim().orEmpty()
                val textLines = extras?.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
                    ?.mapNotNull { it?.toString()?.trim()?.takeIf { line -> line.isNotEmpty() } }
                    ?.joinToString("\n")
                    .orEmpty()
                val messagingLines = try {
                    val rawMsgs = extras?.getParcelableArray(Notification.EXTRA_MESSAGES)
                    rawMsgs?.mapNotNull { item ->
                        val bundle = item as? Bundle ?: return@mapNotNull null
                        val msgText = bundle.getCharSequence("text")?.toString()?.trim().orEmpty()
                        if (msgText.isEmpty()) return@mapNotNull null
                        val sender = bundle.getCharSequence("sender")?.toString()?.trim().orEmpty()
                        if (sender.isNotEmpty() && sender != title) "$sender: $msgText" else msgText
                    }?.takeLast(5)?.joinToString("\n").orEmpty()
                } catch (_: Throwable) {
                    ""
                }
                val expandedText = listOf(messagingLines, bigTextExtra, textLines, text)
                    .firstOrNull { it.isNotEmpty() }
                    .orEmpty()

                val isWeatherApp = (preferredWeatherPkg.isNotEmpty() && pkg == preferredWeatherPkg) ||
                    pkg.startsWith("de.wetteronline.wetterapp")
                if (isWeatherApp && extractedWeather == null) {
                    val combined = "$title $text $subText"
                    val match = tempRegex.find(combined)
                    if (match != null) {
                        val tempVal = match.groupValues[1].toIntOrNull()
                        if (tempVal != null) {
                            val cleanedCond = text
                                .replace(tempRegex, "")
                                .replace("C", "")
                                .trim(' ', '·', '-', '|', ',')
                                .ifEmpty { "Tiempo & Radar" }
                            val cityLabel = subText.ifEmpty {
                                title.replace(tempRegex, "").trim(' ', '·', '-', '|', ',').ifEmpty { "Tiempo & Radar" }
                            }
                            extractedWeather = WeatherInfo(
                                tempCelsius = tempVal,
                                condition = cleanedCond,
                                city = cityLabel,
                                updatedAtMillis = System.currentTimeMillis()
                            )
                        }
                    }
                }

                if (sbn.isOngoing) continue
                if ((notif.flags and Notification.FLAG_GROUP_SUMMARY) != 0) continue
                if (title.isEmpty() && text.isEmpty() && expandedText.isEmpty()) continue

                var replyIntent: PendingIntent? = null
                var replyRemoteInput: RemoteInput? = null
                var replyLabel: String? = null
                val actions = notif.actions.orEmpty()
                for (action in actions) {
                    val inputs = action?.remoteInputs ?: continue
                    val freeForm = inputs.firstOrNull { it != null && it.allowFreeFormInput }
                        ?: inputs.firstOrNull { it != null }
                    if (freeForm != null && action.actionIntent != null) {
                        replyIntent = action.actionIntent
                        replyRemoteInput = freeForm
                        replyLabel = action.title?.toString()?.trim()?.ifEmpty { "Responder" } ?: "Responder"
                        break
                    }
                }

                val appLabel = try {
                    val info = pm.getApplicationInfo(pkg, 0)
                    pm.getApplicationLabel(info).toString()
                } catch (_: Throwable) {
                    pkg.substringAfterLast('.')
                }

                list.add(
                    AppNotificationItem(
                        key = sbn.key ?: "${pkg}_${sbn.postTime}",
                        packageName = pkg,
                        appLabel = appLabel,
                        title = title.ifEmpty { appLabel },
                        text = text.ifEmpty { expandedText },
                        bigText = expandedText,
                        postTime = sbn.postTime,
                        contentIntent = notif.contentIntent,
                        replyIntent = replyIntent,
                        replyRemoteInput = replyRemoteInput,
                        replyActionLabel = replyLabel
                    )
                )
            }

            val sorted = list
                .sortedByDescending { it.postTime }
                .distinctBy { "${it.packageName}_${it.title}_${it.text}" }
                .take(12)

            NotificationStore.update(sorted, extractedWeather)
        } catch (_: Throwable) {
        }
    }
}
