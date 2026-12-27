package com.priyanshusharan.campusiq.ai.photo

import com.priyanshusharan.campusiq.ai.changes.ActionChange
import com.priyanshusharan.campusiq.ai.changes.ActionClass
import com.priyanshusharan.campusiq.ai.changes.ActionDraft
import com.priyanshusharan.campusiq.ai.changes.ActionSubject
import com.priyanshusharan.campusiq.ai.changes.ChangeTarget
import com.priyanshusharan.campusiq.ai.changes.need
import com.priyanshusharan.campusiq.model.Hours
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.schedule.MinuteRange
import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.isWithinHours
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.joinWithAnd

data class ReadClass(
    val subject: String,
    val day: Int,
    /** Empty when the photo does not show it clearly. */
    val start: String,
    val end: String,
    val room: String,
    val isLab: Boolean,
    val batch: String,
    /** The cell as printed. */
    val printed: String,
)

class ReadTimetable(
    val semester: Int?,
    val subjects: List<Course>,
    val classes: List<ReadClass>,
    /** From the first printed period to the last. */
    val hours: Hours?,
    /** What the student should know, none of which stops them from saving. */
    val notes: List<String>,
)

private const val LONGEST_SHORT_NAME = 6

private fun shortNameFor(label: String) = if (label.length <= LONGEST_SHORT_NAME) label else ""

/** Collects the subjects of a timetable. The printed list decides what a label means, then the student's saved subjects. */
private class SubjectList(private val printed: List<Course>, private val saved: List<SavedCourse>) {
    val subjects = linkedMapOf<String, Course>()

    /** Labels that are not explained anywhere. */
    val unlisted = linkedSetOf<String>()

    fun isCourse(label: String) = findCourse(label, printed) != null

    fun add(course: Course, shortName: String = "", isLab: Boolean = false): String {
        val known = findCourse(course.name, saved) ?: if (course.code.isEmpty()) null else findCourse(course.code, saved)
        val name = known?.name ?: course.name
        val existing = subjects[name]
        subjects[name] = (existing ?: course).copy(
            name = name,
            hasLab = course.hasLab || isLab || existing?.hasLab == true,
            shortName = listOf(existing?.shortName.orEmpty(), course.shortName, shortName).firstOrNull { it.isNotEmpty() }.orEmpty(),
        )
        return name
    }

    /** The full name of the subject a cell is about. */
    fun identify(cell: CellClass): String {
        val course = findCourse(cell.label, printed)
        if (course != null) return add(course, shortNameFor(cell.label), cell.isLab)
        val known = findCourse(cell.label, saved)
        if (known == null && printed.isNotEmpty()) unlisted += if (cell.isLab) "${cell.label} Lab" else cell.label
        return add(Course(known?.name ?: cell.label, known?.code.orEmpty(), null, "", cell.isLab, known?.shortName ?: shortNameFor(cell.label)), "", cell.isLab)
    }
}

/** Works out the subjects and weekly classes of a copied timetable. */
fun readTimetable(grid: TimetableGrid, saved: List<SavedCourse> = emptyList()): ReadTimetable {
    val (header, days) = readTable(grid)
    val periods: List<MinuteRange?> = readPeriods(header)
    val courses = readCourses(grid.courses)
    val subjects = SubjectList(courses, saved)
    val classes = mutableListOf<ReadClass>()
    val activities = mutableListOf<String>()
    for (row in days) for (span in row.spans) when (val content = readCell(span.text)) {
        CellContent.Empty -> {}
        is CellContent.Activity -> if (!subjects.isCourse(content.label)) activities += "${content.label} on ${dayNameOf(row.day)}"
        is CellContent.Classes -> for (cell in content.classes) classes += ReadClass(
            subject = subjects.identify(cell),
            day = row.day,
            start = periods.getOrNull(span.first)?.toHours()?.startTime.orEmpty(),
            end = periods.getOrNull(span.last)?.toHours()?.endTime.orEmpty(),
            room = cell.room,
            isLab = cell.isLab,
            batch = cell.batch,
            printed = span.text,
        )
    }
    // Courses without a class in the table still belong to the semester.
    courses.forEach { subjects.add(it) }

    val unevenDays = days.filter { it.isUneven }.map { dayNameOf(it.day) }.distinct()
    val unlisted = subjects.unlisted.toList()
    val notes = listOfNotNull(
        if (unevenDays.isEmpty()) null else "Compare the times on ${joinWithAnd(unevenDays)} with your timetable. The columns were hard to count there.",
        if (unlisted.isEmpty()) null else "${joinWithAnd(unlisted)} " + if (unlisted.size == 1) "isn't in the list of courses, so it became its own subject. Tap it to give it its full name."
        else "aren't in the list of courses, so each became its own subject. Tap one to give it its full name.",
        if (activities.isEmpty()) null else "Left out because ${if (activities.size == 1) "it isn't a subject" else "they aren't subjects"}: ${joinWithAnd(activities)}.",
        if (grid.courses.any { LTP.containsMatchIn(it.text) }) "Credits come from the numbers next to the courses. 3-0-1 counts as 4." else null,
    )
    val printed = periods.filterNotNull()
    val hours = if (printed.isEmpty()) null else Hours(printed.first().toHours().startTime, printed.last().toHours().endTime)
    return ReadTimetable(grid.semester, subjects.subjects.values.toList(), classes, hours, notes)
}

/** "I'm in batch B2" settles which of the parallel labs are the student's. */
private val BATCH_IN_REQUEST = Regex("""\b(?:batch\s*[-:]?\s*([a-z]?\d{1,2})|(b\d))\b""", RegexOption.IGNORE_CASE)

fun keepBatch(classes: List<ActionClass>, batch: String): List<ActionClass> = classes.filter { it.batch.isEmpty() || it.batch == batch }.map { it.copy(batch = "") }

/** The printed day is right when classes fall outside the one in Settings. A college that is open past midnight keeps its hours. */
private fun correctCollegeHours(read: ReadTimetable, collegeHours: TimeSlot): List<ActionChange> {
    val hours = read.hours ?: return emptyList()
    if (collegeHours.endTime < collegeHours.startTime) return emptyList()
    if (read.classes.none { it.start.isNotEmpty() && it.end.isNotEmpty() && !isWithinHours(Hours(it.start, it.end), collegeHours) }) return emptyList()
    fun change(field: String, value: String) = ActionChange(ChangeTarget.SETTINGS, "", isDelete = false, field, value)
    return listOfNotNull(
        if (hours.startTime < collegeHours.startTime) change("collegeStartTime", hours.startTime) else null,
        if (hours.endTime > collegeHours.endTime) change("collegeEndTime", hours.endTime) else null,
    )
}

/** Turns a copied timetable into changes to check. Throws when the photo does not hold what is needed. */
fun draftFromTimetable(grid: TimetableGrid, request: String, semester: Int, saved: List<SavedCourse>, collegeHours: TimeSlot): ActionDraft {
    val read = readTimetable(grid, saved)
    need(read.classes.isNotEmpty() || read.subjects.isNotEmpty()) { "This photo doesn't look like a weekly timetable. Choose one that shows the days and times, or say what it is, such as “add my exams from this photo”." }
    need(read.classes.isEmpty() || read.classes.any { it.start.isNotEmpty() && it.end.isNotEmpty() }) { "The class times can't be read in this photo. Choose one that includes the row with the times, straight and sharp." }
    val all = read.classes.map {
        ActionClass(
            subject = it.subject, day = it.day, start = it.start, end = it.end, room = it.room, batch = it.batch, type = if (it.isLab) "lab" else "lecture", sourceLabel = it.printed,
            // The list of courses in the photo already says which course a lab belongs to.
            mappingConfirmed = true,
        )
    }
    val batch = BATCH_IN_REQUEST.find(request)?.groupValues?.drop(1)?.firstOrNull { it.isNotEmpty() }?.uppercase()
    val classes = if (batch != null && all.any { it.batch == batch }) keepBatch(all, batch) else all
    return ActionDraft(
        message = "I found ${countOf(classes.size, "weekly class", "weekly classes")} and ${countOf(read.subjects.size, "subject")}.",
        notes = read.notes,
        semester = read.semester ?: semester,
        subjects = read.subjects.map {
            ActionSubject(name = it.name, code = it.code, faculty = it.faculty, credits = it.credits, shortName = it.shortName, type = if (it.hasLab) "lab" else "", typeEvidence = if (it.hasLab) "${it.name} LAB" else "")
        },
        classes = classes,
        changes = correctCollegeHours(read, collegeHours),
    )
}

private val SOMETHING_ELSE = Regex("""\b(exams?|tests?|quiz(zes)?|vivas?|assignments?|homework|deadlines?|holidays?|calendar|events?|attendance)\b""", RegexOption.IGNORE_CASE)
private val TIMETABLE = Regex("""\b(time\s?table|schedule|class(es)?|subjects?|courses?|faculty|teachers?|labs?)\b""", RegexOption.IGNORE_CASE)
private val RESULTS = Regex("""\b(marks?|marksheet|grades?|sgpa|cgpa|results?)\b""", RegexOption.IGNORE_CASE)

/** "Add this" says nothing about the photo. A timetable is what students photograph most. */
private val JUST_ADD = Regex("""\b(add|import|save|put|read|scan|fill|upload)\b""", RegexOption.IGNORE_CASE)

/** Whether a photo shows a weekly timetable, going by the request that came with it. */
fun isTimetablePhoto(request: String): Boolean =
    !SOMETHING_ELSE.containsMatchIn(request) && (TIMETABLE.containsMatchIn(request) || (JUST_ADD.containsMatchIn(request) && !RESULTS.containsMatchIn(request)))

/** "Read it again", "some classes are missing" and "try once more". */
private val READ_AGAIN = Regex("""\b(again|once more|re-?(read|scan|do|try|import)|missing|missed|left out|not all|incomplete)\b""", RegexOption.IGNORE_CASE)

/** "Now add these classes" and "put that timetable in my app", after a question about the photo. */
private val ADD_FROM_PHOTO = Regex("""\b(add|import|save|put)\b.*\b(it|them|these|those|this|that|all|everything|time\s?table|photo|image|picture)\b""", RegexOption.IGNORE_CASE)

/** A time, a day or a date is about one class, not about the whole photo. */
private val ONE_CLASS = Regex("""\d|\b(mon|tues?|wednes|thurs?|fri|satur|sun)(day)?\b|\btomorrow\b""", RegexOption.IGNORE_CASE)

/** Whether a message without a photo wants the timetable read from the one sent before. */
fun wantsEarlierTimetable(message: String, earlierRequest: String): Boolean {
    if (SOMETHING_ELSE.containsMatchIn(message) || RESULTS.containsMatchIn(message) || ONE_CLASS.containsMatchIn(message)) return false
    if (READ_AGAIN.containsMatchIn(message)) return isTimetablePhoto(earlierRequest)
    return ADD_FROM_PHOTO.containsMatchIn(message) && TIMETABLE.containsMatchIn("$message $earlierRequest") && !SOMETHING_ELSE.containsMatchIn(earlierRequest)
}
