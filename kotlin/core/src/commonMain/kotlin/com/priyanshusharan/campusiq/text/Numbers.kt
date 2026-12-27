package com.priyanshusharan.campusiq.text

import kotlin.math.abs
import kotlin.math.floor

/**
 * Numbers behave here as in the TypeScript app, so both show a student the same figure.
 * Kotlin's own `round` sends 2.5 to 2 and its text for 75.0 is "75.0".
 */

/** The nearest whole number. A half goes up. */
fun roundHalfUp(value: Double): Double {
    val whole = floor(value)
    return if (value - whole >= 0.5) whole + 1 else whole
}

/** To hundredths, for percentages and grade point averages. */
fun roundToHundredths(value: Double): Double = roundHalfUp(value * 100) / 100

/** "75" for 75.0 and "66.7" for 66.7. */
fun plainNumber(value: Double): String =
    if (value == floor(value) && abs(value) < 1e15) value.toLong().toString() else value.toString()

/** Always with this many decimals (1 to 3): "8.40". Rounds the exact value, so 1.45, which is stored as a little less, gives "1.4". */
fun fixedDecimals(value: Double, decimals: Int): String {
    require(decimals in 1..3)
    var scale = 1
    repeat(decimals) { scale *= 10 }
    val size = abs(value)
    var whole = floor(size).toLong()
    val fraction = size - whole
    val scaled = fraction * scale
    var digits = floor(scaled).toLong()
    val rest = scaled - digits
    if (rest > 0.5 || (rest == 0.5 && productError(fraction, scale.toDouble(), scaled) >= 0)) digits++
    if (digits == scale.toLong()) {
        digits = 0
        whole++
    }
    return "${if (value < 0) "-" else ""}$whole.${digits.toString().padStart(decimals, '0')}"
}

/** What multiplying `a` by a small whole number lost to rounding. Splits `a` in two halves whose products are exact. */
private fun productError(a: Double, small: Double, product: Double): Double {
    val shifted = a * 134217729.0
    val high = shifted - (shifted - a)
    val low = a - high
    return (high * small - product) + low * small
}

private val LEADING_NUMBER = Regex("""^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)""")
private val LEADING_WHOLE_NUMBER = Regex("""^\s*([+-]?\d+)""")

/** The number a text starts with, or null. Marks and credits are saved as the text a student typed, such as "4 credits". */
fun leadingNumber(text: String): Double? = LEADING_NUMBER.find(text)?.groupValues?.get(1)?.toDoubleOrNull()

fun leadingWholeNumber(text: String): Int? = LEADING_WHOLE_NUMBER.find(text)?.groupValues?.get(1)?.toIntOrNull()

private val NUMBER = Regex("""^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$""")

/** The number a text is as a whole, unlike [leadingNumber]. "3 credits" is not one. */
fun wholeTextNumber(text: String): Double? = if (NUMBER.matches(text)) text.trim().toDoubleOrNull() else null
