package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.model.ComponentType
import com.priyanshusharan.campusiq.model.GradeBoundary
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.GradingSettings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.text.plainNumber
import kotlin.math.floor

/** Absorbs floating-point noise, so 69.99999999 counts as 70. It never rounds a real 69.9 up. */
internal const val FLOAT_NOISE = 1e-9

fun gradeBoundary(scheme: GradeScheme, score: Double): GradeBoundary {
    val highestFirst = scheme.boundaries.sortedByDescending { it.minMarks }
    return highestFirst.find { score + FLOAT_NOISE >= it.minMarks } ?: highestFirst.last()
}

private val BEST_OF = Regex("""^best_(\d+)$""")

private val AssessmentComponent.bestCount: Int? get() = selectionRule?.let { BEST_OF.find(it) }?.groupValues?.get(1)?.toIntOrNull()

/** How many of a group's tests count towards its result. */
private val AssessmentComponent.countedTests: Int get() = minOf(bestCount ?: tests.size, tests.size)

/** How many of a group's tests count, or null when all of them do. */
val AssessmentComponent.bestOf: Int? get() = bestCount?.takeIf { it < tests.size }

val AssessmentComponent.isMarked: Boolean get() = earnedMarks != null

/** Every single test, with the tests of a best-of group listed one by one. */
fun listTests(components: List<AssessmentComponent>): List<AssessmentComponent> =
    components.flatMap { if (it.type == ComponentType.GROUPED) listTests(it.tests) else listOf(it) }

/** Marks without needless decimals: 42, 12.5, 36.7. Cut off, not rounded, so that 89.96 never reads as 90. */
fun formatMarks(marks: Double): String = plainNumber(floor(marks * 10 + 1e-6) / 10)

/** Marks converted to the test's share of the course total. */
private fun AssessmentComponent.toScore(marks: Double): Double = if (maxMarks == 0.0) 0.0 else marks / maxMarks * weight

private data class WeightedScore(val score: Double, val weight: Double)

private fun List<WeightedScore>.total() = WeightedScore(sumOf { it.score }, sumOf { it.weight })

private fun List<WeightedScore>.best(count: Int) = sortedByDescending { it.score }.take(count)

/** Scores a component, applying each group's best-of rule. `scoreTest` gives the score of a single test. */
private fun scoreComponent(component: AssessmentComponent, scoreTest: (AssessmentComponent) -> Double): Double {
    if (component.type == ComponentType.STANDALONE) return scoreTest(component)
    val best = component.tests.map { WeightedScore(scoreComponent(it, scoreTest), it.weight) }.best(component.countedTests).total()
    return if (best.weight == 0.0) 0.0 else best.score / best.weight * component.weight
}

/** The score of the marks so far. Pending tests count as 0, or as full marks with `assumeFullMarks`. */
fun componentScore(component: AssessmentComponent, assumeFullMarks: Boolean = false): Double = scoreComponent(component) { test ->
    test.earnedMarks?.let(test::toScore) ?: if (assumeFullMarks) test.weight else 0.0
}

/** The score when pending tests get these marks, by test, or full marks when the student has not picked any. */
fun simulatedScore(components: List<AssessmentComponent>, marks: Map<String, Double>): Double = components.sumOf { component ->
    scoreComponent(component) { test -> test.toScore(test.earnedMarks ?: marks[test.id] ?: test.maxMarks) }
}

/** The lowest and the highest score still possible. */
data class ScoreBounds(val floor: Double, val ceiling: Double)

fun scoreBounds(components: List<AssessmentComponent>) = ScoreBounds(
    floor = components.sumOf { componentScore(it) },
    ceiling = components.sumOf { componentScore(it, assumeFullMarks = true) },
)

/** A score as an unrounded percentage of what the course is marked out of. */
fun scorePercentage(components: List<AssessmentComponent>, score: Double): Double {
    val courseTotal = components.sumOf { it.weight }
    return if (courseTotal > 0) score / courseTotal * 100 else 0.0
}

/** The grade a score earns. Never rounded up first: 89.6% is not a 90. */
fun subjectGrade(components: List<AssessmentComponent>, score: Double, scheme: GradeScheme): GradeBoundary =
    gradeBoundary(scheme, scorePercentage(components, score))

/** What the pending tests of an estimate were given. */
enum class ScoreBasis {
    /** Nothing is pending. */
    FINAL,

    /** The student's target marks, for at least one of them. */
    TARGETS,

    /** The pace of the marks so far. */
    PACE,
}

data class ScoreProjection(val score: Double, val basis: ScoreBasis, val hasMarks: Boolean)

/** Score and weight of the tests with known marks. In a best-of group, only as many as will count. */
private fun sumKnown(component: AssessmentComponent, marksOf: (AssessmentComponent) -> Double?): WeightedScore {
    val nothing = WeightedScore(0.0, 0.0)
    if (component.type == ComponentType.STANDALONE) {
        val marks = marksOf(component)
        return if (marks == null || component.maxMarks == 0.0) nothing else WeightedScore(component.toScore(marks), component.weight)
    }
    val best = component.tests.map { sumKnown(it, marksOf) }.filter { it.weight > 0 }.best(component.countedTests)
    val total = best.total()
    if (total.weight == 0.0) return nothing
    val knownWeight = component.weight * (best.size.toDouble() / component.countedTests)
    return WeightedScore(total.score / total.weight * knownWeight, knownWeight)
}

/**
 * Where a subject is heading. Pending tests use the student's target marks where set, and otherwise
 * the pace of the tests already marked (or of the targets, before any test is marked).
 * Null when there are neither marks nor targets to go on.
 */
fun projectScore(components: List<AssessmentComponent>, targetMarks: Map<String, Double?> = emptyMap()): ScoreProjection? {
    val earned = AssessmentComponent::earnedMarks
    val target = { test: AssessmentComponent -> targetMarks[test.id]?.let { minOf(maxOf(it, 0.0), test.maxMarks) } }
    val tests = listTests(components.filter { it.weight > 0 })
    val pending = tests.filterNot { it.isMarked }
    val hasMarks = pending.size < tests.size
    val hasTargets = pending.any { target(it) != null }
    if (!hasMarks && !hasTargets) return null

    val known = components.map { sumKnown(it, if (hasMarks) earned else target) }.total()
    val pace = if (known.weight > 0) known.score / known.weight else 0.0
    val score = components.sumOf { component ->
        scoreComponent(component) { test -> (test.earnedMarks ?: target(test))?.let(test::toScore) ?: (pace * test.weight) }
    }
    val basis = when {
        pending.isEmpty() -> ScoreBasis.FINAL
        hasTargets -> ScoreBasis.TARGETS
        else -> ScoreBasis.PACE
    }
    return ScoreProjection(score, basis, hasMarks)
}

private fun test(id: String, name: String, marks: Double, earned: Double? = null) =
    AssessmentComponent(id, name, ComponentType.STANDALONE, maxMarks = marks, weight = marks, earnedMarks = earned)

/** Builds components from the mark fields of versions before `components`. */
private fun olderComponents(subject: Subject, settings: GradingSettings?): List<AssessmentComponent> {
    val isLab = subject.type == SubjectType.LAB
    val count = (if (isLab) settings?.labCieCount else settings?.cieCount) ?: 3
    val bestOf = (if (isLab) settings?.labCieBestOf else settings?.cieBestOf) ?: 2
    val cieMarks = (if (isLab) settings?.labCieMaxMarks else settings?.cieMaxMarks) ?: 20.0
    val hasAat = (if (isLab) settings?.labAatEnabled else settings?.aatEnabled) ?: true
    val aatMarks = (if (isLab) settings?.labAatMaxMarks else settings?.aatMaxMarks) ?: 10.0
    val examMarks = (if (isLab) settings?.labMaxExternalMarks else settings?.maxExternalMarks) ?: 50.0
    return buildList {
        add(
            AssessmentComponent(
                id = "legacy-cie",
                name = "CIE (Best $bestOf)",
                type = ComponentType.GROUPED,
                maxMarks = cieMarks * bestOf,
                weight = cieMarks * bestOf,
                selectionRule = "best_$bestOf",
                children = List(count) { test("legacy-cie-$it", "CIE ${it + 1}", cieMarks, subject.cieMarks?.getOrNull(it)) },
            ),
        )
        if (hasAat) add(test("legacy-aat", "AAT / Assignment", aatMarks, subject.aatMarks))
        if (isLab || !subject.labInternalMarks.isNullOrEmpty()) {
            add(test("legacy-lab", "Lab Internal", settings?.labComponentMarks ?: 25.0, subject.labInternalMarks?.firstOrNull()))
        }
        add(test("legacy-see", "Semester End Exam", examMarks))
    }
}

/** A subject's tests, built from its older mark fields when it has none of its own. */
fun componentsOf(subject: Subject, settings: GradingSettings? = null): List<AssessmentComponent> =
    subject.components?.ifEmpty { null } ?: olderComponents(subject, settings)
