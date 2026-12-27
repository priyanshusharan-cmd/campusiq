package com.priyanshusharan.campusiq.data

import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.DEFAULT_GRADE_SCHEME
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.schedule.formatDate
import com.priyanshusharan.campusiq.text.capitalise
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.joinWithAnd
import com.priyanshusharan.campusiq.transfer.FileProblem
import com.priyanshusharan.campusiq.transfer.Question
import com.priyanshusharan.campusiq.transfer.asNumber
import com.priyanshusharan.campusiq.transfer.asText
import com.priyanshusharan.campusiq.transfer.parseJson
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put

/** Everything a student has saved, as one readable file. The TypeScript app reads and writes the same one. */

private val DATE = Regex("""^\d{4}-\d{2}-\d{2}$""")
private val readableJson = Json { prettyPrint = true; prettyPrintIndent = "  " }

/** AI keys never leave their own storage, so they are not in here. */
fun AppData.toBackupText(now: Instant = Clock.System.now()): String = readableJson.encodeToString(
    buildJsonObject {
        put("exportedAt", now.toString())
        put("profile", profile?.let { savedJson.encodeToJsonElement(it) } ?: JsonNull)
        put("subjects", savedJson.encodeToJsonElement(subjects))
        put("timetable", savedJson.encodeToJsonElement(timetable))
        put("events", savedJson.encodeToJsonElement(events))
        put("attendance", savedJson.encodeToJsonElement(attendance))
        put("assignments", JsonArray(assignments))
        put("exams", JsonArray(exams))
        put(
            "academic",
            buildJsonObject {
                put("semesters", savedJson.encodeToJsonElement(semesters))
                put("gradeEntries", savedJson.encodeToJsonElement(gradeEntries))
                put("gradeScheme", savedJson.encodeToJsonElement(gradeScheme))
            },
        )
        put("settings", savedJson.encodeToJsonElement(settings))
        put("chats", JsonArray(chats))
    },
)

class Backup(
    /** Everything but the settings, which are read when they are restored. */
    val data: AppData,
    val settings: JsonObject,
    /** "YYYY-MM-DD", when the file says so. */
    val exportedOn: String?,
)

private typealias Rule = (JsonElement?) -> Boolean

private val isText: Rule = { !it.asText.isNullOrEmpty() }
private val isNumber: Rule = { it.asNumber != null }
private val isDay: Rule = { it.asText?.let(DATE::matches) == true }
private val isStatus: Rule = { value -> value.asText in AttendanceStatus.entries.map { it.name.lowercase() } }

/** The items of a list that have what every screen needs. A list that is missing is empty, because earlier versions did not save all of them. */
private fun JsonObject.items(field: String, name: String, vararg rules: Pair<String, Rule>): List<JsonObject> {
    val list = this[field]?.takeUnless { it is JsonNull } ?: return emptyList()
    if (list !is JsonArray) throw FileProblem("Its list of ${name}s can't be read.")
    return list.mapIndexed { index, item ->
        if (item !is JsonObject || rules.any { (key, isRight) -> !isRight(item[key]) }) throw incomplete(name, index)
        item
    }
}

private fun incomplete(name: String, index: Int) = FileProblem("${capitalise(name)} ${index + 1} is incomplete.")

private inline fun <reified T> List<JsonObject>.read(name: String): List<T> =
    mapIndexed { index, item -> runCatching { savedJson.decodeFromJsonElement<T>(item) }.getOrElse { throw incomplete(name, index) } }

private fun JsonObject.row(field: String): JsonObject? = this[field] as? JsonObject

private inline fun <reified T> JsonObject.readOrNull(): T? = runCatching { savedJson.decodeFromJsonElement<T>(this) }.getOrNull()

/** Checks all of a backup before any of it is used. Throws a `FileProblem` that says what is wrong. */
fun parseBackup(text: String): Backup {
    val file = parseJson(text) ?: throw FileProblem("It isn't a CampusIQ backup, or it is damaged.")
    if (file is JsonObject && file["type"].asText?.startsWith("campusiq_") == true) {
        throw FileProblem("It holds a shared timetable or list of subjects. Import it on that screen instead.")
    }
    if (file !is JsonObject || file["subjects"] !is JsonArray || file["timetable"] !is JsonArray) throw FileProblem("It isn't a CampusIQ backup.")
    val academic = file.row("academic") ?: JsonObject(emptyMap())
    val data = AppData(
        profile = file.row("profile")?.let { it.readOrNull() ?: throw FileProblem("Its profile can't be read.") },
        subjects = file.items("subjects", "subject", "id" to isText, "name" to isText, "semesterId" to isText, "credits" to isNumber).read("subject"),
        timetable = file.items("timetable", "class", "id" to isText, "subjectId" to isText, "dayOfWeek" to isNumber, "startTime" to isText, "endTime" to isText).read("class"),
        events = readHolidays(file.row("events")?.filterKeys(DATE::matches)?.let(::JsonObject)),
        attendance = file.items("attendance", "attendance mark", "id" to isText, "subjectId" to isText, "date" to isDay, "status" to isStatus).read("attendance mark"),
        assignments = file.items("assignments", "assignment", "id" to isText, "title" to isText),
        exams = file.items("exams", "exam", "id" to isText, "subjectId" to isText, "date" to isDay, "type" to isText),
        semesters = academic.items("semesters", "semester", "id" to isText, "number" to isNumber).read("semester"),
        gradeEntries = academic.items("gradeEntries", "subject result", "id" to isText, "semesterId" to isText, "subjectId" to isText, "gradePoint" to isNumber).read("subject result"),
        gradeScheme = academic.row("gradeScheme")?.readOrNull<GradeScheme>()?.takeIf { it.boundaries.isNotEmpty() } ?: DEFAULT_GRADE_SCHEME,
        chats = file.items("chats", "chat", "id" to isText),
    )
    return Backup(data, file.row("settings") ?: JsonObject(emptyMap()), file["exportedAt"].asText?.take(10))
}

/** False for an app that was only opened or set up. */
val AppData.hasRecords: Boolean get() = subjects.isNotEmpty() || timetable.isNotEmpty() || attendance.isNotEmpty() || semesters.isNotEmpty()

/** Such as "11 subjects, 18 classes and 40 attendance marks". */
fun AppData.describeRecords(): String =
    joinWithAnd(listOf(countOf(subjects.size, "subject"), countOf(timetable.size, "class", "classes"), countOf(attendance.size, "attendance mark")))

fun AppData.restoreQuestion(backup: Backup, today: LocalDate): Question {
    val day = backup.exportedOn?.let { formatDate(it, today) }?.let { if (it == "Today" || it == "Yesterday") it.lowercase() else it }
    val from = if (day == null) "The backup" else "The backup from $day"
    val replaces = if (hasRecords) " It replaces what you have now: ${describeRecords()}." else ""
    return Question(
        title = if (hasRecords) "Replace Everything with This Backup?" else "Restore This Backup?",
        message = "$from has ${backup.data.describeRecords()}.$replaces AI keys aren't part of a backup, and reminders stay as they are on this device.",
        confirm = if (hasRecords) "Replace" else "Restore",
        isDestructive = hasRecords,
    )
}

/** The older AI switches and lists decide together, so the saved ones must not mix with those of this device. */
private val DECIDED_BY_BACKUP = setOf("aiProviders", "basicOfflineHelp")

/** What the backup holds in place of everything here. What asks this device for permission stays as it is. */
fun AppData.restore(backup: Backup): AppData {
    val own = savedJson.encodeToJsonElement(settings).jsonObject.filterKeys { it !in DECIDED_BY_BACKUP }
    val restored = readSettings(JsonObject(own + backup.settings))
    return backup.data.copy(
        settings = restored.copy(
            appLockEnabled = settings.appLockEnabled,
            classReminders = settings.classReminders,
            webLayout = settings.webLayout,
            onboardingCompleted = true,
        ),
    ).upgraded()
}

/** What deleting everything removes, item by item. */
fun AppData.describeSavedData(): List<String> {
    fun count(amount: Int, one: String, many: String = "${one}s") = if (amount == 0) null else countOf(amount, one, many)
    return listOfNotNull(
        profile?.let { if (it.avatarUri.isNullOrEmpty()) "Your profile" else "Your profile and photo" },
        count(subjects.size, "subject"),
        count(timetable.size, "class", "classes"),
        count(attendance.size, "attendance mark"),
        count(events.size, "holiday"),
        count(semesters.size, "semester of marks and grades", "semesters of marks and grades"),
        count(assignments.size, "assignment"),
        count(exams.size, "exam"),
        count(chats.size, "chat with the assistant", "chats with the assistant"),
        "Your settings, goals and grading setup",
        "The automatic backups",
        "Your AI keys and AI connection",
        "All scheduled reminders",
    )
}

/** A folder of its own for the quiet copies. */
interface BackupFolder {
    fun list(): List<String>
    fun read(name: String): String
    fun write(name: String, text: String)
    fun remove(name: String)
}

/** One a day, for a week. Enough to go back to before a mistake. */
private const val KEEP = 7
private val COPY_NAME = Regex("""^CampusIQ-(\d{4}-\d{2}-\d{2})\.json$""")

class AutomaticCopy(
    /** "YYYY-MM-DD" */
    val date: String,
    val backup: Backup,
)

class AutomaticBackups(private val folder: BackupFolder) {
    private var lastSaved: Pair<String, AppData>? = null

    /** File names by date, newest first. */
    private fun copies(): List<Pair<String, String>> =
        folder.list().mapNotNull { name -> COPY_NAME.find(name)?.let { it.groupValues[1] to name } }.sortedByDescending { it.first }

    /** The copies that can be restored, with what is in them, newest first. */
    fun read(): List<AutomaticCopy> = copies().mapNotNull { (date, name) -> runCatching { AutomaticCopy(date, parseBackup(folder.read(name))) }.getOrNull() }

    /**
     * Keeps today's copy up to date, without asking or telling.
     * An empty app is never copied, so it cannot push out the copies from before something went wrong.
     */
    fun save(data: AppData, today: LocalDate) {
        val content = today.toString() to data
        if (!data.hasRecords || content == lastSaved) return
        folder.write("CampusIQ-$today.json", data.toBackupText())
        lastSaved = content
        copies().drop(KEEP).forEach { folder.remove(it.second) }
    }

    fun removeAll() {
        copies().forEach { folder.remove(it.second) }
        lastSaved = null
    }
}
