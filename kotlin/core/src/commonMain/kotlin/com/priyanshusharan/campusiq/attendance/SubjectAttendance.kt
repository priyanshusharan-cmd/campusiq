package com.priyanshusharan.campusiq.attendance

import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.DayEvents
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.classesToDate
import com.priyanshusharan.campusiq.schedule.hasClassEnded
import kotlinx.datetime.LocalDateTime

/** Matches what a student marked with what the timetable scheduled. */

/** The saved data attendance is worked out from. */
data class AttendanceSources(
    val now: LocalDateTime,
    val entries: List<TimetableEntry> = emptyList(),
    val records: List<AttendanceRecord> = emptyList(),
    val events: DayEvents = emptyMap(),
    val semester: SemesterBounds? = null,
)

/** One class on one date. */
data class ClassSlot(val date: String, val entryId: String)

private data class MatchedSlot(val slot: ClassSlot, val record: AttendanceRecord?)

/**
 * Finds the record for each scheduled class, or null when it was never marked.
 *
 * Some records name no class, or one since deleted (re-importing a timetable gives every class a new
 * id). Each of those stands for one class on its date; otherwise that class would count twice, once as
 * the record and once as an unmarked class.
 */
private fun matchRecords(slots: List<ClassSlot>, records: List<AttendanceRecord>, entries: List<TimetableEntry>): List<MatchedSlot> {
    val entryIds = entries.mapTo(mutableSetOf()) { it.id }
    val (linked, unlinked) = records.partition { it.timetableEntryId in entryIds }
    val bySlot = linked.associateBy { ClassSlot(it.date, it.timetableEntryId.orEmpty()) }
    val unlinkedByDate = unlinked.groupBy { it.date }.mapValues { (_, list) -> ArrayDeque(list) }
    return slots.map { MatchedSlot(it, bySlot[it] ?: unlinkedByDate[it.date]?.removeFirstOrNull()) }
}

private fun List<AttendanceRecord>.ofSubject(subjectId: String) = filter { it.subjectId == subjectId }

/** The record that stands for one class, including one saved before the class had its current id. */
fun findClassRecord(
    subjectId: String,
    date: String,
    entryId: String?,
    entries: List<TimetableEntry>,
    records: List<AttendanceRecord>,
): AttendanceRecord? {
    val onDate = records.ofSubject(subjectId).filter { it.date == date }
    val exact = onDate.find { it.timetableEntryId == entryId }
    if (exact != null || entryId.isNullOrEmpty()) return exact
    val slots = classesOnDate(entries.filter { it.subjectId == subjectId }, date).map { ClassSlot(date, it.id) }
    return matchRecords(slots, onDate, entries).find { it.slot.entryId == entryId }?.record
}

fun AttendanceSources.recordOf(subjectId: String, date: String, entryId: String?) = findClassRecord(subjectId, date, entryId, entries, records)

/** Classes of a subject that are over, from the semester start. Holidays are left out. */
fun pastScheduledClasses(subjectId: String, sources: AttendanceSources): List<ClassSlot> = with(sources) {
    classesToDate(entries.filter { it.subjectId == subjectId }, now, semester, events)
        .filter { hasClassEnded(it.entry, it.date, now) }
        .map { ClassSlot(it.date, it.entry.id) }
}

/** Classes that are over but were never marked. They count as attended. */
fun unmarkedClasses(subjectId: String, sources: AttendanceSources): List<ClassSlot> =
    matchRecords(pastScheduledClasses(subjectId, sources), sources.records.ofSubject(subjectId), sources.entries)
        .filter { it.record == null }
        .map { it.slot }

data class SubjectAttendance(
    val subjectId: String,
    val subjectName: String,
    val present: Int,
    val absent: Int,
    val cancelled: Int = 0,
    val holiday: Int = 0,
    /** Classes in `present` that were never marked. */
    val assumed: Int = 0,
    /** The subject's own target, or the one from the settings. */
    override val target: Double,
) : Outlook {
    override val totalClasses = present + absent
    override val percentage = attendancePercentage(present, totalClasses)
    override val canMiss: Int = canMiss(present, totalClasses, target)
    override val needToAttend: Int = needToAttend(present, totalClasses, target)
    val health get() = attendanceHealth(percentage, target)
}

fun summarizeSubject(subject: Subject, defaultTarget: Double, sources: AttendanceSources): SubjectAttendance {
    val records = sources.records.ofSubject(subject.id)
    fun count(status: AttendanceStatus) = records.count { it.status == status }
    val assumed = unmarkedClasses(subject.id, sources).size
    return SubjectAttendance(
        subjectId = subject.id,
        subjectName = subject.name,
        present = count(AttendanceStatus.PRESENT) + assumed,
        absent = count(AttendanceStatus.ABSENT),
        cancelled = count(AttendanceStatus.CANCELLED),
        holiday = count(AttendanceStatus.HOLIDAY),
        assumed = assumed,
        target = subject.attendanceTarget ?: defaultTarget,
    )
}

data class OverallAttendance(
    val present: Int,
    val absent: Int,
    /** Classes in `present` that were never marked. */
    val assumed: Int = 0,
    override val target: Double,
) : Outlook {
    override val totalClasses = present + absent
    override val percentage = attendancePercentage(present, totalClasses)
    override val canMiss: Int = canMiss(present, totalClasses, target)
    override val needToAttend: Int = needToAttend(present, totalClasses, target)
}

fun summarizeOverall(subjects: List<SubjectAttendance>, target: Double) =
    OverallAttendance(subjects.sumOf { it.present }, subjects.sumOf { it.absent }, subjects.sumOf { it.assumed }, target)

/** What a past class counts as. */
enum class HistoryStatus {
    PRESENT,
    ABSENT,
    CANCELLED,
    HOLIDAY,

    /** Over, but never marked. */
    ASSUMED,
}

internal fun AttendanceStatus.toHistory() = when (this) {
    AttendanceStatus.PRESENT -> HistoryStatus.PRESENT
    AttendanceStatus.ABSENT -> HistoryStatus.ABSENT
    AttendanceStatus.CANCELLED -> HistoryStatus.CANCELLED
    AttendanceStatus.HOLIDAY -> HistoryStatus.HOLIDAY
}

data class HistoryClass(val date: String, val entryId: String, val status: HistoryStatus)

/** The last `limit` scheduled classes of a subject, oldest first. A class today appears once it is marked or over. */
fun recentHistory(subjectId: String, sources: AttendanceSources, limit: Int = Int.MAX_VALUE): List<HistoryClass> = with(sources) {
    val occurrences = classesToDate(entries.filter { it.subjectId == subjectId }, now, semester)
    val matches = matchRecords(occurrences.map { ClassSlot(it.date, it.entry.id) }, records.ofSubject(subjectId), entries)
    occurrences.zip(matches)
        .filter { (occurrence, match) -> match.record != null || hasClassEnded(occurrence.entry, occurrence.date, now) }
        .map { (occurrence, match) ->
            val unmarked = if (occurrence.date in events) HistoryStatus.HOLIDAY else HistoryStatus.ASSUMED
            HistoryClass(occurrence.date, occurrence.entry.id, match.record?.status?.toHistory() ?: unmarked)
        }
        .takeLast(limit)
}
