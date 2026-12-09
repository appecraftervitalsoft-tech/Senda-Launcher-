package com.senda.launcher

import android.app.Application
import android.content.Context
import android.util.Log
import java.io.PrintWriter
import java.io.StringWriter

class SendaApplication : Application() {

    override fun onCreate() {
        super.onCreate()
        val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            try {
                val sw = StringWriter()
                throwable.printStackTrace(PrintWriter(sw))
                val trace = "Hilo: ${thread.name}\n${sw}".take(6000)
                getSharedPreferences(CRASH_PREFS, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_LAST_CRASH, trace)
                    .putLong(KEY_LAST_CRASH_AT, System.currentTimeMillis())
                    .commit()
                Log.e("SendaLauncher", "Uncaught exception", throwable)
            } catch (_: Throwable) {
            }
            if (previousHandler != null && previousHandler !== Thread.getDefaultUncaughtExceptionHandler()) {
                previousHandler.uncaughtException(thread, throwable)
            } else {
                android.os.Process.killProcess(android.os.Process.myPid())
                kotlin.system.exitProcess(10)
            }
        }
    }

    companion object {
        private const val CRASH_PREFS = "senda_crash_prefs"
        private const val KEY_LAST_CRASH = "last_crash_trace"
        private const val KEY_LAST_CRASH_AT = "last_crash_at"

        fun readCrashReport(context: Context): String? {
            return try {
                val prefs = context.getSharedPreferences(CRASH_PREFS, Context.MODE_PRIVATE)
                val trace = prefs.getString(KEY_LAST_CRASH, null)?.trim()
                if (trace.isNullOrEmpty()) null else trace
            } catch (_: Throwable) {
                null
            }
        }

        fun clearCrashReport(context: Context) {
            try {
                context.getSharedPreferences(CRASH_PREFS, Context.MODE_PRIVATE)
                    .edit()
                    .remove(KEY_LAST_CRASH)
                    .remove(KEY_LAST_CRASH_AT)
                    .commit()
            } catch (_: Throwable) {
            }
        }
    }
}
