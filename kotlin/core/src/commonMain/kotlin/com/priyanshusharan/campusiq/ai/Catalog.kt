package com.priyanshusharan.campusiq.ai

import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.Settings

/** A model a student can pick. `hint` says how it compares, for students who don't know the names. */
class ModelOption(val value: String, val label: String, val hint: String)

class ProviderInfo(
    val name: String,
    /** Where the student creates a key, and what an answer costs. Null for the student's own computer. */
    val keyPage: String? = null,
    val cost: String = "",
    internal val looksRight: Regex? = null,
    /** The first model is used until the student picks another. Empty where there is nothing to pick. */
    val models: List<ModelOption> = emptyList(),
)

val CATALOG: Map<AiProvider, ProviderInfo> = mapOf(
    AiProvider.GOOGLE to ProviderInfo("Gemma", "https://aistudio.google.com/apikey", "The key is free, with a daily limit.", Regex("""^(AIza|AQ\.)""")),
    AiProvider.CLAUDE to ProviderInfo(
        "Claude", "https://platform.claude.com/settings/keys", "Anthropic charges your account for each answer.", Regex("^sk-ant-"),
        listOf(
            ModelOption("claude-opus-5-6", "Opus 5.6", "The most capable, and the most expensive."),
            ModelOption("claude-sonnet-5-6", "Sonnet 5.6", "Half the price of Opus."),
            ModelOption("claude-haiku-5-5", "Haiku 5.5", "By far the cheapest, for simple questions."),
        ),
    ),
    AiProvider.OPENAI to ProviderInfo(
        "ChatGPT", "https://platform.openai.com/api-keys", "OpenAI charges your account for each answer.", Regex("^sk-(?!ant-)"),
        listOf(
            ModelOption("gpt-6.3-astra", "Astra 6.3", "The most capable, and the most expensive."),
            ModelOption("gpt-6.2-sol", "Sol 6.2", "A quarter of the price of Astra."),
            ModelOption("gpt-6-luna", "Luna 6", "By far the cheapest, for simple questions."),
        ),
    ),
    AiProvider.COMPUTER to ProviderInfo("Your computer"),
)

val AiProvider.info: ProviderInfo get() = CATALOG.getValue(this)

/** The quicker one first. */
internal val GEMMA_MODELS = listOf("gemma-4-26b-a4b-it", "gemma-4-31b-it")
const val LOCAL_MODEL = "gemma4:e4b-it-qat"

/** The name a choice is saved under. */
private val AiProvider.savedName get() = name.lowercase()

/** The chosen model, or the first one when the saved choice is no longer offered. Null where there is nothing to pick. */
fun Settings.modelOf(provider: AiProvider): ModelOption? = provider.info.models.let { models -> models.find { it.value == aiModels[provider.savedName] } ?: models.firstOrNull() }

fun Settings.withModel(provider: AiProvider, model: String): Settings = copy(aiModels = aiModels + (provider.savedName to model))

/** Why a key can't belong to this provider, or null when it can. */
fun keyMismatch(provider: AiProvider, key: String): String? {
    if (provider.info.looksRight?.containsMatchIn(key) == true) return null
    val owner = CATALOG.values.find { it.looksRight?.containsMatchIn(key) == true }?.name
    return if (owner != null) "This is a $owner key. Add it under $owner." else "This doesn't look like a ${provider.info.name} key. Copy the whole key."
}
