plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.senda.launcher"
    compileSdk = 35

    defaultConfig {
        val ciRun = System.getenv("GITHUB_RUN_NUMBER")?.toIntOrNull() ?: 1
        val monotonicCode = ((System.currentTimeMillis() - 1700000000000L) / 10000L)
            .toInt()
            .coerceAtLeast(100 + ciRun)
        applicationId = "com.senda.launcher"
        minSdk = 26
        targetSdk = 35
        versionCode = monotonicCode
        versionName = "1.0.$ciRun"
    }

    signingConfigs {
        getByName("debug") {
            val fixedDebugStore = file("debug.keystore")
            if (fixedDebugStore.exists()) {
                storeFile = fixedDebugStore
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
        val releaseStore = file("signing.jks")
        if (releaseStore.exists()) {
            create("release") {
                storeFile = releaseStore
                storePassword = System.getenv("SIGNING_STORE_PASSWORD") ?: "android"
                keyAlias = System.getenv("SIGNING_KEY_ALIAS") ?: "senda"
                keyPassword = System.getenv("SIGNING_KEY_PASSWORD") ?: storePassword
            }
        }
    }

    buildTypes {
        release {
            val releaseSigning = signingConfigs.findByName("release")
            if (releaseSigning != null) {
                signingConfig = releaseSigning
            }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.09.03")
    implementation(composeBom)
    implementation("androidx.activity:activity-compose:1.9.2")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.6")
    implementation("androidx.biometric:biometric:1.1.0")
}
