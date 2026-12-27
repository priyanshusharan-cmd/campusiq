package com.priyanshusharan.campusiq.attendance

import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.byStartTime
import com.priyanshusharan.campusiq.schedule.classesOnDate

/** A class that counts towards a subject, or was called off. */
data class PastClass(
    val key: String,
    val date: String,
    val status: HistoryStatus,
    val type: ClassType = ClassType.LECTURE,
    /** Missing when the class has since been removed from the timetable. */
    val entry: TimetableEntry? = null,
    /** Kept after the class is removed, because its mark still carries it. */
    val entryId: String? = null,
    /** Missing when nobody marked the class. */
    val recordId: String? = null,
)

private val newestFirst = Comparator<PastClass> { a, b ->
    val byDate = b.date.compareTo(a.date)
    if (byDate != 0 || a.entry == null || b.entry == null) byDate else byStartTime.compare(b.entry, a.entry)
}

private fun toPastClass(date: String, status: HistoryStatus, entry: TimetableEntry?, record: AttendanceRecord?) = PastClass(
    key = record?.id ?: "$date-${entry?.id}",
    date = date,
    status = status,
    type = entry?.type ?: ClassType.LECTURE,
    entry = entry,
    entryId = entry?.id ?: record?.timetableEntryId,
    recordId = record?.id,
)

/**
 * Every class behind a subject's percentage, newest first: marked ones, unmarked ones that count as
 * attended, and marks whose class is no longer in the timetable.
 */
fun pastClasses(subjectId: String, sources: AttendanceSources): List<PastClass> {
    val entries = sources.entries.associateBy { it.id }
    val scheduled = recentHistory(subjectId, sources).map { (date, entryId, status) ->
        toPastClass(date, status, entries[entryId], sources.recordOf(subjectId, date, entryId))
    }
    val shown = scheduled.mapNotNullTo(mutableSetOf()) { it.recordId }
    val others = sources.records
        .filter { it.subjectId == subjectId && it.id !in shown }
        .map { toPastClass(it.date, it.status.toHistory(), entries[it.timetableEntryId], it) }
    return (scheduled + others).sortedWith(newestFirst)
}

enum class HistoryFilter {
    ALL,

    /** Includes the unmarked classes that count as attended. */
    PRESENT,
    ABSENT,

    /** Only the unmarked ones. */
    ASSUMED,
    CANCELLED,
    HOLIDAY,
}

fun PastClass.matches(filter: HistoryFilter): Boolean = when (filter) {
    HistoryFilter.ALL -> true
    HistoryFilter.PRESENT -> status == HistoryStatus.PRESENT || status == HistoryStatus.ASSUMED
    HistoryFilter.ABSENT -> status == HistoryStatus.ABSENT
    HistoryFilter.ASSUMED -> status == HistoryStatus.ASSUMED
    HistoryFilter.CANCELLED -> status == HistoryStatus.CANCELLED
    HistoryFilter.HOLIDAY -> status == HistoryStatus.HOLIDAY
}

/** What a calendar shows for a day. */
enum class DayMark { PRESENT, ABSENT, CANCELLED, HOLIDAY, ASSUMED, MIXED }

/** When a day has several classes, the status a student most needs to see wins. */
private fun dayMark(statuses: Set<HistoryStatus>): DayMark {
    val attended = HistoryStatus.PRESENT in statuses || HistoryStatus.ASSUMED in statuses
    return when {
        HistoryStatus.ABSENT in statuses -> if (attended) DayMark.MIXED else DayMark.ABSENT
        HistoryStatus.CANCELLED in statuses -> DayMark.CANCELLED
        HistoryStatus.HOLIDAY in statuses -> DayMark.HOLIDAY
        HistoryStatus.PRESENT in statuses -> DayMark.PRESENT
        else -> DayMark.ASSUMED
    }
}

/** One mark per date for a calendar. */
fun dayMarks(classes: List<PastClass>): Map<String, DayMark> =
    classes.groupBy({ it.date }, { it.status }).mapValues { (_, statuses) -> dayMark(statuses.toSet()) }

/** Whether a mark belongs to a theory class or a lab, including marks saved before the class had its current id. */
private fun recordType(record: AttendanceRecord, sources: AttendanceSources): ClassType {
    sources.entries.find { it.id == record.timetableEntryId }?.let { return it.type }
    return classesOnDate(sources.entries.filter { it.subjectId == record.subjectId }, record.date)
        .find { sources.recordOf(record.subjectId, record.date, it.id)?.id == record.id }
        ?.type ?: ClassType.LECTURE
}

data class TheoryAndLab(val theory: SubjectAttendance, val lab: SubjectAttendance)

/** Theory and lab attendance on their own, because colleges check them separately. Null unless a subject has both. */
fun splitTheoryAndLab(subject: Subject, target: Double, sources: AttendanceSources): TheoryAndLab? {
    val entries = sources.entries.filter { it.subjectId == subject.id }
    if (entries.distinctBy { it.type }.size < 2) return null
    val records = sources.records.filter { it.subjectId == subject.id }
    fun summarize(type: ClassType) = summarizeSubject(
        subject,
        target,
        sources.copy(entries = entries.filter { it.type == type }, records = records.filter { recordType(it, sources) == type }),
    )
    return TheoryAndLab(summarize(ClassType.LECTURE), summarize(ClassType.LAB))
}
