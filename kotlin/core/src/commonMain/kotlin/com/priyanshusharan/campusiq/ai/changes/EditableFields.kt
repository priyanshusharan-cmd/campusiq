package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.model.ThemeMode
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.isRealDate
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.wholeTextNumber

/** A saved value the assistant may change, read as text and set from text that was checked before. */
internal class Editable<T>(val get: (T) -> String?, val set: T.(String) -> T)

private fun <T> editable(get: (T) -> String?, set: T.(String) -> T) = Editable(get, set)

// A fixed list keeps names a model makes up away from everything else that is saved.

internal val CLASS_FIELDS: Map<String, Editable<TimetableEntry>> = linkedMapOf(
    "dayOfWeek" to editable({ it.dayOfWeek.toString() }) { copy(dayOfWeek = it.toWhole()) },
    "date" to editable({ it.date }) { copy(date = it) },
    "startTime" to editable({ it.startTime }) { copy(startTime = it) },
    "endTime" to editable({ it.endTime }) { copy(endTime = it) },
    "room" to editable({ it.room }) { copy(room = it) },
    "type" to editable({ it.type.name.lowercase() }) { copy(type = ClassType.valueOf(it.uppercase())) },
)

internal val SUBJECT_FIELDS: Map<String, Editable<Subject>> = linkedMapOf(
    "name" to editable({ it.name }) { copy(name = it) },
    "code" to editable({ it.code }) { copy(code = it) },
    "shortName" to editable({ it.shortName }) { copy(shortName = it) },
    "faculty" to editable({ it.faculty }) { copy(faculty = it) },
    "description" to editable({ it.description }) { copy(description = it) },
    "room" to editable({ it.room }) { copy(room = it) },
    "icon" to editable({ it.icon }) { copy(icon = it) },
    "credits" to editable({ plainNumber(it.credits) }) { copy(credits = it.toNumber()) },
    "attendanceTarget" to editable({ it.attendanceTarget?.let(::plainNumber) }) { copy(attendanceTarget = it.toNumber()) },
    "type" to editable({ it.type.name.lowercase() }) { copy(type = SubjectType.valueOf(it.uppercase())) },
    "color" to editable({ it.color }) { copy(color = it) },
)

internal val PROFILE_FIELDS: Map<String, Editable<Profile>> = linkedMapOf(
    "name" to editable({ it.name }) { copy(name = it) },
    "enrollmentNumber" to editable({ it.enrollmentNumber }) { copy(enrollmentNumber = it) },
    "college" to editable({ it.college }) { copy(college = it) },
    "branch" to editable({ it.branch }) { copy(branch = it) },
    "section" to editable({ it.section }) { copy(section = it) },
    "academicYear" to editable({ it.academicYear }) { copy(academicYear = it) },
    "currentSemester" to editable({ it.currentSemester.toString() }) { copy(currentSemester = it.toWhole()) },
    "semesterStartDate" to editable({ it.semesterStartDate }) { copy(semesterStartDate = it) },
    "semesterEndDate" to editable({ it.semesterEndDate }) { copy(semesterEndDate = it) },
    "totalSemesters" to editable({ it.totalSemesters?.toString() }) { copy(totalSemesters = it.toWhole()) },
    "totalCredits" to editable({ it.totalCredits?.let(::plainNumber) }) { copy(totalCredits = it.toNumber()) },
)

internal val SETTINGS_FIELDS: Map<String, Editable<Settings>> = linkedMapOf(
    "theme" to editable({ it.theme.name.lowercase() }) { copy(theme = ThemeMode.valueOf(it.uppercase())) },
    "accentColor" to editable({ it.accentColor }) { copy(accentColor = it) },
    "attendanceTarget" to editable({ plainNumber(it.attendanceTarget) }) { copy(attendanceTarget = it.toNumber()) },
    "weekStartsOn" to editable({ it.weekStartsOn.toString() }) { copy(weekStartsOn = it.toWhole()) },
    "collegeStartTime" to editable({ it.collegeStartTime }) { copy(collegeStartTime = it) },
    "collegeEndTime" to editable({ it.collegeEndTime }) { copy(collegeEndTime = it) },
    "hapticFeedback" to editable({ it.hapticFeedback.toString() }) { copy(hapticFeedback = it == "true") },
    "targetCGPA" to editable({ plainNumber(it.targetCGPA) }) { copy(targetCGPA = it.toNumber()) },
    "targetSemester" to editable({ it.targetSemester.toString() }) { copy(targetSemester = it.toWhole()) },
    "goalMotivation" to editable({ it.goalMotivation }) { copy(goalMotivation = it) },
)

private fun String.toNumber() = wholeTextNumber(this) ?: 0.0
private fun String.toWhole() = toNumber().toInt()

/** What the AI is told it can change. */
internal val EDITABLE_NAMES: Map<ChangeTarget, List<String>> = linkedMapOf(
    ChangeTarget.CLASS to CLASS_FIELDS.keys.toList(),
    ChangeTarget.SUBJECT to SUBJECT_FIELDS.keys.toList(),
    ChangeTarget.PROFILE to PROFILE_FIELDS.keys.toList(),
    ChangeTarget.SETTINGS to SETTINGS_FIELDS.keys.toList(),
    ChangeTarget.CALENDAR to listOf("type"),
)

private class Limits(val min: Int, val max: Int, val isWhole: Boolean = false)

private val LIMITS = mapOf(
    "dayOfWeek" to Limits(0, 6, true), "credits" to Limits(0, 30), "attendanceTarget" to Limits(1, 100), "currentSemester" to Limits(1, 20, true), "totalSemesters" to Limits(1, 20, true),
    "totalCredits" to Limits(0, 1000), "weekStartsOn" to Limits(0, 1, true), "targetCGPA" to Limits(0, 10), "targetSemester" to Limits(1, 20, true),
)
private val CLOCK = Regex("""^(?:[01]\d|2[0-3]):[0-5]\d$""")
private val HEX = Regex("""^#[a-f0-9]{6}$""", RegexOption.IGNORE_CASE)

internal fun isValidTime(time: String) = CLOCK.matches(time)
internal fun isHexColor(color: String) = HEX.matches(color)

/** Checks the text for a field. Which types exist depends on the target. */
internal fun checkFieldValue(target: ChangeTarget, field: String, value: String) {
    val limits = LIMITS[field]
    when {
        limits != null -> with(limits) {
            val number = wholeTextNumber(value)
            need(number != null && number >= min && number <= max && (!isWhole || number % 1 == 0.0)) { "$field must be $min–$max${if (isWhole) " (whole number)" else ""}." }
        }
        field == "theme" -> need(value in listOf("light", "dark", "system")) { "Unsupported action value." }
        field == "hapticFeedback" -> need(value == "true" || value == "false") { "Use true or false for haptic feedback." }
        field == "date" || field == "semesterStartDate" || field == "semesterEndDate" -> need(isRealDate(value) || (field == "date" && value.isEmpty())) { "Use a valid YYYY-MM-DD date." }
        field in listOf("startTime", "endTime", "collegeStartTime", "collegeEndTime") -> need(isValidTime(value)) { "Use HH:MM in 24-hour time." }
        field == "color" || field == "accentColor" -> need(isHexColor(value)) { "Use a six-digit hex color." }
        field == "name" || field == "shortName" -> need(value.isNotBlank()) { "$field cannot be empty." }
        field == "type" -> need(value in if (target == ChangeTarget.CLASS) listOf("lecture", "lab") else listOf("theory", "lab")) { "Unsupported action value." }
    }
}
