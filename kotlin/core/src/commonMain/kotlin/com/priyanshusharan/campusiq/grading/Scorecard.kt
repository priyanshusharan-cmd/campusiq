package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.GradeEntry
import com.priyanshusharan.campusiq.model.ScorecardRow
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.text.leadingNumber
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.roundToHundredths

/** Credits, marks and grade points are saved as typed text; blank or unreadable text counts as 0. */
private fun toNumber(text: String) = leadingNumber(text) ?: 0.0

private val ScorecardRow.creditCount get() = toNumber(credits)
private val ScorecardRow.hasResult get() = totalMarks.isNotEmpty() || gradePoint.isNotEmpty()
private val ScorecardRow.isGraded get() = creditCount > 0 && hasResult

private fun isSameText(a: String, b: String) = a.trim().equals(b.trim(), ignoreCase = true)

/** A scorecard owns its saved rows independently of the attendance subjects. Adds a row for each subject it does not have. */
fun mergeScorecardRows(saved: List<ScorecardRow>, subjects: List<Subject>): List<ScorecardRow> = subjects.fold(saved) { rows, subject ->
    val isThere = rows.any { row ->
        row.id == subject.id ||
            (row.name.isNotEmpty() && isSameText(row.name, subject.name)) ||
            (row.code.isNotEmpty() && subject.code.isNotEmpty() && isSameText(row.code, subject.code))
    }
    if (isThere) rows else rows + ScorecardRow(subject.id, subject.name, subject.code, plainNumber(subject.credits))
}

/** Whether the scorecard has any result that counts towards an SGPA. */
fun hasGradedCourse(rows: List<ScorecardRow>): Boolean = rows.any { it.isGraded }

/** Whether every credit-bearing course has a result. */
fun isScorecardComplete(rows: List<ScorecardRow>): Boolean = rows.all { it.creditCount <= 0 || it.hasResult }

/** Credits of the courses that have a result. */
fun gradedCredits(rows: List<ScorecardRow>): Double = rows.filter { it.isGraded }.sumOf { it.creditCount }

data class ScorecardSummary(
    /** Null until a credit-bearing course has a result. */
    val sgpa: Double?,
    val totalCredits: Double,
    val backlogCount: Int,
    val backlogCredits: Double,
)

/** Totals for a scorecard. Courses without a result keep their credits but do not affect the SGPA. */
fun summarizeScorecard(rows: List<ScorecardRow>, passingMarks: Double): ScorecardSummary {
    val graded = rows.filter { it.isGraded }
    val credits = graded.sumOf { it.creditCount }
    val points = graded.sumOf { toNumber(it.gradePoint) * it.creditCount }
    val backlogs = graded.filter { row ->
        val marks = toNumber(row.totalMarks)
        toNumber(row.gradePoint) == 0.0 || (marks > 0 && marks < passingMarks)
    }
    return ScorecardSummary(
        sgpa = if (credits > 0) roundToHundredths(points / credits) else null,
        totalCredits = rows.sumOf { it.creditCount },
        backlogCount = backlogs.size,
        backlogCredits = backlogs.sumOf { it.creditCount },
    )
}

private fun entriesOf(semester: Semester, gradeEntries: List<GradeEntry>) = gradeEntries.filter { it.semesterId == semester.id }

/** What a semester adds to the CGPA, or null while it has no result. Grades saved one by one win over a total. */
fun semesterResult(semester: Semester, gradeEntries: List<GradeEntry>): CreditResult? {
    val entries = entriesOf(semester, gradeEntries)
    if (entries.isNotEmpty()) return CreditResult(calcSgpa(entries.map { CreditResult(it.gradePoint, it.credits) }), entries.sumOf { it.credits })
    val rows = semester.sgpaSubjects?.ifEmpty { null }
    val sgpa = semester.sgpa ?: return null
    if (rows != null && !hasGradedCourse(rows)) return null
    // Subjects without a result yet must not weigh in with the average of the others.
    val credits = if (rows != null) gradedCredits(rows) else semester.totalCredits ?: 0.0
    return if (credits == 0.0) null else CreditResult(sgpa, credits)
}

data class SemesterSummary(
    val number: Int,
    /** Null for a semester without anything saved. */
    val semester: Semester?,
    val isCurrent: Boolean,
    val result: CreditResult?,
)

/** Semesters 1 to the current one, and any other that is saved. */
fun listSemesters(semesters: List<Semester>, gradeEntries: List<GradeEntry>, currentNumber: Int): List<SemesterSummary> {
    val numbers = ((1..maxOf(1, currentNumber)) + semesters.map { it.number }).distinct().sorted()
    return numbers.map { number ->
        val semester = semesters.find { it.number == number }
        SemesterSummary(number, semester, number == currentNumber, semester?.let { semesterResult(it, gradeEntries) })
    }
}

/** The scorecard of a semester: saved rows, grades from older versions, and subjects without a result yet. */
fun scorecardRows(semester: Semester?, gradeEntries: List<GradeEntry>, subjects: List<Subject>): List<ScorecardRow> {
    val saved = semester?.sgpaSubjects.orEmpty().toMutableList()
    for (entry in semester?.let { entriesOf(it, gradeEntries) }.orEmpty()) {
        val subject = subjects.find { it.id == entry.subjectId } ?: continue
        if (saved.any { it.id == subject.id }) continue
        saved += ScorecardRow(subject.id, subject.name, subject.code, plainNumber(entry.credits), "", plainNumber(entry.gradePoint), entry.grade)
    }
    // Courses the student took off this scorecard stay in the subject list, so they must not come back.
    val hidden = semester?.hiddenSgpaSubjects.orEmpty().toSet()
    return mergeScorecardRows(saved, subjects.filter { it.id !in hidden })
}

/** The semester's SGPA once every course has a result. A total saved without courses counts as complete. */
fun finalSgpa(semester: Semester?, subjects: List<Subject>): Double? {
    val sgpa = semester?.sgpa?.takeIf { it != 0.0 } ?: return null
    val isComplete = semester.sgpaSubjects.isNullOrEmpty() || isScorecardComplete(scorecardRows(semester, emptyList(), subjects))
    return if (isComplete) sgpa else null
}
