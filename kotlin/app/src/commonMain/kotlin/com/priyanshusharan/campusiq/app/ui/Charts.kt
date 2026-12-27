package com.priyanshusharan.campusiq.app.ui

import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.*
import androidx.compose.foundation.Canvas
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import com.priyanshusharan.campusiq.attendance.DayMark
import com.priyanshusharan.campusiq.attendance.TrendPoint
import com.priyanshusharan.campusiq.charts.ChartBox
import com.priyanshusharan.campusiq.charts.ChartPoint
import com.priyanshusharan.campusiq.charts.placeLineLabel
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.weekDates
import kotlin.math.ceil
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.plus

private fun LocalDate.monthStart() = LocalDate(year, month, 1)

/** A month of days. `marks` are by date, `legend` explains the ones below the days, so that marking one never moves the others. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MonthCalendar(marks: Map<String, DayMark>, legend: List<DayMark>, startsOnSunday: Boolean, today: LocalDate, initial: LocalDate, onPressDay: (LocalDate) -> Unit) {
    val colors = LocalTheme.current.colors
    var month by remember { mutableStateOf(initial.monthStart()) }
    val next = month.plus(1, DateTimeUnit.MONTH)
    val weeks = remember(month, startsOnSunday) {
        generateSequence(weekDates(month, startsOnSunday)) { week -> week.map { it.plusDays(7) } }.takeWhile { it.first() < next }.toList()
    }
    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("${month.monthName} ${month.year}", Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.H3)
            if (month != today.monthStart()) TodayLink { month = today.monthStart() }
            IconButton(AppIcon.CHEVRON_BACK, "Previous Month", { month = month.plus(-1, DateTimeUnit.MONTH) }, color = colors.textSecondary)
            // The arrow, not its touch area, ends where the text below it does.
            IconButton(AppIcon.CHEVRON_FORWARD, "Next Month", { month = next }, Modifier.offset(x = Space.md), color = colors.textSecondary)
        }
        Row(Modifier.silent()) {
            weeks.first().forEach { Text(it.dayName.take(1), Modifier.weight(1f), variant = TextVariant.SMALL_SEMIBOLD, color = colors.textSecondary, align = TextAlign.Center) }
        }
        for (week in weeks) {
            Row {
                for (day in week) {
                    if (day < month || day >= next) Box(Modifier.weight(1f)) else Day(day, marks[day.toString()], day == today, Modifier.weight(1f)) { onPressDay(day) }
                }
            }
        }
        FlowRow(Modifier.padding(top = Space.sm), Arrangement.spacedBy(14.dp)) {
            for (mark in legend) {
                val disc = mark.disc(colors)
                Row(Modifier.heightIn(min = 28.dp), Arrangement.spacedBy(6.dp), Alignment.CenterVertically) {
                    Box(Modifier.size(12.dp).disc(disc))
                    Text(mark.legend, variant = TextVariant.SMALL, color = colors.textSecondary)
                }
            }
        }
    }
}

private fun Modifier.disc(disc: DayDisc?) = clip(CircleShape).background(disc?.fill?.toColor() ?: Color.Transparent).border(2.dp, disc?.ring?.toColor() ?: Color.Transparent, CircleShape)

@Composable
private fun Day(day: LocalDate, mark: DayMark?, isToday: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val colors = LocalTheme.current.colors
    val disc = mark?.disc(colors)
    val spoken = listOfNotNull("${day.dayName} ${day.day} ${day.monthName}", if (isToday) "today" else null, mark?.label).joinToString(", ")
    Box(modifier.pressableRow(spoken, onClick = onClick).padding(vertical = 3.dp), Alignment.Center) {
        Box(Modifier.size(34.dp).disc(disc), Alignment.Center) {
            Text(
                day.day.toString(), variant = if (disc != null || isToday) TextVariant.SMALL_SEMIBOLD else TextVariant.SMALL, tabular = true, maxScale = 1.2f,
                color = disc?.text ?: if (isToday) colors.primary else colors.textSecondary, strike = disc?.strike == true,
            )
        }
    }
}

private const val PAD_TOP = 22.0
private const val PAD_BOTTOM = 26.0
private const val PAD_SIDE = 22.0

/** Axis labels closer than this would overlap. */
private const val LABEL_WIDTH = 46.0
private const val LABEL_HEIGHT = 15.0
private const val VALUE_OFFSET = 23.0
private const val MONTH_OFFSET = 18.0

/** The target's name may grow with the student's text size up to this, so it still fits between the values. */
private const val TARGET_TEXT_LIMIT = 1.3f

/** Enough for the target's name, with a little room before the dashes start again. */
private const val LETTER_WIDTH = 7.4
private const val TARGET_PADDING = 10.0

/** One straight-line series with direct labels. Straight, because curves suggest values between points. */
@Composable
fun TrendChart(points: List<TrendPoint>, min: Double, max: Double, format: (Double) -> String, summary: String, target: Pair<Double, String>? = null, height: Double = 170.0) {
    val colors = LocalTheme.current.colors
    val fontScale = LocalDensity.current.fontScale.toDouble().coerceAtLeast(1.0)
    BoxWithConstraints(Modifier.fillMaxWidth().height(height.dp).readAs(summary)) {
        val width = maxWidth.value.toDouble()
        val plotWidth = (width - PAD_SIDE * 2).coerceAtLeast(1.0)
        val last = points.lastIndex
        fun x(index: Int) = PAD_SIDE + if (points.size == 1) plotWidth / 2 else plotWidth * index / last
        fun y(value: Double) = PAD_TOP + (1 - (value.coerceIn(min, max) - min) / (max - min)) * (height - PAD_TOP - PAD_BOTTOM)
        fun hasValue(index: Int) = index == last || index == 0 || points.size <= 6
        val labelEvery = ceil(points.size * LABEL_WIDTH / plotWidth).toInt().coerceAtLeast(1)
        Canvas(Modifier.matchParentSize()) {
            fun at(index: Int) = Offset(x(index).dp.toPx(), y(points[index].value).dp.toPx())
            if (target != null) {
                val lineY = y(target.first).dp.toPx()
                drawLine(colors.textTertiary.toColor(), Offset(0f, lineY), Offset(size.width, lineY), 1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 5.dp.toPx())))
            }
            val line = Path().apply { points.indices.forEach { index -> at(index).let { if (index == 0) moveTo(it.x, it.y) else lineTo(it.x, it.y) } } }
            drawPath(line, colors.primary.toColor(), style = Stroke(3.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
            points.indices.forEach { index ->
                val radius = (if (index == last) 6 else 4).dp.toPx()
                drawCircle((if (index == last) colors.primary else colors.surface).toColor(), radius, at(index))
                drawCircle(colors.primary.toColor(), radius, at(index), style = Stroke(2.5.dp.toPx()))
            }
        }
        if (target != null) {
            val scale = fontScale.coerceAtMost(TARGET_TEXT_LIMIT.toDouble())
            val labelWidth = ceil((target.second.length * LETTER_WIDTH + TARGET_PADDING) * scale)
            val values = points.indices.filter(::hasValue).map { ChartBox(x(it) - LABEL_WIDTH / 2, y(points[it].value) - VALUE_OFFSET, LABEL_WIDTH, LABEL_HEIGHT * fontScale) }
            val place = placeLineLabel(
                y(target.first), labelWidth, ceil(LABEL_HEIGHT * scale), ChartBox(0.0, 0.0, width, height - MONTH_OFFSET),
                points.indices.map { ChartPoint(x(it), y(points[it].value)) }, values,
            )
            Text(
                target.second, Modifier.offset(place.left.dp, place.top.dp).width(labelWidth.dp).background(if (place.isOnLine) colors.surface.toColor() else Color.Transparent),
                variant = TextVariant.CAPTION, color = colors.textSecondary, align = TextAlign.Center, maxLines = 1, maxScale = TARGET_TEXT_LIMIT,
            )
        }
        points.forEachIndexed { index, point ->
            val label = Modifier.offset(x = (x(index) - LABEL_WIDTH / 2).dp).width(LABEL_WIDTH.dp)
            if (hasValue(index)) Text(format(point.value), label.offset(y = (y(point.value) - VALUE_OFFSET).dp), variant = TextVariant.CAPTION, align = TextAlign.Center, tabular = true)
            if (index == last || (index % labelEvery == 0 && last - index >= labelEvery)) {
                Text(point.label, label.offset(y = (height - MONTH_OFFSET).dp), variant = TextVariant.CAPTION, color = colors.textSecondary, align = TextAlign.Center, maxLines = 1)
            }
        }
    }
}
