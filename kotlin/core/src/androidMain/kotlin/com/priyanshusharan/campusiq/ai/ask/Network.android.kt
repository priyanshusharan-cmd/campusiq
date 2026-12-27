package com.priyanshusharan.campusiq.ai.ask

import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.engine.okhttp.OkHttp
import java.util.concurrent.TimeUnit

internal actual fun networkEngine(): HttpClientEngine = OkHttp.create {
    config {
        readTimeout(0, TimeUnit.SECONDS)
        writeTimeout(60, TimeUnit.SECONDS)
    }
}
