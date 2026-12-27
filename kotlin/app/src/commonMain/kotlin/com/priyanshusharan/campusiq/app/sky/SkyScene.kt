package com.priyanshusharan.campusiq.app.sky

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import com.priyanshusharan.campusiq.today.SunPosition
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlinx.datetime.LocalTime

private val SUN = Color(0xFFFFD23F)
private val GLOW = Color(0xFFFFE27A)

/** The path of the sun over the campus. */
private class Arc(val left: Float, val right: Float, val base: Float, val peak: Float) {
    fun point(t: Float): Offset {
        val control = peak * 2 - base
        return Offset(left + (right - left) * t, (1 - t) * (1 - t) * base + 2 * t * (1 - t) * control + t * t * base)
    }

    fun path(until: Float = 1f) = Path().apply {
        moveTo(left, base)
        val end = point(until)
        quadraticTo(left + (right - left) / 2 * until, base + (peak * 2 - base * 2) * until, end.x, end.y)
    }
}

/** The college day as a landscape: the campus under a sky that follows the time of day. Decorative; every fact it shows is also text. */
@Composable
fun SkyScene(sky: Sky, time: LocalTime, sun: SunPosition?, dimmed: Boolean, modifier: Modifier = Modifier) {
    val palette = remember(sky, dimmed) { skyPalette(sky, dimmed) }
    val white = remember(dimmed) { skyColor("FFFFFF", dimmed) }
    Canvas(modifier) {
        // Drawn in the same units as the layout, whatever the screen's density.
        scale(density, pivot = Offset.Zero) { scene(size.width / density, size.height / density, sky, time, sun, palette, white, dimmed) }
    }
}

private fun DrawScope.scene(width: Float, height: Float, sky: Sky, time: LocalTime, sun: SunPosition?, palette: SkyPalette, white: Color, dimmed: Boolean) {
    val ground = height - 40
    val centre = width / 2
    val arc = Arc(24f, width - 24, ground - 82, ground - 164)
    val air = Brush.verticalGradient(0f to palette.sky[0], 0.55f to palette.sky[1], 0.92f to palette.sky[2], startY = 0f, endY = height)
    drawRect(air, size = Size(width, height))

    if (sky == Sky.NIGHT) nightSky(width, height, ground)
    if (sky == Sky.CLOUDY || sky == Sky.RAIN) overcast(sky == Sky.RAIN, width, height, centre, ground, palette, white, dimmed)
    if (sun != null && sky != Sky.NIGHT) sunPath(arc, sun, palette)
    if (sky == Sky.DAY) {
        at(width - 128, arc.base - 34, 1f) { cloud(white.copy(alpha = 0.95f)) }
        at(-18f, arc.base - 6, 0.8f) { cloud(white.copy(alpha = 0.9f)) }
    }

    hill(palette.hills[0], width, height, ground - 44) {
        cubicTo(width * 0.18f, ground - 84, width * 0.34f, ground - 60, width * 0.5f, ground - 52)
        cubicTo(width * 0.66f, ground - 44, width * 0.84f, ground - 92, width, ground - 56)
    }
    at(centre - 114, ground - 74, 1.2f) { campus(palette, time) }
    at(centre - 176, ground - 58, 1.15f) { tree(palette.treeLeft, palette.trunk) }
    at(centre + 122, ground - 66, 1.3f) { tree(palette.treeRight, palette.trunk) }
    hill(palette.hills[1], width, height, ground - 2) {
        cubicTo(width * 0.22f, ground - 22, width * 0.4f, ground + 2, width * 0.58f, ground - 8)
        cubicTo(width * 0.76f, ground - 18, width * 0.88f, ground - 24, width, ground - 6)
    }
    hill(palette.hills[2], width, height, ground + 20) { cubicTo(width * 0.3f, ground + 2, width * 0.6f, ground + 26, width, ground + 8) }
}

private fun DrawScope.hill(color: Color, width: Float, height: Float, start: Float, ridge: Path.() -> Unit) = drawPath(
    Path().apply {
        moveTo(0f, start)
        ridge()
        lineTo(width, height)
        lineTo(0f, height)
        close()
    },
    color,
)

/** Fractions of the golden ratio spread points evenly without visible rows or columns. */
private fun spread(index: Int, step: Double): Float = (index * step % 1).toFloat()

/** Heavy clouds behind the name of a subject below its target, soft enough to read over. */
private fun DrawScope.overcast(isRain: Boolean, width: Float, height: Float, centre: Float, ground: Float, palette: SkyPalette, white: Color, dimmed: Boolean) {
    val dark = if (isRain) skyColor("566C86", dimmed) else palette.sky[0]
    val middle = if (isRain) skyColor("5F7690", dimmed) else palette.sky[0]
    at(centre - 170, height * 0.06f, 2f) { cloud(dark.copy(alpha = if (isRain) 0.7f else 0.45f)) }
    at(centre + 40, height * 0.2f, 1.7f) { cloud(middle.copy(alpha = if (isRain) 0.75f else 0.4f)) }
    at(centre - 190, ground - 116, if (isRain) 1.5f else 1.3f) { cloud(white.copy(alpha = if (isRain) 0.55f else 0.85f)) }
    if (!isRain) {
        at(width - 120, ground - 112, 1.1f) { cloud(white.copy(alpha = 0.85f)) }
        return
    }
    for (index in 1..(width / 11).toInt()) {
        val start = Offset(spread(index, 0.754877666) * width, height * (0.52f + spread(index, 0.569840291) * 0.32f))
        drawLine(Color.White.copy(alpha = 0.5f), start, start + Offset(-5f, 15f), 2f, StrokeCap.Round)
    }
}

private fun DrawScope.nightSky(width: Float, height: Float, ground: Float) {
    repeat((width / 9).roundToInt()) { i ->
        val place = Offset(spread(i + 1, 0.754877666) * width, spread(i + 1, 0.569840291) * height * 0.62f)
        drawCircle(Color.White, if (i % 6 == 0) 1.5f else 0.8f, place, alpha = 0.3f + i % 4 * 0.13f)
    }
    val moon = Offset(width - 84, ground - 170)
    drawCircle(Color(0xFFF4EFD6), 46f, moon, alpha = 0.12f)
    drawCircle(Color(0xFFF7F1D5), 30f, moon)
    drawCircle(Color(0xFFE4DCB8), 5f, moon + Offset(-9f, -7f))
    drawCircle(Color(0xFFE4DCB8), 6f, moon + Offset(7f, 9f))
}

private fun DrawScope.sunPath(arc: Arc, sun: SunPosition, palette: SkyPalette) {
    val now = sun.sun.toFloat()
    drawPath(arc.path(), Color.White, alpha = 0.85f, style = Stroke(2.5f, cap = StrokeCap.Round, pathEffect = PathEffect.dashPathEffect(floatArrayOf(1f, 8f))))
    if (now > 0) drawPath(arc.path(now), Color.White, style = Stroke(3.5f, cap = StrokeCap.Round))
    for (stop in sun.stops) {
        val place = arc.point(stop.toFloat())
        drawCircle(if (stop <= sun.sun) Color.White else palette.sky[0], 7f, place)
        drawCircle(Color.White, 7f, place, style = Stroke(3f))
    }
    val place = arc.point(now)
    drawCircle(GLOW, 28f, place, alpha = 0.3f)
    drawCircle(GLOW, 21f, place, alpha = 0.5f)
    drawCircle(SUN, 14.5f, place)
}

private fun DrawScope.box(color: Color, x: Float, y: Float, width: Float, height: Float, corner: Float = 0f) =
    drawRoundRect(color, Offset(x, y), Size(width, height), CornerRadius(corner))

/** A doorway with a round top. */
private fun DrawScope.arch(color: Color, x: Float, top: Float, width: Float, bottom: Float) = drawPath(
    Path().apply {
        moveTo(x, bottom)
        lineTo(x, top)
        arcTo(androidx.compose.ui.geometry.Rect(x, top - width / 2, x + width, top + width / 2), 180f, 180f, forceMoveTo = false)
        lineTo(x + width, bottom)
        close()
    },
    color,
)

private fun DrawScope.dome(cx: Float, y: Float, r: Float, palette: SkyPalette) {
    val shape = Path().apply {
        moveTo(cx - r, y)
        relativeCubicTo(0f, -r * 0.95f, r * 0.55f, -r * 1.25f, r, -r * 1.65f)
        relativeCubicTo(r * 0.45f, r * 0.4f, r, r * 0.7f, r, r * 1.65f)
        close()
    }
    drawPath(shape, palette.dome)
    box(palette.trim, cx - r - 2, y - 1, r * 2 + 4, 4f, 1f)
    drawLine(palette.trim, Offset(cx, y - r * 1.6f), Offset(cx, y - r * 2.15f), 1.8f, StrokeCap.Round)
}

private fun DrawScope.campus(palette: SkyPalette, time: LocalTime) {
    box(palette.wall, 0f, 26f, 190f, 46f)
    box(palette.trim, 0f, 23f, 190f, 5f)
    for (left in listOf(4, 17, 30, 43, 56, 121, 134, 147, 160, 173)) arch(palette.opening, left + 2.5f, 48.4f, 8f, 68f)
    box(palette.tower, 68f, 2f, 54f, 70f)
    box(palette.trim, 65f, -1f, 60f, 5f)
    arch(palette.opening, 81f, 32f, 28f, 72f)
    clock(palette, time)
    dome(95f, -1f, 21f, palette)
    for (cx in listOf(8f, 182f)) {
        box(palette.tower, cx - 7, 12f, 14f, 13f)
        box(palette.opening, cx - 3, 15f, 6f, 10f, 3f)
        dome(cx, 12f, 8f, palette)
    }
}

/** The tower clock at the device's local time. */
private fun DrawScope.clock(palette: SkyPalette, time: LocalTime) {
    val centre = Offset(95f, 11f)
    fun tip(turn: Double, length: Float) = centre + Offset((sin(turn * 2 * PI) * length).toFloat(), (-cos(turn * 2 * PI) * length).toFloat())
    val minute = time.minute / 60.0
    val hands = Path().apply {
        tip(minute, 3.8f).let { moveTo(it.x, it.y) }
        lineTo(centre.x, centre.y)
        tip((time.hour % 12 + minute) / 12, 2.4f).let { lineTo(it.x, it.y) }
    }
    drawCircle(palette.dome, 5.5f, centre)
    drawPath(hands, palette.trim, style = Stroke(1.2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
}

private fun DrawScope.tree(tones: List<Color>, trunk: Color) {
    drawLine(trunk, Offset(20f, 58f), Offset(20f, 34f), 3.5f, StrokeCap.Round)
    drawLine(trunk, Offset(20f, 44f), Offset(29f, 36f), 3.5f, StrokeCap.Round)
    drawCircle(tones[0], 17f, Offset(20f, 20f))
    drawCircle(tones[0], 10f, Offset(8f, 28f))
    drawCircle(tones[0], 11f, Offset(33f, 27f))
    drawCircle(tones[1], 7f, Offset(15f, 14f))
    drawCircle(tones[1], 5f, Offset(28f, 23f))
}
