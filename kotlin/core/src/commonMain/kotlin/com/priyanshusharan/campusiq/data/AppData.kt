package com.priyanshusharan.campusiq.data

import com.priyanshusharan.campusiq.attendance.AttendanceSources
import com.priyanshusharan.campusiq.attendance.OverallAttendance
import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.attendance.findClassRecord
import com.priyanshusharan.campusiq.attendance.summarizeOverall
import com.priyanshusharan.campusiq.attendance.summarizeSubject
import com.priyanshusharan.campusiq.grading.calcCgpa
import com.priyanshusharan.campusiq.grading.semesterResult
import com.priyanshusharan.campusiq.grading.summarizeScorecard
import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.DEFAULT_GRADE_SCHEME
import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.GradeEntry
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectClass
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.model.withSubjects
import com.priyanshusharan.campusiq.schedule.DayEvents
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.today.UpcomingDay
import kotlin.time.Clock
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull

/** Everything CampusIQ saves, except the AI keys. Changes make a new value, so undo is keeping the old one. */
data class AppData(
    val profile: Profile? = null,
    val subjects: List<Subject> = emptyList(),
    val timetable: List<TimetableEntry> = emptyList(),
    val events: DayEvents = emptyMap(),
    val attendance: List<AttendanceRecord> = emptyList(),
    val semesters: List<Semester> = emptyList(),
    val gradeEntries: List<GradeEntry> = emptyList(),
    val gradeScheme: GradeScheme = DEFAULT_GRADE_SCHEME,
    val settings: Settings = Settings(),
    /** Lists from versions of the app that had screens for them. Kept as they are, so that nothing a student wrote is lost. */
    val assignments: List<JsonObject> = emptyList(),
    val exams: List<JsonObject> = emptyList(),
    /** Past chats with the assistant, newest first. */
    val chats: List<JsonObject> = emptyList(),
) {
    val currentSemester: Int get() = profile?.currentSemester?.takeIf { it != 0 } ?: 1

    /** The current semester's subjects. */
    val activeSubjects: List<Subject> get() = subjectsOf(currentSemester)

    fun subjectsOf(semester: Int): List<Subject> = subjects.filter { it.semesterId == semester.toString() }

    val cgpa: Double get() = calcCgpa(semesters.mapNotNull { semesterResult(it, gradeEntries) })
}

fun AppData.attendanceSources(now: LocalDateTime) = AttendanceSources(now, timetable, attendance, events, profile?.bounds)

fun AppData.subjectAttendance(now: LocalDateTime): List<SubjectAttendance> {
    val sources = attendanceSources(now)
    return activeSubjects.map { summarizeSubject(it, settings.attendanceTarget, sources) }
}

fun AppData.overallAttendance(now: LocalDateTime): OverallAttendance = summarizeOverall(subjectAttendance(now), settings.attendanceTarget)

/** This semester's classes on a date: weekly and extra ones. Empty on holidays and outside the semester. */
fun AppData.classesOn(date: LocalDate): List<SubjectClass> =
    withSubjects(classesOnDate(timetable, date.toString(), profile?.bounds, events), activeSubjects)

private const val DAYS_AHEAD = 7

/** The next day with classes after today, within a week. */
fun AppData.upcomingDay(today: LocalDate): UpcomingDay? = (1..DAYS_AHEAD).asSequence()
    .map { today.plusDays(it) }
    .map { UpcomingDay(it, classesOn(it)) }
    .firstOrNull { it.classes.isNotEmpty() }

internal fun timestamp() = Clock.System.now().toString()

/** Marks a class. A record that already stands for it is changed, never doubled. */
fun AppData.markAttendance(subjectId: String, date: String, status: AttendanceStatus, entryId: String? = null): AppData {
    val existing = findClassRecord(subjectId, date, entryId, timetable, attendance)
        ?: return copy(attendance = attendance + AttendanceRecord(newId(), subjectId, date, status, entryId, timestamp()))
    val changed = existing.copy(timetableEntryId = entryId, status = status, markedAt = timestamp())
    return copy(attendance = attendance.map { if (it.id == existing.id) changed else it })
}

/** Removes the mark of one class on one date. It then counts as attended once it is over. */
fun AppData.clearClassMark(subjectId: String, date: String, entryId: String): AppData {
    val record = findClassRecord(subjectId, date, entryId, timetable, attendance) ?: return this
    return copy(attendance = attendance.filter { it.id != record.id })
}

/** Marks all of this semester's classes on a date, including those a holiday replaces. */
fun AppData.markWholeDay(date: String, status: AttendanceStatus): AppData {
    val active = activeSubjects.mapTo(mutableSetOf()) { it.id }
    return classesOnDate(timetable, date, profile?.bounds)
        .filter { it.subjectId in active }
        .fold(this) { data, entry -> data.markAttendance(entry.subjectId, date, status, entry.id) }
}

fun AppData.markHoliday(date: String): AppData = copy(events = events + (date to DayEvent.HOLIDAY)).markWholeDay(date, AttendanceStatus.HOLIDAY)

internal fun JsonObject.belongsTo(subjectId: String) = (this["subjectId"] as? JsonPrimitive)?.contentOrNull == subjectId

/** Removes a subject's results. Each scorecard it was on is added up again. */
fun AppData.removeResultsOf(subjectId: String): AppData = copy(
    gradeEntries = gradeEntries.filter { it.subjectId != subjectId },
    semesters = semesters.map { semester ->
        val rows = semester.sgpaSubjects?.filter { it.id != subjectId }
        if (rows == null || rows.size == semester.sgpaSubjects.size) return@map semester
        val summary = summarizeScorecard(rows, settings.passingMarks)
        semester.copy(
            sgpaSubjects = rows,
            sgpa = summary.sgpa,
            totalCredits = summary.totalCredits,
            backlogCount = summary.backlogCount,
            backlogCredits = summary.backlogCredits,
        )
    },
)

/** Removes a subject with everything that belongs to it. */
fun AppData.removeSubject(id: String): AppData = copy(
    subjects = subjects.filter { it.id != id },
    timetable = timetable.filter { it.subjectId != id },
    attendance = attendance.filter { it.subjectId != id },
    assignments = assignments.filterNot { it.belongsTo(id) },
    exams = exams.filterNot { it.belongsTo(id) },
).removeResultsOf(id)

fun AppData.updateSubject(id: String, change: (Subject) -> Subject): AppData = copy(subjects = subjects.map { if (it.id == id) change(it) else it })

fun AppData.updateSemester(id: String, change: (Semester) -> Semester): AppData = copy(semesters = semesters.map { if (it.id == id) change(it) else it })

private fun <T> restoreList(before: List<T>, after: List<T>, now: List<T>, id: (T) -> String): List<T> {
    if (before == after) return now
    if (now == after) return before
    val old = before.associateBy(id)
    val new = after.associateBy(id)
    // Whatever this change added goes, whatever it changed or removed comes back, and later changes to others stay.
    val touched = (old.keys + new.keys).filterTo(mutableSetOf()) { old[it] != new[it] }
    val kept = now.mapNotNull { if (id(it) in touched) old[id(it)] else it }
    val keptIds = kept.mapTo(mutableSetOf(), id)
    return kept + before.filter { id(it) in touched && id(it) !in keptIds }
}

private fun JsonObject.id(): String = (this["id"] as? JsonPrimitive)?.contentOrNull.orEmpty()

/** Takes one change back, from `after` to `before`, and keeps everything the student did since. */
fun AppData.undo(before: AppData, after: AppData): AppData {
    if (this == after) return before
    fun <T> restore(of: (AppData) -> T): T = if (of(before) == of(after)) of(this) else of(before)
    val events = (before.events.keys + after.events.keys).filter { before.events[it] != after.events[it] }.fold(events) { all, date ->
        before.events[date]?.let { all + (date to it) } ?: (all - date)
    }
    return AppData(
        profile = restore { it.profile },
        subjects = restoreList(before.subjects, after.subjects, subjects) { it.id },
        timetable = restoreList(before.timetable, after.timetable, timetable) { it.id },
        events = events,
        attendance = restoreList(before.attendance, after.attendance, attendance) { it.id },
        semesters = restoreList(before.semesters, after.semesters, semesters) { it.id },
        gradeEntries = restoreList(before.gradeEntries, after.gradeEntries, gradeEntries) { it.id },
        gradeScheme = restore { it.gradeScheme },
        settings = restore { it.settings },
        assignments = restoreList(before.assignments, after.assignments, assignments) { it.id() },
        exams = restoreList(before.exams, after.exams, exams) { it.id() },
        chats = restoreList(before.chats, after.chats, chats) { it.id() },
    )
}
