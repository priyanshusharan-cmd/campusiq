package com.priyanshusharan.campusiq.transfer

import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.isRealDate
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toTimeText
import com.priyanshusharan.campusiq.subjects.DEFAULT_CREDITS
import com.priyanshusharan.campusiq.subjects.MAX_SEMESTER_CREDITS
import com.priyanshusharan.campusiq.text.plainNumber
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonObjectBuilder
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray

/** Sharing subjects and timetables as JSON files. `type` is written into each file and never changes. */
enum class TransferKind(val type: String, val label: String) {
    SUBJECTS("campusiq_subjects", "Subjects"),
    TIMETABLE("campusiq_timetable", "Timetable"),
}

data class ImportedSubject(
    val name: String,
    val code: String = "",
    val credits: Double = DEFAULT_CREDITS,
    val type: SubjectType = SubjectType.THEORY,
    val faculty: String = "",
    /** Left out when the file has none, so the app picks one. */
    val color: String? = null,
    val icon: String? = null,
)

data class ImportedClass(
    /** Position of the class's subject in `subjects`. */
    val subjectIndex: Int,
    val dayOfWeek: Int,
    /** Only for one-off extra classes. */
    val date: String?,
    val startTime: String,
    val endTime: String,
    val room: String,
    val type: ClassType,
    val color: String?,
)

data class TransferFile(
    val kind: TransferKind,
    /** The semester the file was exported from. Missing in files made by hand. */
    val semester: Double?,
    val subjects: List<ImportedSubject>,
    val classes: List<ImportedClass>,
)

private val HEX_COLOR = Regex("^#[0-9a-fA-F]{6}$")

/** Older timetables saved times as "9:00" or "09:00 AM". */
private val TIME = Regex("""^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$""")
private val PRACTICAL_NAME = Regex("""\b(lab|laboratory|project|internship)\b""", RegexOption.IGNORE_CASE)

/** Practical courses keep separate lab marks, so guess them from the name when nothing else says so. */
fun guessSubjectType(name: String): SubjectType = if (PRACTICAL_NAME.containsMatchIn(name)) SubjectType.LAB else SubjectType.THEORY

private fun unknownType(where: String, text: String): Nothing = throw FileProblem("$where has an unknown type, \"$text\".")

/** A colour the app cannot draw is not worth refusing a file for. */
private fun JsonObject.readColor(where: String): String? = readText("color", where).takeIf(HEX_COLOR::matches)

/** "09:00" for any way of writing a time that a file may use, or null. */
internal fun readClockTime(text: String): String? {
    val (hours, minutes, period) = (TIME.find(text) ?: return null).destructured
    val isTime = minutes.toInt() < 60 && if (period.isEmpty()) hours.toInt() < 24 else hours.toInt() in 1..12
    return if (isTime) toTimeText(timeToMinutes("$hours:$minutes" + if (period.isEmpty()) "" else " $period")) else null
}

private fun JsonObject.readTime(field: String, label: String, where: String): String {
    val text = readText(field, where).ifEmpty { throw FileProblem("$where has no $label.") }
    return readClockTime(text) ?: throw FileProblem("$where has a $label that is not a time, \"$text\".")
}

private fun readSubject(row: JsonObject, index: Int): ImportedSubject {
    val where = "Subject ${index + 1}"
    val name = row.readText("name", where).ifEmpty { throw FileProblem("$where has no name.") }
    val credits = row.readNumber("credits", where) ?: DEFAULT_CREDITS
    if (credits < 0 || credits > MAX_SEMESTER_CREDITS) throw FileProblem("$where ($name) has ${plainNumber(credits)} credits, which is not possible.")
    return ImportedSubject(
        name = name,
        code = row.readText("code", where),
        credits = credits,
        type = when (val type = row.readText("type", where)) {
            "" -> guessSubjectType(name)
            "lab" -> SubjectType.LAB
            // "elective" is in files from earlier versions.
            "theory", "elective" -> SubjectType.THEORY
            else -> unknownType(where, type)
        },
        faculty = row.readText("faculty", where),
        color = row.readColor(where),
        icon = row.readText("icon", where).ifEmpty { null },
    )
}

/** Where each subject id in the file sits in its list. Ids only have a meaning inside one file. */
private fun indexSubjectIds(rows: List<JsonObject>): Map<String, Int> = buildMap {
    rows.forEachIndexed { index, row ->
        val id = row.readText("id", "Subject ${index + 1}").ifEmpty { throw FileProblem("Subject ${index + 1} has no id, so its classes cannot be matched.") }
        if (id in this) throw FileProblem("Subject ${index + 1} has the same id as another subject.")
        put(id, index)
    }
}

private fun readClass(row: JsonObject, index: Int, subjectIndexes: Map<String, Int>): ImportedClass {
    val where = "Class ${index + 1}"
    val subjectIndex = subjectIndexes[row.readText("subjectId", where)] ?: throw FileProblem("$where belongs to a subject that is not in the file.")
    val date = row.readText("date", where).ifEmpty { null }
    if (date != null && !isRealDate(date)) throw FileProblem("$where has a date that does not exist, \"$date\".")
    val startTime = row.readTime("startTime", "start time", where)
    val endTime = row.readTime("endTime", "end time", where)
    if (startTime == endTime) throw FileProblem("$where starts and ends at the same time.")
    val day = date?.let(::parseDate)?.dayIndex
        ?: row.readNumber("dayOfWeek", where)?.takeIf { it % 1 == 0.0 && it in 0.0..6.0 }?.toInt()
        ?: throw FileProblem("$where has no valid day of the week.")
    return ImportedClass(
        subjectIndex = subjectIndex,
        dayOfWeek = day,
        date = date,
        startTime = startTime,
        endTime = endTime,
        room = row.readText("room", where),
        type = when (val type = row.readText("type", where)) {
            "", "lecture" -> ClassType.LECTURE
            "lab" -> ClassType.LAB
            else -> unknownType(where, type)
        },
        color = row.readColor(where),
    )
}

private fun readFile(content: JsonElement?): TransferFile {
    val file = content as? JsonObject
    val kind = TransferKind.entries.find { it.type == file?.get("type").asText }
    if (file == null || kind == null) throw FileProblem("It was not exported from CampusIQ. Choose the .json file you got from Share my timetable or Export subjects.")

    val rows = file.readList("subjects", "Subject").ifEmpty { throw FileProblem("It has no subjects in it.") }
    val semester = file.readNumber("semester", "The file")
    val subjects = rows.mapIndexed { index, row -> readSubject(row, index) }
    if (kind == TransferKind.SUBJECTS) return TransferFile(kind, semester, subjects, emptyList())
    val indexes = indexSubjectIds(rows)
    return TransferFile(kind, semester, subjects, file.readList("entries", "Class").mapIndexed { index, row -> readClass(row, index, indexes) })
}

/** Some editors put an invisible byte order mark first, which JSON does not allow. */
internal fun parseJson(text: String): JsonElement? = runCatching { Json.parseToJsonElement(text.removePrefix("\uFEFF")) }.getOrNull()

/** Checks a whole file before any of it is used. Throws a `FileProblem` with the first thing wrong, in one sentence. */
fun parseTransferFile(text: String): TransferFile = readFile(parseJson(text))

private const val VERSION = "1.0"
private val readableJson = Json { prettyPrint = true; prettyPrintIndent = "  " }

/** A whole number without ".0", the way the TypeScript app wrote it. */
internal fun numberJson(value: Double): JsonPrimitive = if (value % 1 == 0.0 && value in -1e15..1e15) JsonPrimitive(value.toLong()) else JsonPrimitive(value)

private fun JsonObjectBuilder.putSubject(subject: Subject) {
    put("name", subject.name)
    put("code", subject.code)
    put("credits", numberJson(subject.credits))
    put("type", if (subject.type == SubjectType.LAB) "lab" else "theory")
    put("faculty", subject.faculty)
    put("color", subject.color)
    subject.icon?.let { put("icon", it) }
}

private fun JsonObjectBuilder.putHead(kind: TransferKind, owner: Profile?) {
    put("type", kind.type)
    put("version", VERSION)
    put("semester", owner?.currentSemester?.takeIf { it != 0 } ?: 1)
    owner?.let { put("branch", it.branch); put("college", it.college) }
}

fun subjectsFile(owner: Profile?, subjects: List<Subject>): String = readableJson.encodeToString(
    buildJsonObject {
        putHead(TransferKind.SUBJECTS, owner)
        putJsonArray("subjects") { subjects.forEach { addJsonObject { putSubject(it) } } }
    },
)

fun timetableFile(owner: Profile?, subjects: List<Subject>, entries: List<TimetableEntry>): String = readableJson.encodeToString(
    buildJsonObject {
        putHead(TransferKind.TIMETABLE, owner)
        owner?.section?.let { put("section", it) }
        putJsonArray("subjects") { subjects.forEach { addJsonObject { put("id", it.id); putSubject(it) } } }
        putJsonArray("entries") {
            entries.forEach { entry ->
                addJsonObject {
                    put("subjectId", entry.subjectId)
                    put("dayOfWeek", entry.dayOfWeek)
                    entry.date?.let { put("date", it) }
                    put("startTime", entry.startTime)
                    put("endTime", entry.endTime)
                    put("room", entry.room)
                    put("type", if (entry.type == ClassType.LAB) "lab" else "lecture")
                    entry.color?.let { put("color", it) }
                }
            }
        }
    },
)

private val UNSAFE_IN_NAMES = Regex("[^a-zA-Z0-9]")

/** Keeps names safe for every file system. */
private fun toFilePart(text: String?, fallback: String) = text.orEmpty().replace(UNSAFE_IN_NAMES, "").ifEmpty { fallback }

/** For example "timetable_sectionA_semester4_CSE_BMSCE.json". */
fun transferFileName(kind: TransferKind, owner: Profile?): String = listOfNotNull(
    kind.name.lowercase(),
    if (kind == TransferKind.TIMETABLE) "section${toFilePart(owner?.section, "A")}" else null,
    "semester${owner?.currentSemester?.takeIf { it != 0 } ?: 1}",
    toFilePart(owner?.branch, "Branch"),
    toFilePart(owner?.college, "College"),
).joinToString("_") + ".json"
