package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.GradingSettings
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.roundHalfUp
import kotlin.math.abs

/** The college's marking rules as a form: what is typed, whether it adds up, and how it is saved. Null while a field is empty. */
data class MarkingRules(
    val tests: Double?,
    /** How many of the tests count, best ones first. */
    val bestOf: Double?,
    val testMarks: Double?,
    val hasAssignment: Boolean,
    val assignmentMarks: Double?,
    /** Only for lab subjects. */
    val labMarks: Double?,
    val examMarks: Double?,
) {
    val testTotal get() = (bestOf ?: 0.0) * (testMarks ?: 0.0)
    val assignmentTotal get() = if (hasAssignment) assignmentMarks ?: 0.0 else 0.0
    val internal get() = testTotal + assignmentTotal + (labMarks ?: 0.0)
    val total get() = internal + (examMarks ?: 0.0)
}

enum class RulesField { TESTS, BEST_OF, TEST_MARKS, ASSIGNMENT, LAB, EXAM }

/** What every course has to add up to. */
const val COURSE_TOTAL = 100.0
const val MOST_TESTS = 10

fun theoryRules(s: GradingSettings) =
    MarkingRules(s.cieCount.toDouble(), s.cieBestOf.toDouble(), s.cieMaxMarks, s.aatEnabled, s.aatMaxMarks, null, s.maxExternalMarks)

fun labRules(s: GradingSettings) =
    MarkingRules(s.labCieCount.toDouble(), s.labCieBestOf.toDouble(), s.labCieMaxMarks, s.labAatEnabled, s.labAatMaxMarks, s.labComponentMarks, s.labMaxExternalMarks)

private val Double?.isMissing get() = this == null || this == 0.0

/** What is wrong with each field. Empty when the rules can be saved, apart from their total. */
fun findRuleProblems(rules: MarkingRules, isLab: Boolean): Map<RulesField, String> = buildMap {
    val tests = rules.tests ?: 0.0
    val bestOf = rules.bestOf ?: 0.0
    if (tests == 0.0 || tests > MOST_TESTS) put(RulesField.TESTS, "Enter 1 to $MOST_TESTS.")
    if (bestOf == 0.0) put(RulesField.BEST_OF, "Enter 1 or more.")
    else if (tests != 0.0 && bestOf > tests) put(RulesField.BEST_OF, "At most ${plainNumber(tests)}, the number of tests.")
    if (rules.testMarks.isMissing) put(RulesField.TEST_MARKS, "Enter the marks for one test.")
    if (rules.hasAssignment && rules.assignmentMarks.isMissing) put(RulesField.ASSIGNMENT, "Enter the marks, or turn assignments off.")
    if (isLab && rules.labMarks == null) put(RulesField.LAB, "Enter the lab marks, or 0.")
    if (rules.examMarks.isMissing) put(RulesField.EXAM, "Enter the marks for the final exam.")
}

/** Why rules cannot be saved because of their sum, or null when they add up. */
fun describeTotalProblem(total: Double): String? {
    if (total == COURSE_TOTAL) return null
    val difference = plainNumber(roundHalfUp(abs(COURSE_TOTAL - total) * 10) / 10)
    val goal = "It has to add up to ${plainNumber(COURSE_TOTAL)}."
    return if (total > COURSE_TOTAL) "That is $difference too many. $goal" else "$difference marks are missing. $goal"
}

fun canSaveRules(rules: MarkingRules, isLab: Boolean) = findRuleProblems(rules, isLab).isEmpty() && describeTotalProblem(rules.total) == null

/** Only call with rules that can be saved: empty fields become 0. */
fun Settings.withRules(theory: MarkingRules, lab: MarkingRules): Settings = copy(
    cieCount = theory.tests.toCount(),
    cieBestOf = theory.bestOf.toCount(),
    cieMaxMarks = theory.testMarks ?: 0.0,
    aatEnabled = theory.hasAssignment,
    aatMaxMarks = theory.assignmentMarks ?: 0.0,
    maxInternalMarks = theory.internal,
    maxExternalMarks = theory.examMarks ?: 0.0,
    labCieCount = lab.tests.toCount(),
    labCieBestOf = lab.bestOf.toCount(),
    labCieMaxMarks = lab.testMarks ?: 0.0,
    labAatEnabled = lab.hasAssignment,
    labAatMaxMarks = lab.assignmentMarks ?: 0.0,
    labComponentMarks = lab.labMarks ?: 0.0,
    labMaxInternalMarks = lab.internal,
    labMaxExternalMarks = lab.examMarks ?: 0.0,
)

private fun Double?.toCount() = maxOf(1, (this ?: 0.0).toInt())
