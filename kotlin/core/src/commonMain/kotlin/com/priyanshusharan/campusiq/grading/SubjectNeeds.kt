package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.model.GradeBoundary
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.GradingSettings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.plainNumber
import kotlin.math.ceil
import kotlin.math.floor

/** Where a subject is heading and what it still needs for each grade it can reach. */

data class GradeOption(
    val grade: GradeBoundary,
    /** Marks to score out of the marks still open. 0 when the marks so far already earn the grade. */
    val needed: Double,
)

data class ExpectedResult(
    /** Out of 100. */
    val percent: Double,
    val grade: GradeBoundary,
    val basis: ScoreBasis,
)

data class SubjectNeeds(
    val subject: Subject,
    /** Null before the first mark or target. */
    val expected: ExpectedResult?,
    /** Percent of the course already earned, and the percent still possible. */
    val secured: Double,
    val possible: Double,
    /** Marks still to be won. 0 when every test is marked. */
    val open: Double,
    /** The test that is left, when it is the only one. */
    val lastTest: String?,
    /** Grades within reach, lowest first. The first one is already safe. */
    val options: List<GradeOption>,
)

/** Marks a student can still score, and the course score each number of them leads to. */
private class OpenMarks(val open: Double, val scoreWith: (Double) -> Double)

private fun openMarks(components: List<AssessmentComponent>, pending: List<AssessmentComponent>, bounds: ScoreBounds): OpenMarks {
    // Asking for marks in the last paper itself matters: it may be out of 100 but count for 50.
    val last = pending.singleOrNull() ?: return OpenMarks(bounds.ceiling - bounds.floor) { bounds.floor + it }
    return OpenMarks(last.maxMarks) { simulatedScore(components, mapOf(last.id to it)) }
}

fun subjectNeeds(subject: Subject, scheme: GradeScheme, settings: GradingSettings? = null): SubjectNeeds {
    val components = componentsOf(subject, settings)
    val pending = listTests(components.filter { it.weight > 0 }).filterNot { it.isMarked }
    val bounds = scoreBounds(components)
    val marks = openMarks(components, pending, bounds)

    val options = mutableListOf<GradeOption>()
    for (step in 0..ceil(marks.open).toInt()) {
        val needed = minOf(step.toDouble(), marks.open)
        val grade = subjectGrade(components, marks.scoreWith(needed), scheme)
        if (grade !== options.lastOrNull()?.grade) options += GradeOption(grade, needed)
    }

    return SubjectNeeds(
        subject = subject,
        expected = projectScore(components, subject.targetMarks.orEmpty())?.let {
            ExpectedResult(scorePercentage(components, it.score), subjectGrade(components, it.score, scheme), it.basis)
        },
        secured = scorePercentage(components, bounds.floor),
        possible = scorePercentage(components, bounds.ceiling),
        open = marks.open,
        lastTest = pending.singleOrNull()?.name,
        options = options,
    )
}

/** Highest expected marks first, then the subjects without any marks. */
fun sortByExpected(needs: List<SubjectNeeds>): List<SubjectNeeds> = needs.sortedByDescending { it.expected?.percent ?: -1.0 }

/** "an A" but "a B": goes by how the letter sounds. */
fun withArticle(grade: String): String = "${if (grade.firstOrNull()?.uppercaseChar() in "AEFHILMNORSX".toList()) "an" else "a"} $grade"

/** Marks out of 100 in a list, where decimals would only distract. Cut off like every estimate. */
fun formatWholeMarks(percent: Double): String = plainNumber(floor(percent + FLOAT_NOISE))

/** Reads into the grade letter next to it, such as "Heading for 86" and "A". */
data class GradeText(val text: String, val letter: String, val isProblem: Boolean = false)

/** Where a subject is heading. */
fun describeExpected(needs: SubjectNeeds): GradeText {
    val expected = needs.expected ?: return GradeText("No Marks Yet", "–")
    return GradeText("${if (needs.open > 0) "Heading for" else "You Have"} ${formatWholeMarks(expected.percent)}", expected.grade.gradeLetter)
}

/** What to score in one subject: "42 of 50 for" an "A". */
fun describeGoal(needs: SubjectNeeds, goal: GradeOption): GradeText {
    val letter = goal.grade.gradeLetter
    val isOpen = needs.open > 0
    return when {
        goal.grade.gradePoints == 0.0 -> GradeText(if (isOpen) "Can't Pass Any More" else "Not Passed", letter, isProblem = true)
        goal.needed == 0.0 -> GradeText(if (isOpen) "Already Safe" else "All Marks In", letter)
        else -> GradeText("${formatMarks(goal.needed)} of ${formatMarks(needs.open)} for", letter)
    }
}

/** Says so when new marks have put the target the student picked out of reach. */
fun describeLostTarget(lostTarget: Double?, limit: Double): String? =
    lostTarget?.let { "${fixedDecimals(it, 1)} is out of reach now. ${fixedDecimals(limit, 1)} is the most you can still get." }
