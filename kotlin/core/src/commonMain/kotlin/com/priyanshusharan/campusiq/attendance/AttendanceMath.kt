package com.priyanshusharan.campusiq.attendance

import com.priyanshusharan.campusiq.model.UNLIMITED
import com.priyanshusharan.campusiq.text.roundHalfUp

/** Percentage to two decimals. No classes yet counts as 100. */
fun attendancePercentage(present: Int, total: Int): Double =
    if (total == 0) 100.0 else roundHalfUp(present.toDouble() / total * 10_000) / 100

/** Targets are kept to hundredths of a percent, so 66.7 or 82.35 stays exact in whole numbers. */
private const val FULL_CLASS = 100L * 100L

private fun requiredPerClass(target: Double): Long = roundHalfUp(target * 100).toLong()

/** How far the classes attended are above (or below) what the target requires. */
private fun margin(present: Int, total: Int, required: Long): Long = present * FULL_CLASS - total * required

/** The most further classes that can be missed while staying at or above the target. No limit for a 0% target. */
fun canMiss(present: Int, total: Int, target: Double): Int {
    val required = requiredPerClass(target)
    if (required <= 0) return UNLIMITED
    return margin(present, total, required).floorDiv(required).coerceAtLeast(0).toInt()
}

/** The fewest classes in a row to attend to reach the target. `UNLIMITED` when it can no longer be reached. */
fun needToAttend(present: Int, total: Int, target: Double): Int {
    val required = requiredPerClass(target)
    val margin = margin(present, total, required)
    if (margin >= 0) return 0
    if (required >= FULL_CLASS) return UNLIMITED
    val gain = FULL_CLASS - required
    return ((-margin + gain - 1) / gain).toInt()
}

/** Where a subject stands after some more classes. */
data class Simulation(val present: Int, val total: Int) {
    val percentage: Double get() = attendancePercentage(present, total)
}

fun simulateMissing(present: Int, total: Int, count: Int) = Simulation(present, total + count)

fun simulateAttending(present: Int, total: Int, count: Int) = Simulation(present + count, total + count)

enum class SkipKind {
    /** No classes counted yet. */
    NEW,

    /** Two or more misses left. */
    SAFE,

    /** Exactly one miss left. */
    LAST,

    /** At or above the target, but the next miss goes below it. */
    LOCKED,

    /** Below the target. */
    RECOVER,
}

data class SkipVerdict(
    val kind: SkipKind,
    val canMiss: Int,
    val needToAttend: Int,
    /** Not meaningful while `kind` is `NEW`. */
    val percentage: Double,
    /** The percentage after missing one more class. */
    val ifSkipped: Double,
)

/** The answer to "can I skip the next class?". */
fun skipVerdict(present: Int, total: Int, target: Double): SkipVerdict {
    val misses = canMiss(present, total, target)
    val needed = needToAttend(present, total, target)
    val kind = when {
        total == 0 -> SkipKind.NEW
        needed > 0 -> SkipKind.RECOVER
        misses == 0 -> SkipKind.LOCKED
        misses == 1 -> SkipKind.LAST
        else -> SkipKind.SAFE
    }
    return SkipVerdict(kind, misses, needed, attendancePercentage(present, total), attendancePercentage(present, total + 1))
}

enum class AttendanceHealth { EXCELLENT, GOOD, ABOVE_TARGET, AT_RISK, CRITICAL }

fun attendanceHealth(percentage: Double, target: Double): AttendanceHealth = when {
    // Checked first: 86% is not "good" for a student whose target is 90%.
    percentage < target -> AttendanceHealth.CRITICAL
    percentage >= 95 -> AttendanceHealth.EXCELLENT
    percentage >= 85 -> AttendanceHealth.GOOD
    percentage >= target + 5 -> AttendanceHealth.ABOVE_TARGET
    else -> AttendanceHealth.AT_RISK
}
