package com.priyanshusharan.campusiq.text

import kotlin.math.floor

fun capitalise(text: String): String = text.replaceFirstChar { it.uppercase() }

/** "1 class", "3 classes". */
fun countOf(count: Int, one: String, many: String = "${one}s"): String = "$count ${if (count == 1) one else many}"

fun countOf(count: Double, one: String, many: String = "${one}s"): String = "${plainNumber(count)} ${if (count == 1.0) one else many}"

/** Joins words the way a sentence does: "a, b and c". */
fun joinWithAnd(parts: List<String>): String =
    if (parts.size < 2) parts.joinToString("") else "${parts.dropLast(1).joinToString(", ")} and ${parts.last()}"

/** "85%". Shows one decimal when rounding would hide that the target is missed, such as 84.6% against 85%. */
fun formatPercent(percentage: Double, target: Double): String {
    val rounded = roundHalfUp(percentage)
    val hidesShortfall = percentage < target && rounded >= target
    return if (hidesShortfall) "${fixedDecimals(floor(percentage * 10) / 10, 1)}%" else "${plainNumber(rounded)}%"
}
