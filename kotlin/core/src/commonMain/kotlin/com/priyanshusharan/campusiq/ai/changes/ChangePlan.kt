package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.classes.CountsFrom
import com.priyanshusharan.campusiq.classes.planClassChange
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.belongsTo
import com.priyanshusharan.campusiq.data.timestamp
import com.priyanshusharan.campusiq.data.updateSemester
import com.priyanshusharan.campusiq.data.updateSubject
import com.priyanshusharan.campusiq.grading.gradeBoundary
import com.priyanshusharan.campusiq.grading.summarizeScorecard
import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.Hours
import com.priyanshusharan.campusiq.model.ScorecardRow
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.profile.SemesterDates
import com.priyanshusharan.campusiq.profile.findSemesterDates
import com.priyanshusharan.campusiq.profile.startSemester
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.isRealDate
import com.priyanshusharan.campusiq.schedule.isWithinHours
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.toMinuteRange
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.joinWithAnd
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.roundToHundredths
import com.priyanshusharan.campusiq.text.wholeTextNumber
import kotlin.math.abs
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.daysUntil

/** Everything after the changes, and what changed in words. */
class ChangePlan(val data: AppData, val summary: List<String>)

private const val DEFAULT_COLOR = "#3B82F6"
private val ICON_NAME = Regex("^[a-z][a-z0-9-]*$")
private const val MOST_AFFECTED = 2000
private const val MOST_DAYS = 366

private fun dayOf(date: String): Int? = parseDate(date)?.dayIndex

/** The weekday of a class, also of an extra one. Null when its date is unreadable. */
private fun dayOf(day: Int, date: String?): Int? = if (date.isNullOrEmpty()) day else dayOf(date)

private fun sharesDay(day: Int, date: String?, other: TimetableEntry): Boolean {
    if (!date.isNullOrEmpty() && !other.date.isNullOrEmpty()) return date == other.date
    val own = dayOf(day, date)
    return own != null && own == dayOf(other.dayOfWeek, other.date)
}

/** An end before the start is only right for a college that is open past midnight. */
private fun isValidSlot(slot: TimeSlot, hours: TimeSlot) =
    isValidTime(slot.startTime) && isValidTime(slot.endTime) && slot.startTime != slot.endTime && (slot.endTime > slot.startTime || hours.endTime < hours.startTime)

private fun overlap(a: TimeSlot, b: TimeSlot, hours: TimeSlot) = toMinuteRange(a, hours).overlaps(toMinuteRange(b, hours))

private fun TimetableEntry.isOn(date: String, day: Int) = if (this.date.isNullOrEmpty()) dayOfWeek == day else this.date == date

private fun AttendanceRecord.standsFor(entry: TimetableEntry, date: String) =
    subjectId == entry.subjectId && this.date == date && (timetableEntryId == entry.id || timetableEntryId.isNullOrEmpty())

/** Works out the result step by step. The first problem stops everything, so nothing is saved by halves. */
private class Planner(val before: AppData, val semester: Int, val now: LocalDateTime, val replaceWeekly: Boolean, val replaceDated: Boolean) {
    var data = before
    val summary = mutableListOf<String>()
    private val semesterId = semester.toString()
    private val hours = before.settings.collegeHours
    private var activeIds = emptySet<String>()

    private fun find(name: String): Subject? {
        val matches = data.subjects.filter { it.semesterId == semesterId && (it.id == name || it.names.matches(name)) }
        need(matches.size <= 1) { "More than one subject matches “$name”. Rename it in Subjects first." }
        return matches.firstOrNull()
    }

    private fun subjectNamed(name: String): Subject = find(name) ?: throw ActionProblem("Add or select the subject “$name” in the subject list for semester $semester.")

    private fun nameOf(subjectId: String) = data.subjects.find { it.id == subjectId }?.name

    fun run(draft: ActionDraft) {
        // Adding to a timetable that is already in use must not add attended classes to the past.
        val inSemester = before.subjectsOf(semester).mapTo(mutableSetOf()) { it.id }
        val startsOn = if (!replaceWeekly && before.attendance.any { it.subjectId in inSemester }) now.date.toString() else null
        val (newSubjects, updatedSubjects) = addSubjects(draft.subjects)
        activeIds = data.subjectsOf(semester).mapTo(mutableSetOf()) { it.id }

        val replaced = if (replaceWeekly && draft.classes.isNotEmpty()) removeOldClasses() else emptySet()
        changeSavedItems(draft.changes.filter { it.target != ChangeTarget.CLASS || it.id !in replaced })
        val newClasses = draft.classes.count { addClass(it, startsOn) }
        if (draft.reportedSgpa != null && draft.results.isEmpty()) saveTotal(draft.reportedSgpa, draft.reportedCredits)
        if (draft.results.isNotEmpty()) saveResults(draft)
        draft.changes.filter { it.target == ChangeTarget.CALENDAR && !it.isDelete }.forEach { markHoliday(it.id) }
        markRanges(draft.attendanceRanges)
        draft.attendance.forEach(::markClass)

        if (updatedSubjects > 0) summary += "${countOf(updatedSubjects, "subject")} updated"
        if (newSubjects > 0) summary += "${countOf(newSubjects, "new subject")} in semester $semester"
        if (newClasses > 0) summary += "${countOf(newClasses, "new class", "new classes")} in semester $semester"
        if (draft.classes.size > newClasses) summary += "${countOf(draft.classes.size - newClasses, "class was", "classes were")} already there"
        if (draft.attendance.isNotEmpty()) summary += countOf(draft.attendance.size, "attendance mark")
        if (summary.isEmpty()) summary += "Everything was already there"
    }

    /** Returns how many subjects are new, and how many changed. */
    private fun addSubjects(rows: List<ActionSubject>): Pair<Int, Int> {
        var added = 0
        var updated = 0
        for (row in rows) {
            need(row.name.isNotEmpty() && row.name.length <= 400) { "Enter a name for every subject." }
            need(row.color.isEmpty() || isHexColor(row.color)) { "Subject color must use a six-digit hex color." }
            need(row.icon.isEmpty() || ICON_NAME.matches(row.icon)) { "Choose a valid subject icon." }
            val existing = if (row.id.isNotEmpty()) data.subjects.find { it.id == row.id && it.semesterId == semesterId } else find(row.code.ifEmpty { row.name }) ?: find(row.name)
            need(row.id.isEmpty() || existing != null) { "No saved subject matches “${row.name.ifEmpty { row.id }}” in semester $semester. Regenerate these changes." }
            if (existing != null) {
                if (updateSubject(existing, row)) updated++
                continue
            }
            need(row.credits == null || row.credits in 0.0..30.0) { "Credits must be between 0 and 30." }
            need(row.type.isNotEmpty()) { "Choose Theory Only or Theory + Practical for “${row.name}” before saving." }
            data = data.copy(
                subjects = data.subjects + Subject(
                    id = newId(), name = row.name, code = row.code, shortName = row.shortName.ifEmpty { row.code }.ifEmpty { row.name.take(3).uppercase() }, credits = row.credits ?: 0.0, semesterId = semesterId,
                    faculty = row.faculty, description = row.description, room = row.room, color = row.color.ifEmpty { DEFAULT_COLOR }, icon = row.icon.ifEmpty { null },
                    type = SubjectType.valueOf(row.type.uppercase()), createdAt = timestamp(),
                ),
            )
            added++
        }
        return added to updated
    }

    private fun updateSubject(existing: Subject, row: ActionSubject): Boolean {
        val hasShortName = keyOf(existing.name).startsWith("${keyOf(row.name)} ")
        val hasShortCode = row.code.isNotEmpty() && existing.code.startsWith(row.code) && row.code.length < existing.code.length
        if (hasShortName || hasShortCode) summary += "${existing.name} keeps its full name and code"
        val next = existing.copy(
            name = if (hasShortName) existing.name else row.name,
            code = if (hasShortCode) existing.code else row.code.ifEmpty { existing.code },
            faculty = row.faculty.ifEmpty { existing.faculty },
            credits = row.credits ?: existing.credits,
            description = row.description.ifEmpty { existing.description },
            room = row.room.ifEmpty { existing.room },
            shortName = row.shortName.ifEmpty { existing.shortName },
            type = if (row.type.isEmpty()) existing.type else SubjectType.valueOf(row.type.uppercase()),
            color = row.color.ifEmpty { existing.color },
            icon = row.icon.ifEmpty { existing.icon },
        )
        if (next == existing) return false
        data = data.updateSubject(existing.id) { next }
        return true
    }

    private fun removeOldClasses(): Set<String> {
        val old = data.timetable.filter { it.subjectId in activeIds && (replaceDated || it.date.isNullOrEmpty()) }.mapTo(mutableSetOf()) { it.id }
        data = data.copy(timetable = data.timetable.filter { it.id !in old })
        summary += "${if (replaceDated) countOf(old.size, "old class", "old classes") else countOf(old.size, "old weekly class", "old weekly classes")} replaced in semester $semester"
        return old
    }

    /** Returns whether the class is new. One that is already there only gets the details it was missing. */
    private fun addClass(row: ActionClass, startsOn: String?): Boolean {
        need(row.mappedFrom.isEmpty() || row.mappingConfirmed) { "Confirm mapping “${row.mappedFrom}” to “${row.subject}” in the class review before saving." }
        need(!isTimetableHeading(row.subject)) { "“${row.subject}” is a timetable heading, not a course. Recheck this source cell before saving." }
        val subject = subjectNamed(row.subject)
        need(row.color.isEmpty() || isHexColor(row.color)) { "Class color must use a six-digit hex color." }
        need(row.date.isEmpty() || isRealDate(row.date)) { "Extra classes need a valid YYYY-MM-DD date." }
        val day = (if (row.date.isEmpty()) row.day else dayOf(row.date))?.takeIf { it in 0..6 } ?: throw ActionProblem("Choose Monday–Sunday for each class.")
        val slot = Hours(row.start, row.end)
        need(isValidSlot(slot, hours)) { "Class times must use HH:MM (24-hour), with the end after the start." }
        val existing = data.timetable.find {
            it.endsOn.isNullOrEmpty() && it.date.orEmpty() == row.date && it.subjectId == subject.id && it.dayOfWeek == day && it.startTime == row.start && it.endTime == row.end
        }
        if (existing != null) {
            val updated = existing.copy(room = row.room.ifEmpty { existing.room }, color = row.color.ifEmpty { existing.color }, type = if (row.type.isEmpty()) existing.type else ClassType.valueOf(row.type.uppercase()))
            if (updated != existing) {
                replaceClass(updated)
                summary += "${subject.name} at ${showTime(row.start)}: new room, type or colour"
            }
            return false
        }
        val clash = data.timetable.find { it.endsOn.isNullOrEmpty() && it.subjectId in activeIds && sharesDay(day, row.date, it) && overlap(it, slot, hours) }
        need(clash == null) {
            val advice = if (replaceWeekly) "Old weekly classes are already excluded; correct the conflicting new or dated class in review." else "Correct the class or enable Replace weekly timetable to remove old weekly slots."
            val date = if (clash?.date.isNullOrEmpty()) "" else " on ${clash.date} (saved dated class)"
            "${subject.name} ${row.start}–${row.end} overlaps ${nameOf(clash?.subjectId.orEmpty()) ?: "another class"} ${clash?.startTime}–${clash?.endTime}$date. $advice"
        }
        val entry = TimetableEntry(
            id = newId(), subjectId = subject.id, dayOfWeek = day, date = row.date.ifEmpty { null }, startsOn = if (row.date.isEmpty()) startsOn else null, startTime = row.start, endTime = row.end,
            room = row.room, type = if (row.type.isEmpty()) ClassType.LECTURE else ClassType.valueOf(row.type.uppercase()), color = row.color.ifEmpty { null },
        )
        data = data.copy(timetable = data.timetable + entry)
        return true
    }

    private fun replaceClass(entry: TimetableEntry) {
        data = data.copy(timetable = data.timetable.map { if (it.id == entry.id) entry else it })
    }

    private fun hasResults(subjectId: String) = data.gradeEntries.any { it.subjectId == subjectId } || data.semesters.any { semester -> semester.sgpaSubjects.orEmpty().any { it.id == subjectId } }

    private fun changeSavedItems(changes: List<ActionChange>) {
        val saved = data.timetable.associateBy { it.id }
        val subjectIds = data.subjectsOf(semester).mapTo(mutableSetOf()) { it.id }
        val touched = mutableSetOf<String>()
        val deleted = mutableSetOf<Pair<ChangeTarget, String>>()
        for (change in changes) {
            need((change.target to change.id) !in deleted) { "An item cannot be edited after it is deleted in the same request." }
            when (change.target) {
                ChangeTarget.CALENDAR -> changeDay(change)
                ChangeTarget.PROFILE, ChangeTarget.SETTINGS -> changeGeneral(change)
                ChangeTarget.CLASS -> {
                    val entry = data.timetable.find { it.id == change.id } ?: throw missing(change)
                    need(entry.subjectId in subjectIds) { "The selected class belongs to another semester." }
                    val name = nameOf(entry.subjectId) ?: "class"
                    if (change.isDelete) {
                        data = data.copy(timetable = data.timetable.filter { it.id != entry.id })
                        summary += "$name class deleted: ${if (entry.date.isNullOrEmpty()) dayNameOf(entry.dayOfWeek) else showDate(entry.date)} at ${showTime(entry.startTime)}. Attendance you marked stays"
                        deleted += change.target to change.id
                    } else {
                        val field = fieldOf(CLASS_FIELDS, change)
                        replaceClass(field.set(entry, change.value))
                        touched += entry.id
                        summary += "$name class, ${describeFieldChange(change, field.get(entry).orEmpty())}"
                    }
                }
                ChangeTarget.SUBJECT -> {
                    val subject = data.subjects.find { it.id == change.id } ?: throw missing(change)
                    need(subject.id in subjectIds) { "The selected subject belongs to another semester." }
                    if (change.isDelete) {
                        deleteSubject(subject)
                        deleted += change.target to change.id
                    } else {
                        val field = fieldOf(SUBJECT_FIELDS, change)
                        // The credits of a graded subject belong to its results, so that the SGPA stays right.
                        need(change.field != "credits" || !hasResults(subject.id)) { "Update credits through semester results for this graded subject." }
                        data = data.updateSubject(subject.id) { field.set(it, change.value) }
                        summary += "${subject.name}, ${describeFieldChange(change, field.get(subject).orEmpty())}"
                    }
                }
            }
        }
        checkMovedClasses(touched, subjectIds)
        keepPastWeeks(touched, saved)
        val profile = data.profile
        if (!profile?.semesterStartDate.isNullOrEmpty() && !profile.semesterEndDate.isNullOrEmpty()) need(profile.semesterStartDate <= profile.semesterEndDate) { "Semester end must be on or after its start." }
        need(data.settings.collegeStartTime != data.settings.collegeEndTime) { "College must end at a different time than it starts." }
    }

    private fun missing(change: ActionChange) =
        ActionProblem("The selected ${change.target.word} “${change.id}” no longer exists or could not be matched. Prepare the request again or choose the correct subject in this review.")

    private fun <T> fieldOf(fields: Map<String, Editable<T>>, change: ActionChange): Editable<T> {
        val field = fields[change.field] ?: throw ActionProblem("Unsupported ${change.target.word} field: ${change.field}.")
        checkFieldValue(change.target, change.field, change.value)
        return field
    }

    private fun changeDay(change: ActionChange) {
        need(isRealDate(change.id)) { "Calendar changes need a YYYY-MM-DD date as the ID." }
        if (change.isDelete) {
            data = data.copy(events = data.events - change.id)
            summary += "${showDate(change.id)} is a normal day again"
            return
        }
        need(change.field == "type") { "Calendar changes support only the type field." }
        need(change.value == "holiday") { "Unsupported action value." }
        data = data.copy(events = data.events + (change.id to DayEvent.HOLIDAY))
        summary += "${showDate(change.id)} is a holiday, without classes"
    }

    private fun changeGeneral(change: ActionChange) {
        need(!change.isDelete) { "Deleting ${change.target.word} is not supported through chat." }
        if (change.target == ChangeTarget.SETTINGS) {
            val field = fieldOf(SETTINGS_FIELDS, change)
            summary += describeFieldChange(change, field.get(data.settings).orEmpty())
            data = data.copy(settings = field.set(data.settings, change.value))
            return
        }
        need(change.field in PROFILE_FIELDS) { "Unsupported profile field: ${change.field}." }
        val profile = data.profile ?: throw ActionProblem("Create a profile before editing it through chat.")
        val field = fieldOf(PROFILE_FIELDS, change)
        summary += describeFieldChange(change, field.get(profile).orEmpty())
        data = data.copy(profile = field.set(profile, change.value))
    }

    private fun deleteSubject(subject: Subject) {
        need(!hasResults(subject.id)) { "This subject has results. Remove its results in the academic screen before deleting it." }
        val classes = data.timetable.count { it.subjectId == subject.id }
        val marks = data.attendance.count { it.subjectId == subject.id }
        data = data.copy(
            subjects = data.subjects.filter { it.id != subject.id },
            timetable = data.timetable.filter { it.subjectId != subject.id },
            attendance = data.attendance.filter { it.subjectId != subject.id },
            assignments = data.assignments.filterNot { it.belongsTo(subject.id) },
            exams = data.exams.filterNot { it.belongsTo(subject.id) },
        )
        summary += "${subject.name} deleted, with ${joinWithAnd(listOf(countOf(classes, "class", "classes"), countOf(marks, "attendance mark")))}"
    }

    private fun checkMovedClasses(touched: Set<String>, subjectIds: Set<String>) {
        val hours = data.settings.collegeHours
        for (id in data.timetable.map { it.id }.filter { it in touched }) {
            var entry = data.timetable.first { it.id == id }
            if (!entry.date.isNullOrEmpty()) {
                entry = entry.copy(dayOfWeek = dayOf(entry.date) ?: entry.dayOfWeek)
                replaceClass(entry)
            }
            need(isValidSlot(entry, hours)) { "Class end time must be after its start." }
            need(data.timetable.none { it.id != id && it.subjectId in subjectIds && it.endsOn.isNullOrEmpty() && sharesDay(entry.dayOfWeek, entry.date, it) && overlap(it, entry, hours) }) { "The rescheduled class overlaps another class." }
        }
    }

    /** A weekly class that moves to another day keeps the weeks before, with their marks. */
    private fun keepPastWeeks(touched: Set<String>, saved: Map<String, TimetableEntry>) {
        data = data.copy(
            timetable = data.timetable.flatMap { entry ->
                val old = saved[entry.id]
                if (old == null || entry.id !in touched || !old.date.isNullOrEmpty() || !entry.date.isNullOrEmpty() || old.dayOfWeek == entry.dayOfWeek) listOf(entry)
                else planClassChange(entry.copy(id = newId()), CountsFrom.TODAY, old, now)
            },
        )
    }

    private fun saveTotal(sgpa: Double, reportedCredits: Double?) {
        val existing = data.semesters.find { it.number == semester }
        need(existing?.sgpaSubjects.orEmpty().none { it.gradePoint.isNotEmpty() } && data.gradeEntries.none { it.semesterId == existing?.id }) {
            "This semester has detailed results. Update those results to recalculate SGPA instead of replacing only the total."
        }
        val credits = reportedCredits ?: existing?.totalCredits
        if (credits == null || credits <= 0) throw ActionProblem("Enter total semester credits to save a reported SGPA.")
        need(sgpa in 0.0..10.0) { "SGPA must be between 0 and 10." }
        data = if (existing != null) data.updateSemester(existing.id) { it.copy(sgpa = sgpa, totalCredits = credits) }
        else data.copy(semesters = data.semesters + newSemester().copy(sgpa = sgpa, totalCredits = credits))
        summary += "SGPA ${plainNumber(sgpa)} with ${plainNumber(credits)} credits in semester $semester"
    }

    private fun newSemester() = Semester(newId(), "Semester $semester", semester, isCurrent = before.currentSemester == semester)

    private fun saveResults(draft: ActionDraft) {
        val card = data.semesters.find { it.number == semester } ?: newSemester().also { data = data.copy(semesters = data.semesters + it) }
        val rows = card.sgpaSubjects.orEmpty().toMutableList()
        // Grades from older versions become rows, so that they are not lost.
        for (entry in before.gradeEntries.filter { it.semesterId == card.id }) {
            val subject = data.subjects.find { it.id == entry.subjectId } ?: continue
            if (rows.none { it.id == subject.id }) rows += ScorecardRow(subject.id, subject.name, subject.code, plainNumber(entry.credits), "", plainNumber(entry.gradePoint))
        }
        val imported = mutableSetOf<String>()
        for (row in draft.results) {
            val updated = resultRow(row, rows, imported)
            val index = rows.indexOfFirst { it.id == updated.id || keyOf(it.name) == keyOf(updated.name) }
            if (index < 0) rows += updated else rows[index] = updated
            data = data.updateSubject(updated.id) { it.copy(credits = wholeTextNumber(updated.credits) ?: 0.0) }
        }
        val total = summarizeScorecard(rows, before.settings.passingMarks)
        val sgpa = total.sgpa ?: 0.0
        data = data.updateSemester(card.id) {
            it.copy(
                sgpaSubjects = rows.toList(), hiddenSgpaSubjects = it.hiddenSgpaSubjects?.filter { id -> id !in imported }, sgpa = sgpa, totalCredits = total.totalCredits,
                backlogCount = total.backlogCount, backlogCredits = total.backlogCredits,
            )
        }.let { next -> next.copy(gradeEntries = next.gradeEntries.filter { it.semesterId != card.id }) }
        val counted = rows.count { it.gradePoint.isNotEmpty() && (wholeTextNumber(it.credits) ?: 0.0) > 0 }
        summary += "${countOf(draft.results.size, "result")} in semester $semester. Your SGPA is ${fixedDecimals(sgpa, 2)}, from ${countOf(counted, "subject")}"
        if (draft.reportedSgpa != null && abs(draft.reportedSgpa - sgpa) > 0.02) summary += "The marksheet says SGPA ${plainNumber(draft.reportedSgpa)}, but these results give ${plainNumber(sgpa)}. Check the credits and grade points"
    }

    /** One course of a marksheet. It doesn't need a subject: a scorecard keeps its own courses. */
    private fun resultRow(row: ActionResult, rows: List<ScorecardRow>, imported: MutableSet<String>): ScorecardRow {
        need(row.subject.isNotBlank()) { "Enter a subject name for every result." }
        val saved = rows.find { item ->
            keyOf(item.name) == keyOf(row.subject) || (item.code.isNotEmpty() && (keyOf(item.code) == keyOf(row.subject) || (row.code.isNotEmpty() && keyOf(item.code) == keyOf(row.code))))
        }
        val subject = (if (row.code.isEmpty()) null else find(row.code)) ?: find(row.subject)
        val id = subject?.id ?: saved?.id ?: newId()
        val name = subject?.name ?: saved?.name ?: row.subject
        val code = row.code.ifEmpty { subject?.code ?: saved?.code.orEmpty() }
        need(imported.add(id)) { "Repeated result for $name. Keep one row." }

        val known = subject?.credits ?: saved?.let { wholeTextNumber(it.credits) } ?: 0.0
        val credits = row.credits ?: known.takeIf { it > 0 }
        if (credits == null || credits !in 0.0..30.0) throw ActionProblem("Enter credits for $name (0 is allowed).")
        var points = row.gradePoint
        if (points == null && row.grade.isNotEmpty()) points = before.gradeScheme.boundaries.find { keyOf(it.gradeLetter) == keyOf(row.grade) }?.gradePoints
        var percent: Double? = null
        if (row.marks != null) {
            if (row.maxMarks == null || row.maxMarks <= 0 || row.marks < 0 || row.marks > row.maxMarks) throw ActionProblem("Enter valid marks and maximum marks for $name.")
            percent = row.marks / row.maxMarks * 100
            if (points == null) points = gradeBoundary(before.gradeScheme, percent).gradePoints
        }
        need((credits == 0.0 && points == null) || (points != null && points in 0.0..10.0)) { "Enter a grade point (0–10) for $name, or marks/grade matching your grading scheme." }
        return ScorecardRow(id, name, code, plainNumber(credits), percent?.let { plainNumber(roundToHundredths(it)) }.orEmpty(), points?.let(::plainNumber).orEmpty(), row.grade.ifEmpty { null })
    }

    private fun hasOldMarks(subjectId: String, date: String) = data.attendance.any { it.subjectId == subjectId && it.date == date && it.timetableEntryId.isNullOrEmpty() }

    /** Marks a class. One record stands for it afterwards. */
    private fun mark(entry: TimetableEntry, date: String, status: AttendanceStatus?): AttendanceRecord? {
        val existing = data.attendance.find { it.standsFor(entry, date) }
        val others = data.attendance.filterNot { it.standsFor(entry, date) }
        data = data.copy(attendance = if (status == null) others else others + AttendanceRecord(existing?.id ?: newId(), entry.subjectId, date, status, entry.id, timestamp()))
        return existing
    }

    private fun markHoliday(date: String) {
        val day = dayOf(date) ?: return
        val entries = data.timetable.filter { it.subjectId in activeIds && it.isOn(date, day) }
        for (entry in entries) {
            need(!hasOldMarks(entry.subjectId, date) || entries.count { it.subjectId == entry.subjectId } == 1) { "Review legacy attendance in Attendance before changing this calendar day." }
            mark(entry, date, AttendanceStatus.HOLIDAY)
        }
        summary += "${countOf(entries.size, "class", "classes")} on ${showDate(date)} marked as holiday"
    }

    private fun isInSemester(date: String): Boolean {
        val start = data.profile?.semesterStartDate
        val end = data.profile?.semesterEndDate
        return (start.isNullOrEmpty() || date >= start) && (end.isNullOrEmpty() || date <= end)
    }

    private fun markRanges(ranges: List<AttendanceRange>) {
        var affected = 0
        for (row in ranges) {
            need(isRealDate(row.from) && isRealDate(row.to) && row.to >= row.from) { "Attendance range needs valid start/end dates, in order." }
            val from = parseDate(row.from) ?: return
            val to = parseDate(row.to) ?: return
            need(from.daysUntil(to) < MOST_DAYS) { "Limit attendance changes to one year per request." }
            need(row.start.isEmpty() || isValidTime(row.start)) { "Attendance start time must use HH:MM." }
            val subjects = data.subjects.filter { it.semesterId == semesterId && (row.subject.isEmpty() || keyOf(it.name) == keyOf(row.subject) || keyOf(it.code) == keyOf(row.subject)) }
            need(subjects.isNotEmpty() && (row.subject.isEmpty() || subjects.size == 1)) { "Choose an unambiguous subject for the attendance range, or leave subject blank for all subjects in this semester." }
            val ids = subjects.mapTo(mutableSetOf()) { it.id }
            val status = AttendanceStatus.entries.find { it.name.lowercase() == row.status }
            var count = 0
            for (offset in 0..from.daysUntil(to)) {
                val date = from.plusDays(offset)
                val text = date.toString()
                if (!isInSemester(text) || text in data.events || (row.day != null && row.day != date.dayIndex)) continue
                for (entry in data.timetable.filter { it.subjectId in ids && it.isOn(text, date.dayIndex) && (row.start.isEmpty() || it.startTime == row.start) }) {
                    need(++affected <= MOST_AFFECTED) { "Too many affected classes. Use a smaller attendance range." }
                    need(!hasOldMarks(entry.subjectId, text) || data.timetable.count { it.subjectId == entry.subjectId && it.isOn(text, date.dayIndex) } == 1) {
                        "This day has legacy attendance without a class ID. Review it in Attendance before applying a bulk change."
                    }
                    val previous = mark(entry, text, status)?.status?.name?.lowercase() ?: "unmarked"
                    summary += "${nameOf(entry.subjectId)}, ${showDate(text)} at ${showTime(entry.startTime)}: $previous → ${row.status}"
                    count++
                }
            }
            need(count > 0) { "No scheduled classes match this attendance range. Check the subject, dates, semester, holidays and start time." }
            summary += "${countOf(count, "class", "classes")} from ${showDate(row.from)} to ${showDate(row.to)}: ${if (status == null) "marks cleared" else "marked ${row.status}"}. Holidays and exam days are left out"
        }
    }

    private fun markClass(row: ActionAttendance) {
        val subject = subjectNamed(row.subject)
        val day = if (isRealDate(row.date)) dayOf(row.date) else null
        if (day == null) throw ActionProblem("Attendance needs a valid YYYY-MM-DD date.")
        need(row.date !in data.events) { "This date is a holiday. Clear its calendar event before marking attendance." }
        need(isInSemester(row.date)) { "Attendance date is outside the semester dates." }
        val all = data.timetable.filter { it.subjectId == subject.id && it.isOn(row.date, day) }
        val entry = all.filter { row.start.isEmpty() || it.startTime == row.start }.singleOrNull() ?: throw ActionProblem("Choose one scheduled ${subject.name} class on ${row.date}; enter its start time when there are several.")
        need(!hasOldMarks(subject.id, row.date) || all.size == 1) { "Review legacy attendance in Attendance before selecting one of several classes." }
        val status = AttendanceStatus.valueOf(row.status.uppercase())
        val existing = data.attendance.find { it.standsFor(entry, row.date) }
        val record = existing?.copy(timetableEntryId = entry.id, status = status, note = row.note.ifEmpty { existing.note }, markedAt = timestamp())
            ?: AttendanceRecord(newId(), subject.id, row.date, status, entry.id, timestamp(), row.note.ifEmpty { null })
        data = data.copy(attendance = if (existing == null) data.attendance + record else data.attendance.map { if (it.id == existing.id) record else it })
    }
}

/** Works out what saving a proposal would do. Throws an [ActionProblem] when any part of it can't be saved. */
fun AppData.planChanges(draft: ActionDraft, semester: Int, now: LocalDateTime, replaceWeekly: Boolean = false, replaceDated: Boolean = false): ChangePlan {
    val matched = matchSubjects(draft, this, semester)
    need(semester in 1..20) { "Choose a semester from 1 to 20." }
    need(matched.count > 0) { "No supported changes were extracted." }
    val planner = Planner(this, semester, now, replaceWeekly, replaceDated)
    planner.run(matched)
    return ChangePlan(planner.data, planner.summary)
}

/** A new semester number moves the whole app to that semester, the same way as in the profile. */
private fun AppData.openChangedSemester(before: AppData): AppData {
    val old = before.profile ?: return this
    val new = profile ?: return this
    if (old.currentSemester == new.currentSemester) return this
    val hasNewDates = new.semesterStartDate != old.semesterStartDate || new.semesterEndDate != old.semesterEndDate
    val given = SemesterDates(new.semesterStartDate.orEmpty(), new.semesterEndDate.orEmpty())
    val dates = if (hasNewDates) given else findSemesterDates(semesters, new.currentSemester) ?: given
    // Goes back first, so that the old semester keeps its own dates.
    return copy(profile = new.copy(currentSemester = old.currentSemester, semesterStartDate = old.semesterStartDate, semesterEndDate = old.semesterEndDate)).startSemester(new.currentSemester, dates)
}

/** What a review was made from. Chats and the daily streak change on their own. */
fun AppData.reviewedState(): AppData = copy(chats = emptyList(), settings = settings.copy(streakCount = 0, lastActiveDate = ""))

/** Everything after saving a reviewed proposal. `reviewed` is what the student saw, so that nothing newer is overwritten. */
fun AppData.applyChanges(draft: ActionDraft, semester: Int, now: LocalDateTime, replaceWeekly: Boolean, replaceDated: Boolean, reviewed: AppData): ChangePlan {
    need(reviewedState() == reviewed.reviewedState()) { "Your saved data changed while this review was open. Close and reopen the review to check the updated changes." }
    val plan = planChanges(draft.checked(), semester, now, replaceWeekly, replaceDated)
    return ChangePlan(plan.data.openChangedSemester(this), plan.summary)
}

/** What is wrong with each class of a proposal, in the words of the rules above. */
internal fun classIssues(proposal: ActionDraft, data: AppData, semester: Int, replaceWeekly: Boolean = false, replaceDated: Boolean = false): List<List<String>> {
    // A proposal that can't be matched can still be corrected.
    val draft = try { matchSubjects(proposal, data, semester) } catch (_: ActionProblem) { proposal }
    val saved = data.subjectsOf(semester)
    val hours = data.settings.collegeHours
    // The proposal can correct the college day itself.
    fun planned(field: String, current: String) = draft.changes.find { it.target == ChangeTarget.SETTINGS && it.field == field }?.value ?: current
    val opening = planned("collegeStartTime", hours.startTime)
    val closing = planned("collegeEndTime", hours.endTime)
    return draft.classes.mapIndexed { index, row ->
        val slot = Hours(row.start, row.end)
        val hasTimes = isValidTime(row.start) && isValidTime(row.end)
        val savedSubject = saved.filter { it.id == row.subject || it.names.matches(row.subject) }.singleOrNull()
        val isProposed = !isTimetableHeading(row.subject) && draft.subjects.any { it.names.matches(row.subject) }
        fun overlaps(day: Int, date: String?, other: TimeSlot): Boolean {
            if (!hasTimes || !overlap(slot, other, hours)) return false
            if (row.date.isNotEmpty() && !date.isNullOrEmpty()) return row.date == date
            val own = dayOf(row.day ?: -1, row.date)
            return own != null && own == dayOf(day, date)
        }
        buildList {
            if (row.mappedFrom.isNotEmpty() && !row.mappingConfirmed) add("Confirm whether ${row.mappedFrom} belongs to ${row.subject}.")
            if (row.subject.isEmpty() || (savedSubject == null && !isProposed)) add("Choose an existing subject or add it in Subjects below.")
            if (if (row.date.isNotEmpty()) !isRealDate(row.date) else row.day !in 0..6) add("Choose a weekday or enter a valid date.")
            if (!hasTimes || row.end <= row.start) add("Choose when this class starts and ends. The end comes after the start.")
            if (hasTimes && isValidTime(opening) && isValidTime(closing) && !isWithinHours(slot, Hours(opening, closing))) {
                add("Time is outside your configured college hours ($opening–$closing). Check AM/PM against the source; keep it only if intentional.")
            }
            draft.classes.forEachIndexed { other, entry -> if (other != index && overlaps(entry.day ?: -1, entry.date, Hours(entry.start, entry.end))) add("Overlaps proposed class ${other + 1}: ${entry.subject}.") }
            for (entry in data.timetable) {
                val subject = saved.find { it.id == entry.subjectId }
                if (subject == null || !entry.endsOn.isNullOrEmpty() || (replaceWeekly && (replaceDated || entry.date.isNullOrEmpty()))) continue
                // The same class again is no clash.
                if (savedSubject?.id == entry.subjectId && row.start == entry.startTime && row.end == entry.endTime && row.date == entry.date.orEmpty() && row.day == entry.dayOfWeek) continue
                if (overlaps(entry.dayOfWeek, entry.date, entry)) add("Overlaps saved class: ${subject.name.ifEmpty { "class" }} ${entry.startTime}–${entry.endTime}.")
            }
        }
    }
}
