pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
    }
}

enableFeaturePreview("TYPESAFE_PROJECT_ACCESSORS")

rootProject.name = "CampusIQ"

include(":core") // Rules, calculations and saved data. Knows nothing about screens.
include(":app") // Screens, shared by Android and iPhone.
include(":androidApp") // The Android package around :app. The iPhone one is the Xcode project in iosApp.
