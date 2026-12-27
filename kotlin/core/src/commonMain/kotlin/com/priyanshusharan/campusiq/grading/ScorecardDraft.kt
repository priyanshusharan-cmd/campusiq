package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.GradeBoundary
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.ScorecardRow
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.wholeTextNumber
import com.priyanshusharan.campusiq.text.plainNumber
import kotlin.math.floor

/** Editing a semester's scorecard: rules for one row, and what is saved in the end. */

/** An SGPA and its credits, for semesters where the student only knows the total. */
data class ReportedTotal(val sgpa: Double? = null, val credits: Double? = null)

/** The result part of a row. */
data class RowResult(val totalMarks: String = "", val gradePoint: String = "", val gradeLetter: String? = null)

val NO_RESULT = RowResult()

val ScorecardRow.result get() = RowResult(totalMarks, gradePoint, gradeLetter)

fun ScorecardRow.with(result: RowResult) = copy(totalMarks = result.totalMarks, gradePoint = result.gradePoint, gradeLetter = result.gradeLetter)

/** Marks decide the grade, and replace one that was picked or printed. */
fun resultFromMarks(marks: Double?, scheme: GradeScheme): RowResult =
    if (marks == null) NO_RESULT else RowResult(plainNumber(marks), plainNumber(gradeBoundary(scheme, marks).gradePoints))

/** For marksheets that only show grades. */
fun resultFromGrade(grade: GradeBoundary) = RowResult("", plainNumber(grade.gradePoints), grade.gradeLetter)

/** Results for the rows that are still empty although every mark of the subject is known. */
fun fillFromMarks(rows: List<ScorecardRow>, needs: List<SubjectNeeds>, scheme: GradeScheme): Map<String, RowResult> {
    val known = needs.filter { it.open == 0.0 }.mapNotNull { need -> need.expected?.let { need.subject.id to it.percent } }.toMap()
    return rows.filter { it.gradePoint.isEmpty() && it.id in known }
        // Cut off at two decimals, like the marks a student can type.
        .associate { it.id to resultFromMarks(floor(known.getValue(it.id) * 100 + 1e-6) / 100, scheme) }
}

/** The total the student typed from a marksheet, if that is all the semester has. */
fun reportedTotal(semester: Semester?): ReportedTotal =
    if (semester?.sgpa != null && semester.sgpaSubjects.isNullOrEmpty()) ReportedTotal(semester.sgpa, semester.totalCredits) else ReportedTotal()

data class ScorecardProblems(val rows: Map<String, String> = emptyMap(), val sgpa: String? = null, val credits: String? = null) {
    val isEmpty get() = rows.isEmpty() && sgpa == null && credits == null
}

fun findScorecardProblems(rows: List<ScorecardRow>, reported: ReportedTotal): ScorecardProblems {
    val problems = ScorecardProblems(rows.filter { (wholeTextNumber(it.totalMarks) ?: 0.0) > 100 }.associate { it.id to "At most 100" })
    if (hasGradedCourse(rows) || reported == ReportedTotal()) return problems
    return problems.copy(
        sgpa = if (reported.sgpa == null || reported.sgpa > 10) "Enter an SGPA from 0 to 10." else null,
        credits = if (reported.credits == null || reported.credits == 0.0) "Enter the credits, so it can count towards your CGPA." else null,
    )
}

/** A semester's results while they are edited. */
data class ScorecardDraft(
    val rows: List<ScorecardRow>,
    val reported: ReportedTotal,
    /** Subjects that stay off the scorecard although they belong to this semester. */
    val hidden: List<String>,
)

/** The saved results, with rows filled in from marks the app already has. */
fun AppData.scorecardDraft(number: Int): ScorecardDraft {
    val semester = semesters.find { it.number == number }
    val subjects = subjectsOf(number)
    val rows = scorecardRows(semester, gradeEntries, subjects)
    val reported = reportedTotal(semester)
    // A total from the marksheet is more certain than one worked out here, so it is never replaced.
    val filled = if (reported.sgpa != null) emptyMap() else fillFromMarks(rows, subjects.map { subjectNeeds(it, gradeScheme, settings) }, gradeScheme)
    return ScorecardDraft(rows.map { row -> filled[row.id]?.let(row::with) ?: row }, reported, semester?.hiddenSgpaSubjects.orEmpty())
}

/** Brings back the subjects that were taken off the scorecard. */
fun AppData.showHidden(draft: ScorecardDraft, number: Int): ScorecardDraft {
    val semester = semesters.find { it.number == number }?.copy(hiddenSgpaSubjects = emptyList())
    val shown = draft.rows.mapTo(mutableSetOf()) { it.id }
    return draft.copy(rows = draft.rows + scorecardRows(semester, gradeEntries, subjectsOf(number)).filter { it.id !in shown }, hidden = emptyList())
}

/** What is saved. Results by subject win over a typed total; without either, the semester is open again. */
private fun Semester.withScorecard(draft: ScorecardDraft, hidden: List<String>, passingMarks: Double): Semester {
    if (!hasGradedCourse(draft.rows) && draft.reported.sgpa != null) {
        // Rows without results would make the saved total count for nothing.
        return copy(sgpa = draft.reported.sgpa, totalCredits = draft.reported.credits, backlogCount = 0, backlogCredits = 0.0, sgpaSubjects = emptyList(), hiddenSgpaSubjects = hidden)
    }
    val summary = summarizeScorecard(draft.rows, passingMarks)
    return copy(
        sgpa = summary.sgpa,
        totalCredits = summary.totalCredits,
        backlogCount = summary.backlogCount,
        backlogCredits = summary.backlogCredits,
        sgpaSubjects = draft.rows,
        hiddenSgpaSubjects = hidden,
    )
}

fun AppData.saveScorecard(number: Int, draft: ScorecardDraft): AppData {
    val ids = subjectsOf(number).mapTo(mutableSetOf()) { it.id }
    val existing = semesters.find { it.number == number }
    val semester = existing ?: Semester(newId(), "Semester $number", number, isCurrent = number == currentSemester)
    val updated = semester.withScorecard(draft, draft.hidden.filter { it in ids }, settings.passingMarks)
    // Grades saved one by one by older versions are rows now, and would otherwise win over them.
    return copy(
        semesters = if (existing == null) semesters + updated else semesters.map { if (it.id == updated.id) updated else it },
        gradeEntries = gradeEntries.filter { it.semesterId != updated.id },
    )
}

data class ResultGrade(val letter: String, val points: Double, val isBacklog: Boolean)

/** The grade of a scorecard row, or null while it has no result. A grade printed on the marksheet wins. */
fun resultGrade(row: ScorecardRow, scheme: GradeScheme, passingMarks: Double): ResultGrade? {
    if (row.gradePoint.isEmpty()) return null
    val points = wholeTextNumber(row.gradePoint) ?: 0.0
    val letter = row.gradeLetter?.ifEmpty { null } ?: scheme.boundaries.find { it.gradePoints == points }?.gradeLetter ?: plainNumber(points)
    return ResultGrade(letter, points, isBacklog = summarizeScorecard(listOf(row), passingMarks).backlogCount > 0)
}

private fun countCredits(credits: String): String = wholeTextNumber(credits)?.takeIf { it != 0.0 }?.let { countOf(it, "credit") } ?: "no credits"

/** "CS401, 3 credits", leaving out what is missing. */
fun describeCourse(row: ScorecardRow): String = listOf(row.code.trim(), countCredits(row.credits)).filter { it.isNotEmpty() }.joinToString(", ")

/** A result at the end of a line: "4 credits, 86 marks" and the grade. */
fun describeResult(row: ScorecardRow, scheme: GradeScheme, passingMarks: Double): GradeText {
    val grade = resultGrade(row, scheme, passingMarks) ?: return GradeText("no result yet", "–")
    val marks = if (row.totalMarks.isNotEmpty()) "${row.totalMarks} marks" else countCredits(row.credits)
    return GradeText(if (grade.isBacklog) "backlog, $marks" else marks, grade.letter, grade.isBacklog)
}
