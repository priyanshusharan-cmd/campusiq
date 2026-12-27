package com.priyanshusharan.campusiq.ai.chat

import com.priyanshusharan.campusiq.ai.ask.AiImage
import com.priyanshusharan.campusiq.ai.ask.Turn
import com.priyanshusharan.campusiq.ai.changes.ActionDraft
import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.changes.parseActionDraft
import com.priyanshusharan.campusiq.ai.changes.toJson
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.schedule.formatDate
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.toTimeText
import com.priyanshusharan.campusiq.transfer.asText
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.TimeZoneContext
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject

/** Who answered. `SAVED_DATA` is the app itself. */
enum class Answerer(val savedName: String, val label: String) {
    GOOGLE("google", "Gemma"),
    CLAUDE("claude", "Claude"),
    OPENAI("openai", "ChatGPT"),
    COMPUTER("computer", "Gemma on your computer"),
    SAVED_DATA("calculations", "From your saved data"),
}

val AiProvider.answerer: Answerer get() = Answerer.entries[ordinal]

/** What the student sent. Kept on the answer so that it can be asked again. */
data class Question(
    val text: String,
    val photo: AiImage? = null,
    /** Whether the assistant may prepare changes to saved data. */
    val changes: Boolean = false,
)

/** Changes the assistant prepared. They stay a proposal until the student saves them. */
data class Proposal(val draft: ActionDraft, val isSaved: Boolean)

data class ChatMessage(
    val id: String,
    val isUser: Boolean,
    val content: String,
    val photo: AiImage? = null,
    /** The photo itself is not kept with a past chat. */
    val hadPhoto: Boolean = false,
    val answerer: Answerer? = null,
    /** Why another provider answered, or why the answer stopped. */
    val notice: String? = null,
    /** What is happening while the answer is being written. Null once it is there. */
    val status: String? = null,
    val hasFailed: Boolean = false,
    val proposal: Proposal? = null,
    /** On answers that failed or were stopped. */
    val question: Question? = null,
) {
    val isPending get() = status != null
}

fun ChatMessage.toTurn() = Turn(isUser, content, photo, isComplete = !isPending && !hasFailed)

/** The longest question the providers accept. */
const val MAX_QUESTION_LENGTH = 2000
private const val PHOTO_ONLY = "Describe this image and explain any academic tasks or deadlines it contains."
private const val PHOTO_FOR_CHANGES = "Add the subjects and weekly classes from this timetable to my app. Prepare changes for review; do not guess unclear details."

/** A photo without words still needs an instruction. */
fun Question.toText(): String = text.trim().ifEmpty { if (photo == null) "" else if (changes) PHOTO_FOR_CHANGES else PHOTO_ONLY }

/** The latest proposal, when it can still be corrected by a follow-up message. A new photo starts over. */
fun openDraft(messages: List<ChatMessage>, question: Question): ActionDraft? =
    messages.findLast { it.proposal != null }?.proposal?.takeIf { !it.isSaved && question.photo == null }?.draft

/** Questions the app can also answer without a model. */
val STARTER_QUESTIONS = listOf("How many classes can I skip?", "Can I skip tomorrow?", "What do I need for an 8.5 SGPA?", "Can I reach a 9 CGPA?")

/** A photo that is read for one purpose. */
enum class PhotoTask(
    /** On the button that starts it. */
    val title: String,
    /** Names its own page. */
    val screen: String,
    /** Sent together with the photo. */
    val request: String,
) {
    TIMETABLE("Add My Timetable from a Photo", "Timetable Photo", "Add the subjects and weekly classes from this timetable."),
    MARKSHEET("Add My Results from a Marksheet", "Marksheet Photo", "Import the results from this marksheet."),
}

data class SavedChat(
    val id: String,
    val title: String,
    /** ISO time of the last message. */
    val updatedAt: String,
    val messages: List<ChatMessage>,
)

private const val MAX_CHATS = 50

/** Characters of all chats together, so that they never fill up the phone's storage for the app. */
private const val MAX_SIZE = 1_000_000
private const val TITLE_LENGTH = 60
private val SPACES = Regex("""\s+""")

/** The first question, cut at a word. */
internal fun chatTitle(messages: List<ChatMessage>): String {
    val question = messages.find { it.isUser }?.content?.trim()?.replace(SPACES, " ").orEmpty()
    if (question.isEmpty()) return "Photo"
    if (question.length <= TITLE_LENGTH) return question
    // One character more shows whether the last word is complete.
    val lastSpace = question.take(TITLE_LENGTH + 1).lastIndexOf(' ')
    return "${question.take(if (lastSpace > 0) lastSpace else TITLE_LENGTH)}…"
}

/** A message as it is kept. Photos are left out, because a few of them would fill the storage. */
private fun ChatMessage.toJson(): JsonObject = buildJsonObject {
    put("id", id)
    put("role", if (isUser) "user" else "assistant")
    put("content", content)
    answerer?.let { put("provider", it.savedName) }
    notice?.let { put("notice", it) }
    proposal?.let { putJsonObject("proposal") { put("draft", it.draft.toJson()); put("isSaved", it.isSaved) } }
    if (hasFailed) put("failed", true)
    if (hadPhoto || photo != null) put("hadPhoto", true)
}

private fun JsonObject.isSet(field: String) = (this[field] as? JsonPrimitive)?.booleanOrNull == true

private fun readMessage(saved: JsonObject): ChatMessage? {
    val proposal = saved["proposal"] as? JsonObject
    val draft = (proposal?.get("draft") as? JsonObject)?.let { try { parseActionDraft(it.toString()) } catch (_: ActionProblem) { null } }
    return ChatMessage(
        id = saved["id"].asText ?: return null,
        isUser = saved["role"].asText == "user",
        content = saved["content"].asText.orEmpty(),
        hadPhoto = saved.isSet("hadPhoto"),
        answerer = saved["provider"].asText?.let { name -> Answerer.entries.find { it.savedName == name } },
        notice = saved["notice"].asText,
        hasFailed = saved.isSet("failed"),
        proposal = draft?.let { Proposal(it, proposal.isSet("isSaved")) },
    )
}

/** Reads a saved chat, also from the TypeScript app. Null when it is damaged. */
fun readChat(saved: JsonObject): SavedChat? = SavedChat(
    id = saved["id"].asText ?: return null,
    title = saved["title"].asText ?: "Photo",
    updatedAt = saved["updatedAt"].asText.orEmpty(),
    messages = (saved["messages"] as? JsonArray).orEmpty().mapNotNull { (it as? JsonObject)?.let(::readMessage) },
)

private val JsonObject.chatId get() = this["id"].asText

/** Saves a chat and moves it to the top. Unchanged when it holds nothing new. */
fun AppData.saveChat(id: String, messages: List<ChatMessage>, now: Instant): AppData {
    // An answer that is still being written is saved once it is complete.
    val saved = messages.filter { !it.isPending }
    val rows = JsonArray(saved.map { it.toJson() })
    val previous = chats.find { it.chatId == id }
    if (saved.isEmpty() || previous?.get("messages") == rows) return this
    val chat = buildJsonObject {
        put("id", id)
        put("title", previous?.get("title").asText ?: chatTitle(saved))
        put("updatedAt", now.toString())
        put("messages", rows)
    }
    var size = 0
    // The newest chats that fit. The one just written always does.
    val kept = (listOf(chat) + chats.filter { it.chatId != id }).take(MAX_CHATS).filterIndexed { index, item ->
        size += item.toString().length
        index == 0 || size <= MAX_SIZE
    }
    return copy(chats = kept)
}

fun AppData.removeChat(id: String): AppData = copy(chats = chats.filter { it.chatId != id })

/** "Today, 3:22 PM" or "18 Dec, 9:05 AM". */
fun describeChatTime(updatedAt: String, today: LocalDate, zone: TimeZone = TimeZoneContext.System.currentTimeZone()): String {
    val time = runCatching { Instant.parse(updatedAt) }.getOrNull()?.toLocalDateTime(zone) ?: return ""
    return "${formatDate(time.date.toString(), today)}, ${formatTime(toTimeText(time.minuteOfDay))}"
}
