package com.priyanshusharan.campusiq.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.theme.Corner
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.Space
import com.priyanshusharan.campusiq.app.theme.toColor
import kotlin.math.roundToInt

private const val OPEN_MILLIS = 280
private const val CLOSE_MILLIS = 200
private val DISMISS_DISTANCE = 110.dp
private val DISMISS_VELOCITY = 900.dp

/** A short task over a screen. Put it last in the screen's outer box. Drag the top down or tap outside to close. */
@Composable
fun Sheet(visible: Boolean, onClose: () -> Unit, title: String, message: String? = null, content: @Composable () -> Unit) {
    val colors = LocalTheme.current.colors
    val density = LocalDensity.current
    var dragged by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(visible) { if (visible) dragged = 0f }

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        AnimatedVisibility(visible, enter = fadeIn(tween(OPEN_MILLIS)), exit = fadeOut(tween(CLOSE_MILLIS))) {
            Box(Modifier.fillMaxSize().background(colors.scrim.toColor()).clickable(null, null, onClick = onClose).semantics { contentDescription = "Close" })
        }
        AnimatedVisibility(visible, enter = slideInVertically(tween(OPEN_MILLIS)) { it }, exit = slideOutVertically(tween(CLOSE_MILLIS)) { it }) {
            Column(
                Modifier.fillMaxWidth().offset { IntOffset(0, dragged.roundToInt()) }
                    .clip(RoundedCornerShape(topStart = Corner.sheet, topEnd = Corner.sheet))
                    .background(colors.surface.toColor())
                    // Keeps a tap beside the controls from reaching the scrim.
                    .clickable(null, null) {}
                    .windowInsetsPadding(WindowInsets.navigationBars),
            ) {
                Column(
                    Modifier.draggable(
                        rememberDraggableState { dragged = (dragged + it).coerceAtLeast(0f) },
                        Orientation.Vertical,
                        onDragStopped = { velocity -> with(density) { if (dragged > DISMISS_DISTANCE.toPx() || velocity > DISMISS_VELOCITY.toPx()) onClose() else dragged = 0f } },
                    ),
                ) {
                    Box(Modifier.align(Alignment.CenterHorizontally).padding(top = Space.sm).size(38.dp, 5.dp).clip(CircleShape).background(colors.border.toColor()))
                    Row(Modifier.padding(start = Space.xl, end = Space.lg, top = Space.lg, bottom = Space.md), horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                        Column(Modifier.weight(1f).padding(top = 6.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(title, variant = TextVariant.H2, heading = true)
                            if (message != null) Text(message, color = colors.textSecondary)
                        }
                        IconButton(AppIcon.CLOSE, "Close", onClose, background = colors.surfaceMuted, color = colors.textPrimary)
                    }
                }
                Box(Modifier.padding(start = Space.xl, end = Space.xl, bottom = Space.xl)) { content() }
            }
        }
    }
}
