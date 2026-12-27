package com.priyanshusharan.campusiq.app.sky

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.attendance.Weather
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Darker than the disc, so the sun holds up on white and pale blue. */
private val SUN_RAYS = Color(0xFFF2A900)
private const val GRID = 48f
private const val STROKE = 3.6f

internal fun DrawScope.at(x: Float, y: Float, scale: Float, draw: DrawScope.() -> Unit) =
    withTransform({ translate(x, y); scale(scale, scale, Offset.Zero) }, draw)

/** Overlapping shapes drawn as one, so that a see-through cloud has no seams. */
internal fun DrawScope.cloud(fill: Color) = drawPath(CLOUD, fill)

private val CLOUD by lazy {
    Path().apply {
        fun puff(x: Float, y: Float, radius: Float) = addOval(Rect(Offset(x, y), radius))
        puff(22f, 26f, 16f)
        puff(44f, 18f, 20f)
        puff(68f, 26f, 15f)
        addRoundRect(RoundRect(8f, 24f, 82f, 42f, CornerRadius(9f)))
    }
}

/** Sun, cloud or rain for an attendance outlook. Decorative: the text beside it says the same. */
@Composable
fun WeatherIcon(weather: Weather, modifier: Modifier = Modifier, size: Dp = 36.dp) {
    val colors = LocalTheme.current.colors
    Canvas(modifier.size(size)) {
        fun line(from: Offset, to: Offset, color: Color) = drawLine(color, from, to, STROKE, StrokeCap.Round)
        scale(this.size.minDimension / GRID, pivot = Offset.Zero) {
            when (weather) {
                Weather.CLEAR -> {
                    repeat(8) { index ->
                        val angle = index * PI / 4
                        fun point(radius: Double) = Offset((24 + radius * cos(angle)).toFloat(), (24 + radius * sin(angle)).toFloat())
                        line(point(16.0), point(20.5), SUN_RAYS)
                    }
                    drawCircle(colors.sun.toColor(), 11f, Offset(24f, 24f))
                }
                Weather.CLOUDY -> {
                    drawCircle(colors.sun.toColor(), 9.5f, Offset(18f, 18f))
                    at(9f, 14f, 0.44f) { cloud(colors.cloud.toColor()) }
                }
                Weather.RAIN -> {
                    at(4f, 5f, 0.48f) { cloud(colors.rain.toColor()) }
                    for (x in listOf(16f, 25f, 34f)) line(Offset(x, 32f), Offset(x - 3, 40f), colors.rainDrop.toColor())
                }
                Weather.UNKNOWN -> {
                    drawArc(colors.track.toColor(), 180f, 180f, useCenter = false, topLeft = Offset(10f, 18f), size = Size(28f, 28f))
                    line(Offset(6f, 34f), Offset(42f, 34f), colors.textTertiary.toColor())
                }
            }
        }
    }
}
