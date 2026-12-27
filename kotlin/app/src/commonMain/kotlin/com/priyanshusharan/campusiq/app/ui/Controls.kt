package com.priyanshusharan.campusiq.app.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.theme.Corner
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.MIN_TOUCH
import com.priyanshusharan.campusiq.app.theme.Space
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.theme.Rgb

private const val PRESS_MILLIS = 120

/** Press feedback for buttons and tiles: a little smaller and paler. */
@Composable
fun Modifier.pressable(onClick: () -> Unit): Modifier {
    val touches = remember { MutableInteractionSource() }
    val isPressed by touches.collectIsPressedAsState()
    val pressed by animateFloatAsState(if (isPressed) 1f else 0f, tween(PRESS_MILLIS))
    return graphicsLayer {
        scaleX = 1 - pressed * 0.03f
        scaleY = scaleX
        alpha = 1 - pressed * 0.12f
    }.clickable(touches, indication = null, role = Role.Button, onClick = onClick)
}

/** Press feedback for rows. */
@Composable
fun Modifier.pressableRow(label: String, hint: String, onClick: () -> Unit): Modifier {
    val touches = remember { MutableInteractionSource() }
    val isPressed by touches.collectIsPressedAsState()
    return graphicsLayer { alpha = if (isPressed) 0.6f else 1f }
        .clickable(touches, indication = null, onClickLabel = hint, onClick = onClick)
        .clearAndSetSemantics {
            contentDescription = label
            role = Role.Button
            onClick(hint) { onClick(); true }
        }
}

enum class ButtonStyle { PRIMARY, SECONDARY }

@Composable
fun Button(label: String, onClick: () -> Unit, modifier: Modifier = Modifier, style: ButtonStyle = ButtonStyle.PRIMARY) {
    val colors = LocalTheme.current.colors
    val (background, ink) = when (style) {
        ButtonStyle.PRIMARY -> colors.primary to colors.onPrimary
        ButtonStyle.SECONDARY -> colors.primarySoft to colors.onPrimarySoft
    }
    Box(
        modifier.pressable(onClick).clip(CircleShape).background(background.toColor()).defaultMinSize(minHeight = 48.dp).padding(horizontal = 20.dp, vertical = 6.dp),
        contentAlignment = Alignment.Center,
    ) { Text(label, variant = TextVariant.BUTTON, color = ink, align = TextAlign.Center) }
}

/** `label` is read by screen readers. Say what pressing does, such as "Close". */
@Composable
fun IconButton(icon: AppIcon, label: String, onClick: () -> Unit, background: Rgb, color: Rgb, modifier: Modifier = Modifier) {
    Box(
        modifier.size(MIN_TOUCH).pressable(onClick).clip(CircleShape).background(background.toColor()).clearAndSetSemantics {
            contentDescription = label
            role = Role.Button
            onClick { onClick(); true }
        },
        contentAlignment = Alignment.Center,
    ) { Icon(icon, color) }
}

/** `value` is "–" when there is no number yet. */
data class Stat(val label: String, val value: String)

const val NO_VALUE = "–"

/** Two to four numbers side by side in one card. */
@Composable
fun StatRow(stats: List<Stat>, modifier: Modifier = Modifier) {
    val colors = LocalTheme.current.colors
    Row(modifier.fillMaxWidth().clip(RoundedCornerShape(Corner.card)).background(colors.surface.toColor()).padding(horizontal = Space.sm)) {
        for (stat in stats) {
            Column(
                Modifier.weight(1f).padding(horizontal = Space.sm, vertical = 14.dp).clearAndSetSemantics {
                    contentDescription = "${stat.label}, ${if (stat.value == NO_VALUE) "no data yet" else stat.value}"
                },
                verticalArrangement = Arrangement.spacedBy(1.dp),
            ) {
                Text(stat.value, variant = TextVariant.STAT, tabular = true, maxLines = 1)
                Text(stat.label, variant = TextVariant.SMALL, color = colors.textSecondary)
            }
        }
    }
}
