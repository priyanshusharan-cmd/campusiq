import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.compose.multiplatform)
    alias(libs.plugins.compose.compiler)
}

android {
    namespace = "com.priyanshusharan.campusiq"
    compileSdk { version = release(libs.versions.android.compileSdk.get().toInt()) { minorApiLevel = libs.versions.android.compileSdkMinor.get().toInt() } }

    defaultConfig {
        applicationId = "com.priyanshusharan.campusiq"
        minSdk = libs.versions.android.minSdk.get().toInt()
        targetSdk = libs.versions.android.targetSdk.get().toInt()
        // The TypeScript app of the same name was 3. Phones only update to a higher number.
        versionCode = 4
        versionName = "2.0.0"
    }

    signingConfigs {
        // The key every release so far was signed with. Another one would make students uninstall the app, and lose their data.
        // It is Expo's public default, so it proves nothing about who built an APK. The checksums on GitHub do.
        create("release") {
            storeFile = file("release.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "shrink.pro")
        }
        debug {
            // Installs beside the current app, so its saved data is never touched while this one is being built.
            applicationIdSuffix = ".kotlin"
            versionNameSuffix = "-dev"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }

dependencies {
    implementation(projects.app)
    implementation(libs.androidx.activity.compose)
}
