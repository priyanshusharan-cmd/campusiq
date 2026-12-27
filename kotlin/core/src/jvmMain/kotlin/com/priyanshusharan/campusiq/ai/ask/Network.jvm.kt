package com.priyanshusharan.campusiq.ai.ask

import io.ktor.client.engine.HttpClientEngine

internal actual fun networkEngine(): HttpClientEngine = error("Only the tests run here, and they bring their own.")
