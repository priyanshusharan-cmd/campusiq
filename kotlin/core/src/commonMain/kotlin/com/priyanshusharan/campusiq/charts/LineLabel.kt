package com.priyanshusharan.campusiq.charts

import kotlin.math.max
import kotlin.math.min

data class ChartPoint(val x: Double, val y: Double)

data class ChartBox(val left: Double, val top: Double, val width: Double, val height: Double) {
    val right get() = left + width
    val bottom get() = top + height
}

data class LineLabel(
    val left: Double,
    val top: Double,
    /** Whether the line runs through the label, rather than past it. */
    val isOnLine: Boolean,
)

/** Room between the label and anything else. */
private const val GAP = 4.0
private const val STEP = 4.0

/** The empty height between two ranges. Negative when they overlap. */
private fun gapBetween(box: ChartBox, top: Double, bottom: Double) = max(top - box.bottom, box.top - bottom)

/** How close the graph comes to a box, looking only at the part above or below it. */
private fun graphGap(box: ChartBox, graph: List<ChartPoint>): Double {
    val left = box.left - GAP
    val right = box.right + GAP
    return graph.zipWithNext().filter { (start, end) -> end.x >= left && start.x <= right }.minOfOrNull { (start, end) ->
        fun heightAt(x: Double) = if (end.x == start.x) end.y else start.y + (end.y - start.y) * (x - start.x) / (end.x - start.x)
        val from = heightAt(max(left, start.x))
        val to = heightAt(min(right, end.x))
        gapBetween(box, min(from, to), max(from, to))
    } ?: Double.POSITIVE_INFINITY
}

private fun textGap(box: ChartBox, taken: List<ChartBox>): Double =
    taken.filter { it.left < box.right + GAP && it.right > box.left - GAP }.minOfOrNull { gapBetween(box, it.top, it.bottom) } ?: Double.POSITIVE_INFINITY

/**
 * Finds a clear place for the name of a line at `lineY`: on the line and as far right as possible, else just below or
 * above it. `taken` is text that is already there. On a full chart it takes the place with the most room.
 */
fun placeLineLabel(lineY: Double, width: Double, height: Double, area: ChartBox, graph: List<ChartPoint>, taken: List<ChartBox>): LineLabel {
    val tops = listOf(lineY - height / 2, lineY + 2, lineY - height - 2)
    var best = LineLabel(area.left, tops[0], isOnLine = true)
    var bestGap = Double.NEGATIVE_INFINITY
    tops.forEachIndexed { index, top ->
        if (top < area.top || top + height > area.bottom) return@forEachIndexed
        var left = area.right - width
        while (left >= area.left) {
            val box = ChartBox(left, top, width, height)
            val gap = min(graphGap(box, graph), textGap(box, taken))
            if (gap >= GAP) return LineLabel(left, top, isOnLine = index == 0)
            if (gap > bestGap) {
                best = LineLabel(left, top, isOnLine = index == 0)
                bestGap = gap
            }
            left -= STEP
        }
    }
    return best
}
