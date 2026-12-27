import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.android.library)
}

kotlin {
    // Runs the tests in seconds, without a phone.
    jvm()

    android {
        namespace = "com.priyanshusharan.campusiq.core"
        compileSdk { version = release(libs.versions.android.compileSdk.get().toInt()) { minorApiLevel = libs.versions.android.compileSdkMinor.get().toInt() } }
        minSdk = libs.versions.android.minSdk.get().toInt()
        compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
    }

    iosArm64()
    iosSimulatorArm64()

    compilerOptions { allWarningsAsErrors.set(true) }

    sourceSets {
        commonMain.dependencies {
            api(libs.kotlinx.datetime)
            api(libs.kotlinx.serialization.json)
            api(libs.kotlinx.coroutines.core)
            implementation(libs.ktor.client.core)
        }
        androidMain.dependencies { implementation(libs.ktor.client.okhttp) }
        iosMain.dependencies { implementation(libs.ktor.client.darwin) }
        commonTest.dependencies {
            implementation(libs.kotlin.test)
            implementation(libs.kotlinx.coroutines.test)
            implementation(libs.ktor.client.mock)
        }
    }
}

/** Asks the TypeScript app for its answers, so that the tests compare with the rules as they are today. */
val generateParity = tasks.register<Exec>("generateParity") {
    val repository = rootDir.parentFile
    val output = layout.buildDirectory.file("parity/parity.json")
    inputs.files(fileTree(repository.resolve("src")) { include("**/*.ts") }, fileTree(rootDir.resolve("parity")), repository.resolve("tests/support/loadTs.mjs"))
    outputs.file(output)
    commandLine("node", rootDir.resolve("parity/generate.mjs").path, output.get().asFile.path)
}

tasks.named<Test>("jvmTest") {
    dependsOn(generateParity)
    testLogging { exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL }
    systemProperty("parity.file", layout.buildDirectory.file("parity/parity.json").get().asFile.path)
    inputs.files(generateParity)
}
