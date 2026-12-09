package com.senda.launcher.classifier

import android.content.pm.ApplicationInfo
import android.os.Build
import com.senda.launcher.model.AppCategory

object AutoCategorizer {

    private val packageRules: List<Pair<List<String>, AppCategory>> = listOf(
        listOf("com.whatsapp", "org.telegram", "org.thoughtcrime.securesms", "com.google.android.gm", "com.slack", "com.discord", "com.google.android.dialer") to AppCategory.COMUNICACION,
        listOf("com.bbva", "com.santander", "com.mercadopago", "com.revolut", "com.paypal", "com.nu.", "com.wise") to AppCategory.FINANZAS,
        listOf("notion.id", "com.google.android.keep", "com.google.android.calendar", "com.todoist", "md.obsidian", "com.google.android.apps.docs") to AppCategory.PRODUCTIVIDAD,
        listOf("com.spotify", "com.google.android.youtube", "com.netflix", "au.com.shiftyjelly.pocketcasts", "com.google.android.apps.photos") to AppCategory.MULTIMEDIA,
        listOf("com.google.android.apps.maps", "com.ubercab", "com.waze", "com.cabify", "com.airbnb") to AppCategory.VIAJES,
        listOf("com.strava", "com.xiaomi.hm.health", "com.google.android.apps.fitness", "com.calm") to AppCategory.SALUD,
        listOf("com.instagram", "com.twitter", "com.zhiliaoapp.musically", "com.linkedin", "com.reddit") to AppCategory.SOCIAL,
        listOf("com.amazon.mShop", "com.mercadolibre", "com.wallapop") to AppCategory.COMPRAS,
        listOf("com.android.settings", "com.google.android.deskclock", "com.android.vending") to AppCategory.SISTEMA
    )

    private val keywordRules: List<Pair<List<String>, AppCategory>> = listOf(
        listOf("whatsapp", "telegram", "mail", "correo", "mensajes", "phone", "chat", "zoom") to AppCategory.COMUNICACION,
        listOf("banco", "bank", "wallet", "billetera", "pay", "pago", "finanzas", "cripto") to AppCategory.FINANZAS,
        listOf("nota", "note", "docs", "calendar", "todo", "tarea", "pdf", "office", "agenda") to AppCategory.PRODUCTIVIDAD,
        listOf("music", "música", "podcast", "video", "cámara", "camera", "foto", "radio", "kindle") to AppCategory.MULTIMEDIA,
        listOf("maps", "mapa", "uber", "bus", "metro", "flight", "vuelo", "hotel", "gps") to AppCategory.VIAJES,
        listOf("fit", "salud", "health", "run", "gym", "sleep", "sueño", "medit") to AppCategory.SALUD,
        listOf("social", "instagram", "tiktok", "reddit", "threads", "twitter") to AppCategory.SOCIAL,
        listOf("shop", "tienda", "comprar", "amazon", "delivery", "pedidos") to AppCategory.COMPRAS,
        listOf("game", "juego", "chess", "ajedrez", "puzzle", "sudoku") to AppCategory.JUEGOS
    )

    fun classify(label: String, appInfo: ApplicationInfo): Pair<AppCategory, String> {
        val pkg = (appInfo.packageName ?: "").lowercase()
        val name = label.lowercase()

        for ((prefixes, category) in packageRules) {
            val match = prefixes.firstOrNull { pkg.startsWith(it) }
            if (match != null) {
                return category to "Paquete: $match"
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                val apiCategory = when (appInfo.category) {
                    ApplicationInfo.CATEGORY_GAME -> AppCategory.JUEGOS
                    ApplicationInfo.CATEGORY_AUDIO,
                    ApplicationInfo.CATEGORY_VIDEO,
                    ApplicationInfo.CATEGORY_IMAGE -> AppCategory.MULTIMEDIA
                    ApplicationInfo.CATEGORY_SOCIAL -> AppCategory.SOCIAL
                    ApplicationInfo.CATEGORY_PRODUCTIVITY,
                    ApplicationInfo.CATEGORY_NEWS -> AppCategory.PRODUCTIVIDAD
                    ApplicationInfo.CATEGORY_MAPS -> AppCategory.VIAJES
                    else -> null
                }
                if (apiCategory != null) {
                    return apiCategory to "Android API"
                }
            } catch (_: Throwable) {
            }
        }

        for ((keywords, category) in keywordRules) {
            val kw = keywords.firstOrNull { name.contains(it) || pkg.contains(it) }
            if (kw != null) {
                return category to "Palabra clave: $kw"
            }
        }

        return AppCategory.UTILIDADES to "General"
    }
}
