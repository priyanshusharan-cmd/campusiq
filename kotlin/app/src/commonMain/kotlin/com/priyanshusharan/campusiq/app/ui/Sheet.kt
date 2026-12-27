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
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import kotlin.math.roundToInt
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.draw.shadow
import kotlinx.coroutines.delay

private const val OPEN_MILLIS = 280
private const val CLOSE_MILLIS = 200
private val DISMISS_DISTANCE = 110.dp
private val DISMISS_VELOCITY = 900.dp

/** A short task over the whole app. Drag the top down, tap outside or go back to close. */
@Composable
fun Sheet(
    visible: Boolean,
    onClose: () -> Unit,
    title: String,
    message: String? = null,
    /** Stays pinned under the scrolling content. */
    footer: (@Composable ColumnScope.() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    // Stays on the screen until it has slid away.
    val shown = remember { Animatable(0f) }
    var isMounted by remember { mutableStateOf(visible) }
    if (visible && !isMounted) isMounted = true
    LaunchedEffect(visible) {
        shown.animateTo(if (visible) 1f else 0f, tween(if (visible) OPEN_MILLIS else CLOSE_MILLIS, easing = SoftEase))
        if (!visible) isMounted = false
    }
    if (isMounted) OverApp { SheetBody(visible, { shown.value }, onClose, title, message, footer, content) }
}

@Composable
private fun SheetBody(
    isOpen: Boolean,
    shown: () -> Float,
    onClose: () -> Unit,
    title: String,
    message: String?,
    footer: (@Composable ColumnScope.() -> Unit)?,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = LocalTheme.current.colors
    val density = LocalDensity.current
    val dragged = remember { Animatable(0f) }
    var drag by remember { mutableFloatStateOf(0f) }
    var height by remember { mutableIntStateOf(4000) }
    val shape = RoundedCornerShape(topStart = Corner.sheet, topEnd = Corner.sheet)
    BackHandler(isOpen, onClose)
    BoxWithConstraints(Modifier.fillMaxSize().imePadding(), contentAlignment = Alignment.BottomCenter) {
        Box(Modifier.fillMaxSize().graphicsLayer { alpha = shown() }.background(colors.scrim.toColor()).clickable(null, null, enabled = isOpen, onClickLabel = "Close", onClick = onClose))
        Column(
            Modifier.fillMaxWidth().widthIn(max = 720.dp).heightIn(max = maxHeight * 0.9f)
                .onSizeChanged { height = it.height }
                .offset { IntOffset(0, ((1 - shown()) * height + drag + dragged.value).roundToInt()) }
                .shadow(24.dp, shape).clip(shape).background(colors.surface.toColor())
                // Keeps a tap beside the controls from reaching what is behind.
                .clickable(null, null) {}
                .windowInsetsPadding(WindowInsets.navigationBars.only(WindowInsetsSides.Bottom)).padding(bottom = Space.md),
        ) {
            Column(
                Modifier.draggable(
                    rememberDraggableState { drag = (drag + it).coerceAtLeast(0f) },
                    Orientation.Vertical,
                    onDragStopped = { velocity ->
                        val isAway = with(density) { drag > DISMISS_DISTANCE.toPx() || velocity > DISMISS_VELOCITY.toPx() }
                        if (isAway) onClose()
                        else {
                            dragged.snapTo(drag)
                            drag = 0f
                            dragged.animateTo(0f, spring(stiffness = Spring.StiffnessMediumLow))
                        }
                    },
                ),
            ) {
                Box(Modifier.align(Alignment.CenterHorizontally).padding(top = Space.sm).size(38.dp, 5.dp).clip(CircleShape).background(colors.border.toColor()))
                Row(Modifier.padding(start = Space.xl, end = Space.lg, top = Space.lg, bottom = Space.md), Arrangement.spacedBy(Space.md)) {
                    Column(Modifier.weight(1f).padding(top = 6.dp), Arrangement.spacedBy(2.dp)) {
                        Text(title, variant = TextVariant.H2, heading = true)
                        if (!message.isNullOrEmpty()) Text(message, color = colors.textSecondary)
                    }
                    IconButton(AppIcon.CLOSE, "Close", onClose, background = colors.surfaceMuted)
                }
            }
            Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(start = Space.xl, end = Space.xl, bottom = Space.sm), Arrangement.spacedBy(Space.md), content = content)
            if (footer != null) Column(Modifier.padding(start = Space.xl, end = Space.xl, top = Space.md), Arrangement.spacedBy(Space.sm), content = footer)
        }
    }
}

/** What a sheet is about, and whether it is showing. The item stays after closing, so the sheet keeps its text while it slides away. */
@Stable
class SheetItem<T> {
    var item by mutableStateOf<T?>(null)
        private set
    var isOpen by mutableStateOf(false)
        private set

    fun open(next: T) {
        item = next
        isOpen = true
    }

    fun close() {
        isOpen = false
    }
}

@Composable
fun <T> rememberSheetItem(): SheetItem<T> = remember { SheetItem() }

class MenuAction(
    val label: String,
    val icon: AppIcon,
    val description: String? = null,
    val isDestructive: Boolean = false,
    val enabled: Boolean = true,
    val onClick: () -> Unit,
)

/** Any number of actions. Destructive actions go last. */
@Composable
fun ActionMenu(visible: Boolean, onClose: () -> Unit, title: String, message: String? = null, actions: List<MenuAction>) = Sheet(visible, onClose, title, message) {
    val colors = LocalTheme.current.colors
    Column(Modifier.wideBy(Space.sm)) {
        for (action in actions) {
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(Corner.lg)).graphicsLayer { alpha = if (action.enabled) 1f else 0.45f }
                    .pressableRow(enabled = action.enabled, pressed = colors.surfacePressed) { onClose(); action.onClick() }
                    .heightIn(min = 54.dp).padding(Space.md, Space.sm),
                Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
            ) {
                Icon(action.icon, if (action.isDestructive) colors.danger else colors.primary, size = 23.dp)
                Column(Modifier.weight(1f), Arrangement.spacedBy(1.dp)) {
                    Text(action.label, variant = TextVariant.BODY_MEDIUM, color = if (action.isDestructive) colors.danger else colors.textPrimary)
                    if (action.description != null) Text(action.description, variant = TextVariant.SMALL, color = colors.textSecondary)
                }
            }
        }
    }
}

/** Lets content reach past the padding of what it is in, on both sides. */
fun Modifier.wideBy(extra: Dp): Modifier = layoutWider(extra)

private const val VISIBLE_MILLIS = 2500L

/** People need longer to read and reach an Undo. */
private const val VISIBLE_WITH_ACTION_MILLIS = 5000L
private const val TOAST_MILLIS = 180

/** One line above the bottom bar. It leaves by itself, when tapped, or when swiped down. */
@Composable
internal fun ToastHost(app: AppModel) {
    val toast = app.toast ?: return
    val colors = LocalTheme.current.colors
    key(toast.id) {
        var isShown by remember { mutableStateOf(false) }
        val shown by animateFloatAsState(if (isShown) 1f else 0f, tween(TOAST_MILLIS, easing = SoftEase))
        val shape = RoundedCornerShape(Corner.lg)
        LaunchedEffect(Unit) {
            isShown = true
            delay(if (toast.action != null) VISIBLE_WITH_ACTION_MILLIS else VISIBLE_MILLIS)
            isShown = false
        }
        LaunchedEffect(isShown) {
            if (isShown || shown == 0f) return@LaunchedEffect
            delay(TOAST_MILLIS.toLong())
            app.hideToast(toast.id)
        }
        Box(Modifier.fillMaxSize().navigationBarsPadding().padding(start = Space.cardGutter, end = Space.cardGutter, bottom = 62.dp + Space.sm), contentAlignment = Alignment.BottomCenter) {
            Row(
                Modifier.widthIn(max = 420.dp).fillMaxWidth().graphicsLayer { alpha = shown; translationY = (1 - shown) * 12.dp.toPx() }
                    .draggable(rememberDraggableState { if (it > 0) isShown = false }, Orientation.Vertical)
                    .shadow(16.dp, shape).clip(shape).background(colors.raised.toColor()).border(0.6.dp, colors.border.toColor(), shape)
                    .semantics { liveRegion = LiveRegionMode.Polite }.heightIn(min = 56.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.weight(1f).clickable(null, null, onClickLabel = "Closes this message") { isShown = false }.heightIn(min = MIN_TOUCH).padding(Space.lg, Space.sm), Alignment.CenterStart) {
                    Text(toast.text, variant = TextVariant.SMALL_MEDIUM)
                }
                toast.action?.let { action ->
                    Button(action.label, { action.onPress(); isShown = false }, Modifier.padding(end = Space.sm), ButtonStyle.SECONDARY, ButtonSize.SM)
                }
            }
        }
    }
}
