package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.ai.arraySchema
import com.priyanshusharan.campusiq.ai.choiceSchema
import com.priyanshusharan.campusiq.ai.numberOrNullSchema
import com.priyanshusharan.campusiq.ai.objectSchema
import com.priyanshusharan.campusiq.ai.textSchema
import com.priyanshusharan.campusiq.text.leadingNumber
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.transfer.numberJson
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray

/** What the assistant proposes to change. Empty text means "not given". Nothing is saved until the student says so. */

data class ActionSubject(
    /** Of a saved subject, or empty for a new one. */
    val id: String = "",
    val name: String = "",
    val code: String = "",
    val faculty: String = "",
    val description: String = "",
    val room: String = "",
    val shortName: String = "",
    /** "theory", "lab" or empty. */
    val type: String = "",
    val color: String = "",
    val icon: String = "",
    val credits: Double? = null,
    /** What the photo shows that says it has a lab. */
    val typeEvidence: String = "",
)

data class ActionClass(
    val subject: String = "",
    val day: Int? = null,
    val date: String = "",
    val start: String = "",
    val end: String = "",
    val room: String = "",
    val color: String = "",
    /** "lecture", "lab" or empty. */
    val type: String = "",
    val batch: String = "",
    /** The cell as printed. */
    val sourceLabel: String = "",
    /** The printed lab, when the app worked out which course it belongs to. */
    val mappedFrom: String = "",
    val mappingConfirmed: Boolean = false,
)

data class ActionResult(
    val code: String = "",
    val subject: String = "",
    val credits: Double? = null,
    val marks: Double? = null,
    val maxMarks: Double? = null,
    val grade: String = "",
    val gradePoint: Double? = null,
)

/** One class on one date. `status` is a word the app saves, such as "present". */
data class ActionAttendance(val subject: String = "", val date: String = "", val start: String = "", val note: String = "", val status: String)

/** Every class in a period. An empty subject means all, no day every weekday, and "unmarked" clears marks. */
data class AttendanceRange(val subject: String = "", val from: String = "", val to: String = "", val start: String = "", val day: Int? = null, val status: String)

enum class ChangeTarget(val word: String) { CLASS("class"), SUBJECT("subject"), PROFILE("profile"), SETTINGS("settings"), CALENDAR("calendar") }

/** One field of something saved, or its removal. */
data class ActionChange(val target: ChangeTarget, val id: String, val isDelete: Boolean, val field: String, val value: String)

data class TimeColumn(val start: String, val end: String)

data class ActionDraft(
    val message: String = "",
    val semester: Int? = null,
    val subjects: List<ActionSubject> = emptyList(),
    val classes: List<ActionClass> = emptyList(),
    val results: List<ActionResult> = emptyList(),
    val changes: List<ActionChange> = emptyList(),
    val attendanceRanges: List<AttendanceRange> = emptyList(),
    val attendance: List<ActionAttendance> = emptyList(),
    /** A total the student gave without courses. */
    val reportedSgpa: Double? = null,
    val reportedCredits: Double? = null,
    val timeColumns: List<TimeColumn> = emptyList(),
    /** What the student should know before saving. */
    val notes: List<String> = emptyList(),
) {
    val count: Int get() = changes.size + attendanceRanges.size + subjects.size + classes.size + results.size + attendance.size + if (reportedSgpa != null) 1 else 0
}

/** Stops a change that cannot be made. The message is shown to the student. */
class ActionProblem(message: String) : Exception(message)

internal fun need(isRight: Boolean, message: () -> String) {
    if (!isRight) throw ActionProblem(message())
}

private const val INVALID = "The proposed changes were not valid. Please try again."

private fun asRecord(value: JsonElement): JsonObject = value as? JsonObject ?: throw ActionProblem(INVALID)

/** Models write numbers as text and text as numbers. Both are read, so one slip does not lose a whole import. */
private fun JsonObject.text(field: String, max: Int = 160): String {
    val value = this[field] ?: return ""
    if (value is JsonNull) return ""
    val text = (value as? JsonPrimitive)?.let { if (it.isString) it.content else it.doubleOrNull?.let(::plainNumber) }
    need(text != null && text.length <= max) { "Part of the answer was unreadable. Nothing was changed." }
    return text.orEmpty().trim()
}

private fun JsonObject.number(field: String, max: Double): Double? {
    val value = this[field] as? JsonPrimitive ?: return null
    return (if (value.isString) leadingNumber(value.content) else value.doubleOrNull)?.takeIf { it.isFinite() && it >= 0 && it <= max }
}

private fun JsonObject.choice(field: String, vararg values: String): String {
    val value = (this[field] as? JsonPrimitive)?.takeIf { it.isString }?.content
    need(value in values) { "Unsupported action value." }
    return value.orEmpty()
}

private val LAB = Regex("""\b(lab|laboratory|practicals?)\b""", RegexOption.IGNORE_CASE)
private val LECTURE = Regex("lecture|theory|class|tutorial", RegexOption.IGNORE_CASE)

private fun JsonObject.plainText(field: String) = (this[field] as? JsonPrimitive)?.takeIf { it.isString }?.content.orEmpty()

/** "Lab", "Theory + Practical" and "lecture" in the app's own words. Anything else is left for the student to choose. */
private fun JsonObject.classType() = plainText("type").let { if (LAB.containsMatchIn(it)) "lab" else if (LECTURE.containsMatchIn(it)) "lecture" else "" }

private fun JsonObject.subjectType() = plainText("type").let { if (LAB.containsMatchIn(it)) "lab" else if (it.contains("theory", ignoreCase = true)) "theory" else "" }

private val WEEKDAYS = listOf("mon", "tue", "wed", "thu", "fri", "sat", "sun")

/** 0 to 6, also from "Monday" or "Mon". */
private fun JsonObject.weekday(): Int? {
    val named = WEEKDAYS.indexOf(plainText("day").trim().take(3).lowercase())
    if (named >= 0) return named
    // A day such as 2.5 is no day.
    return number("day", 6.0)?.takeIf { it % 1 == 0.0 }?.toInt()
}

/** In a range no day means every day, so a day that can't be read must not become that. */
private fun JsonObject.rangeDay(): Int? {
    val value = this["day"]
    if (value == null || value is JsonNull || (value as? JsonPrimitive)?.content == "") return null
    return weekday() ?: throw ActionProblem("The weekday was unreadable. Nothing was changed.")
}

internal val STATUS_WORDS = arrayOf("present", "absent", "cancelled", "holiday")
private val FENCE_START = Regex("""^```(?:json)?\s*""", RegexOption.IGNORE_CASE)
private val FENCE_END = Regex("""\s*```$""")
private const val MOST_ROWS = 100
private const val MOST_CHANGES = 180

/** Reads an answer without trusting it. Throws an `ActionProblem` when it can't be used. */
fun parseActionDraft(raw: String): ActionDraft {
    val json = raw.trim().replace(FENCE_START, "").replace(FENCE_END, "")
    val data = asRecord(runCatching { Json.parseToJsonElement(json) }.getOrElse { throw ActionProblem("The answer was cut short, so nothing was changed. Try again, or ask for a smaller part.") })
    fun <T> rows(key: String, parse: (JsonObject) -> T): List<T> {
        val value = data[key]?.takeUnless { it is JsonNull } ?: return emptyList()
        need(value is JsonArray && value.size <= MOST_ROWS) { "Too many proposed changes. Import a smaller section." }
        return (value as JsonArray).map { parse(asRecord(it)) }
    }
    val draft = ActionDraft(
        timeColumns = rows("timeColumns") { TimeColumn(it.text("start", 20), it.text("end", 20)) },
        notes = (data["notes"] as? JsonArray).orEmpty().take(10).map { JsonObject(mapOf("note" to it)).text("note", 1000) },
        message = data.text("message", 6000),
        semester = data.number("semester", 20.0)?.takeIf { it % 1 == 0.0 }?.toInt(),
        reportedSgpa = data.number("reportedSgpa", 10.0),
        reportedCredits = data.number("reportedCredits", 100.0),
        changes = rows("changes") { row ->
            val target = row.choice("target", *ChangeTarget.entries.map { it.word }.toTypedArray())
            ActionChange(ChangeTarget.entries.first { it.word == target }, row.text("id"), row.choice("operation", "update", "delete") == "delete", row.text("field", 40), row.text("value", 500))
        },
        attendanceRanges = rows("attendanceRanges") { AttendanceRange(it.text("subject", 400), it.text("from", 10), it.text("to", 10), it.text("start", 5), it.rangeDay(), it.choice("status", *STATUS_WORDS, "unmarked")) },
        subjects = rows("subjects") {
            ActionSubject(
                it.text("id"), it.text("name", 400), it.text("code", 80), it.text("faculty", 240), it.text("description", 1500), it.text("room", 120), it.text("shortName", 40),
                it.subjectType(), it.text("color", 7), it.text("icon", 80), it.number("credits", 30.0), it.text("typeEvidence", 400),
            )
        },
        classes = rows("classes") {
            ActionClass(
                it.text("subject", 400), it.weekday(), it.text("date", 10), it.text("start", 20), it.text("end", 20), it.text("room", 120), it.text("color", 7), it.classType(),
                it.text("batch", 10), it.text("sourceLabel", 400), it.text("mappedFrom", 400), (it["mappingConfirmed"] as? JsonPrimitive)?.takeUnless { value -> value.isString }?.booleanOrNull == true,
            )
        },
        results = rows("results") { ActionResult(it.text("code", 80), it.text("subject", 400), it.number("credits", 30.0), it.number("marks", 10_000.0), it.number("maxMarks", 10_000.0), it.text("grade", 12), it.number("gradePoint", 10.0)) },
        attendance = rows("attendance") { ActionAttendance(it.text("subject", 400), it.text("date", 10), it.text("start", 5), it.text("note", 1000), it.choice("status", *STATUS_WORDS)) },
    )
    need(draft.count <= MOST_CHANGES) { "Import a smaller section at a time." }
    return draft
}

private fun Double?.toJson(): JsonElement = this?.let(::numberJson) ?: JsonNull
private fun Int?.toJson(): JsonElement = this?.let(::JsonPrimitive) ?: JsonNull

/** For the AI, which can correct a draft, and for saving it with a chat. */
fun ActionDraft.toJson(): JsonObject = buildJsonObject {
    putJsonArray("timeColumns") { timeColumns.forEach { addJsonObject { put("start", it.start); put("end", it.end) } } }
    putJsonArray("notes") { notes.forEach { add(JsonPrimitive(it)) } }
    put("message", message)
    put("semester", semester.toJson())
    put("reportedSgpa", reportedSgpa.toJson())
    put("reportedCredits", reportedCredits.toJson())
    putJsonArray("changes") { changes.forEach { addJsonObject { put("target", it.target.word); put("id", it.id); put("operation", if (it.isDelete) "delete" else "update"); put("field", it.field); put("value", it.value) } } }
    putJsonArray("attendanceRanges") { attendanceRanges.forEach { addJsonObject { put("subject", it.subject); put("from", it.from); put("to", it.to); put("start", it.start); put("day", it.day.toJson()); put("status", it.status) } } }
    putJsonArray("subjects") {
        subjects.forEach {
            addJsonObject {
                put("typeEvidence", it.typeEvidence); put("id", it.id); put("name", it.name); put("code", it.code); put("faculty", it.faculty); put("description", it.description)
                put("room", it.room); put("shortName", it.shortName); put("type", it.type); put("color", it.color); put("icon", it.icon); put("credits", it.credits.toJson())
            }
        }
    }
    putJsonArray("classes") {
        classes.forEach {
            addJsonObject {
                put("batch", it.batch); put("sourceLabel", it.sourceLabel); put("mappedFrom", it.mappedFrom); put("mappingConfirmed", it.mappingConfirmed); put("subject", it.subject)
                put("day", it.day.toJson()); put("date", it.date); put("start", it.start); put("end", it.end); put("room", it.room); put("color", it.color); put("type", it.type)
            }
        }
    }
    putJsonArray("results") {
        results.forEach {
            addJsonObject {
                put("code", it.code); put("subject", it.subject); put("credits", it.credits.toJson()); put("marks", it.marks.toJson())
                put("maxMarks", it.maxMarks.toJson()); put("grade", it.grade); put("gradePoint", it.gradePoint.toJson())
            }
        }
    }
    putJsonArray("attendance") { attendance.forEach { addJsonObject { put("subject", it.subject); put("date", it.date); put("start", it.start); put("note", it.note); put("status", it.status) } } }
}

private val resultSchema = objectSchema(
    "code" to textSchema, "subject" to textSchema, "credits" to numberOrNullSchema, "marks" to numberOrNullSchema, "maxMarks" to numberOrNullSchema, "grade" to textSchema, "gradePoint" to numberOrNullSchema,
)

/** The shape a provider can hold an answer to. The app still checks facts and relationships itself. */
val actionSchema: JsonObject = objectSchema(
    "changes" to arraySchema(objectSchema("target" to choiceSchema(*ChangeTarget.entries.map { it.word }.toTypedArray()), "id" to textSchema, "operation" to choiceSchema("update", "delete"), "field" to textSchema, "value" to textSchema)),
    "attendanceRanges" to arraySchema(objectSchema("subject" to textSchema, "from" to textSchema, "to" to textSchema, "start" to textSchema, "day" to numberOrNullSchema, "status" to choiceSchema(*STATUS_WORDS, "unmarked"))),
    "timeColumns" to arraySchema(objectSchema("start" to textSchema, "end" to textSchema)),
    "message" to textSchema, "semester" to numberOrNullSchema, "reportedSgpa" to numberOrNullSchema, "reportedCredits" to numberOrNullSchema,
    "subjects" to arraySchema(
        objectSchema(
            "typeEvidence" to textSchema, "id" to textSchema, "name" to textSchema, "code" to textSchema, "faculty" to textSchema, "description" to textSchema, "room" to textSchema, "shortName" to textSchema,
            "type" to choiceSchema("", "theory", "lab"), "color" to textSchema, "icon" to textSchema, "credits" to numberOrNullSchema,
        ),
    ),
    "classes" to arraySchema(
        objectSchema(
            "sourceLabel" to textSchema, "subject" to textSchema, "day" to numberOrNullSchema, "date" to textSchema, "start" to textSchema, "end" to textSchema, "room" to textSchema, "color" to textSchema,
            "type" to choiceSchema("", "lecture", "lab"),
        ),
    ),
    "results" to arraySchema(resultSchema),
    "attendance" to arraySchema(objectSchema("subject" to textSchema, "date" to textSchema, "start" to textSchema, "note" to textSchema, "status" to choiceSchema(*STATUS_WORDS))),
)

/** Much smaller, because a marksheet needs nothing about classes. */
val marksheetSchema: JsonObject = objectSchema(
    "message" to textSchema, "semester" to numberOrNullSchema, "reportedSgpa" to numberOrNullSchema, "reportedCredits" to numberOrNullSchema, "results" to arraySchema(resultSchema),
)

private fun words(pattern: String) = Regex(pattern, RegexOption.IGNORE_CASE)

/** What CampusIQ stores, so what a request to change something would mention. */
private val APP_DATA = words("""\b(subjects?|courses?|class(es)?|lectures?|labs?|timetable|schedule|attendance|absent|present|exams?|tests?|quiz(zes)?|vivas?|marks?|marksheet|grades?|results?|[sc]?gpa|semester|credits?|holidays?|rooms?|faculty|teachers?|professors?|targets?|goals?|deadlines?|tasks?|theme|(dark|light) mode|accent|haptics?|reminders?|profile|timings?)\b""")

/** Verbs that are a request on their own: "Delete it", "Add Physics". */
private val CHANGE = words("""^(add|delete|remove|mark|import|save|rename|reschedule|postpone)\b(.*)""")

/** Verbs with everyday meanings. They count only when the sentence names saved data: "set my target", not "set theory". */
private val POSSIBLE_CHANGE = words("""^(set|change|create|make|move|shift|switch|cancel|clear|reset|complete|finish|reopen|put|fill|input|enter|record|upload|apply|update|edit|schedule|enable|disable|remind|turn (?:on|off))\b(.*)""")

/** The same words used as nouns: "schedule for tomorrow", "a change in attendance". */
private val USED_AS_NOUN = words("""^\s+(of|for|in)\b""")

/** Things a student asks the assistant to write, rather than save. */
private val WRITING = words("""\b(plan|summary|notes?|essay|list|table|flashcards?|questions?|explanation|letter|email|poem|story|outline|example|strategy)\b""")
private val FILLER = words("""^((ok(ay)?|yes|yeah|sure|no|hey|hi|hello|campusiq|now|then|also|and|so|just|please|actually|go ahead)\b[\s,:-]*)+""")
private val POLITE_REQUEST = words("""^((can|could|will|would) you( please)?( help me( to)?)?|help me( to)?|let'?s|i( would|'d)? (want|like|need)( you)? to)\s+""")
private val QUESTION = words("""^(what|when|where|which|who|whose|why|how|is|are|am|was|were|do|does|did|should|shall|has|have|had|if|(can|could|may|will|would) (i|we|it|this|that|my|the))\b""")

/** Statements that are meant to be saved: "I missed CN today" and "Friday is a holiday". */
private val HAPPENED = words("""\b(i was|i am|i'm|im) (absent|present)\b|^i (have )?(missed|attended|skipped|bunked)\b|^i( will|'ll| am going to|'m going to| did ?n[o']?t| did not) (skip|miss|bunk|attend)\b|^cancel\b.*\b(today|tomorrow|(mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(is|was|will be) (a |an )?(holiday|day off|cancelled|called off)\b""")
private val INTO_APP = words("""\b(into|to) (the|my|this) app\b|\b(need|want|put|have)\b.*\bin (the|my|this) app\b""")
private val POINTS_BACK = words("""^\s+(it|them|that|those|these)\b""")
private val SENTENCE = Regex("""[^.!?;\n]+[.!?;]?""")
private val CLAUSES = words(""",|\band\b|\bthen\b|\bbut\b""")

private fun isChangeClause(clause: String): Boolean {
    val request = clause.trim().replace(FILLER, "").replace(POLITE_REQUEST, "")
    if (CHANGE.containsMatchIn(request)) return true
    val (verb, rest) = POSSIBLE_CHANGE.find(request)?.destructured ?: return false
    if (USED_AS_NOUN.containsMatchIn(rest)) return false
    if (verb.lowercase() == "make" || verb.lowercase() == "create") return APP_DATA.containsMatchIn(rest) && !WRITING.containsMatchIn(rest)
    return APP_DATA.containsMatchIn(rest) || POINTS_BACK.containsMatchIn(rest)
}

/**
 * Whether a message asks to change saved data, rather than asking about it.
 * "Add my lab" does; "What is my schedule?" and "How many marks do I need to make 8.5 SGPA?" do not.
 */
fun isActionRequest(text: String): Boolean = SENTENCE.findAll(text).any { sentence ->
    val start = sentence.value.trim().replace(FILLER, "")
    val isQuestion = QUESTION.containsMatchIn(start) || (start.endsWith("?") && !POLITE_REQUEST.containsMatchIn(start))
    !isQuestion && (HAPPENED.containsMatchIn(start) || INTO_APP.containsMatchIn(start) || start.split(CLAUSES).any(::isChangeClause))
}
