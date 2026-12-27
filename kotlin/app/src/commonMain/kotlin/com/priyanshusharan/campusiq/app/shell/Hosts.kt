package com.priyanshusharan.campusiq.app.shell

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
import com.priyanshusharan.campusiq.app.theme.*
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.layout
import com.priyanshusharan.campusiq.app.ui.*
import kotlin.math.abs
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val PUSH_MILLIS = 320
private const val POP_MILLIS = 260

/** Longer than the gap between the taps of a double tap, and too short to notice. */
private const val SHIELD_MILLIS = 350L

/** Only swipes that start this close to the left edge count, so buttons near it keep working. */
private val EDGE = 24.dp

/** Measured but not placed: it keeps what was typed and scrolled, and can be neither seen, pressed nor read. */
private fun Modifier.hiddenIf(isHidden: () -> Boolean) = layout { measurable, constraints ->
    val placed = measurable.measure(constraints)
    layout(placed.width, placed.height) { if (!isHidden()) placed.place(0, 0) }
}

/** Follows a finger from the left edge. `onMove` gets the share of the width, `onEnd` whether it went far or fast enough. */
@Composable
internal fun Modifier.edgeSwipe(enabled: Boolean, onMove: (Float) -> Unit = {}, onEnd: (Boolean) -> Unit): Modifier {
    val move by rememberUpdatedState(onMove)
    val end by rememberUpdatedState(onEnd)
    if (!enabled) return this
    return pointerInput(Unit) {
        awaitEachGesture {
            val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
            if (down.position.x > EDGE.toPx()) return@awaitEachGesture
            val velocity = VelocityTracker()
            var sum = Offset.Zero
            var isSwipe = false
            while (true) {
                val change = awaitPointerEvent(PointerEventPass.Initial).changes.firstOrNull { it.id == down.id } ?: break
                velocity.addPosition(change.uptimeMillis, change.position)
                sum += change.positionChange()
                if (!isSwipe && abs(sum.y) > viewConfiguration.touchSlop && abs(sum.y) > abs(sum.x)) return@awaitEachGesture
                if (!isSwipe && sum.x > viewConfiguration.touchSlop) isSwipe = true
                if (isSwipe) {
                    change.consume()
                    move((sum.x / size.width).coerceIn(0f, 1f))
                }
                if (!change.pressed) break
            }
            if (isSwipe) end(sum.x > size.width * 0.35f || velocity.calculateVelocity().x > 600.dp.toPx())
        }
    }
}

@Stable
private class Page(val entry: Entry) {
    /** 1 is off the screen to the right, 0 covers it. */
    val offset = Animatable(1f)
    var isLeaving by mutableStateOf(false)
}

/** The tabs with every open screen above them. Each stays as it was left while another covers it. */
@Composable
internal fun StackHost(nav: Navigator, canSwipeBack: Boolean, tabs: @Composable () -> Unit, screen: @Composable (Entry) -> Unit) {
    val pages = remember { mutableStateListOf<Page>() }
    val scope = rememberCoroutineScope()
    var isShielded by remember { mutableStateOf(false) }
    val open = nav.stack.toList()

    LaunchedEffect(open.map { it.id }) {
        val known = pages.mapTo(mutableSetOf()) { it.entry.id }
        for (entry in open.filter { it.id !in known }) {
            val page = Page(entry)
            pages += page
            scope.launch { page.offset.animateTo(0f, tween(PUSH_MILLIS, easing = SoftEase)) }
        }
        val leaving = pages.filter { page -> !page.isLeaving && open.none { it.id == page.entry.id } }
        leaving.forEach { it.isLeaving = true }
        // Only the one in front slides away. Those below it are covered, so they just go.
        pages.removeAll(leaving.dropLast(1))
        leaving.lastOrNull()?.let { page ->
            scope.launch {
                page.offset.animateTo(1f, tween(POP_MILLIS, easing = SoftEase))
                pages -= page
            }
        }
        if (leaving.isNotEmpty()) {
            isShielded = true
            delay(SHIELD_MILLIS)
            isShielded = false
        }
    }

    Box(Modifier.fillMaxSize()) {
        /** How far what is above `index` has moved in: 1 covers it. */
        fun cover(index: Int): Float = pages.getOrNull(index + 1)?.let { 1 - it.offset.value } ?: 0f

        Box(Modifier.fillMaxSize().hiddenIf { cover(-1) == 1f }.graphicsLayer { translationX = -0.3f * size.width * cover(-1) }) {
            CompositionLocalProvider(LocalIsFront provides open.isEmpty()) { tabs() }
        }
        pages.forEachIndexed { index, page ->
            key(page.entry.id) {
                val isFront = page.entry.id == open.lastOrNull()?.id
                Box(
                    Modifier.fillMaxSize().hiddenIf { cover(index) == 1f }
                        .graphicsLayer { translationX = (page.offset.value - 0.3f * cover(index)) * size.width }
                        // Keeps taps between the controls from reaching the screen below.
                        .pointerInput(Unit) {}
                        .edgeSwipe(
                            canSwipeBack && isFront,
                            onMove = { share -> scope.launch { page.offset.snapTo(share) } },
                            onEnd = { isFar ->
                                if (isFar) nav.back()
                                if (!isFar || nav.stack.any { it.id == page.entry.id }) scope.launch { page.offset.animateTo(0f, tween(POP_MILLIS, easing = SoftEase)) }
                            },
                        ),
                ) { CompositionLocalProvider(LocalIsFront provides isFront, LocalEntry provides page.entry) { screen(page.entry) } }
            }
        }
        // The second tap of a double tap would press what appears underneath.
        if (isShielded) Box(Modifier.fillMaxSize().pointerInput(Unit) { awaitPointerEventScope { while (true) awaitPointerEvent(PointerEventPass.Initial).changes.forEach { it.consume() } } })
    }
}

/** The five tabs. One that was opened stays as it was. */
@Composable
internal fun TabsHost(nav: Navigator, screen: @Composable (Tab) -> Unit) {
    val opened = remember { mutableStateListOf<Tab>() }
    val current = nav.tab
    if (current !in opened) opened += current
    val isFront = LocalIsFront.current
    Column(Modifier.fillMaxSize()) {
        Box(Modifier.weight(1f).edgeSwipe(isFront && current != Tab.HOME) { if (it) nav.openTab(Tab.HOME) }) {
            opened.forEach { tab ->
                key(tab) {
                    Box(Modifier.fillMaxSize().hiddenIf { tab != current }) { CompositionLocalProvider(LocalIsFront provides (isFront && tab == current)) { screen(tab) } }
                }
            }
        }
        TabBar(current, nav::openTab)
    }
}

@Composable
private fun TabBar(current: Tab, onOpen: (Tab) -> Unit) {
    val colors = LocalTheme.current.colors
    val app = LocalApp.current
    // The keyboard needs the room.
    if (WindowInsets.ime.asPaddingValues().calculateBottomPadding() > 0.dp) return
    val bottom = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    Column(Modifier.fillMaxWidth().background(colors.surface.toColor())) {
        Divider()
        Row(Modifier.fillMaxWidth().semantics { selectableGroup() }.padding(top = 5.dp, bottom = (bottom - 8.dp).coerceAtLeast(14.dp))) {
            for (tab in Tab.entries) {
                val isActive = tab == current
                val ink = if (isActive) colors.primary else colors.textSecondary
                Column(
                    Modifier.weight(1f).pressableRow(tab.label, role = Role.Tab, selected = isActive) {
                        if (!isActive) {
                            app.haptic(Haptic.SELECTION)
                            onOpen(tab)
                        }
                    }.heightIn(min = 52.dp),
                    Arrangement.spacedBy(3.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
                ) {
                    Icon(tab.icon, ink, size = 24.dp, selected = isActive)
                    Text(tab.label, variant = if (isActive) TextVariant.CAPTION_BOLD else TextVariant.CAPTION, color = ink, maxLines = 1, maxScale = 1.15f)
                }
            }
        }
    }
}

/** The menu that slides in from the left. */
@Composable
internal fun MenuDrawer(nav: Navigator, content: @Composable () -> Unit) {
    val colors = LocalTheme.current.colors
    val scope = rememberCoroutineScope()
    /** 1 is open. */
    val shown = remember { Animatable(0f) }
    LaunchedEffect(nav.isMenuOpen) { shown.animateTo(if (nav.isMenuOpen) 1f else 0f, tween(280, easing = SoftEase)) }
    BackHandler(nav.isMenuOpen) { nav.isMenuOpen = false }
    if (shown.value == 0f && !nav.isMenuOpen) return
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val width = minOf(maxWidth * 0.86f, 360.dp)
        Box(Modifier.fillMaxSize().graphicsLayer { alpha = shown.value }.background(colors.scrim.toColor()).clickable(null, null, onClickLabel = "Close menu") { nav.isMenuOpen = false })
        Box(
            Modifier.width(width).fillMaxHeight().graphicsLayer { translationX = (shown.value - 1) * size.width }.background(colors.bg.toColor()).pointerInput(Unit) {}
                .draggable(
                    rememberDraggableState { by -> scope.launch { shown.snapTo((shown.value + by / (width.value * 3)).coerceIn(0f, 1f)) } },
                    Orientation.Horizontal,
                    onDragStopped = { velocity ->
                        if (shown.value < 0.7f || velocity < -600) nav.isMenuOpen = false else shown.animateTo(1f)
                    },
                ),
        ) { content() }
    }
}
