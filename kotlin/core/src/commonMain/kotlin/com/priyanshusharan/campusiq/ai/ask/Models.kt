package com.priyanshusharan.campusiq.ai.ask

import com.priyanshusharan.campusiq.ai.GEMMA_MODELS
import com.priyanshusharan.campusiq.ai.LOCAL_MODEL
import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.info
import com.priyanshusharan.campusiq.model.AiProvider
import io.ktor.client.HttpClient
import kotlin.coroutines.cancellation.CancellationException
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.delay
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.add
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject

/** One question, the same for every provider. */
internal class ModelRequest(
    val turns: List<Turn>,
    /** Whether the answer has to be JSON, and its shape. */
    val isJson: Boolean,
    val schema: JsonObject?,
    val hasImage: Boolean,
    val onText: (String) -> Unit,
    val onRetry: () -> Unit,
) {
    /** Long answers take longer, and a photo has to be read first. */
    val timeout get() = if (isJson || hasImage) 150.seconds else 45.seconds
}

internal class ModelAccess(
    val provider: AiProvider,
    /** An API key, or the address of the student's computer. */
    val credential: String,
    /** For providers with a choice of models. */
    val model: String?,
)

internal class ModelAnswer(val text: String, val model: String)

/** Tells the model who it is, for students who ask. */
private fun identify(turns: List<Turn>, identity: String) = addToLast(turns, "\n\nYou are $identity. Say so only if asked which model is answering.")

private fun addToLast(turns: List<Turn>, text: String) = turns.mapIndexed { index, turn -> if (index == turns.lastIndex) turn.copy(content = turn.content + text) else turn }

// ---- Claude

private const val CLAUDE_API = "https://api.anthropic.com/v1"
internal const val CLAUDE_MESSAGES = "$CLAUDE_API/messages"
internal fun claudeModelUrl(model: String) = "$CLAUDE_API/models/$model"
internal fun claudeHeaders(key: String) = mapOf(
    "x-api-key" to key,
    "anthropic-version" to "2026-10-21",
    // The key is the student's own and stays on their device, which is what this header asks to confirm.
    "anthropic-dangerous-direct-browser-access" to "true",
)

private val CLAUDE_ERRORS = mapOf("authentication_error" to 401, "billing_error" to 402, "permission_error" to 403, "rate_limit_error" to 429, "overloaded_error" to 529)

private fun readClaude(event: JsonObject): AnswerPart {
    val delta = event["delta"]
    return when (event["type"].string) {
        "error" -> throw ProviderError(CLAUDE_ERRORS[event["error"]["type"].string] ?: 500, event["error"]["message"].string.orEmpty())
        "content_block_delta" -> AnswerPart(if (delta["type"].string == "text_delta") delta["text"].string.orEmpty() else "")
        "message_delta" -> when (delta["stop_reason"].string) {
            null -> AnswerPart()
            "refusal" -> throw AnswerError(Problem.REFUSED)
            "schema_enforcement_failed" -> throw AnswerError(Problem.BUSY)
            "max_tokens" -> AnswerPart(end = AnswerEnd.CUT)
            else -> AnswerPart(end = AnswerEnd.COMPLETE)
        }
        else -> AnswerPart()
    }
}

private fun claudeRequest(request: ModelRequest, turns: List<Turn>, schema: JsonObject?, model: String, key: String): StreamRequest {
    val body = buildJsonObject {
        put("model", model)
        // Room for the model's own thinking, which counts towards this limit.
        put("max_tokens", if (request.isJson) 32_000 else 8_000)
        put("stream", true)
        putJsonObject("output_config") {
            put("effort", "low")
            if (schema != null) putJsonObject("format") { put("type", "json_schema"); put("schema", schema) }
        }
        putJsonArray("messages") {
            for (turn in identify(turns, "Claude, model $model, made by Anthropic")) addJsonObject {
                put("role", if (turn.isUser) "user" else "assistant")
                putJsonArray("content") {
                    turn.image?.let { image ->
                        addJsonObject {
                            put("type", "image")
                            putJsonObject("source") { put("type", "base64"); put("media_type", image.mimeType); put("data", image.data) }
                        }
                    }
                    addJsonObject { put("type", "text"); put("text", turn.content) }
                }
            }
        }
    }
    return StreamRequest(CLAUDE_MESSAGES, claudeHeaders(key), body, timeout = request.timeout, needsAll = request.isJson, readEvent = ::readClaude)
}

// ---- Google

private const val GOOGLE_API = "https://generativelanguage.googleapis.com/v1beta/models"
internal fun googleModelUrl(model: String) = "$GOOGLE_API/$model"
internal fun googleHeaders(key: String) = mapOf("x-goog-api-key" to key)

private fun JsonObject.isThought() = (this["thought"] as? JsonPrimitive)?.booleanOrNull == true

private fun readGoogle(event: JsonObject): AnswerPart {
    event["error"]?.let { throw ProviderError((it["code"] as? JsonPrimitive)?.intOrNull ?: 500, it["message"].string.orEmpty()) }
    val candidate = (event["candidates"] as? JsonArray)?.firstOrNull()
    val parts = (candidate["content"]["parts"] as? JsonArray).orEmpty().filterIsInstance<JsonObject>()
    val end = when (candidate["finishReason"].string) {
        null -> null
        "MAX_TOKENS" -> AnswerEnd.CUT
        else -> AnswerEnd.COMPLETE
    }
    return AnswerPart(parts.filterNot { it.isThought() }.joinToString("") { it["text"].string.orEmpty() }, end)
}

private fun googleRequest(request: ModelRequest, turns: List<Turn>, schema: JsonObject?, model: String, key: String): StreamRequest {
    val body = buildJsonObject {
        putJsonArray("contents") {
            for (turn in identify(turns, "Gemma 4, model $model, served by Google")) addJsonObject {
                put("role", if (turn.isUser) "user" else "model")
                putJsonArray("parts") {
                    addJsonObject { put("text", turn.content) }
                    turn.image?.let { image -> addJsonObject { putJsonObject("inline_data") { put("mime_type", image.mimeType); put("data", image.data) } } }
                }
            }
        }
        putJsonObject("generationConfig") {
            put("maxOutputTokens", if (request.isJson) 8192 else 1024)
            put("temperature", if (request.isJson) 0.0 else 0.3)
            putJsonObject("thinkingConfig") { put("thinkingLevel", "minimal") }
            if (schema != null) {
                put("responseMimeType", "application/json")
                put("responseJsonSchema", schema)
            }
        }
    }
    return StreamRequest("${googleModelUrl(model)}:streamGenerateContent?alt=sse", googleHeaders(key), body, timeout = request.timeout, needsAll = request.isJson, readEvent = ::readGoogle)
}

// ---- OpenAI

private const val OPENAI_API = "https://api.openai.com/v1"
internal const val OPENAI_RESPONSES = "$OPENAI_API/responses"
internal fun openAiModelUrl(model: String) = "$OPENAI_API/models/$model"
internal fun openAiHeaders(key: String) = mapOf("Authorization" to "Bearer $key")

private fun readOpenAi(event: JsonObject): AnswerPart = when (event["type"].string) {
    "response.output_text.delta" -> AnswerPart(event["delta"].string.orEmpty())
    "response.completed" -> AnswerPart(end = AnswerEnd.COMPLETE)
    "response.incomplete" -> AnswerPart(end = AnswerEnd.CUT)
    "response.refusal.done" -> throw AnswerError(Problem.REFUSED)
    "response.failed", "error" -> {
        val error = event["response"]["error"]
        throw ProviderError(500, event["message"].string ?: listOfNotNull(error["code"].string, error["message"].string).joinToString(" "))
    }
    else -> AnswerPart()
}

private fun openAiRequest(request: ModelRequest, turns: List<Turn>, schema: JsonObject?, model: String, key: String): StreamRequest {
    val body = buildJsonObject {
        put("model", model)
        put("stream", true)
        // OpenAI otherwise keeps a copy of the conversation.
        put("store", false)
        put("max_output_tokens", if (request.isJson) 32_000 else 8_000)
        if (schema != null) putJsonObject("text") { putJsonObject("format") { put("type", "json_schema"); put("name", "campusiq"); put("schema", schema); put("strict", true) } }
        putJsonArray("input") {
            for (turn in identify(turns, "ChatGPT, model $model, made by OpenAI")) addJsonObject {
                put("role", if (turn.isUser) "user" else "assistant")
                if (!turn.isUser) put("content", turn.content)
                else putJsonArray("content") {
                    addJsonObject { put("type", "input_text"); put("text", turn.content) }
                    turn.image?.let { image -> addJsonObject { put("type", "input_image"); put("image_url", "data:${image.mimeType};base64,${image.data}"); put("detail", "high") } }
                }
            }
        }
    }
    return StreamRequest(OPENAI_RESPONSES, openAiHeaders(key), body, timeout = request.timeout, needsAll = request.isJson, readEvent = ::readOpenAi)
}

// ---- The student's own computer, with Ollama

private val ADDRESS = Regex("""^(?:([a-z][a-z0-9+.-]*)://)?(\[[0-9a-f:]+]|[a-z0-9.-]+)(?::(\d{1,5}))?/?$""", RegexOption.IGNORE_CASE)
private val PRIVATE_HOST = Regex("""^(localhost|127\.0\.0\.1|\[::1]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-z0-9-]+\.local)$""", RegexOption.IGNORE_CASE)
private val MORE_THAN_ADDRESS = Regex("""^(?:[a-z][a-z0-9+.-]*://)?[^/\s]*(?:[@?#]|/.)""", RegexOption.IGNORE_CASE)

/** Checks an address and completes it with Ollama's port. Plain HTTP is only allowed inside the student's own network. */
fun normalizeAddress(value: String): String {
    val input = value.trim()
    if (input.isEmpty()) throw ActionProblem("Enter your computer's Wi-Fi address first.")
    val parts = ADDRESS.find(input)?.groupValues ?: throw ActionProblem(
        if (MORE_THAN_ADDRESS.containsMatchIn(input)) "Enter the address only, without a path, password or query." else "Check the address. It should look like 192.168.1.52.",
    )
    val scheme = parts[1].lowercase().ifEmpty { "http" }
    val host = parts[2].lowercase()
    if (scheme != "https" && !(scheme == "http" && PRIVATE_HOST.matches(host))) throw ActionProblem("Use a private Wi-Fi address or a trusted HTTPS address.")
    val port = parts[3].ifEmpty { if (scheme == "http") "11434" else "" }
    if (port.isNotEmpty() && port.toInt() !in 1..65535) throw ActionProblem("Check the address. It should look like 192.168.1.52.")
    return "$scheme://$host${if (port.isEmpty()) "" else ":$port"}"
}

private fun readOllama(event: JsonObject): AnswerPart {
    event["error"].string?.takeIf { it.isNotEmpty() }?.let { throw ProviderError(500, it) }
    val isDone = (event["done"] as? JsonPrimitive)?.booleanOrNull == true
    return AnswerPart(event["message"]["content"].string.orEmpty(), if (!isDone) null else if (event["done_reason"].string == "length") AnswerEnd.CUT else AnswerEnd.COMPLETE)
}

/** Always streamed, so that closing the connection also stops the model. */
private fun computerRequest(request: ModelRequest, address: String): StreamRequest {
    val body = buildJsonObject {
        put("model", LOCAL_MODEL)
        putJsonArray("messages") {
            for (turn in identify(request.turns, "Gemma 4, model $LOCAL_MODEL, running on the student's own computer")) addJsonObject {
                put("role", if (turn.isUser) "user" else "assistant")
                put("content", turn.content)
                turn.image?.let { image -> putJsonArray("images") { add(image.data) } }
            }
        }
        put("stream", true)
        put("think", false)
        if (request.isJson) put("format", request.schema ?: JsonPrimitive("json"))
        putJsonObject("options") {
            put("temperature", if (request.isJson) 0.0 else 0.3)
            put("num_predict", if (request.isJson) 8192 else 512)
            put("num_ctx", if (request.isJson || request.turns.size > 1) 16384 else 8192)
        }
        put("keep_alive", "5m")
    }
    return StreamRequest(
        "${normalizeAddress(address)}/api/chat", emptyMap(), body, Framing.LINES, if (request.isJson) 180.seconds else 90.seconds, needsAll = request.isJson, readEvent = ::readOllama,
    )
}

// ---- Asking

/** Pauses before each try, in milliseconds. A busy model refuses within a second, so short tries beat one long wait. */
internal val RETRY_PAUSES = listOf(0L, 400, 1200, 2500, 4000, 6000)

/** With another provider to turn to, it is quicker to move on. */
private const val TRIES_BEFORE_NEXT = 3

/** Waiting for an answer uses up quota, unlike a refusal, so only a second one is started. */
private const val MAX_TIMEOUTS = 2

/** Repeats a request while the provider is busy. Anything else fails at once, because trying again cannot help. */
private suspend fun keepTrying(models: List<String>, pauses: List<Long>, onRetry: () -> Unit, send: suspend (String) -> ModelAnswer): ModelAnswer {
    val usable = models.toMutableList()
    var timeouts = 0
    var lastError: Exception? = null
    pauses.forEachIndexed { attempt, pause ->
        if (attempt > 0) {
            onRetry()
            delay(pause)
        }
        val model = usable[attempt % usable.size]
        try {
            return send(model)
        } catch (stopped: CancellationException) {
            throw stopped
        } catch (error: Exception) {
            lastError = error
            if (error is AnswerError && error.isTimeout) timeouts++
            val problem = if (error is RepetitionError) throw error else problemOf(error)
            // Limits are counted per model.
            if (problem == Problem.LIMIT && usable.size > 1) usable -= model
            else if (problem != Problem.BUSY || timeouts >= MAX_TIMEOUTS) throw error
        }
    }
    throw lastError ?: AnswerError(Problem.BUSY)
}

/**
 * Lets the provider enforce the shape of a JSON answer. When it refuses the shape, the shape goes into the words instead.
 * The app checks every answer itself, so both are safe.
 */
private suspend fun withSchema(request: ModelRequest, send: suspend (List<Turn>, JsonObject?) -> String): String {
    val schema = request.schema ?: return send(request.turns, null)
    try {
        return send(request.turns, schema)
    } catch (error: ProviderError) {
        // Google also answers 500 to a shape it cannot handle.
        if (problemOf(error) != Problem.REQUEST && error.status != 500) throw error
        return send(addToLast(request.turns, "\n\nReturn ONLY one JSON object that matches this JSON Schema: $schema"), null)
    }
}

internal suspend fun HttpClient.askModel(request: ModelRequest, access: ModelAccess, hasNext: Boolean, pauses: List<Long>): ModelAnswer {
    if (access.provider == AiProvider.COMPUTER) return ModelAnswer(streamAnswer(computerRequest(request, access.credential), request.onText), LOCAL_MODEL)
    val models = if (access.provider == AiProvider.GOOGLE) GEMMA_MODELS else listOf(access.model ?: access.provider.info.models.first().value)
    return keepTrying(models, if (hasNext) pauses.take(TRIES_BEFORE_NEXT) else pauses, request.onRetry) { model ->
        val text = withSchema(request) { turns, schema ->
            val prepare = when (access.provider) {
                AiProvider.GOOGLE -> ::googleRequest
                AiProvider.CLAUDE -> ::claudeRequest
                else -> ::openAiRequest
            }
            streamAnswer(prepare(request, turns, schema, model, access.credential), request.onText)
        }
        ModelAnswer(text, model)
    }
}
