package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.attendance.findClassRecord
import com.priyanshusharan.campusiq.attendance.summarizeSubject
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.attendanceSources
import com.priyanshusharan.campusiq.grading.SubjectNeeds
import com.priyanshusharan.campusiq.grading.finalSgpa
import com.priyanshusharan.campusiq.grading.listSemesters
import com.priyanshusharan.campusiq.grading.projectSgpa
import com.priyanshusharan.campusiq.grading.subjectNeeds
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.MinuteRange
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.toMinuteRange
import com.priyanshusharan.campusiq.timetable.shortLabels
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

class CollegeSubject(
    val subject: Subject,
    /** "CN", as in the week view. */
    val label: String,
    val attendance: SubjectAttendance,
    val needs: SubjectNeeds,
)

class CollegeClass(val entry: TimetableEntry, val course: CollegeSubject)

/** Everything the offline help answers from, with the same numbers the screens show. */
class College(val data: AppData, val now: LocalDateTime) {
    val today: LocalDate = now.date
    val hours: TimeSlot = data.settings.collegeHours
    val semester = data.profile?.bounds
    val semesterNumber = data.currentSemester

    /** This semester's subjects. */
    val courses: List<CollegeSubject> = data.activeSubjects.let { subjects ->
        val labels = shortLabels(subjects)
        val sources = data.attendanceSources(now)
        subjects.map { subject ->
            CollegeSubject(
                subject, labels[subject.id].orEmpty().ifEmpty { subject.name }, summarizeSubject(subject, data.settings.attendanceTarget, sources),
                subjectNeeds(subject, data.gradeScheme, data.settings),
            )
        }
    }
    private val byId = courses.associateBy { it.subject.id }

    /** Results of the other semesters. */
    val earlierResults = listSemesters(data.semesters, data.gradeEntries, semesterNumber).filter { !it.isCurrent }.mapNotNull { it.result }
    val projection = projectSgpa(data.activeSubjects, data.gradeScheme, data.settings, finalSgpa(data.semesters.find { it.number == semesterNumber }, data.activeSubjects))

    fun isHoliday(date: LocalDate) = date.toString() in data.events

    fun classesOn(date: LocalDate): List<CollegeClass> =
        classesOnDate(data.timetable, date.toString(), semester, data.events).mapNotNull { entry -> byId[entry.subjectId]?.let { CollegeClass(entry, it) } }

    fun statusOf(date: LocalDate, entry: TimetableEntry): AttendanceStatus? = findClassRecord(entry.subjectId, date.toString(), entry.id, data.timetable, data.attendance)?.status

    fun rangeOf(slot: TimeSlot): MinuteRange = toMinuteRange(slot, hours)
}
