package com.priyanshusharan.campusiq.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class AttendanceStatus {
    @SerialName("present") PRESENT,
    @SerialName("absent") ABSENT,
    @SerialName("cancelled") CANCELLED,
    @SerialName("holiday") HOLIDAY,
}

@Serializable
data class AttendanceRecord(
    val id: String,
    val subjectId: String,
    /** "YYYY-MM-DD" */
    val date: String,
    val status: AttendanceStatus,
    /** Missing, or no longer in the timetable, for marks from before a timetable was imported again. */
    val timetableEntryId: String? = null,
    val markedAt: String? = null,
    val note: String? = null,
)

/** What each mark is called, everywhere in the app. */
val AttendanceStatus.label: String
    get() = when (this) {
        AttendanceStatus.PRESENT -> "Attended"
        AttendanceStatus.ABSENT -> "Missed"
        AttendanceStatus.CANCELLED -> "Cancelled"
        AttendanceStatus.HOLIDAY -> "Holiday"
    }

/** What a mark is called: a class still to come is a plan, not a fact. */
fun markLabel(status: AttendanceStatus, isPlan: Boolean): String = when {
    isPlan && status == AttendanceStatus.PRESENT -> "Going"
    isPlan && status == AttendanceStatus.ABSENT -> "Skipping"
    else -> status.label
}
