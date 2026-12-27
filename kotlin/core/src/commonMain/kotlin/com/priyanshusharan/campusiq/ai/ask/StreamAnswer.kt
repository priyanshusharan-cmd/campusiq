package com.priyanshusharan.campusiq.ai.ask

import io.ktor.client.HttpClient
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.header
import io.ktor.client.request.preparePost
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsChannel
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.content.TextContent
import io.ktor.http.isSuccess
import io.ktor.utils.io.readLine
import kotlin.coroutines.cancellation.CancellationException
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.TimeSource
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull

/** `CUT` means the model ran out of room. */
internal enum class AnswerEnd { COMPLETE, CUT }

/** What one event of a stream adds to the answer. The last event sets `end`. */
internal class AnswerPart(val text: String = "", val end: AnswerEnd? = null)

/** Server-sent events, or one JSON object on each line. */
internal enum class Framing { EVENTS, LINES }

internal class StreamRequest(
    val url: String,
    val headers: Map<String, String>,
    val body: JsonObject,
    val framing: Framing = Framing.EVENTS,
    val timeout: Duration,
    /** For answers that are useless when a part is missing, such as JSON. */
    val needsAll: Boolean,
    val readEvent: (JsonObject) -> AnswerPart,
)

internal operator fun JsonElement?.get(key: String): JsonElement? = (this as? JsonObject)?.get(key)
internal val JsonElement?.string: String? get() = (this as? JsonPrimitive)?.contentOrNull

internal fun HttpRequestBuilder.send(body: JsonObject, headers: Map<String, String>) {
    headers.forEach { (name, value) -> header(name, value) }
    setBody(TextContent(body.toString(), ContentType.Application.Json))
}

/** The reason a provider gives for refusing a request. Every provider wraps it in `error`. */
internal fun readRefusal(status: Int, raw: String): ProviderError {
    val error = runCatching { Json.parseToJsonElement(raw) }.getOrNull()["error"]
    return ProviderError(status, listOfNotNull(error["code"].string, error["message"].string).joinToString(" "))
}

private val UPDATE_EVERY = 40.milliseconds

private class Answer(val request: StreamRequest, val onText: (String) -> Unit) {
    private val text = StringBuilder()
    private var end: AnswerEnd? = null
    private var updated: TimeSource.Monotonic.ValueTimeMark? = null

    fun add(payload: String) {
        if (payload.isBlank() || payload == "[DONE]") return
        val part = request.readEvent(Json.parseToJsonElement(payload) as? JsonObject ?: return)
        text.append(part.text)
        end = part.end ?: end
        if (part.text.isEmpty()) return
        val soFar = text.toString()
        if (isRepetitive(soFar)) throw RepetitionError()
        val last = updated
        if (last == null || last.elapsedNow() >= UPDATE_EVERY) {
            onText(soFar)
            updated = TimeSource.Monotonic.markNow()
        }
    }

    fun finish(): String {
        if (end == AnswerEnd.CUT && request.needsAll) throw AnswerError(Problem.CUT)
        val answer = text.trim().toString()
        if (end == null || answer.isEmpty()) throw AnswerError(Problem.BUSY)
        onText(answer)
        return answer
    }
}

/** Sends a request and puts the streamed answer together. `onText` is called with the whole answer so far. */
internal suspend fun HttpClient.streamAnswer(request: StreamRequest, onText: (String) -> Unit): String {
    val answer = Answer(request, onText)
    val finished = withTimeoutOrNull(request.timeout) {
        preparePost(request.url) { send(request.body, request.headers) }.execute { response ->
            if (!response.status.isSuccess()) throw readRefusal(response.status.value, bodyOrNothing { response.bodyAsText() })
            val channel = response.bodyAsChannel()
            val event = mutableListOf<String>()
            while (true) {
                val line = channel.readLine() ?: break
                when {
                    request.framing == Framing.LINES -> answer.add(line)
                    line.startsWith("data:") -> event += line.drop(5).trimStart()
                    line.isEmpty() -> {
                        answer.add(event.joinToString("\n"))
                        event.clear()
                    }
                }
            }
            answer.add(event.joinToString("\n"))
        }
    }
    if (finished == null) throw AnswerError(Problem.BUSY, isTimeout = true)
    return answer.finish()
}

internal suspend fun bodyOrNothing(read: suspend () -> String): String = try {
    read()
} catch (stopped: CancellationException) {
    throw stopped
} catch (_: Exception) {
    ""
}

