package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.ai.photo.keepBatch
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.formatShortTime
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.text.capitalise
import com.priyanshusharan.campusiq.text.joinWithAnd
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.wholeTextNumber
import kotlinx.datetime.LocalDateTime

data class ReviewOptions(
    val semester: Int,
    /** Replace the semester's weekly classes with the ones in the proposal. */
    val replaceWeekly: Boolean = false,
    /** Replace its one-off classes too. */
    val replaceDated: Boolean = false,
)

data class RowProblem(
    val section: Section,
    val index: Int,
    /** All that is wrong with the row. */
    val message: String,
    /** The first problem in a few words, for the row itself. */
    val short: String,
)

/** The name line and the note line of a row. */
data class RowText(val title: String, val note: String)

data class RowGroup(val title: String, val section: Section, val rows: List<Int>)

private class SectionName(val section: Section, val title: String, val one: String, val many: String)

/** In the order they are shown. */
private val SECTIONS = listOf(
    SectionName(Section.CHANGES, "Saved Items", "change to a saved item", "changes to saved items"),
    SectionName(Section.ATTENDANCE_RANGES, "Attendance Over Several Days", "attendance period", "attendance periods"),
    SectionName(Section.ATTENDANCE, "Attendance", "attendance mark", "attendance marks"),
    SectionName(Section.CLASSES, "Classes", "class", "classes"),
    SectionName(Section.SUBJECTS, "Subjects", "subject", "subjects"),
    SectionName(Section.RESULTS, "Results", "result", "results"),
)

fun ActionDraft.sizeOf(section: Section): Int = when (section) {
    Section.SUBJECTS -> subjects.size
    Section.CLASSES -> classes.size
    Section.RESULTS -> results.size
    Section.ATTENDANCE -> attendance.size
    Section.ATTENDANCE_RANGES -> attendanceRanges.size
    Section.CHANGES -> changes.size
}

/** What a proposal holds, such as "8 subjects and 18 classes". */
fun describeContents(draft: ActionDraft): String {
    val counts = SECTIONS.mapNotNull { item -> draft.sizeOf(item.section).takeIf { it > 0 }?.let { "$it ${if (it == 1) item.one else item.many}" } }
    return joinWithAnd(if (draft.reportedSgpa != null && draft.results.isEmpty()) counts + "a semester SGPA" else counts)
}

/** What to say after saving. Items of another semester are not on the screen the student returns to, so it says where they are. */
fun describeSaved(draft: ActionDraft, currentSemester: Int): String {
    val isElsewhere = draft.semester != null && draft.semester != currentSemester && draft.subjects.size + draft.classes.size + draft.results.size > 0
    return if (isElsewhere) "Saved to semester ${draft.semester}" else "Changes saved"
}

/** Weekly classes by day, because that is how a timetable is read next to its photo. */
private fun groupClasses(classes: List<ActionClass>): List<RowGroup> {
    val titles = (0..6).map(::dayNameOf) + "On one date" + "No day yet"
    val byTitle = classes.indices.groupBy { index -> classes[index].let { if (it.date.isNotEmpty()) 7 else it.day ?: 8 } }
    return titles.indices.mapNotNull { group -> byTitle[group]?.let { rows -> RowGroup(titles[group], Section.CLASSES, rows.sortedBy { classes[it].start }) } }
}

/** All rows under the titles they are shown with. */
fun groupRows(draft: ActionDraft): List<RowGroup> = SECTIONS.filter { draft.sizeOf(it.section) > 0 }.flatMap { item ->
    if (item.section == Section.CLASSES) groupClasses(draft.classes) else listOf(RowGroup(item.title, item.section, (0..<draft.sizeOf(item.section)).toList()))
}

/** Checks one row alone with the rules used for saving, so its message is about that row. */
private fun checkRow(draft: ActionDraft, section: Section, index: Int, data: AppData, semester: Int, now: LocalDateTime): String? {
    val alone = when (section) {
        Section.SUBJECTS -> ActionDraft(subjects = listOf(draft.subjects[index]))
        // Other rows may belong to a new subject that still has a problem of its own.
        else -> ActionDraft(subjects = draft.subjects.filter { it.name.isNotEmpty() }.map { it.copy(type = it.type.ifEmpty { "theory" }) }).let {
            if (section == Section.CHANGES) it.copy(changes = listOf(draft.changes[index])) else it.copy(results = listOf(draft.results[index]))
        }
    }
    return try {
        data.planChanges(alone.copy(semester = semester), semester, now)
        null
    } catch (problem: ActionProblem) {
        problem.message
    }
}

private val STORED_TIME = Regex("""\b\d{2}:\d{2}\b""")
private val TIME_RANGE = Regex("""(M)–(\d)""")

/** The rules speak in stored 24-hour times. Everywhere else the student sees 12-hour ones. */
fun toReadable(message: String): String =
    STORED_TIME.replace(message) { formatTime(it.value) }.replace(TIME_RANGE, "$1 to $2").replaceFirst("Theory Only or Theory + Practical", "Theory or With lab")

private val SHORT_PROBLEMS = listOf(
    Regex("""^Overlaps saved class: (.+) \d{2}:\d{2}–""") to "clashes with $",
    Regex("""^Overlaps proposed class \d+: (.+)\.$""") to "clashes with $",
    Regex("^Time is outside") to "check AM or PM",
    Regex("^Choose an existing subject") to "choose a subject",
    Regex("^Choose a weekday") to "choose a day",
    Regex("^Choose when this class") to "choose the times",
    Regex("^Choose Theory Only") to "say if it has a lab",
    Regex("^The selected subject .*no longer exists") to "choose which subject you mean",
    Regex("^The selected .*no longer exists") to "not in your data any more",
    Regex("^Enter credits") to "add its credits",
    Regex("^Enter valid marks") to "check the marks",
    Regex("^Enter a grade point") to "add marks or a grade point",
)

/** A rule without short words speaks for itself. */
private fun shortenProblem(message: String): String =
    SHORT_PROBLEMS.firstNotNullOfOrNull { (pattern, short) -> pattern.find(message)?.let { short.replace("$", it.groupValues.getOrNull(1).orEmpty()) } } ?: toReadable(message)

/** Every row that needs a look, in the order it is shown. */
fun findProblems(draft: ActionDraft, data: AppData, options: ReviewOptions, now: LocalDateTime): List<RowProblem> {
    // Attendance can point at classes that are only being added now, so it is checked with the whole proposal instead.
    fun alone(section: Section) = (0..<draft.sizeOf(section)).mapNotNull { index -> checkRow(draft, section, index, data, options.semester, now)?.let { RowProblem(section, index, toReadable(it), shortenProblem(it)) } }
    val classes = classIssues(draft, data, options.semester, options.replaceWeekly, options.replaceDated).mapIndexedNotNull { index, all ->
        // Labs of different batches overlap until the student chooses a batch, and a matched lab is asked about once for all its classes.
        val issues = all.filter { !it.startsWith("Confirm whether") && !(draft.classes[index].batch.isNotEmpty() && it.startsWith("Overlaps proposed")) }
        if (issues.isEmpty()) null else RowProblem(Section.CLASSES, index, toReadable(issues.joinToString(" ")), shortenProblem(issues.first()))
    }
    return alone(Section.CHANGES) + classes + alone(Section.SUBJECTS) + alone(Section.RESULTS)
}

/** How many new classes sit on top of classes that are already in the timetable. */
fun countClashes(problems: List<RowProblem>): Int = problems.count { "Overlaps saved class" in it.message }

/** Settings, the profile and holidays are the same in every semester. */
fun dependsOnSemester(draft: ActionDraft): Boolean = draft.count > draft.changes.count { it.target == ChangeTarget.SETTINGS || it.target == ChangeTarget.PROFILE || it.target == ChangeTarget.CALENDAR }

private val DIGITS = Regex("""\d+""")

/** The batches of classes that run at the same time, while the student has not said which one is theirs. */
fun openBatches(draft: ActionDraft): List<String> =
    draft.classes.map { it.batch }.filter { it.isNotEmpty() }.distinct().sortedWith(compareBy({ it.takeWhile { letter -> !letter.isDigit() } }, { DIGITS.find(it)?.value?.toInt() ?: 0 }, { it }))

/** A lab the app matched to a course. The student confirms each match once, not once per class. */
data class LabMatch(
    /** The lab as printed in the photo, such as "OOM LAB". */
    val label: String,
    val subject: String,
    val count: Int,
)

fun openLabMatches(draft: ActionDraft): List<LabMatch> = draft.classes.filter { it.mappedFrom.isNotEmpty() && !it.mappingConfirmed }.groupingBy { it.mappedFrom to it.subject }.eachCount().map { (match, count) -> LabMatch(match.first, match.second, count) }

fun confirmLabMatch(draft: ActionDraft, match: LabMatch): ActionDraft =
    draft.copy(classes = draft.classes.map { if (it.mappedFrom == match.label && it.subject == match.subject) it.copy(mappingConfirmed = true) else it })

fun chooseBatch(draft: ActionDraft, batch: String): ActionDraft = draft.copy(classes = keepBatch(draft.classes, batch))

private fun join(vararg parts: String?) = parts.filter { !it.isNullOrEmpty() }.joinToString(", ")

/** "9:00 to 10:00 AM". The first period is left out when both are the same, because AM and PM are easy to misread in a photo. */
internal fun showTimes(start: String, end: String): String {
    if (!isTimeText(start) && !isTimeText(end)) return "no times yet"
    val from = showTime(start)
    val until = showTime(end)
    return "${if (isTimeText(start) && from.takeLast(2) == until.takeLast(2)) formatShortTime(start) else from} to $until"
}

private fun fieldText(section: Section, key: String, value: String) = SECTION_FIELDS.getValue(section).find { it.key == key }?.let { showValue(it, value) } ?: value

/** The saved item a change is about, and its current value. */
private fun findChanged(change: ActionChange, data: AppData): Pair<String, String> {
    fun subjectName(id: String?) = data.subjects.find { it.id == id }?.name
    return when (change.target) {
        ChangeTarget.CLASS -> {
            val entry = data.timetable.find { it.id == change.id }
            val whenText = entry?.let { "${if (it.date.isNullOrEmpty()) dayNameOf(it.dayOfWeek) else showDate(it.date)} ${showTime(it.startTime)}" }
            join(subjectName(entry?.subjectId), whenText).ifEmpty { "A class" } to entry?.let { CLASS_FIELDS[change.field]?.get(it) }.orEmpty()
        }
        ChangeTarget.SUBJECT -> (subjectName(change.id) ?: "Unknown subject") to data.subjects.find { it.id == change.id }?.let { SUBJECT_FIELDS[change.field]?.get(it) }.orEmpty()
        ChangeTarget.CALENDAR -> showDate(change.id) to data.events[change.id]?.name?.lowercase().orEmpty()
        ChangeTarget.PROFILE -> "Your profile" to data.profile?.let { PROFILE_FIELDS[change.field]?.get(it) }.orEmpty()
        ChangeTarget.SETTINGS -> "Your settings" to SETTINGS_FIELDS[change.field]?.get(data.settings).orEmpty()
    }
}

/** The note line of a row that needs a look: "Mon 11:00 AM, clashes with Physics". */
fun describeProblem(draft: ActionDraft, problem: RowProblem): String {
    if (problem.section != Section.CLASSES) return capitalise(problem.short)
    val row = draft.classes[problem.index]
    val day = if (row.date.isNotEmpty()) showDate(row.date) else row.day?.let { dayNameOf(it).take(3) }
    return join(listOfNotNull(day, showTime(row.start).takeIf { isTimeText(row.start) }).joinToString(" "), problem.short)
}

/** One name line and one note line for every kind of row. */
fun describeRow(draft: ActionDraft, section: Section, index: Int, data: AppData): RowText = when (section) {
    Section.SUBJECTS -> with(draft.subjects[index]) {
        val creditText = credits?.let { "${plainNumber(it)} ${if (it == 1.0) "credit" else "credits"}" }
        RowText(name.ifEmpty { "Subject Without a Name" }, join(if (id.isEmpty()) "New" else "Update", code, creditText, if (type.isEmpty()) null else fieldText(section, "type", type).lowercase(), faculty))
    }
    Section.CLASSES -> with(draft.classes[index]) { RowText(subject.ifEmpty { "Class Without a Subject" }, join(showTimes(start, end), if (type == "lab") "lab" else null, room)) }
    Section.RESULTS -> with(draft.results[index]) {
        val note = join(
            credits?.let { "${plainNumber(it)} credits" }, marks?.let { "${plainNumber(it)} of ${maxMarks?.let(::plainNumber) ?: "?"}" }, if (grade.isEmpty()) null else "grade $grade", gradePoint?.let { "${plainNumber(it)} points" },
        )
        RowText(subject.ifEmpty { "Result Without a Subject" }, note.ifEmpty { "Nothing read yet" })
    }
    Section.ATTENDANCE -> with(draft.attendance[index]) { RowText(subject.ifEmpty { "No Subject" }, join(fieldText(section, "status", status), showDate(date), if (start.isEmpty()) null else showTime(start))) }
    Section.ATTENDANCE_RANGES -> with(draft.attendanceRanges[index]) {
        val dates = if (from == to) showDate(from) else "${showDate(from)} to ${showDate(to)}"
        RowText(subject.ifEmpty { "All Subjects" }, join(fieldText(section, "status", status), dates, day?.let { "only ${dayNameOf(it)}s" }, if (start.isEmpty()) null else "only the ${showTime(start)} class"))
    }
    Section.CHANGES -> {
        val change = draft.changes[index]
        val (name, current) = findChanged(change, data)
        RowText(name, if (!change.isDelete) describeFieldChange(change, current) else if (change.target == ChangeTarget.CALENDAR) "Clear the holiday" else "Delete")
    }
}

/** The fields of a row. A change whose subject was not recognised also asks for the subject. */
fun fieldsOf(draft: ActionDraft, section: Section, index: Int, data: AppData): List<ReviewField> {
    if (section != Section.CHANGES) return SECTION_FIELDS.getValue(section)
    val change = draft.changes[index]
    val isLost = change.target == ChangeTarget.SUBJECT && data.subjects.none { it.id == change.id }
    return listOfNotNull(if (isLost) ReviewField("id", "Which Subject?", FieldKind.SavedSubject) else null, if (change.isDelete) null else changeField(change))
}

private fun Double?.asText() = this?.let(::plainNumber).orEmpty()
private fun String.asNumber() = wholeTextNumber(this)
private fun String.asDay() = asNumber()?.toInt()

/** The values of a row as text, by field. */
fun readRow(draft: ActionDraft, section: Section, index: Int): Map<String, String> = when (section) {
    Section.SUBJECTS -> with(draft.subjects[index]) { mapOf("name" to name, "type" to type, "credits" to credits.asText(), "code" to code, "faculty" to faculty, "description" to description, "color" to color, "icon" to icon) }
    Section.CLASSES -> with(draft.classes[index]) { mapOf("subject" to subject, "day" to day?.toString().orEmpty(), "start" to start, "end" to end, "type" to type, "room" to room, "date" to date) }
    Section.RESULTS -> with(draft.results[index]) { mapOf("subject" to subject, "code" to code, "credits" to credits.asText(), "marks" to marks.asText(), "maxMarks" to maxMarks.asText(), "grade" to grade, "gradePoint" to gradePoint.asText()) }
    Section.ATTENDANCE -> with(draft.attendance[index]) { mapOf("subject" to subject, "date" to date, "start" to start, "status" to status, "note" to note) }
    Section.ATTENDANCE_RANGES -> with(draft.attendanceRanges[index]) { mapOf("subject" to subject, "from" to from, "to" to to, "day" to day?.toString().orEmpty(), "start" to start, "status" to status) }
    Section.CHANGES -> with(draft.changes[index]) { mapOf("id" to id, "value" to value) }
}

private fun <T> List<T>.with(index: Int, change: (T) -> T) = mapIndexed { i, item -> if (i == index) change(item) else item }
private fun <T> List<T>.without(index: Int) = filterIndexed { i, _ -> i != index }

private fun writeRow(draft: ActionDraft, section: Section, index: Int, values: Map<String, String>): ActionDraft {
    operator fun Map<String, String>.invoke(key: String, old: String) = this[key] ?: old
    return when (section) {
        Section.SUBJECTS -> draft.copy(subjects = draft.subjects.with(index) {
            it.copy(
                name = values("name", it.name), type = values("type", it.type), credits = values["credits"]?.let { text -> text.asNumber() } ?: if ("credits" in values) null else it.credits, code = values("code", it.code),
                faculty = values("faculty", it.faculty), description = values("description", it.description), color = values("color", it.color), icon = values("icon", it.icon),
            )
        })
        Section.CLASSES -> draft.copy(classes = draft.classes.with(index) {
            val isMoved = values("subject", it.subject) != it.subject
            // Choosing the subject by hand settles where a lab belongs.
            val matched = if (isMoved) it.copy(sourceLabel = "", mappedFrom = "", mappingConfirmed = true) else it
            matched.copy(
                subject = values("subject", it.subject), day = if ("day" in values) values.getValue("day").asDay() else it.day, start = values("start", it.start), end = values("end", it.end),
                type = values("type", it.type), room = values("room", it.room), date = values("date", it.date),
            )
        })
        Section.RESULTS -> draft.copy(results = draft.results.with(index) {
            fun number(key: String, old: Double?) = if (key in values) values.getValue(key).asNumber() else old
            it.copy(
                subject = values("subject", it.subject), code = values("code", it.code), credits = number("credits", it.credits), marks = number("marks", it.marks), maxMarks = number("maxMarks", it.maxMarks),
                grade = values("grade", it.grade), gradePoint = number("gradePoint", it.gradePoint),
            )
        })
        Section.ATTENDANCE -> draft.copy(attendance = draft.attendance.with(index) {
            it.copy(subject = values("subject", it.subject), date = values("date", it.date), start = values("start", it.start), status = values("status", it.status), note = values("note", it.note))
        })
        Section.ATTENDANCE_RANGES -> draft.copy(attendanceRanges = draft.attendanceRanges.with(index) {
            it.copy(
                subject = values("subject", it.subject), from = values("from", it.from), to = values("to", it.to), day = if ("day" in values) values.getValue("day").asDay() else it.day,
                start = values("start", it.start), status = values("status", it.status),
            )
        })
        Section.CHANGES -> draft.copy(changes = draft.changes.with(index) { it.copy(id = values("id", it.id), value = values("value", it.value)) })
    }
}

/** Everything that belongs to a new subject follows when the subject gets another name. */
private fun renameSubject(draft: ActionDraft, from: String, to: String) = draft.copy(
    classes = draft.classes.map { if (it.subject == from) it.copy(subject = to) else it },
    attendance = draft.attendance.map { if (it.subject == from) it.copy(subject = to) else it },
    attendanceRanges = draft.attendanceRanges.map { if (it.subject == from) it.copy(subject = to) else it },
)

/** Links rows to saved subjects where that is clear. A proposal that can't be linked stays as it is, for the student to fix. */
fun linkSubjects(draft: ActionDraft, data: AppData, semester: Int): ActionDraft = try { matchSubjects(draft, data, semester) } catch (_: ActionProblem) { draft }

fun editRow(draft: ActionDraft, section: Section, index: Int, values: Map<String, String>, data: AppData, semester: Int): ActionDraft {
    val oldName = if (section == Section.SUBJECTS) draft.subjects[index].name else ""
    val newName = values["name"].orEmpty()
    val current = if (oldName.isNotEmpty() && newName.isNotEmpty() && newName != oldName) renameSubject(draft, oldName, newName) else draft
    val edited = writeRow(current, section, index, values)
    return if (section == Section.CHANGES) linkSubjects(edited, data, semester) else edited
}

fun removeRow(draft: ActionDraft, section: Section, index: Int): ActionDraft = when (section) {
    Section.SUBJECTS -> draft.copy(subjects = draft.subjects.without(index))
    Section.CLASSES -> draft.copy(classes = draft.classes.without(index))
    Section.RESULTS -> draft.copy(results = draft.results.without(index))
    Section.ATTENDANCE -> draft.copy(attendance = draft.attendance.without(index))
    Section.ATTENDANCE_RANGES -> draft.copy(attendanceRanges = draft.attendanceRanges.without(index))
    Section.CHANGES -> draft.copy(changes = draft.changes.without(index))
}

fun addSubjectRow(draft: ActionDraft): ActionDraft = draft.copy(subjects = draft.subjects + ActionSubject())
fun addClassRow(draft: ActionDraft): ActionDraft = draft.copy(classes = draft.classes + ActionClass(type = "lecture"))
