package com.priyanshusharan.campusiq.ai.ask

import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.engine.darwin.Darwin

private const val LONGEST_WAIT = 200.0

internal actual fun networkEngine(): HttpClientEngine = Darwin.create {
    configureRequest { setTimeoutInterval(LONGEST_WAIT) }
}
