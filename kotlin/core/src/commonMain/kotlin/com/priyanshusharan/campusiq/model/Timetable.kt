package com.priyanshusharan.campusiq.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class ClassType {
    @SerialName("lecture") LECTURE,
    @SerialName("lab") LAB,
}

@Serializable
data class TimetableEntry(
    val id: String,
    val subjectId: String,
    /** Monday is 0. */
    val dayOfWeek: Int,
    /** "YYYY-MM-DD" for a one-off extra class. */
    val date: String? = null,
    /** First day a weekly class counts. Without one it counts from the semester start. */
    val startsOn: String? = null,
    /** Last day of a weekly class that moved to another day. It stays saved for the attendance of the weeks before. */
    val endsOn: String? = null,
    override val startTime: String,
    override val endTime: String,
    val room: String = "",
    val type: ClassType = ClassType.LECTURE,
    val color: String? = null,
) : TimeSlot

/** A day without regular classes. */
@Serializable
enum class DayEvent {
    @SerialName("holiday") HOLIDAY,
}

/** First and last day of classes, "YYYY-MM-DD". */
data class SemesterBounds(val start: String? = null, val end: String? = null)

/** A class with what the screens show about its subject. */
data class SubjectClass(val entry: TimetableEntry, val subject: Subject) : TimeSlot by entry {
    val id get() = entry.id
    val color get() = entry.color?.ifEmpty { null } ?: subject.color
}

/** Keeps the classes of the given subjects. */
fun withSubjects(entries: List<TimetableEntry>, subjects: List<Subject>): List<SubjectClass> =
    entries.mapNotNull { entry -> subjects.find { it.id == entry.subjectId }?.let { SubjectClass(entry, it) } }
