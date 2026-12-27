package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.formatDateShort
import com.priyanshusharan.campusiq.schedule.formatTime

data class Choice(val value: String, val label: String)

/** How a value is edited. Every kind reads and writes text. */
sealed interface FieldKind {
    data class Text(val isLong: Boolean = false) : FieldKind
    data object Color : FieldKind
    data object Icon : FieldKind
    data class Date(val isOptional: Boolean = false) : FieldKind
    data class Time(val isOptional: Boolean = false) : FieldKind

    /** A subject by name. `all` adds a choice for every subject. */
    data class SubjectName(val all: String? = null) : FieldKind

    /** A saved subject by ID, for a change whose subject was not recognised. */
    data object SavedSubject : FieldKind
    data class Number(val max: Double? = null, val decimals: Int = 0, val min: Double = 0.0) : FieldKind
    data class OneOf(val choices: List<Choice>) : FieldKind
}

data class ReviewField(val key: String, val label: String, val kind: FieldKind)

enum class Section { SUBJECTS, CLASSES, RESULTS, ATTENDANCE, ATTENDANCE_RANGES, CHANGES }

private val DAYS = (0..6).map { Choice(it.toString(), dayNameOf(it).take(3)) }
private val CLASS_TYPES = listOf(Choice("lecture", "Lecture"), Choice("lab", "Lab"))
private val SUBJECT_TYPES = listOf(Choice("theory", "Theory"), Choice("lab", "With Lab"))
private val ATTENDANCE = listOf(Choice("present", "Attended"), Choice("absent", "Missed"), Choice("cancelled", "Cancelled"), Choice("holiday", "Holiday"))
private val TEXT = FieldKind.Text()
private val LONG_TEXT = FieldKind.Text(isLong = true)

internal val SECTION_FIELDS: Map<Section, List<ReviewField>> = mapOf(
    Section.SUBJECTS to listOf(
        ReviewField("name", "Name", TEXT),
        ReviewField("type", "Type", FieldKind.OneOf(SUBJECT_TYPES)),
        ReviewField("credits", "Credits", FieldKind.Number(30.0, 1)),
        ReviewField("code", "Code", TEXT),
        ReviewField("faculty", "Teacher", TEXT),
        ReviewField("description", "Description", LONG_TEXT),
        ReviewField("color", "Colour", FieldKind.Color),
        ReviewField("icon", "Icon", FieldKind.Icon),
    ),
    Section.CLASSES to listOf(
        ReviewField("subject", "Subject", FieldKind.SubjectName()),
        ReviewField("day", "Day", FieldKind.OneOf(DAYS)),
        ReviewField("start", "Starts", FieldKind.Time()),
        ReviewField("end", "Ends", FieldKind.Time()),
        ReviewField("type", "Type", FieldKind.OneOf(CLASS_TYPES)),
        ReviewField("room", "Room", TEXT),
        ReviewField("date", "Only on One Date", FieldKind.Date(isOptional = true)),
    ),
    Section.RESULTS to listOf(
        ReviewField("subject", "Subject", TEXT),
        ReviewField("code", "Code", TEXT),
        ReviewField("credits", "Credits", FieldKind.Number(30.0, 1)),
        ReviewField("marks", "Marks", FieldKind.Number(decimals = 2)),
        ReviewField("maxMarks", "Out of", FieldKind.Number(decimals = 2)),
        ReviewField("grade", "Grade", TEXT),
        ReviewField("gradePoint", "Grade Point", FieldKind.Number(10.0, 2)),
    ),
    Section.ATTENDANCE to listOf(
        ReviewField("subject", "Subject", FieldKind.SubjectName()),
        ReviewField("date", "Date", FieldKind.Date()),
        ReviewField("start", "Class Starts", FieldKind.Time(isOptional = true)),
        ReviewField("status", "Mark As", FieldKind.OneOf(ATTENDANCE)),
        ReviewField("note", "Note", LONG_TEXT),
    ),
    Section.ATTENDANCE_RANGES to listOf(
        ReviewField("subject", "Subject", FieldKind.SubjectName(all = "All subjects")),
        ReviewField("from", "From", FieldKind.Date()),
        ReviewField("to", "Until", FieldKind.Date()),
        ReviewField("day", "Day", FieldKind.OneOf(listOf(Choice("", "Every Day")) + DAYS)),
        ReviewField("start", "Only Classes Starting At", FieldKind.Time(isOptional = true)),
        ReviewField("status", "Mark As", FieldKind.OneOf(ATTENDANCE + Choice("unmarked", "Not Marked"))),
    ),
)

private fun number(max: Double, decimals: Int = 0, min: Double = 0.0) = FieldKind.Number(max, decimals, min)

/** What a change to a saved item sets, by the name the assistant uses for it. */
private val CHANGE_FIELDS: Map<String, Pair<String, FieldKind>> = mapOf(
    "dayOfWeek" to ("Day" to FieldKind.OneOf(DAYS)),
    "date" to ("Date" to FieldKind.Date()),
    "startTime" to ("Starts" to FieldKind.Time()),
    "endTime" to ("Ends" to FieldKind.Time()),
    "room" to ("Room" to TEXT),
    "name" to ("Name" to TEXT),
    "code" to ("Code" to TEXT),
    "shortName" to ("Short name" to TEXT),
    "faculty" to ("Teacher" to TEXT),
    "description" to ("Description" to LONG_TEXT),
    "icon" to ("Icon" to FieldKind.Icon),
    "color" to ("Colour" to FieldKind.Color),
    "credits" to ("Credits" to number(30.0, 1)),
    "attendanceTarget" to ("Attendance target" to number(100.0, 0, 1.0)),
    "enrollmentNumber" to ("Roll number" to TEXT),
    "college" to ("College" to TEXT),
    "branch" to ("Branch" to TEXT),
    "section" to ("Section" to TEXT),
    "academicYear" to ("Academic year" to TEXT),
    "currentSemester" to ("Current semester" to number(20.0, 0, 1.0)),
    "semesterStartDate" to ("Classes start" to FieldKind.Date()),
    "semesterEndDate" to ("Classes end" to FieldKind.Date()),
    "totalSemesters" to ("Semesters in the course" to number(20.0, 0, 1.0)),
    "totalCredits" to ("Credits in the course" to number(1000.0)),
    "theme" to ("Theme" to FieldKind.OneOf(listOf(Choice("system", "Automatic"), Choice("light", "Light"), Choice("dark", "Dark")))),
    "accentColor" to ("Accent colour" to FieldKind.Color),
    "weekStartsOn" to ("Week starts on" to FieldKind.OneOf(listOf(Choice("0", "Monday"), Choice("1", "Sunday")))),
    "collegeStartTime" to ("College day starts" to FieldKind.Time()),
    "collegeEndTime" to ("College day ends" to FieldKind.Time()),
    "hapticFeedback" to ("Vibration" to FieldKind.OneOf(listOf(Choice("true", "On"), Choice("false", "Off")))),
    "targetCGPA" to ("Target CGPA" to number(10.0, 2)),
    "targetSemester" to ("Reach it by semester" to number(20.0, 0, 1.0)),
    "goalMotivation" to ("Why this goal" to LONG_TEXT),
)

internal fun changeField(change: ActionChange): ReviewField {
    if (change.field == "type") when (change.target) {
        ChangeTarget.CLASS -> return ReviewField("value", "Type", FieldKind.OneOf(CLASS_TYPES))
        ChangeTarget.SUBJECT -> return ReviewField("value", "Type", FieldKind.OneOf(SUBJECT_TYPES))
        ChangeTarget.CALENDAR -> return ReviewField("value", "Mark as", FieldKind.OneOf(listOf(Choice("holiday", "Holiday"))))
        else -> {}
    }
    val (label, kind) = CHANGE_FIELDS[change.field] ?: (change.field to TEXT)
    return ReviewField("value", label, kind)
}

private val DATE_SHAPE = Regex("""^\d{4}-\d{2}-\d{2}$""")
private val TIME_SHAPE = Regex("""^\d{2}:\d{2}$""")

internal fun isTimeText(time: String) = TIME_SHAPE.matches(time)
internal fun showDate(date: String): String = if (DATE_SHAPE.matches(date)) formatDateShort(date) else "no date"
internal fun showTime(time: String): String = if (isTimeText(time)) formatTime(time) else "?"

/** The choice's own words, or the value as it is. */
internal fun showValue(field: ReviewField, value: String): String = when {
    value.isEmpty() -> "empty"
    field.kind is FieldKind.OneOf -> field.kind.choices.find { it.value == value }?.label ?: value
    field.kind is FieldKind.Date -> showDate(value)
    field.kind is FieldKind.Time -> showTime(value)
    else -> value
}

/** "College day starts: 9:00 AM → 8:00 AM" */
internal fun describeFieldChange(change: ActionChange, current: String): String {
    val field = changeField(change)
    val next = showValue(field, change.value)
    return if (current.isEmpty()) "${field.label}: $next" else "${field.label}: ${showValue(field, current)} → $next"
}
