package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.attendance.AttendanceSources
import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.ComponentType
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.parseDate
import kotlinx.datetime.LocalDateTime

/** 21 December 2026 is a Monday. */
const val MONDAY = "2026-12-21"
val DECEMBER = SemesterBounds("2026-12-01", "2026-12-31")
val maths = Subject(id = "maths", name = "Mathematics", shortName = "M", color = "#000000", credits = 4.0, semesterId = "3")

fun at(date: String, time: String) = LocalDateTime.parse("${date}T$time")

fun weekly(id: String, day: Int, start: String = "09:00", end: String = "10:00", type: ClassType = ClassType.LECTURE, subjectId: String = "maths") =
    TimetableEntry(id = id, subjectId = subjectId, dayOfWeek = day, startTime = start, endTime = end, type = type)

fun extra(id: String, date: String, start: String = "09:00", end: String = "10:00") =
    weekly(id, parseDate(date)!!.dayIndex, start, end).copy(date = date)

fun mark(date: String, status: AttendanceStatus, entryId: String?, id: String = "$date-$status-$entryId") =
    AttendanceRecord(id = id, subjectId = "maths", date = date, status = status, timetableEntryId = entryId)

fun sources(
    now: LocalDateTime,
    entries: List<TimetableEntry> = emptyList(),
    records: List<AttendanceRecord> = emptyList(),
    semester: SemesterBounds? = DECEMBER,
) = AttendanceSources(now, entries, records, semester = semester)

fun counted(present: Int, absent: Int, target: Double = 75.0, name: String = "Mathematics") =
    SubjectAttendance("maths", name, present, absent, target = target)

fun single(id: String, weight: Double, earned: Double? = null, maxMarks: Double = weight) =
    AssessmentComponent(id, id, ComponentType.STANDALONE, maxMarks, weight, earned)

fun bestOf(count: Int, marks: List<Double?>, weight: Double = 40.0) = AssessmentComponent(
    "cie", "CIE", ComponentType.GROUPED, weight, weight, selectionRule = "best_$count", children = marks.mapIndexed { i, mark -> single("cie-$i", 20.0, mark) },
)

fun course(id: String, components: List<AssessmentComponent>, credits: Double = 4.0) = Subject(id = id, name = id, credits = credits, components = components)
