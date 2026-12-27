package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.model.ComponentType
import com.priyanshusharan.campusiq.model.GradeBoundary
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.roundHalfUp

/** Editing a subject's marks: what is typed, and how it is saved. */

data class TestDraft(
    /** The student has this mark. Otherwise it is one to aim for. */
    val isDone: Boolean = false,
    /** Null while the field is empty. */
    val marks: Double? = null,
)

/** By test id. */
typealias MarksDraft = Map<String, TestDraft>

fun createDraft(marks: SubjectMarks): MarksDraft =
    listTests(marks.components).associate { it.id to if (it.isMarked) TestDraft(true, it.earnedMarks) else TestDraft(false, marks.targets[it.id]) }

/** Typing a number into an empty field means the student has that mark. A target stays a target while it is corrected. */
fun typeMark(test: TestDraft, typed: Double?): TestDraft =
    if (typed == null) TestDraft() else TestDraft(isDone = test.isDone || test.marks == null, marks = typed)

/** The draft in the shape that is saved. Marks above the maximum count as full marks until they are corrected. */
fun applyDraft(components: List<AssessmentComponent>, draft: MarksDraft): SubjectMarks {
    val targets = mutableMapOf<String, Double>()
    fun apply(component: AssessmentComponent): AssessmentComponent {
        if (component.type == ComponentType.GROUPED) return component.copy(children = component.children?.map(::apply))
        val test = draft[component.id] ?: TestDraft()
        val value = test.marks?.let { minOf(it, component.maxMarks) }
        if (!test.isDone && value != null) targets[component.id] = value
        return component.copy(earnedMarks = if (test.isDone) value else null)
    }
    return SubjectMarks(components.map(::apply), targets)
}

/** What stops each test from being saved, by test id. */
fun findMarkProblems(components: List<AssessmentComponent>, draft: MarksDraft): Map<String, String> = listTests(components).mapNotNull { test ->
    val item = draft[test.id] ?: TestDraft()
    when {
        item.marks != null && item.marks > test.maxMarks -> test.id to "At most ${plainNumber(test.maxMarks)}"
        item.isDone && item.marks == null -> test.id to "Enter your mark"
        else -> null
    }
}.toMap()

data class SgpaEffect(
    /** What the subject adds to the SGPA at this grade, and with the top grade. */
    val adds: Double,
    val most: Double,
    /** What one grade lower costs. Null at the lowest grade. */
    val oneGradeLower: Double?,
)

/** How much one subject moves the semester's SGPA. Null when it carries no credits. */
fun sgpaEffect(credits: Double, semesterCredits: Double, grade: GradeBoundary, scheme: GradeScheme): SgpaEffect? {
    if (credits <= 0 || semesterCredits <= 0) return null
    val points = scheme.boundaries.map { it.gradePoints }
    fun impactOf(gradePoints: Double) = credits * gradePoints / semesterCredits
    val lower = points.filter { it < grade.gradePoints }.maxOrNull()
    return SgpaEffect(impactOf(grade.gradePoints), impactOf(points.max()), lower?.let { impactOf(grade.gradePoints) - impactOf(it) })
}

/** A part of a subject's bar: the yellow, the circle, the blue and the grey. */
enum class BarPart { EXPECTED, MARKER, GAIN, LOST }

/** What each colour on the bars stands for, in the order they appear. Leaves out what no bar shows. */
fun barKey(needs: List<SubjectNeeds>): List<Pair<BarPart, String>> {
    val hasGain = needs.any { it.open > 0 }
    val expected = needs.mapNotNull { it.expected }
    return buildList {
        if (expected.any { it.percent > 0 }) add(BarPart.EXPECTED to if (hasGain) "Expected Marks" else "Your Marks")
        if (expected.isNotEmpty()) add(BarPart.MARKER to if (hasGain) "Heading For" else "Your Total")
        if (hasGain) add(BarPart.GAIN to "Still to Gain")
        // Rounded, because a sliver of grey is too small to see.
        if (needs.any { roundHalfUp(it.possible) < 100 }) add(BarPart.LOST to "Marks Lost")
    }
}
