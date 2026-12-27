package com.priyanshusharan.campusiq.app.assistant

import androidx.compose.runtime.Composable
import androidx.compose.runtime.produceState
import com.priyanshusharan.campusiq.app.shell.AppModel
import com.priyanshusharan.campusiq.app.shell.LocalIsFront
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.AiProviderChoice
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.withContext

/** Which providers have a key or an address. Checked again when the screen comes back into view, and when `version` changes. */
@Composable
fun AppModel.providersSetUp(version: Int = 0): Set<AiProvider> {
    val withKey = produceState(emptySet<AiProvider>(), LocalIsFront.current, version) {
        // A key that cannot be read is the same as no key.
        value = withContext(Dispatchers.IO) { (AiProvider.entries - AiProvider.COMPUTER).filter { runCatching { device.readKey(it) }.getOrDefault("").isNotEmpty() }.toSet() }
    }
    return if (data.settings.macOllamaUrl.isEmpty()) withKey.value else withKey.value + AiProvider.COMPUTER
}

/** The providers that can answer now, in the student's order. */
@Composable
fun AppModel.readyProviders(version: Int = 0): List<AiProviderChoice> = providersSetUp(version).let { ready -> data.settings.aiProviders.filter { it.enabled && it.id in ready } }
