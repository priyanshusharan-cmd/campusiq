package com.priyanshusharan.campusiq.ai.ask

import com.priyanshusharan.campusiq.model.AiProvider
import io.ktor.client.engine.HttpClientEngine

/** The phone's own way to reach the internet. An answer can pause for long while a model thinks, so only the app's own time limits count. */
internal expect fun networkEngine(): HttpClientEngine

/** An assistant that uses the phone's internet connection. `readKey` gives an empty text when there is no key. */
fun createAssistant(readKey: suspend (AiProvider) -> String): Assistant = Assistant(networkEngine(), readKey)
