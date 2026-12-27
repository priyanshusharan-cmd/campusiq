package com.priyanshusharan.campusiq.app.ui

import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.WHITE

private const val PRESS_MILLIS = 110

/** Starts fast and settles softly. The one curve of the app. */
val SoftEase = CubicBezierEasing(0.23f, 1f, 0.32f, 1f)

/** Press feedback for buttons and tiles: a little smaller and paler. `label` replaces what is read of the content. */
@Composable
fun Modifier.pressable(label: String? = null, hint: String? = null, enabled: Boolean = true, role: Role = Role.Button, selected: Boolean? = null, onClick: () -> Unit): Modifier {
    val touches = remember { MutableInteractionSource() }
    val isPressed by touches.collectIsPressedAsState()
    val pressed by animateFloatAsState(if (isPressed) 1f else 0f, tween(PRESS_MILLIS, easing = SoftEase))
    return graphicsLayer {
        scaleX = 1 - pressed * 0.03f
        scaleY = scaleX
        alpha = 1 - pressed * 0.12f
    }.clickable(touches, indication = null, enabled = enabled, onClickLabel = hint, role = role, onClick = onClick).describe(label, selected)
}

/** Press feedback for rows. `pressed` tints the row, without it the row fades. */
@Composable
fun Modifier.pressableRow(label: String? = null, hint: String? = null, enabled: Boolean = true, pressed: Rgb? = null, role: Role = Role.Button, selected: Boolean? = null, onClick: () -> Unit): Modifier {
    val touches = remember { MutableInteractionSource() }
    val isPressed by touches.collectIsPressedAsState()
    val look = if (pressed != null) background(if (isPressed) pressed.toColor() else Color.Transparent) else graphicsLayer { alpha = if (isPressed) 0.6f else 1f }
    return look.clickable(touches, indication = null, enabled = enabled, onClickLabel = hint, role = role, onClick = onClick).describe(label, selected)
}

/** Reads `label` instead of the pieces inside. */
private fun Modifier.describe(label: String?, selected: Boolean?): Modifier {
    val state = if (selected == null) this else semantics { this.selected = selected }
    return if (label == null) state else state.clearAndSetSemantics { contentDescription = label }
}

/** Reacts to touches without being a button to a screen reader, for what lies behind a sheet or menu. */
@Composable
fun Modifier.onTouch(onTap: () -> Unit = {}): Modifier {
    val react by rememberUpdatedState(onTap)
    return pointerInput(Unit) { detectTapGestures { react() } }
}

/** Read as one piece, with these words. */
fun Modifier.readAs(label: String): Modifier = clearAndSetSemantics { contentDescription = label }

/** For what is only decoration. */
fun Modifier.silent(): Modifier = clearAndSetSemantics {}

enum class ButtonStyle {
    PRIMARY,
    SECONDARY,

    /** Text alone. Only for the other choices under the main button of an empty screen. */
    QUIET,
    DANGER,
}

enum class ButtonSize(val height: Dp) { SM(40.dp), MD(48.dp), LG(52.dp) }

@Composable
fun Button(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    style: ButtonStyle = ButtonStyle.PRIMARY,
    size: ButtonSize = ButtonSize.MD,
    icon: AppIcon? = null,
    enabled: Boolean = true,
    isLoading: Boolean = false,
    hint: String? = null,
) {
    val colors = LocalTheme.current.colors
    val (background, ink) = when {
        !enabled -> colors.surfaceMuted to colors.textTertiary
        style == ButtonStyle.PRIMARY -> colors.primary to colors.onPrimary
        style == ButtonStyle.SECONDARY -> colors.primarySoft to colors.onPrimarySoft
        style == ButtonStyle.DANGER -> colors.dangerSoft to colors.danger
        else -> null to colors.primary
    }
    Row(
        modifier.pressable(hint = hint, enabled = enabled && !isLoading, onClick = onClick).clip(CircleShape)
            .background(background?.toColor() ?: Color.Transparent)
            .defaultMinSize(minHeight = size.height).padding(horizontal = if (size == ButtonSize.SM) 16.dp else 20.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (isLoading) Spinner(ink, 18.dp) else if (icon != null) Icon(icon, ink, size = if (size == ButtonSize.SM) 17.dp else 20.dp)
        Text(label, Modifier.weight(1f, fill = false), variant = if (size == ButtonSize.SM) TextVariant.BUTTON_SMALL else TextVariant.BUTTON, color = ink, align = TextAlign.Center)
    }
}

@Composable
fun Spinner(color: Rgb, size: Dp = 22.dp, modifier: Modifier = Modifier) {
    val angle by rememberInfiniteTransition().animateFloat(0f, 360f, infiniteRepeatable(tween(900, easing = LinearEasing)))
    Canvas(modifier.size(size).graphicsLayer { rotationZ = angle }.semantics { contentDescription = "Loading" }) {
        val width = this.size.minDimension * 0.13f
        drawArc(color.toColor(), 0f, 270f, false, Offset(width / 2, width / 2), Size(this.size.width - width, this.size.height - width), style = Stroke(width, cap = StrokeCap.Round))
    }
}

/** The look of a small button, for a word inside a row that is pressed as a whole. */
@Composable
fun ButtonLabel(text: String) {
    val colors = LocalTheme.current.colors
    Text(text, Modifier.clip(CircleShape).background(colors.primarySoft.toColor()).padding(Space.md, 6.dp), variant = TextVariant.BUTTON_SMALL, color = colors.onPrimarySoft)
}

/** `label` is read by screen readers. Say what pressing does, such as "Close". */
@Composable
fun IconButton(
    icon: AppIcon,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    background: Rgb? = null,
    color: Rgb = LocalTheme.current.colors.textPrimary,
    enabled: Boolean = true,
) {
    Box(
        modifier.size(MIN_TOUCH).pressable(label, enabled = enabled, onClick = onClick).clip(CircleShape).background(background?.toColor() ?: Color.Transparent),
        contentAlignment = Alignment.Center,
    ) { Icon(icon, if (enabled) color else LocalTheme.current.colors.textTertiary) }
}

/** The plus at the top of a screen. The same everywhere, so it needs no words. */
@Composable
fun AddButton(label: String, onClick: () -> Unit) = LocalTheme.current.colors.let { IconButton(AppIcon.ADD, label, onClick, background = it.primary, color = it.onPrimary) }

/** A choice or filter. Selected chips are filled and announced as selected. */
@Composable
fun Chip(label: String, onClick: () -> Unit, selected: Boolean = false, icon: AppIcon? = null) {
    val colors = LocalTheme.current.colors
    val ink = if (selected) colors.onPrimary else colors.textPrimary
    Row(
        Modifier.pressable(selected = selected, onClick = onClick).clip(CircleShape).background((if (selected) colors.primary else colors.surface).toColor())
            .border(1.dp, (if (selected) colors.primary else colors.border).toColor(), CircleShape)
            .heightIn(min = 36.dp).padding(horizontal = 14.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) Icon(icon, ink, size = 16.dp)
        Text(label, variant = TextVariant.SMALL_SEMIBOLD, color = ink)
    }
}

enum class BadgeTone { NEUTRAL, ACCENT, SUCCESS, WARNING, DANGER }

/** A short status word. Not pressable: use a Chip for choices. */
@Composable
fun Badge(label: String, tone: BadgeTone = BadgeTone.NEUTRAL) {
    val colors = LocalTheme.current.colors
    val (background, ink) = when (tone) {
        BadgeTone.NEUTRAL -> colors.surfaceMuted to colors.textSecondary
        BadgeTone.ACCENT -> colors.primarySoft to colors.onPrimarySoft
        BadgeTone.SUCCESS -> colors.successSoft to colors.success
        BadgeTone.WARNING -> colors.warningSoft to colors.warning
        BadgeTone.DANGER -> colors.dangerSoft to colors.danger
    }
    Text(label, Modifier.clip(CircleShape).background(background.toColor()).padding(10.dp, 3.dp), variant = TextVariant.SMALL_SEMIBOLD, color = ink)
}

/** A flat rounded surface. Never put a card inside a card. Rows bring their own padding, so row groups use 0. */
@Composable
fun Card(modifier: Modifier = Modifier, padding: Dp = Space.lg, onClick: (() -> Unit)? = null, label: String? = null, content: @Composable ColumnScope.() -> Unit) {
    val press = if (onClick != null) Modifier.pressable(label, onClick = onClick) else Modifier
    Column(modifier.fillMaxWidth().then(press).clip(RoundedCornerShape(Corner.card)).background(LocalTheme.current.colors.surface.toColor()).padding(padding), content = content)
}

/** `value` is "–" when there is no number yet. */
data class Stat(val label: String, val value: String, val onClick: (() -> Unit)? = null)

const val NO_VALUE = "–"

/** Two to four numbers side by side in one card. */
@Composable
fun StatRow(stats: List<Stat>, modifier: Modifier = Modifier) {
    val colors = LocalTheme.current.colors
    Row(modifier.fillMaxWidth().clip(RoundedCornerShape(Corner.card)).background(colors.surface.toColor()).padding(horizontal = Space.sm)) {
        for (stat in stats) {
            val spoken = "${stat.label}, ${if (stat.value == NO_VALUE) "no data yet" else stat.value}"
            val look = if (stat.onClick != null) Modifier.pressableRow(spoken, onClick = stat.onClick) else Modifier.readAs(spoken)
            Column(Modifier.weight(1f).then(look).padding(horizontal = Space.sm, vertical = 14.dp), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                Text(stat.value, variant = TextVariant.STAT, tabular = true, maxLines = 1)
                Text(stat.label, variant = TextVariant.SMALL, color = colors.textSecondary)
            }
        }
    }
}

/** 0 to 100. `target` draws a tick, `potential` how far it can still reach. */
@Composable
fun Meter(value: Double, label: String, modifier: Modifier = Modifier, target: Double? = null, potential: Double? = null, color: Rgb? = null, height: Dp = 8.dp) {
    val colors = LocalTheme.current.colors
    val fill = color ?: if (target != null && value < target) colors.rain else colors.sun
    fun share(number: Double) = (number / 100).coerceIn(0.0, 1.0).toFloat()
    Canvas(
        modifier.fillMaxWidth().height(height).clearAndSetSemantics {
            contentDescription = label
            progressBarRangeInfo = ProgressBarRangeInfo(share(value) * 100, 0f..100f)
        },
    ) {
        val radius = CornerRadius(size.height / 2)
        fun bar(share: Float, color: Color) = drawRoundRect(color, size = Size(size.width * share, size.height), cornerRadius = radius)
        bar(1f, colors.track.toColor())
        if (potential != null) bar(share(potential), colors.cloud.toColor().copy(alpha = 0.55f))
        bar(share(value), fill.toColor())
        if (target != null) {
            val x = size.width * share(target)
            drawRoundRect(colors.textPrimary.toColor(), Offset(x - 1.25.dp.toPx(), -3.dp.toPx()), Size(2.5.dp.toPx(), size.height + 6.dp.toPx()), CornerRadius(2.dp.toPx()))
        }
    }
}

/** The way back to today from another week or month. Plain text, because it only moves the view. */
@Composable
fun TodayLink(onClick: () -> Unit) {
    Box(Modifier.heightIn(min = MIN_TOUCH).pressableRow(hint = "Goes back to today", onClick = onClick), contentAlignment = Alignment.Center) {
        Text("Today", variant = TextVariant.BODY_SEMIBOLD, color = LocalTheme.current.colors.primary)
    }
}

/** On the sky, buttons stay visible with a shade of their own. */
val SKY_BUTTON = Rgb(8, 30, 70, 0.3)
val NIGHT_SKY_BUTTON = WHITE.copy(alpha = 0.15)

/** A square to tick. The row it is in is what is pressed. */
@Composable
fun Tick(isTicked: Boolean) {
    val colors = LocalTheme.current.colors
    val shape = RoundedCornerShape(6.dp)
    Box(
        Modifier.size(22.dp).clip(shape).background(if (isTicked) colors.primary.toColor() else Color.Transparent).border(2.dp, (if (isTicked) colors.primary else colors.textTertiary).toColor(), shape),
        contentAlignment = Alignment.Center,
    ) { if (isTicked) Icon(AppIcon.CHECKMARK, colors.onPrimary, size = 15.dp) }
}
