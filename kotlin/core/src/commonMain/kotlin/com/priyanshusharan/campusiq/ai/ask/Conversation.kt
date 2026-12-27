package com.priyanshusharan.campusiq.ai.ask

/** A photo as the AI services take it. */
data class AiImage(
    /** Base64 without line breaks. */
    val data: String,
    val mimeType: String,
)

/** One message of a chat, for the AI. */
data class Turn(
    val isUser: Boolean,
    val content: String,
    val image: AiImage? = null,
    /** False for an answer that failed or is still being written. */
    val isComplete: Boolean = true,
)

private const val MOST_CHARACTERS = 12_000
private const val MOST_TURNS = 12
private const val LONGEST_TURN = 4_000
private const val EARLIER_REQUEST = 600

/** The recent messages with the new question. Only one photo goes along, the latest, because each is large. */
internal fun buildConversation(history: List<Turn>, query: String, image: AiImage?): List<Turn> {
    val complete = history.filter { it.isComplete && (it.isUser || !isRepetitive(it.content)) }
    val photoTurn = if (image != null) null else complete.findLast { it.isUser && it.image != null }
    val recent = ArrayDeque<Turn>()
    var remaining = MOST_CHARACTERS
    for (turn in complete.asReversed()) {
        if (recent.size >= MOST_TURNS || remaining <= 0) break
        val content = turn.content.take(minOf(LONGEST_TURN, remaining))
        remaining -= content.length
        recent.addFirst(Turn(turn.isUser, content, turn.image.takeIf { turn === photoTurn }))
    }
    // A conversation has to start with the student.
    while (recent.firstOrNull()?.isUser == false) recent.removeFirst()
    if (photoTurn != null && recent.none { it.image != null }) {
        recent.addFirst(Turn(true, "Earlier image shared in this conversation (reference only): ${photoTurn.content.take(EARLIER_REQUEST)}", photoTurn.image))
    }
    return recent + Turn(true, query, image)
}

private val MESSAGE_START = Regex(""""message"\s*:\s*"""")
private val ESCAPES = mapOf('n' to '\n', 'r' to '\r', 't' to '\t', 'b' to '\b', 'f' to '\u000C', '"' to '"', '\\' to '\\', '/' to '/')

/** The words for the student out of JSON that is still being written. */
internal fun readActionMessage(source: String): String {
    var index = (MESSAGE_START.find(source) ?: return "").range.last + 1
    return buildString {
        while (index < source.length && source[index] != '"') {
            val letter = source[index++]
            if (letter != '\\') {
                append(letter)
                continue
            }
            val escape = source.getOrNull(index++) ?: break
            if (escape == 'u') {
                val code = source.drop(index).take(4).takeIf { it.length == 4 }?.toIntOrNull(16) ?: break
                append(code.toChar())
                index += 4
            } else {
                append(ESCAPES[escape] ?: break)
            }
        }
    }
}

private val WORD = Regex("[a-z0-9]+")
private val REAL_WORD = Regex("[a-z]{2}")
private const val CHECKED_CHARACTERS = 6_000
private const val LONGEST_LOOP = 8
private const val LOOP_WORDS = 48
private const val FEWEST_CYCLES = 8

/** Whether an answer got stuck saying the same thing over and over. Numbers that repeat in a table are fine. */
internal fun isRepetitive(source: String): Boolean {
    // The last word can be cut off in the middle.
    val words = WORD.findAll(source.takeLast(CHECKED_CHARACTERS).lowercase()).map { it.value }.toList().dropLast(1)
    if (words.size < LOOP_WORDS) return false
    return (1..LONGEST_LOOP).any { size ->
        val length = maxOf(FEWEST_CYCLES, (LOOP_WORDS + size - 1) / size) * size
        if (words.size < length) return@any false
        val tail = words.takeLast(length)
        tail.take(size).any(REAL_WORD::containsMatchIn) && tail.withIndex().all { (index, word) -> word == tail[index % size] }
    }
}
