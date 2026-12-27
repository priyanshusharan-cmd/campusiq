package com.priyanshusharan.campusiq.timetable

import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.schedule.MINUTES_PER_DAY
import com.priyanshusharan.campusiq.schedule.MinuteRange
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.toMinuteRange
import kotlinx.datetime.LocalDateTime

private const val HOUR = 60

/** Shorter gaps are breaks between classes, not free time. */
private const val SHORTEST_FREE = 30

/** Keeps a class with broken times visible. */
private const val SHORTEST_CLASS = 15

data class PlacedClass<T>(
    val item: T,
    val range: MinuteRange,
    /** Position among the classes that overlap, from the left. */
    val lane: Int,
    /** How many classes share the width. */
    val lanes: Int,
)

data class TimelineSpan(
    /** Whole hours to show, in minutes after midnight. Ends after 24:00 for overnight colleges. */
    val window: MinuteRange,
    /** Where the current time falls, or null when it is outside the college day. */
    val now: Int?,
)

private fun floorToHour(minute: Int) = minute.floorDiv(HOUR) * HOUR
private fun ceilToHour(minute: Int) = -floorToHour(-minute)

/**
 * From the first class to the end of the last one, in whole hours. While college is open the current
 * time is included, so the sun stays in view. Without classes, the whole college day.
 */
fun timelineSpan(slots: List<TimeSlot>, collegeHours: TimeSlot, now: LocalDateTime?): TimelineSpan {
    val college = toMinuteRange(collegeHours, collegeHours)
    val ranges = slots.map { toMinuteRange(it, collegeHours) }.ifEmpty { listOf(college) }
    val opens = minOf(college.start, ranges.minOf { it.start })
    val closes = maxOf(college.end, ranges.maxOf { it.end })
    val nowMinute = now?.minuteOfDay?.let { minute -> listOf(minute, minute + MINUTES_PER_DAY).find { it in opens..closes } }
    val points = ranges.flatMap { listOf(it.start, it.end) } + listOfNotNull(nowMinute)
    val start = floorToHour(points.min())
    return TimelineSpan(MinuteRange(start, maxOf(ceilToHour(points.max()), start + HOUR)), nowMinute)
}

private const val HOUR_HEIGHT = 66.0
private const val TALLEST_HOUR = 100.0

/** Two lines of text and the space around a block. */
private const val FULL_CLASS_HEIGHT = 54.0

/** Points per hour. Short classes make the day taller, up to a limit, so their text still fits. */
fun hourHeight(ranges: List<MinuteRange>): Double {
    val shortest = minOf(HOUR, ranges.minOfOrNull { it.end - it.start } ?: HOUR)
    return (FULL_CLASS_HEIGHT * HOUR / shortest).coerceIn(HOUR_HEIGHT, TALLEST_HOUR)
}

fun hourMarks(window: MinuteRange): List<Int> = (window.start..window.end step HOUR).toList()

/** Puts overlapping classes side by side, using as few lanes as possible. */
fun <T> placeClasses(items: List<T>, collegeHours: TimeSlot, slotOf: (T) -> TimeSlot): List<PlacedClass<T>> {
    val sorted = items.map { item ->
        val range = toMinuteRange(slotOf(item), collegeHours)
        item to MinuteRange(range.start, maxOf(range.end, range.start + SHORTEST_CLASS))
    }.sortedWith(compareBy({ it.second.start }, { -it.second.end }))

    // Runs in which each class overlaps another one of the same run.
    val runs = mutableListOf<MutableList<Pair<T, MinuteRange>>>()
    var runEnd = Int.MIN_VALUE
    for (placed in sorted) {
        if (placed.second.start < runEnd) runs.last() += placed else runs += mutableListOf(placed)
        runEnd = maxOf(runEnd, placed.second.end)
    }
    return runs.flatMap { run ->
        val laneEnds = mutableListOf<Int>()
        val lanes = run.map { (_, range) ->
            val free = laneEnds.indexOfFirst { it <= range.start }
            if (free < 0) laneEnds += range.end else laneEnds[free] = range.end
            if (free < 0) laneEnds.lastIndex else free
        }
        run.zip(lanes) { (item, range), lane -> PlacedClass(item, range, lane, laneEnds.size) }
    }
}

/** Stretches of time without a class, in order. */
fun freeGaps(taken: List<MinuteRange>, window: MinuteRange): List<MinuteRange> {
    val gaps = mutableListOf<MinuteRange>()
    var free = window.start
    for (range in taken.sortedBy { it.start } + MinuteRange(window.end, window.end)) {
        if (range.start - free >= SHORTEST_FREE) gaps += MinuteRange(free, range.start)
        free = maxOf(free, range.end)
    }
    return gaps
}

/** Cuts a gap at whole hours, so each piece is a natural time to start a class. */
fun splitIntoSlots(gap: MinuteRange): List<MinuteRange> {
    val hours = generateSequence(ceilToHour(gap.start + SHORTEST_FREE)) { it + HOUR }.takeWhile { gap.end - it >= SHORTEST_FREE }
    val cuts = listOf(gap.start) + hours
    return cuts.mapIndexed { index, cut -> MinuteRange(cut, cuts.getOrNull(index + 1) ?: gap.end) }
}

fun isFreeAt(minute: Int, taken: List<MinuteRange>): Boolean = taken.none { it.overlaps(MinuteRange(minute, minute + 1)) }

/** How light it is outside by hour, from 0 at night through 1 at sunrise and sunset to 3 at midday. */
private val DAYLIGHT = listOf(5.0 to 0.0, 6.5 to 1.0, 9.0 to 1.0, 11.0 to 2.0, 12.5 to 3.0, 14.0 to 2.0, 16.0 to 1.0, 18.5 to 1.0, 20.5 to 0.0)

fun daylight(minute: Int): Double {
    val hour = (minute % MINUTES_PER_DAY) / 60.0
    val next = DAYLIGHT.indexOfFirst { it.first > hour }
    if (next <= 0) return 0.0
    val (fromHour, fromLight) = DAYLIGHT[next - 1]
    val (toHour, toLight) = DAYLIGHT[next]
    return fromLight + (hour - fromHour) / (toHour - fromHour) * (toLight - fromLight)
}
