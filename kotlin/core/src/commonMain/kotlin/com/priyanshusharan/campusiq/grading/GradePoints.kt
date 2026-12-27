package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.text.roundToHundredths

/** A grade, or a whole semester's average, and the credits it weighs. */
data class CreditResult(val points: Double, val credits: Double)

private fun weightedAverage(results: List<CreditResult>): Double {
    val credits = results.sumOf { it.credits }
    return if (credits == 0.0) 0.0 else roundToHundredths(results.sumOf { it.points * it.credits } / credits)
}

fun calcSgpa(courses: List<CreditResult>): Double = weightedAverage(courses)

fun calcCgpa(semesters: List<CreditResult>): Double = weightedAverage(semesters.filter { it.points >= 0 && it.credits > 0 })

/** Approximate, by a common conversion. */
fun cgpaToPercentage(cgpa: Double): Double = roundToHundredths((cgpa - 0.75) * 10).coerceAtLeast(0.0)

data class TargetSgpa(val required: Double, val isAchievable: Boolean, val maxPossibleCgpa: Double)

private const val HIGHEST_SGPA = 10.0

/** The SGPA this semester needs for a target CGPA. */
fun calcTargetSgpa(currentCgpa: Double, targetCgpa: Double, completedCredits: Double, semesterCredits: Double): TargetSgpa {
    if (semesterCredits <= 0) return TargetSgpa(0.0, isAchievable = false, maxPossibleCgpa = currentCgpa)
    val totalCredits = completedCredits + semesterCredits
    val highest = roundToHundredths((currentCgpa * completedCredits + HIGHEST_SGPA * semesterCredits) / totalCredits)
    val exact = (targetCgpa * totalCredits - currentCgpa * completedCredits) / semesterCredits
    // Below zero means the target is already secured, whatever this semester brings.
    val required = roundToHundredths(exact).coerceAtLeast(0.0)
    return TargetSgpa(required, isAchievable = required <= HIGHEST_SGPA, maxPossibleCgpa = highest)
}

fun gpaLabel(gpa: Double): String = when {
    gpa >= 9.5 -> "Outstanding"
    gpa >= 9.0 -> "Excellent"
    gpa >= 8.0 -> "Very good"
    gpa >= 7.0 -> "Good"
    gpa >= 6.0 -> "Above average"
    gpa >= 5.0 -> "Average"
    gpa >= 4.0 -> "Below average"
    else -> "Needs improvement"
}

/** For letters the student's own scale does not have. */
private val COMMON_POINTS = mapOf(
    "S" to 10.0, "O" to 10.0, "A+" to 9.0, "A" to 9.0, "B+" to 8.0, "B" to 8.0, "C" to 7.0, "D" to 6.0, "E" to 4.0, "P" to 4.0, "F" to 0.0,
)

fun gradeToPoint(grade: String, scheme: GradeScheme? = null): Double =
    scheme?.boundaries?.find { it.gradeLetter == grade }?.gradePoints ?: COMMON_POINTS[grade] ?: 0.0
