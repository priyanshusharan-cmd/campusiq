package com.priyanshusharan.campusiq.ai.ask

import com.priyanshusharan.campusiq.ai.GEMMA_MODELS
import com.priyanshusharan.campusiq.ai.LOCAL_MODEL
import com.priyanshusharan.campusiq.ai.changes.ActionDraft
import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.changes.actionSchema
import com.priyanshusharan.campusiq.ai.changes.cleanTimes
import com.priyanshusharan.campusiq.ai.changes.forReview
import com.priyanshusharan.campusiq.ai.changes.keepRequested
import com.priyanshusharan.campusiq.ai.changes.marksheetSchema
import com.priyanshusharan.campusiq.ai.changes.parseActionDraft
import com.priyanshusharan.campusiq.ai.changes.toJson
import com.priyanshusharan.campusiq.ai.chat.Answerer
import com.priyanshusharan.campusiq.ai.chat.answerer
import com.priyanshusharan.campusiq.ai.info
import com.priyanshusharan.campusiq.ai.modelOf
import com.priyanshusharan.campusiq.ai.offline.askOffline
import com.priyanshusharan.campusiq.ai.offline.prepareOffline
import com.priyanshusharan.campusiq.ai.photo.SavedCourse
import com.priyanshusharan.campusiq.ai.photo.TIMETABLE_PROMPT
import com.priyanshusharan.campusiq.ai.photo.draftFromTimetable
import com.priyanshusharan.campusiq.ai.photo.isTimetablePhoto
import com.priyanshusharan.campusiq.ai.photo.parseGrid
import com.priyanshusharan.campusiq.ai.photo.timetableGridSchema
import com.priyanshusharan.campusiq.ai.photo.wantsEarlierTimetable
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.savedJson
import com.priyanshusharan.campusiq.model.AiProvider
import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.isSuccess
import kotlin.coroutines.cancellation.CancellationException
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray

/** How far an answer is. `status` says what is happening. */
data class Progress(val content: String, val answerer: Answerer, val status: String)

data class Reply(
    val text: String,
    val answerer: Answerer,
    val model: String? = null,
    /** Another provider, or the app itself, had to step in. */
    val isFallback: Boolean = false,
    /** Why it stepped in. */
    val notice: String? = null,
)

class PreparedChanges(val draft: ActionDraft, val answerer: Answerer, val notice: String? = null)

/** Asks for JSON that describes a change, instead of an answer in words. */
internal class Structured(
    val instruction: String,
    val schema: JsonObject?,
    /** Only reads a photo, so the student's saved data stays out of the request. */
    val isExtraction: Boolean = false,
)

/** The student's data at the moment of asking. */
class Moment(val data: AppData, val now: LocalDateTime)

private const val NEEDS_AI = "Open questions need AI. Add a key in Settings."
private const val MAX_QUESTION = 2000
private const val MAX_CONTEXT = 32_768
private const val MAX_IMAGE = 4_194_304
private val IMAGE_TYPES = setOf("image/jpeg", "image/png", "image/webp")

private fun isReadable(image: AiImage): Boolean = image.mimeType in IMAGE_TYPES && image.data.length <= MAX_IMAGE && image.data.length % 4 == 0 && isBase64(image.data)

/** Goes through the letters itself, because a pattern on millions of them can run out of memory. */
private fun isBase64(data: String): Boolean {
    val content = data.trimEnd('=')
    return content.isNotEmpty() && data.length - content.length <= 2 && content.all { it in 'A'..'Z' || it in 'a'..'z' || it in '0'..'9' || it == '+' || it == '/' }
}

/** "I'm preparing your timetable" without any rows is a promise, not a change. */
private val PROMISE = Regex("""(?:prepar(?:ing|e)|will (?:add|update|import|present)|i['’]ll (?:add|update|import|present)|review (?:step|in the next)|for your review)""", RegexOption.IGNORE_CASE)
private val CORRECTION = Regex("""\b(time|times|am|pm|fix|correct|change|update|revise|check)\b""", RegexOption.IGNORE_CASE)
private val ABOUT_CLASSES = Regex("""\b(timetable|schedule|classes)\b""", RegexOption.IGNORE_CASE)
private val ABOUT_RESULTS = Regex("""\b(sgpa|cgpa|results?)\b""", RegexOption.IGNORE_CASE)
private val WANTS_CHANGE = Regex("""\b(add|import|save|update|put|do|yes|yeah|apply)\b""", RegexOption.IGNORE_CASE)
private val NAMES_MARKSHEET = Regex("""marks?\s*(card|sheet)|marksheet|grade\s*card""", RegexOption.IGNORE_CASE)
private val ONLY_TOTAL = Regex("""\b(only|just)\s+(?:the\s+)?(?:total|sgpa|cgpa)\b|\b(?:set|save|update)\s+(?:the\s+)?sgpa\s+(?:to\s+)?\d""", RegexOption.IGNORE_CASE)
private const val RECENT_TURNS = 8
private val CHECK_TIMEOUT = 20.seconds

private val ActionDraft.isOnlyPromise get() = count == 0 && PROMISE.containsMatchIn(message)

private fun readDraft(reply: Reply) = cleanTimes(parseActionDraft(reply.text))

private class ChangeRequest(val query: String, val image: AiImage?, val history: List<Turn>, val pending: ActionDraft?, val moment: Moment, val onProgress: (Progress) -> Unit) {
    val data get() = moment.data
    val semester get() = data.currentSemester
}

/** Answers questions and prepares changes with the student's own AI, or from their saved data. Never saves anything. */
class Assistant internal constructor(engine: HttpClientEngine, private val retryPauses: List<Long>, private val readKey: suspend (AiProvider) -> String) {
    constructor(engine: HttpClientEngine, readKey: suspend (AiProvider) -> String) : this(engine, RETRY_PAUSES, readKey)

    private val http = HttpClient(engine) { expectSuccess = false }

    /** The providers that can answer now, in the student's order: switched on, and with a key or an address. */
    private suspend fun readyProviders(data: AppData): List<ModelAccess> = data.settings.aiProviders.filter { it.enabled }.map { choice ->
        // A key that cannot be read is the same as no key.
        val credential = if (choice.id == AiProvider.COMPUTER) data.settings.macOllamaUrl else bodyOrNothing { readKey(choice.id) }
        ModelAccess(choice.id, credential, data.settings.modelOf(choice.id)?.value)
    }.filter { it.credential.isNotEmpty() }

    private fun prepare(query: String, image: AiImage?, history: List<Turn>, moment: Moment, structured: Structured?): List<Turn> {
        if (query.isBlank() || query.length > MAX_QUESTION) throw ActionProblem("Enter a question of up to $MAX_QUESTION characters.")
        val turns = buildConversation(history, query, image)
        if (turns.any { it.image != null && !isReadable(it.image) }) throw ActionProblem("Choose a JPEG, PNG, or WebP image up to 3 MB.")
        val prompt = if (structured?.isExtraction == true) extractionPrompt(query, structured.instruction) else {
            val context = academicContext(moment.data, moment.now).toString()
            if (context.length > MAX_CONTEXT) throw ActionProblem("You have too much saved data for one question. Ask about fewer subjects.")
            if (structured != null) changeRequestPrompt(query, context, structured.instruction) else questionPrompt(query, context, turns.any { it.image != null })
        }
        return turns.dropLast(1) + turns.last().copy(content = prompt)
    }

    /**
     * Asks the student's AI providers in their order until one answers.
     * Simple questions can still be answered from the saved data when none does.
     */
    suspend fun ask(query: String, image: AiImage?, history: List<Turn>, moment: Moment, onProgress: (Progress) -> Unit = {}): Reply = ask(query, image, history, moment, null, onProgress)

    internal suspend fun ask(query: String, image: AiImage?, history: List<Turn>, moment: Moment, structured: Structured?, onProgress: (Progress) -> Unit): Reply {
        val turns = prepare(query, image, history, moment, structured)
        val hasImage = turns.any { it.image != null }
        val providers = readyProviders(moment.data)
        val problems = mutableListOf<String>()
        providers.forEachIndexed { index, access ->
            val name = access.provider.info.name
            fun report(content: String, status: String) = onProgress(Progress(content, access.provider.answerer, status))
            report("", if (index > 0) "Trying $name…" else if (hasImage) "Reading your photo…" else "Preparing your answer…")
            val request = ModelRequest(
                turns, structured != null, structured?.schema, hasImage,
                onText = { raw -> if (structured != null) report(readActionMessage(raw), "Preparing your review…") else report(raw, "Writing your answer…") },
                onRetry = { report("", "$name is busy. Trying again…") },
            )
            try {
                val answer = http.askModel(request, access, hasNext = index < providers.lastIndex, retryPauses)
                return Reply(answer.text, access.provider.answerer, answer.model, index > 0, if (problems.isEmpty()) null else "${problems.joinToString(" ")} $name answered instead.")
            } catch (stopped: CancellationException) {
                throw stopped
            } catch (error: RepetitionError) {
                throw ActionProblem(error.message.orEmpty())
            } catch (error: Exception) {
                problems += explainProblem(access.provider, error)
            }
        }
        val reason = if (providers.isEmpty()) NEEDS_AI else problems.joinToString(" ")
        if (structured != null) throw ActionProblem("$reason Nothing was changed.")
        if (hasImage) throw ActionProblem("$reason Your photo wasn't read.")
        if (!moment.data.settings.basicOfflineHelp) throw ActionProblem(reason)
        onProgress(Progress("", Answerer.SAVED_DATA, "Checking your saved data…"))
        val offline = askOffline(query, moment.data, moment.now, history.filter { it.isUser }.map { it.content })
        // Someone who chose to go without AI doesn't have to hear about it with every answer.
        val isExpected = providers.isEmpty() && offline.isUnderstood
        return Reply(offline.reply, Answerer.SAVED_DATA, isFallback = true, notice = if (isExpected) null else reason)
    }

    /**
     * Prepares the changes a message asks for.
     * Marks and holidays can also be prepared from the saved data, when there is no AI or none answers.
     */
    suspend fun prepareChanges(query: String, image: AiImage?, history: List<Turn>, pending: ActionDraft?, moment: Moment, onProgress: (Progress) -> Unit = {}): PreparedChanges {
        val canWorkOffline = image == null && pending == null && moment.data.settings.basicOfflineHelp
        fun fromSavedData(notice: String?) = PreparedChanges(prepareOffline(query, moment.data, moment.now), Answerer.SAVED_DATA, notice)
        if (canWorkOffline && readyProviders(moment.data).isEmpty()) return fromSavedData(null)
        try {
            return prepareWithAi(ChangeRequest(query, image, history, pending, moment, onProgress))
        } catch (problem: ActionProblem) {
            if (!canWorkOffline) throw problem
            return fromSavedData(problem.message?.removeSuffix(" Nothing was changed.")).takeIf { it.draft.count > 0 } ?: throw problem
        }
    }

    private suspend fun prepareWithAi(request: ChangeRequest): PreparedChanges = with(request) {
        fun review(draft: ActionDraft) = keepRequested(query, forReview(draft, data, draft.semester ?: semester))
        timetablePhoto(this)?.let { photo ->
            val (reply, draft) = importTimetable(this, photo)
            return PreparedChanges(review(draft), reply.answerer, reply.notice)
        }
        val recent = (listOf(query) + history.takeLast(RECENT_TURNS).map { it.content }).joinToString(" ")
        val isMarksheet = !ABOUT_CLASSES.containsMatchIn(query) && (NAMES_MARKSHEET.containsMatchIn(recent) || ABOUT_RESULTS.containsMatchIn(recent) || !pending?.results.isNullOrEmpty())
        val wantsRows = NAMES_MARKSHEET.containsMatchIn(recent) && WANTS_CHANGE.containsMatchIn(query) && !ONLY_TOTAL.containsMatchIn(query)
        val (reply, draft) = if (isMarksheet) importMarksheet(this, wantsRows) else prepareEdits(this)
        return PreparedChanges(review(keepConfirmedLabs(draft, pending)), reply.answerer, reply.notice)
    }

    /** The photo to read a timetable from: the one just sent, or the one before when the message is about it. */
    private fun timetablePhoto(request: ChangeRequest): AiImage? = with(request) {
        if (image != null) return image.takeIf { pending == null && isTimetablePhoto(query) }
        val earlier = history.findLast { it.isUser && it.image != null } ?: return null
        return earlier.image.takeIf { wantsEarlierTimetable(query, earlier.content) }
    }

    /** The AI copies the table, and the app works out subjects, days and times from the copy. */
    private suspend fun importTimetable(request: ChangeRequest, photo: AiImage): Pair<Reply, ActionDraft> = with(request) {
        val reply = ask(query, photo, emptyList(), moment, Structured(TIMETABLE_PROMPT, timetableGridSchema, isExtraction = true), onProgress)
        val grid = parseGrid(reply.text)
        val saved = data.subjectsOf(grid.semester ?: semester).map { SavedCourse(it.name, it.code, it.shortName) }
        reply to draftFromTimetable(grid, query, semester, saved, data.settings.collegeHours)
    }

    private suspend fun importMarksheet(request: ChangeRequest, wantsRows: Boolean): Pair<Reply, ActionDraft> = with(request) {
        val semesters = buildJsonArray {
            data.semesters.forEach { semester -> addJsonObject { put("number", semester.number); semester.sgpaSubjects?.let { put("courses", savedJson.encodeToJsonElement(it)) } } }
        }
        val pendingResults = pending?.toJson()?.get("results") ?: JsonArray(emptyList())
        val instruction = marksheetPrompt(semesters.toString(), pendingResults.toString())
        suspend fun send(text: String) = ask(query, image, history, moment, Structured(text, marksheetSchema, isExtraction = true), onProgress)
        val reply = send(instruction)
        val draft = readDraft(reply)
        if (!draft.isOnlyPromise && (!wantsRows || draft.results.isNotEmpty())) return reply to draft
        val missing = "Your last answer left out the rows of the courses. Return every readable course in \"results\" now, also those that are not saved yet. A semester total does not replace them."
        val second = askAgain(draft) { send("$instruction\n$missing") }
        if (!wantsRows || second.results.isNotEmpty()) return reply to second
        reply to second.copy(
            reportedSgpa = null, reportedCredits = null,
            message = "I could only read the semester total, not the courses, so nothing was changed. Choose a photo that shows the whole table, straight and sharp.",
        )
    }

    private suspend fun prepareEdits(request: ChangeRequest): Pair<Reply, ActionDraft> = with(request) {
        val instruction = changePrompt(moment.now.date, semester, describeSavedState(data), pending)
        suspend fun send(text: String) = ask(query, image, history, moment, Structured(text, actionSchema), onProgress)
        val reply = send(instruction)
        val draft = readDraft(reply)
        if (draft.isOnlyPromise) {
            val missing = "Your last answer only announced the changes: \"${draft.message}\" Put them in the lists now. If a fact is really missing, ask only for that fact."
            return reply to askAgain(draft) { send("$instruction\n$missing") }
        }
        if (draft.count == 0 && pending != null && CORRECTION.containsMatchIn(query)) {
            return reply to pending.copy(message = "I couldn't make that correction, so your changes are as they were. Tap the row to change it yourself.")
        }
        reply to draft
    }

    /** One more try for an answer without changes. The first answer is kept when that fails too. */
    private suspend fun askAgain(first: ActionDraft, ask: suspend () -> Reply): ActionDraft {
        val draft = try { readDraft(ask()) } catch (_: ActionProblem) { first }
        return if (draft.isOnlyPromise) draft.copy(message = "The AI described the changes but didn't prepare them, so nothing was changed. Try again, or ask for a smaller part.") else draft
    }

    /** Only the student can confirm which course a lab belongs to, never the AI. */
    private fun keepConfirmedLabs(draft: ActionDraft, pending: ActionDraft?) = draft.copy(
        classes = draft.classes.map { entry ->
            val confirmed = pending?.classes?.find { it.mappingConfirmed && it.subject == entry.subject && (entry.sourceLabel.isEmpty() || entry.sourceLabel == it.sourceLabel || entry.sourceLabel == it.mappedFrom) }
            entry.copy(mappedFrom = confirmed?.mappedFrom.orEmpty(), mappingConfirmed = confirmed != null)
        },
    )

    private suspend fun requestJson(send: suspend () -> HttpResponse): JsonElement = withTimeoutOrNull(CHECK_TIMEOUT) {
        val response = send()
        val text = response.bodyAsText()
        if (!response.status.isSuccess()) throw ProviderError(response.status.value, text)
        Json.parseToJsonElement(text)
    } ?: throw AnswerError(Problem.UNREACHABLE)

    /** Looks up the model with the key, which costs nothing. Providers that charge are also asked for one word, because only an answer shows that an account has credit. */
    suspend fun checkKey(provider: AiProvider, key: String, model: String?): String {
        val chosen = model.orEmpty()
        val cheapest = provider.info.models.lastOrNull()?.value.orEmpty()
        val (url, headers) = when (provider) {
            AiProvider.GOOGLE -> googleModelUrl(GEMMA_MODELS.first()) to googleHeaders(key)
            AiProvider.CLAUDE -> claudeModelUrl(chosen) to claudeHeaders(key)
            else -> openAiModelUrl(chosen) to openAiHeaders(key)
        }
        try {
            requestJson { http.get(url) { headers.forEach { (name, value) -> header(name, value) } } }
            if (provider == AiProvider.CLAUDE) requestJson {
                http.post(CLAUDE_MESSAGES) { send(buildJsonObject { put("model", cheapest); put("max_tokens", 1); putJsonArray("messages") { addJsonObject { put("role", "user"); put("content", "Hi") } } }, headers) }
            }
            if (provider == AiProvider.OPENAI) requestJson {
                http.post(OPENAI_RESPONSES) { send(buildJsonObject { put("model", cheapest); put("max_output_tokens", 16); put("store", false); put("input", "Hi") }, headers) }
            }
        } catch (stopped: CancellationException) {
            throw stopped
        } catch (error: Exception) {
            throw ActionProblem(explainProblem(provider, error))
        }
        return "Connected. ${provider.info.name} is ready to answer."
    }

    /** Reads the list of installed models, without generating anything. */
    suspend fun checkComputer(address: String): String {
        val url = "${normalizeAddress(address)}/api/tags"
        val answer = try {
            requestJson { http.get(url) }
        } catch (stopped: CancellationException) {
            throw stopped
        } catch (_: Exception) {
            throw ActionProblem("This address doesn't answer. Check that Ollama is running and that both devices use the same Wi-Fi.")
        }
        val models = answer["models"] as? JsonArray ?: throw ActionProblem("Something answers at this address, but it is not Ollama.")
        if (models.none { it["name"].string == LOCAL_MODEL || it["model"].string == LOCAL_MODEL }) throw ActionProblem("Ollama is running, but $LOCAL_MODEL is not installed.")
        return "Connected. Gemma is installed on your computer."
    }
}
