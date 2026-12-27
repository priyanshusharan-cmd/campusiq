package com.priyanshusharan.campusiq.data

import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.toTimeText
import kotlin.math.floor
import kotlinx.datetime.LocalDate

private class SampleSubject(
    val key: String,
    val name: String,
    val code: String,
    val credits: Double,
    val faculty: String,
    val color: String,
    val room: String,
    /** Marks out of 50 before the semester exam. */
    val internal: Double,
    /** One class in this many was missed. */
    val missesEvery: Double,
)

private val SUBJECTS = listOf(
    SampleSubject("DS", "Data Structures", "CS401", 3.0, "Dr. Anil Kumar", "#D8401F", "Room 201", 43.0, 6.3),
    SampleSubject("CN", "Computer Networks", "CS402", 3.0, "Dr. Meera Rao", "#2050E0", "Room 202", 38.0, 6.3),
    SampleSubject("EM", "Engineering Mathematics", "MA401", 4.0, "Prof. Sunita Iyer", "#8A5A00", "Room 203", 31.0, 3.5),
    SampleSubject("DB", "Database Systems", "CS403", 3.0, "Dr. Farhan Ali", "#B52A78", "Room 204", 45.0, 12.0),
    SampleSubject("LB", "Database Lab", "CS404", 1.0, "Dr. Farhan Ali", "#0A7A5E", "Lab 2", 40.0, 8.0),
)

/** Monday to Saturday: subject and starting hour. */
private val WEEK = listOf("DS9 DB11 CN14", "DS9 CN11 EM13 LB15", "DB9 EM11 DS14", "CN9 EM13 DB15", "EM9 DS10 CN13", "DB9 LB10")
private const val SEMESTER = 4
private const val DAYS_BEFORE_TODAY = 60

/** One believable semester, for looking around without setting anything up. */
fun sampleData(today: LocalDate): AppData {
    val subjects = SUBJECTS.map {
        newSubject(it.name, SEMESTER, it.code, it.credits).copy(
            id = it.key,
            faculty = it.faculty,
            color = it.color,
            type = if (it.key == "LB") SubjectType.LAB else SubjectType.THEORY,
            components = listOf(
                AssessmentComponent("internal-${it.key}", "Internal marks", maxMarks = 50.0, weight = 50.0, earnedMarks = it.internal),
                AssessmentComponent("final-${it.key}", "Semester exam", maxMarks = 50.0, weight = 50.0),
            ),
        )
    }
    val timetable = WEEK.flatMapIndexed { day, classes ->
        classes.split(' ').map { text ->
            val key = text.take(2)
            val hour = text.drop(2).toInt()
            TimetableEntry(
                id = "$key-$day", subjectId = key, dayOfWeek = day, startTime = toTimeText(hour * 60), endTime = toTimeText(hour * 60 + 60),
                room = SUBJECTS.first { it.key == key }.room, type = if (key == "LB") ClassType.LAB else ClassType.LECTURE,
            )
        }
    }
    return AppData(
        profile = Profile(
            id = "sample", name = "Alex", enrollmentNumber = "DEMO-2026", college = "CampusIQ Demo University", branch = "Computer Science", currentSemester = SEMESTER,
            semesterStartDate = today.plusDays(-DAYS_BEFORE_TODAY).toString(), semesterEndDate = today.plusDays(75).toString(), totalSemesters = 8,
        ),
        subjects = subjects,
        timetable = timetable,
        attendance = pastMarks(today, timetable),
        semesters = listOf(7.9, 8.3, 8.4).mapIndexed { i, sgpa -> Semester("semester-${i + 1}", "Semester ${i + 1}", i + 1, sgpa = sgpa, totalCredits = 20.0) } +
            Semester("semester-$SEMESTER", "Semester $SEMESTER", SEMESTER, isCurrent = true),
        settings = Settings(onboardingCompleted = true, attendanceTarget = 75.0, collegeStartTime = "09:00", collegeEndTime = "17:00"),
    )
}

/** Marks every class before today, missing them at each subject's own rate. */
private fun pastMarks(today: LocalDate, timetable: List<TimetableEntry>): List<AttendanceRecord> {
    val held = mutableMapOf<String, Int>()
    return (DAYS_BEFORE_TODAY downTo 1).flatMap { daysAgo ->
        val date = today.plusDays(-daysAgo).toString()
        classesOnDate(timetable, date).map { entry ->
            val count = (held[entry.subjectId] ?: 0) + 1
            held[entry.subjectId] = count
            val rate = SUBJECTS.first { it.key == entry.subjectId }.missesEvery
            val isMissed = floor(count / rate) > floor((count - 1) / rate)
            AttendanceRecord("$date-${entry.id}", entry.subjectId, date, if (isMissed) AttendanceStatus.ABSENT else AttendanceStatus.PRESENT, entry.id)
        }
    }
}
