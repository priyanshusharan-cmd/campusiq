package com.priyanshusharan.campusiq.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class ThemeMode {
    @SerialName("light") LIGHT,
    @SerialName("dark") DARK,
    @SerialName("system") SYSTEM,
}

/** Who can answer for the assistant. `COMPUTER` is the student's own machine running Ollama. */
@Serializable
enum class AiProvider {
    @SerialName("google") GOOGLE,
    @SerialName("claude") CLAUDE,
    @SerialName("openai") OPENAI,
    @SerialName("computer") COMPUTER,
}

@Serializable
data class AiProviderChoice(val id: AiProvider, val enabled: Boolean)

/** In the order they are asked. One without a key or an address is skipped, so all can start enabled. */
val DEFAULT_AI_PROVIDERS: List<AiProviderChoice> = AiProvider.entries.map { AiProviderChoice(it, enabled = true) }

@Serializable
data class Settings(
    val theme: ThemeMode = ThemeMode.SYSTEM,
    /** This violet is saved as "no accent chosen". */
    val accentColor: String = "#7C5CFC",
    /** Web only. "phone" keeps the phone column on large screens. */
    val webLayout: String = "auto",

    val attendanceTarget: Double = 85.0,
    /** 0 is Monday and 1 is Sunday. */
    val weekStartsOn: Int = 0,
    val collegeStartTime: String = "08:00",
    val collegeEndTime: String = "18:00",

    val hapticFeedback: Boolean = true,
    val classReminders: Boolean = false,
    val reminderMinutesBefore: Int = 10,

    val onboardingCompleted: Boolean = false,
    val hasSeenWelcome: Boolean = false,
    val streakCount: Int = 0,
    val lastActiveDate: String = "",

    val targetCGPA: Double = 0.0,
    val targetSemester: Int = 8,
    val goalMotivation: String = "",
    val passingMarks: Double = 40.0,

    override val cieCount: Int = 3,
    override val cieBestOf: Int = 2,
    override val cieMaxMarks: Double = 20.0,
    override val aatEnabled: Boolean = true,
    override val aatMaxMarks: Double = 10.0,
    override val maxInternalMarks: Double = 50.0,
    override val maxExternalMarks: Double = 50.0,
    override val labCieCount: Int = 3,
    override val labCieBestOf: Int = 2,
    override val labCieMaxMarks: Double = 10.0,
    override val labAatEnabled: Boolean = true,
    override val labAatMaxMarks: Double = 5.0,
    override val labComponentMarks: Double = 25.0,
    override val labMaxInternalMarks: Double = 50.0,
    override val labMaxExternalMarks: Double = 50.0,
    val maxLabMarks: Double = 0.0,

    val appLockEnabled: Boolean = false,
    val aiProviders: List<AiProviderChoice> = DEFAULT_AI_PROVIDERS,
    /** The model picked for a provider that offers several, by provider. */
    val aiModels: Map<String, String> = emptyMap(),
    val macOllamaUrl: String = "",
    val basicOfflineHelp: Boolean = true,
) : GradingSettings {
    val collegeHours get() = Hours(collegeStartTime, collegeEndTime)
}
