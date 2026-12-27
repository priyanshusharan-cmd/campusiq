package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.GradingSettings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.text.fixedDecimals
import kotlin.math.floor

/** An honest estimate of this semester's SGPA, with what it assumes. */
data class SgpaProjection(
    /** Null when there is nothing to base an estimate on. */
    val value: Double?,
    /** The highest SGPA still possible. Null when no subject carries credits. */
    val best: Double?,
    /** Null without marks and targets. `FINAL` once the result is in, or every test of every subject is marked. */
    val basis: ScoreBasis?,
    /** Subjects with at least one mark. */
    val assessedSubjects: Int,
    /** Subjects `value` is worked out from: those with a mark or a target. */
    val includedSubjects: Int,
    /** Subjects that carry credits. */
    val totalSubjects: Int,
)

private data class SubjectOutlook(val best: CreditResult, val expected: CreditResult?, val projection: ScoreProjection?)

private fun outlookOf(subject: Subject, scheme: GradeScheme, settings: GradingSettings?): SubjectOutlook {
    val components = componentsOf(subject, settings)
    fun resultOf(score: Double) = CreditResult(subjectGrade(components, score, scheme).gradePoints, subject.credits)
    val projection = projectScore(components, subject.targetMarks.orEmpty())
    return SubjectOutlook(resultOf(scoreBounds(components).ceiling), projection?.let { resultOf(it.score) }, projection)
}

/** `finalSgpa` is the semester's actual SGPA, once its results are in. */
fun projectSgpa(subjects: List<Subject>, scheme: GradeScheme, settings: GradingSettings? = null, finalSgpa: Double? = null): SgpaProjection {
    val outlooks = subjects.filter { it.credits > 0 }.map { outlookOf(it, scheme, settings) }
    val expected = outlooks.mapNotNull { it.expected }
    val projections = outlooks.mapNotNull { it.projection }
    val basis = when {
        finalSgpa != null -> ScoreBasis.FINAL
        projections.isEmpty() -> null
        projections.any { it.basis == ScoreBasis.TARGETS } -> ScoreBasis.TARGETS
        projections.size == outlooks.size && projections.all { it.basis == ScoreBasis.FINAL } -> ScoreBasis.FINAL
        else -> ScoreBasis.PACE
    }
    return SgpaProjection(
        value = finalSgpa ?: if (expected.isEmpty()) null else calcSgpa(expected),
        best = finalSgpa ?: if (outlooks.isEmpty()) null else calcSgpa(outlooks.map { it.best }),
        basis = basis,
        assessedSubjects = projections.count { it.hasMarks },
        includedSubjects = expected.size,
        totalSubjects = outlooks.size,
    )
}

/** An estimate with one decimal. Cut off, not rounded, so it never promises more than there is. */
fun formatEstimate(sgpa: Double): String {
    val cut = floor(sgpa * 10 + FLOAT_NOISE) / 10
    return if (cut == 10.0) "10" else fixedDecimals(cut, 1)
}

/** This semester's SGPA as every screen and report shows it: exact once it is final, otherwise an estimate. */
fun formatProjectedSgpa(value: Double?, basis: ScoreBasis?): String = when {
    value == null -> "–"
    basis == ScoreBasis.FINAL -> fixedDecimals(value, 2)
    else -> formatEstimate(value)
}

/** What an estimate assumes about the marks that are not in yet. */
fun basisWords(basis: ScoreBasis?): String = when (basis) {
    ScoreBasis.FINAL -> "all your marks are in"
    ScoreBasis.TARGETS -> "at your target marks"
    ScoreBasis.PACE -> "at your current scores"
    null -> "add your first marks to see it"
}

/** What an expected SGPA rests on and how high it can still go: "at your current scores, 9.5 at best". */
fun describeProjection(projection: SgpaProjection): String = with(projection) {
    if (basis == null || basis == ScoreBasis.FINAL) return basisWords(basis)
    val scope = if (includedSubjects < totalSubjects) " in $includedSubjects of $totalSubjects subjects" else ""
    return "${basisWords(basis)}$scope${best?.let { ", ${formatEstimate(it)} at best" }.orEmpty()}"
}
