package com.priyanshusharan.campusiq.ai

import com.priyanshusharan.campusiq.ai.ask.AiImage
import com.priyanshusharan.campusiq.ai.ask.Assistant
import com.priyanshusharan.campusiq.ai.ask.Moment
import com.priyanshusharan.campusiq.ai.ask.Progress
import com.priyanshusharan.campusiq.ai.ask.Turn
import com.priyanshusharan.campusiq.ai.ask.normalizeAddress
import com.priyanshusharan.campusiq.ai.changes.ActionDraft
import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.changes.ActionSubject
import com.priyanshusharan.campusiq.ai.chat.Answerer
import com.priyanshusharan.campusiq.ai.chat.ChatMessage
import com.priyanshusharan.campusiq.ai.chat.Proposal
import com.priyanshusharan.campusiq.ai.chat.readChat
import com.priyanshusharan.campusiq.ai.chat.saveChat
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.AiProviderChoice
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimetableEntry
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.request.HttpRequestData
import io.ktor.content.TextContent
import io.ktor.http.HttpStatusCode
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Instant
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.withContext
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

private val KEYS = mapOf(AiProvider.GOOGLE to "AIza-test", AiProvider.CLAUDE to "sk-ant-test", AiProvider.OPENAI to "sk-test")
private val PHOTO = AiImage("iVBORw0KGgo=", "image/png")
private val NOW = LocalDateTime(2026, 12, 24, 11, 30)
private const val DRAFT = """{"message":"Done","semester":null,"subjects":[{"name":"Graph Theory"}]}"""

private class Sent(request: HttpRequestData) {
    val url = request.url.toString()
    val provider = when (request.url.host) {
        "generativelanguage.googleapis.com" -> AiProvider.GOOGLE
        "api.anthropic.com" -> AiProvider.CLAUDE
        "api.openai.com" -> AiProvider.OPENAI
        else -> AiProvider.COMPUTER
    }
    val headers = request.headers.entries().joinToString { "${it.key}: ${it.value.joinToString()}" }
    val body = (request.body as? TextContent)?.text.orEmpty()
    val json: JsonObject by lazy { Json.parseToJsonElement(body).jsonObject }
}

private class Response(val text: String, val status: Int = 200)

private fun quoted(text: String) = JsonPrimitive(text).toString()

/** The same answer in each provider's own format, in two pieces. */
private fun answer(provider: AiProvider, text: String): Response {
    val halves = listOf(text.take(text.length / 2), text.drop(text.length / 2)).map(::quoted)
    fun events(list: List<String>) = list.joinToString("") { "data: $it\n\n" }
    return Response(
        when (provider) {
            AiProvider.GOOGLE -> events(
                listOf("""{"candidates":[{"content":{"parts":[{"text":"thinking","thought":true}]}}]}""") + halves.map { """{"candidates":[{"content":{"parts":[{"text":$it}]}}]}""" } + """{"candidates":[{"finishReason":"STOP"}]}""",
            )
            AiProvider.CLAUDE -> "event: message_start\n" + events(
                listOf("""{"type":"message_start","message":{}}""") + halves.map { """{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":$it}}""" } +
                    """{"type":"message_delta","delta":{"stop_reason":"end_turn"}}""" + """{"type":"message_stop"}""",
            )
            AiProvider.OPENAI -> events(listOf("""{"type":"response.created"}""") + halves.map { """{"type":"response.output_text.delta","delta":$it}""" } + """{"type":"response.completed","response":{}}""")
            AiProvider.COMPUTER -> halves.mapIndexed { index, half -> """{"message":{"content":$half},"done":${index == 1}}""" }.joinToString("\n", postfix = "\n")
        },
    )
}

private fun refusal(status: Int, message: String) = Response("""{"error":{"message":${quoted(message)}}}""", status)

private class Setup(vararg order: AiProvider, keys: Map<AiProvider, String> = KEYS, offline: Boolean = true, reply: (Sent) -> Response) {
    val requests = mutableListOf<Sent>()
    val progress = mutableListOf<Progress>()
    val data = AppData(
        profile = Profile(currentSemester = 5),
        subjects = listOf(Subject("s1", "Computer Networks", "CN101", "CN", semesterId = "5", credits = 4.0)),
        timetable = listOf(TimetableEntry("c1", "s1", 3, startTime = "09:00", endTime = "10:00")),
        settings = Settings(aiProviders = order.map { AiProviderChoice(it, true) }, macOllamaUrl = "http://192.168.1.52:11434", basicOfflineHelp = offline),
    )
    private val engine = MockEngine { request ->
        val sent = Sent(request)
        requests += sent
        reply(sent).let { respond(it.text, HttpStatusCode.fromValue(it.status)) }
    }
    val assistant = Assistant(engine, List(6) { 0L }) { keys[it].orEmpty() }

    suspend fun ask(query: String, image: AiImage? = null, history: List<Turn> = emptyList()) = assistant.ask(query, image, history, Moment(data, NOW)) { progress += it }
    suspend fun change(query: String, image: AiImage? = null, pending: ActionDraft? = null, history: List<Turn> = emptyList()) = assistant.prepareChanges(query, image, history, pending, Moment(data, NOW)) { progress += it }
}

class AssistantTest {
    /** Real time, because the network answers on its own threads. */
    private fun check(test: suspend () -> Unit) = runTest { withContext(Dispatchers.Default) { test() } }

    @Test
    fun eachProviderIsAskedInItsOwnFormatWithItsOwnKey() = check {
        for (id in AiProvider.entries) {
            val setup = Setup(id) { answer(it.provider, DRAFT) }
            val prepared = setup.change("Fix what is wrong here", PHOTO)
            assertEquals("Graph Theory", prepared.draft.subjects.single().name, id.name)
            assertEquals(id.ordinal, prepared.answerer.ordinal)
            val sent = setup.requests.single()
            assertContains(sent.body, PHOTO.data)
            assertContains(sent.body, "APP ACTION REQUEST")
            assertEquals(if (id == AiProvider.COMPUTER) emptyList() else listOf(id), KEYS.filterValues { it in sent.headers + sent.url + sent.body }.keys.toList(), "only its own key")
            assertTrue(setup.progress.any { it.content == "Done" }, "the words are shown while the changes stay hidden")
            assertTrue(setup.progress.none { "Graph" in it.content })
        }
    }

    @Test
    fun claudeAndChatGptFollowTheirDocumentedFormats() = check {
        val claude = Setup(AiProvider.CLAUDE) { answer(it.provider, DRAFT) }.also { it.change("Fix this", PHOTO) }.requests.single()
        assertContains(claude.headers, "anthropic-version: 2026-10-21")
        assertEquals("claude-opus-5-6", claude.json.getValue("model").jsonPrimitive.content)
        assertEquals("low", claude.json.getValue("output_config").jsonObject.getValue("effort").jsonPrimitive.content)
        assertFalse("temperature" in claude.json || "thinking" in claude.json, "both are refused by current models")
        assertEquals(listOf("image", "text"), claude.json.getValue("messages").jsonArray[0].jsonObject.getValue("content").jsonArray.map { it.jsonObject.getValue("type").jsonPrimitive.content })

        val openAi = Setup(AiProvider.OPENAI) { answer(it.provider, "Hello") }.also { it.ask("And now?", history = listOf(Turn(true, "Hello"), Turn(false, "Hi"))) }.requests.single()
        assertEquals("false", openAi.json.getValue("store").jsonPrimitive.content)
        assertEquals("Hi", openAi.json.getValue("input").jsonArray[1].jsonObject.getValue("content").jsonPrimitive.content)
    }

    @Test
    fun aBusyProviderIsAskedAgainThenTheNextOneAnswers() = check {
        val setup = Setup(AiProvider.GOOGLE, AiProvider.CLAUDE) { if (it.provider == AiProvider.GOOGLE) refusal(503, "high demand") else answer(it.provider, "Hello") }
        val reply = setup.ask("Hello")
        assertEquals(listOf("Hello", Answerer.CLAUDE, true, "Gemma is very busy right now. Claude answered instead."), listOf(reply.text, reply.answerer, reply.isFallback, reply.notice))
        assertEquals(listOf("26b", "31b", "26b"), setup.requests.filter { it.provider == AiProvider.GOOGLE }.map { it.url.substringAfter("gemma-4-").take(3) })
    }

    @Test
    fun theOrderDecidesAndProvidersWithoutAKeyAreSkipped() = check {
        val setup = Setup(AiProvider.OPENAI, AiProvider.CLAUDE, AiProvider.GOOGLE, keys = KEYS - AiProvider.OPENAI) { answer(it.provider, "Hello") }
        assertEquals(Answerer.CLAUDE, setup.ask("Hello").answerer)
        assertEquals(1, setup.requests.size)
    }

    @Test
    fun aProblemThatTryingAgainCannotSolveCostsOneRequestAndIsExplained() = check {
        val cases = listOf(
            Triple(AiProvider.CLAUDE, refusal(400, "Your credit balance is too low"), "Your Claude account has no credit left"),
            Triple(AiProvider.OPENAI, refusal(429, "You exceeded your current quota: insufficient_quota"), "Your ChatGPT account has no credit left"),
            Triple(AiProvider.OPENAI, refusal(401, "Incorrect API key"), "ChatGPT didn't accept your key"),
            Triple(AiProvider.GOOGLE, refusal(400, "API key not valid"), "Gemma didn't accept your key"),
            Triple(AiProvider.CLAUDE, refusal(404, "model"), "can't use this model"),
            Triple(AiProvider.CLAUDE, Response("data: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"refusal\"}}\n\n"), "Claude declined to answer this"),
        )
        for ((id, response, message) in cases) {
            val setup = Setup(id, offline = false) { response }
            assertContains(assertFailsWith<ActionProblem> { setup.ask("Hello there") }.message.orEmpty(), message)
            assertEquals(1, setup.requests.size, message)
        }
        val cut = Setup(AiProvider.CLAUDE, offline = false) {
            Response("data: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"{\"}}\n\ndata: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"max_tokens\"}}\n\n")
        }
        assertEquals("The answer from Claude was cut short. Nothing was changed.", assertFailsWith<ActionProblem> { cut.change("Add this") }.message)
        assertEquals("{", cut.ask("Hello").text, "words that end early are still worth reading")
    }

    @Test
    fun aRefusedShapeIsAskedForInWords() = check {
        val setup = Setup(AiProvider.CLAUDE) { if ("json_schema" in it.body) refusal(400, "output_config.format: too complex") else answer(it.provider, DRAFT) }
        assertEquals(1, setup.change("Add Graph Theory").draft.subjects.size)
        assertContains(setup.requests[1].body, "matches this JSON Schema")
    }

    @Test
    fun aLimitOnOneGemmaModelStillLeavesTheOther() = check {
        val setup = Setup(AiProvider.GOOGLE) { if ("26b" in it.url) refusal(429, "rate limit") else answer(it.provider, "Hello") }
        assertEquals("gemma-4-31b-it", setup.ask("Hello").model)
    }

    @Test
    fun withoutAnyAiTheSavedDataAnswers() = check {
        val setup = Setup(AiProvider.GOOGLE, keys = emptyMap()) { error("nothing may be sent") }
        val reply = setup.ask("Who teaches CN?")
        assertEquals(Answerer.SAVED_DATA to null, reply.answerer to reply.notice)
        assertEquals("Open questions need AI. Add a key in Settings.", setup.ask("Explain deadlocks").notice)
        assertContains(assertFailsWith<ActionProblem> { setup.ask("Read this", PHOTO) }.message.orEmpty(), "Your photo wasn't read")
        assertEquals("holiday", setup.change("Friday is a holiday").draft.changes.single().value)
    }

    @Test
    fun aRepeatingAnswerIsStoppedAtOnce() = check {
        val setup = Setup(AiProvider.GOOGLE, AiProvider.CLAUDE) { answer(it.provider, "over and ".repeat(200)) }
        assertContains(assertFailsWith<ActionProblem> { setup.ask("Hello") }.message.orEmpty(), "started repeating itself")
        assertEquals(1, setup.requests.size)
    }

    @Test
    fun aTimetablePhotoLeavesTheSavedDataOutAndBecomesClasses() = check {
        val grid = """{"semester":5,"header":["9:00-10:00","10:00-11:00"],"rows":[{"label":"MON","cells":["CN","AI"]}],"courses":[]}"""
        val setup = Setup(AiProvider.GOOGLE) { answer(it.provider, grid) }
        val draft = setup.change("Add the subjects and weekly classes from this timetable.", PHOTO).draft
        assertEquals(listOf("Computer Networks", "AI"), draft.classes.map { it.subject })
        assertFalse("CN101" in setup.requests.single().body)
    }

    @Test
    fun anEmptyPromiseIsAskedAgainAndReportedHonestly() = check {
        val promise = """{"message":"I'm preparing your timetable for your review."}"""
        val recovered = Setup(AiProvider.CLAUDE) { answer(it.provider, if ("only announced" in it.body) DRAFT else promise) }
        assertEquals(1, recovered.change("Add Graph Theory").draft.count)
        val stuck = Setup(AiProvider.CLAUDE) { answer(it.provider, promise) }.change("Add Graph Theory").draft
        assertEquals(0, stuck.count)
        assertContains(stuck.message, "nothing was changed")
    }

    @Test
    fun aCorrectionThatBringsNothingKeepsTheChanges() = check {
        val pending = ActionDraft("Check this", subjects = listOf(ActionSubject(name = "Graph Theory", type = "theory")))
        val setup = Setup(AiProvider.CLAUDE) { answer(it.provider, """{"message":"Sorry"}""") }
        val draft = setup.change("Change the time", pending = pending).draft
        assertEquals("Graph Theory", draft.subjects.single().name)
        assertContains(draft.message, "couldn't make that correction")
        assertContains(setup.requests.single().body, "STILL CHECKING")
    }

    @Test
    fun aKeyIsTestedWithOneWordAndAnOllamaAddressWithItsModels() = check {
        val claude = Setup(AiProvider.CLAUDE) { Response("{}") }
        assertEquals("Connected. Claude is ready to answer.", claude.assistant.checkKey(AiProvider.CLAUDE, "sk-ant-test", "claude-opus-5-6"))
        assertEquals("claude-haiku-5-5", claude.requests[1].json.getValue("model").jsonPrimitive.content)
        val wrong = Setup(AiProvider.GOOGLE) { refusal(400, "API key not valid") }
        assertEquals("Gemma didn't accept your key.", assertFailsWith<ActionProblem> { wrong.assistant.checkKey(AiProvider.GOOGLE, "AIza", null) }.message)
        suspend fun computer(answer: String) = Setup(AiProvider.COMPUTER) { Response(answer) }.assistant.checkComputer("192.168.1.52")
        assertContains(computer("""{"models":[{"name":"$LOCAL_MODEL"}]}"""), "Connected")
        assertContains(assertFailsWith<ActionProblem> { computer("""{"models":[]}""") }.message.orEmpty(), "is not installed")
        assertContains(assertFailsWith<ActionProblem> { computer("[]") }.message.orEmpty(), "not Ollama")
    }

    @Test
    fun plainHttpStaysInsideTheHomeNetwork() {
        val good = mapOf(
            "192.168.1.52" to "http://192.168.1.52:11434", " http://10.0.0.4:9000/ " to "http://10.0.0.4:9000", "my-mac.local" to "http://my-mac.local:11434", "https://ollama.example.com" to "https://ollama.example.com",
            "172.16.0.2" to "http://172.16.0.2:11434", "[::1]" to "http://[::1]:11434",
        )
        good.forEach { (typed, address) -> assertEquals(address, normalizeAddress(typed)) }
        listOf("", "http://example.com", "8.8.8.8", "172.32.0.1", "192.168.1.5/api", "user:pw@192.168.1.5", "192.168.1.5?x=1", "ftp://192.168.1.5", "not an address", "192.168.1.5:99999", "192.168.1.5.evil.com")
            .forEach { typed -> assertFailsWith<ActionProblem>(typed) { normalizeAddress(typed) } }
    }

    @Test
    fun aChatIsKeptWithoutItsPhotosAndReadBack() {
        val draft = ActionDraft("Check this", subjects = listOf(ActionSubject(name = "Graph Theory", credits = 4.0)))
        val messages = listOf(
            ChatMessage("1", true, "Add this", photo = PHOTO),
            ChatMessage("2", false, "Ready", answerer = Answerer.CLAUDE, notice = "Gemma was busy.", proposal = Proposal(draft, isSaved = false)),
            ChatMessage("3", false, "", status = "Writing…"),
        )
        val time = Instant.parse("2026-12-24T06:00:00Z")
        val data = AppData().saveChat("a", messages, time)
        assertFalse(PHOTO.data in data.chats.single().toString())
        val chat = readChat(data.chats.single())
        assertEquals(listOf("1", "2"), chat?.messages?.map { it.id })
        assertTrue(chat?.messages?.first()?.hadPhoto == true)
        assertEquals(messages[1], chat.messages[1])
        assertEquals(data, data.saveChat("a", messages, Instant.parse("2026-12-25T06:00:00Z")), "nothing new, so its time stays")
        val more = (1..60).fold(data) { all, index -> all.saveChat("b$index", listOf(ChatMessage("x", true, "Question $index")), time) }
        assertEquals(50 to "b60", more.chats.size to readChat(more.chats.first())?.id)
        assertNull(readChat(buildJsonObject { put("title", "damaged") }))
    }
}
