package com.priyanshusharan.campusiq.classes

import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.byStartTime
import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.formatDateShort
import com.priyanshusharan.campusiq.schedule.formatTimeRange
import com.priyanshusharan.campusiq.schedule.isOngoing
import com.priyanshusharan.campusiq.schedule.isWeekly
import com.priyanshusharan.campusiq.text.capitalise
import com.priyanshusharan.campusiq.text.countOf

data class SubjectClasses(val subject: Subject, val classes: List<TimetableEntry>)

/** Weekly classes from Monday on, then one-off classes by date. */
private val byDay = compareBy<TimetableEntry>({ !it.isWeekly }, { it.date.orEmpty() }, { if (it.isWeekly) it.dayOfWeek else 0 }).then(byStartTime)

/** Every subject from A to Z with its classes, including subjects that have none yet. */
fun groupClassesBySubject(subjects: List<Subject>, entries: List<TimetableEntry>): List<SubjectClasses> =
    subjects.sortedBy { it.name.lowercase() }.map { subject -> SubjectClasses(subject, entries.filter { it.subjectId == subject.id && it.isOngoing }.sortedWith(byDay)) }

fun countClasses(count: Int): String = countOf(count, "class", "classes")

/** "Every Monday", or "Extra class, Thu 24 Dec". */
fun describeClassDay(entry: TimetableEntry): String =
    if (entry.isWeekly) "Every ${dayNameOf(entry.dayOfWeek)}" else "Extra class, ${formatDateShort(entry.date.orEmpty())}"

val ClassType.word: String get() = if (this == ClassType.LAB) "lab" else "lecture"

/** "9:00 – 10:00 AM, lecture, Room 201". */
fun describeClass(entry: TimetableEntry): String = listOf(formatTimeRange(entry), entry.type.word, entry.room).filter { it.isNotEmpty() }.joinToString(", ")

/** "CS401, Prof. Rao, 6 classes". */
fun describeSubjectClasses(item: SubjectClasses): String = capitalise(
    listOf(item.subject.code, item.subject.faculty, if (item.classes.isEmpty()) "No Classes Yet" else countClasses(item.classes.size)).filter { it.isNotEmpty() }.joinToString(", "),
)
