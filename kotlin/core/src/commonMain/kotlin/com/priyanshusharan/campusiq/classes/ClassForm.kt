package com.priyanshusharan.campusiq.classes

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.updateSubject
import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.model.Hours
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.schedule.DayEvents
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.formatDateShort
import com.priyanshusharan.campusiq.schedule.formatTimeRange
import com.priyanshusharan.campusiq.schedule.hasClassEnded
import com.priyanshusharan.campusiq.schedule.isRealDate
import com.priyanshusharan.campusiq.schedule.isWeekly
import com.priyanshusharan.campusiq.schedule.isWithinHours
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toTimeText
import kotlinx.datetime.LocalDateTime

enum class Repeat { WEEKLY, ONCE }

/** From when a weekly class counts towards attendance. */
enum class CountsFrom { SEMESTER_START, TODAY }

/** What the class form holds. Empty text means "not filled in yet". */
data class ClassDraft(
    val repeat: Repeat = Repeat.WEEKLY,
    val subjectId: String = "",
    /** For weekly classes. */
    val day: Int? = null,
    /** For extra classes. */
    val date: String = "",
    /** For weekly classes in a semester that has begun. */
    val countsFrom: CountsFrom = CountsFrom.SEMESTER_START,
    val startTime: String = "",
    val endTime: String = "",
    val type: ClassType = ClassType.LECTURE,
    val room: String = "",
    /** Belongs to the subject, so it is saved there. */
    val faculty: String = "",
    /** Empty uses the subject's colour, and follows it when it changes. */
    val color: String = "",
) {
    internal val hours get() = Hours(startTime, endTime)
}

enum class ClassField { SUBJECT, DAY, DATE, START, END, OVERLAP }

typealias ClassErrors = Map<ClassField, String>

class ClassFormContext(
    /** This semester's classes. */
    val entries: List<TimetableEntry>,
    val records: List<AttendanceRecord> = emptyList(),
    val events: DayEvents = emptyMap(),
    val semester: SemesterBounds? = null,
    val collegeHours: TimeSlot,
    val today: String,
    /** The class being edited. */
    val editing: TimetableEntry? = null,
    val subjectName: (String) -> String,
) {
    fun conflictWith(timing: ClassTiming) = findConflict(timing, entries, records, collegeHours, today, editing?.id)
}

fun AppData.classFormContext(today: String, editing: TimetableEntry?): ClassFormContext {
    val names = activeSubjects.associate { it.id to it.name }
    return ClassFormContext(
        entries = timetable.filter { it.subjectId in names },
        records = attendance,
        events = events,
        semester = profile?.bounds,
        collegeHours = settings.collegeHours,
        today = today,
        editing = editing,
        subjectName = { names[it] ?: "another class" },
    )
}

private fun dateError(date: String, context: ClassFormContext): String? {
    if (!isRealDate(date)) return "Choose the date of the class."
    val first = context.semester?.start.orEmpty()
    val last = context.semester?.end.orEmpty()
    return when {
        first.isNotEmpty() && date < first -> "Your semester starts on ${formatDateShort(first)}."
        last.isNotEmpty() && date > last -> "Your semester ends on ${formatDateShort(last)}."
        date in context.events -> "${formatDateShort(date)} is marked as a holiday. Clear it in Timetable, under Month, to add classes."
        else -> null
    }
}

private fun timeErrors(draft: ClassDraft, collegeHours: TimeSlot): ClassErrors = buildMap {
    val (start, end) = draft.hours
    if (start.isEmpty()) put(ClassField.START, "Choose when it starts.")
    if (end.isEmpty()) put(ClassField.END, "Choose when it ends.")
    if (start.isEmpty() || end.isEmpty()) return@buildMap

    val outside = "Your college day is ${formatTimeRange(collegeHours)}."
    if (!isWithinHours(Hours(start, start), collegeHours)) put(ClassField.START, outside)

    // Only a college day that runs past midnight can hold a class that ends "before" it starts.
    val canCrossMidnight = timeToMinutes(collegeHours.endTime) < timeToMinutes(collegeHours.startTime)
    val length = timeToMinutes(end) - timeToMinutes(start)
    if (start == end || (length < 0 && !canCrossMidnight)) put(ClassField.END, "It has to end after it starts.")
    else if (ClassField.START !in this && !isWithinHours(draft.hours, collegeHours)) put(ClassField.END, outside)
}

private val ClassDraft.timing: ClassTiming?
    get() = when {
        repeat == Repeat.ONCE -> ClassTiming(null, date, startTime, endTime)
        day == null -> null
        else -> ClassTiming(day, null, startTime, endTime)
    }

private fun describeConflict(entry: TimetableEntry, repeat: Repeat, subjectName: (String) -> String): String {
    val name = subjectName(entry.subjectId)
    val time = formatTimeRange(entry)
    if (!entry.isWeekly) return "Overlaps with an extra $name class on ${formatDateShort(entry.date.orEmpty())}, $time."
    return "Overlaps with $name, $time." + if (repeat == Repeat.ONCE) " Pick another time, or cancel that class for the day." else ""
}

/** An imported timetable may break a rule already. Changing only the room must still be possible. */
private fun ClassDraft.keepsItsTime(editing: TimetableEntry?): Boolean {
    if (editing == null || startTime.isEmpty() || endTime.isEmpty()) return false
    if (timeToMinutes(editing.startTime) != timeToMinutes(startTime) || timeToMinutes(editing.endTime) != timeToMinutes(endTime)) return false
    return if (repeat == Repeat.ONCE) editing.date == date else editing.dayOfWeek == day
}

/** The weekly class that stands in the way of an extra class, which can be called off on that day. */
fun findWeeklyClash(draft: ClassDraft, context: ClassFormContext): TimetableEntry? {
    if (draft.repeat != Repeat.ONCE || draft.startTime.isEmpty() || draft.endTime.isEmpty()) return null
    return draft.timing?.let(context::conflictWith)?.takeIf { it.isWeekly }
}

/** What is wrong with the form, by field. Empty when it can be saved. */
fun validateClass(draft: ClassDraft, context: ClassFormContext): ClassErrors = buildMap {
    if (draft.subjectId.isEmpty()) put(ClassField.SUBJECT, "Choose a subject.")
    if (draft.keepsItsTime(context.editing)) return@buildMap

    if (draft.repeat == Repeat.ONCE) dateError(draft.date, context)?.let { put(ClassField.DATE, it) }
    if (draft.repeat == Repeat.WEEKLY && draft.day == null) put(ClassField.DAY, "Choose a day.")
    putAll(timeErrors(draft, context.collegeHours))

    val timing = draft.timing ?: return@buildMap
    if (ClassField.DATE in this || ClassField.START in this || ClassField.END in this) return@buildMap
    context.conflictWith(timing)?.let { put(ClassField.OVERLAP, describeConflict(it, draft.repeat, context.subjectName)) }
}

fun isOutsideCollegeHours(draft: ClassDraft, collegeHours: TimeSlot): Boolean =
    draft.startTime.isNotEmpty() && draft.endTime.isNotEmpty() && !isWithinHours(draft.hours, collegeHours)

/** The saved form of a valid draft. A class keeps its own colour only when it differs from the subject's. */
fun toEntry(draft: ClassDraft, subjectColor: String, id: String = newId()): TimetableEntry {
    val timing = checkNotNull(draft.timing) { "A weekly class needs a day. Validate the draft before saving it." }
    return TimetableEntry(
        id = id,
        subjectId = draft.subjectId,
        dayOfWeek = timing.day ?: checkNotNull(parseDate(draft.date)).dayIndex,
        date = timing.date,
        startTime = draft.startTime,
        endTime = draft.endTime,
        room = draft.room.trim(),
        type = draft.type,
        color = draft.color.takeIf { it.isNotEmpty() && it != subjectColor },
    )
}

private data class Details(val room: String, val type: ClassType)

private fun latestDetails(subjectId: String, entries: List<TimetableEntry>): Details =
    entries.lastOrNull { it.subjectId == subjectId }.let { Details(it?.room.orEmpty(), it?.type ?: ClassType.LECTURE) }

/** Room and type from the subject's latest class, so they are not asked for again. Keeps what the student entered. */
fun suggestDetails(draft: ClassDraft, subjectId: String, entries: List<TimetableEntry>): ClassDraft {
    val before = latestDetails(draft.subjectId, entries)
    val next = latestDetails(subjectId, entries)
    val type = if (draft.type == before.type) next.type else draft.type
    // A lecture hall is no help for a lab, and the other way round.
    val suggestedRoom = if (type == next.type) next.room else ""
    return draft.copy(type = type, room = if (draft.room == before.room) suggestedRoom else draft.room)
}

/** The confirmation after adding a class. */
fun describeAdded(entry: TimetableEntry): String =
    if (entry.isWeekly) "Class added to every ${dayNameOf(entry.dayOfWeek)}" else "Extra class added on ${formatDateShort(entry.date.orEmpty())}"

/** Weeks that are over only matter for a class that is new on its weekday, in a semester that has begun. */
fun changesPastWeeks(day: Int?, editing: TimetableEntry?, semester: SemesterBounds?, today: String): Boolean {
    val start = semester?.start.orEmpty()
    if (start.isEmpty() || start >= today || editing?.isWeekly == false) return false
    return editing == null || editing.dayOfWeek != day
}

/**
 * The entries that take the place of the edited one, or the new entry.
 * A class that moves to another day from today on is split, so the weeks before keep their day and their marks.
 */
fun planClassChange(data: TimetableEntry, countsFrom: CountsFrom, editing: TimetableEntry?, now: LocalDateTime): List<TimetableEntry> {
    val today = now.date.toString()
    val startsOn = today.takeIf { countsFrom == CountsFrom.TODAY && data.isWeekly }
    if (editing == null) return listOf(data.copy(startsOn = startsOn))

    val changed = data.copy(id = editing.id, startsOn = editing.startsOn, endsOn = editing.endsOn)
    if (startsOn == null || !editing.isWeekly || editing.dayOfWeek == data.dayOfWeek) return listOf(changed)
    val tookPlaceToday = now.date.dayIndex == editing.dayOfWeek && hasClassEnded(editing, today, now)
    val lastDay = if (tookPlaceToday) today else now.date.plusDays(-1).toString()
    val hasPast = editing.startsOn == null || editing.startsOn <= lastDay
    if (!hasPast) return listOf(changed.copy(startsOn = startsOn))
    return listOf(editing.copy(endsOn = lastDay), data.copy(startsOn = startsOn))
}

/** Saves a valid draft and its teacher. */
fun AppData.saveClass(draft: ClassDraft, subject: Subject, editing: TimetableEntry?, now: LocalDateTime): AppData {
    val next = planClassChange(toEntry(draft, subject.color), draft.countsFrom, editing, now)
    return copy(timetable = timetable.filter { it.id != editing?.id } + next).updateSubject(subject.id) { it.copy(faculty = draft.faculty.trim()) }
}

/** What is known about a new class before the form opens. */
data class NewClass(
    val repeat: Repeat = Repeat.WEEKLY,
    val subjectId: String? = null,
    val day: Int? = null,
    val date: String? = null,
    val startTime: String = "",
    val endTime: String = "",
    val isLab: Boolean = false,
)

/** A new class with everything the saved classes already say. An extra class starts on today's date. */
fun AppData.newClassDraft(asked: NewClass, today: String): ClassDraft {
    val subjects = activeSubjects
    val ids = subjects.mapTo(mutableSetOf()) { it.id }
    // A student who already marks attendance adds a class because the timetable changed, not to describe the past.
    val hasMarks = attendance.any { it.subjectId in ids } || timetable.any { it.startsOn != null }
    val subject = subjects.singleOrNull() ?: subjects.find { it.id == asked.subjectId }
    val blank = ClassDraft(
        repeat = asked.repeat,
        day = asked.day,
        date = asked.date?.takeIf(::isRealDate) ?: today,
        countsFrom = if (hasMarks) CountsFrom.TODAY else CountsFrom.SEMESTER_START,
        startTime = asked.startTime,
        endTime = asked.endTime,
        type = if (asked.isLab) ClassType.LAB else ClassType.LECTURE,
    )
    return if (subject == null) blank else suggestDetails(blank, subject.id, timetable).copy(subjectId = subject.id, faculty = subject.faculty)
}

/** The form for a saved class. */
fun toClassDraft(entry: TimetableEntry, subject: Subject?) = ClassDraft(
    repeat = if (entry.isWeekly) Repeat.WEEKLY else Repeat.ONCE,
    subjectId = entry.subjectId,
    day = entry.dayOfWeek,
    date = entry.date.orEmpty(),
    countsFrom = CountsFrom.TODAY,
    startTime = toTimeText(timeToMinutes(entry.startTime)),
    endTime = toTimeText(timeToMinutes(entry.endTime)),
    type = entry.type,
    room = entry.room,
    faculty = subject?.faculty.orEmpty(),
    color = entry.color.orEmpty(),
)
