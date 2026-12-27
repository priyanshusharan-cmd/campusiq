package com.priyanshusharan.campusiq.profile

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.newSubject
import com.priyanshusharan.campusiq.data.updateSemester
import com.priyanshusharan.campusiq.grading.isScorecardComplete
import com.priyanshusharan.campusiq.grading.mergeScorecardRows
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.leadingNumber
import com.priyanshusharan.campusiq.text.plainNumber

/** A semester that has results but no subjects gets its subjects from the scorecard. */
private fun AppData.addSubjectsFromScorecard(semester: Semester): AppData {
    val existing = subjectsOf(semester.number)
    val missing = semester.sgpaSubjects.orEmpty().filter { row ->
        row.name.isNotBlank() && existing.none { it.id == row.id || it.name.trim().equals(row.name.trim(), ignoreCase = true) }
    }
    return copy(subjects = subjects + missing.map { newSubject(it.name, semester.number, it.code, leadingNumber(it.credits)) })
}

/** Only the profile knows the dates of the semester a student is leaving. Keeps them, in case they switch back. */
private fun AppData.keepCurrentDates(): AppData {
    val current = semesters.find { it.number == profile?.currentSemester }
    if (current == null || profile?.semesterStartDate.isNullOrEmpty()) return this
    return updateSemester(current.id) { it.copy(startDate = profile.semesterStartDate, endDate = profile.semesterEndDate) }
}

/** Makes sure the current semester has a record, because results and plans are saved there. */
fun AppData.withCurrentSemester(): AppData {
    // Without a profile the app is being set up, or everything has just been deleted.
    if (profile == null) return this
    val number = currentSemester
    val semester = semesters.find { it.number == number }
    if (semester?.isCurrent == true) return this
    val all = if (semester != null) semesters else semesters + Semester(newId(), "Semester $number", number)
    return copy(semesters = all.map { it.copy(isCurrent = it.number == number) })
}

private fun AppData.openSemester(number: Int, dates: SemesterDates): AppData {
    val opened = withCurrentSemester()
    val semester = opened.semesters.first { it.number == number }
    return opened.updateSemester(semester.id) { it.copy(startDate = dates.start, endDate = dates.end) }.addSubjectsFromScorecard(semester)
}

/** Saves the profile and moves the whole app to its semester. */
fun AppData.saveProfile(values: ProfileValues): AppData =
    keepCurrentDates().copy(profile = values.applyTo(profile ?: Profile(id = newId()))).openSemester(values.currentSemester ?: 1, values.dates)

/** Moves the app to a semester. */
fun AppData.startSemester(number: Int, dates: SemesterDates): AppData = keepCurrentDates()
    .copy(profile = (profile ?: Profile(id = newId())).copy(currentSemester = number, semesterStartDate = dates.start, semesterEndDate = dates.end))
    .openSemester(number, dates)

/** The dates a semester had when it was last the current one. */
fun findSemesterDates(semesters: List<Semester>, number: Int?): SemesterDates? {
    val semester = semesters.find { it.number == number }
    if (semester?.startDate.isNullOrEmpty() || semester.endDate.isNullOrEmpty()) return null
    return SemesterDates(semester.startDate, semester.endDate)
}

private const val MAX_NAMES = 3

private fun listNames(names: List<String>): String =
    if (names.size > MAX_NAMES) "${names.take(MAX_NAMES).joinToString(", ")} and ${names.size - MAX_NAMES} more" else names.joinToString(", ")

/** Why a semester can't be finished yet, or null when its results are complete. */
fun describeMissingResults(semester: Semester?, subjects: List<Subject>): String? {
    val missing = mergeScorecardRows(semester?.sgpaSubjects.orEmpty(), subjects).filterNot { isScorecardComplete(listOf(it)) }
    val hasSgpa = (semester?.sgpa ?: 0.0) != 0.0
    // A total saved without courses is a complete result too.
    val hasOnlyTotal = hasSgpa && semester?.sgpaSubjects.isNullOrEmpty()
    if (missing.isNotEmpty() && !hasOnlyTotal) return "Add marks or a grade point for ${listNames(missing.map { it.name })}."
    return if (hasSgpa) null else "Add your results and save them first."
}

data class CreditSummary(val completed: Double, val registered: Double, val backlogs: Int)

/** Credits and backlogs over every semester that has a result. */
fun summarizeCredits(semesters: List<Semester>): CreditSummary {
    val finished = semesters.filter { (it.sgpa ?: 0.0) > 0 }
    val registered = finished.sumOf { it.totalCredits ?: 0.0 }
    return CreditSummary(registered - finished.sumOf { it.backlogCredits ?: 0.0 }, registered, finished.sumOf { it.backlogCount ?: 0 })
}

fun describeCredits(summary: CreditSummary): String {
    if (summary.registered == 0.0) return "Appears with your first results"
    return "Of ${plainNumber(summary.registered)} registered, ${if (summary.backlogs == 0) "no backlogs" else countOf(summary.backlogs, "backlog")}"
}
