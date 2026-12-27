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
import androidx.compose.ui.layout.layout
import com.priyanshusharan.campusiq.app.StatusBarIcons
import androidx.compose.ui.unit.offset

internal fun Modifier.layoutWider(extra: Dp): Modifier = layout { measurable, constraints ->
    val by = (extra * 2).roundToPx()
    val placed = measurable.measure(constraints.offset(horizontal = by))
    layout((placed.width - by).coerceAtLeast(0), placed.height) { placed.place(-by / 2, 0) }
}

/** Space above the first line of a screen. */
@Composable
fun topInset(): Dp = (WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + 4.dp).coerceAtLeast(44.dp)

/** Large screens keep one comfortable column. */
val CONTENT_WIDTH = 720.dp

/** The frame of every screen: safe areas, title, scrolling and keyboard. */
@Composable
fun Screen(
    title: String,
    subtitle: String? = null,
    /** Tab screens have no back button. */
    isTab: Boolean = false,
    /** Replaces going back, for a part of a tab. */
    onBack: (() -> Unit)? = null,
    /** Buttons at the right of the title. */
    actions: (@Composable RowScope.() -> Unit)? = null,
    /** Pinned above the keyboard, for the main action of a form. */
    footer: (@Composable ColumnScope.() -> Unit)? = null,
    scroll: ScrollState = rememberScrollState(),
    gap: Dp = Space.xxl,
    /** Side padding of the content. Cards sit a little closer to the edge than text. */
    gutter: Dp = Space.cardGutter,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = LocalTheme.current.colors
    val bottom = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    StatusBar(isLight = LocalTheme.current.isDark)
    Column(Modifier.fillMaxSize().background(colors.bg.toColor()).then(if (isTab) Modifier else Modifier.imePadding()), horizontalAlignment = Alignment.CenterHorizontally) {
        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(scroll), horizontalAlignment = Alignment.CenterHorizontally) {
            ScreenHeader(title, subtitle, if (isTab) onBack else LocalApp.current.nav::back, actions)
            Column(
                Modifier.widthIn(max = CONTENT_WIDTH).fillMaxWidth().padding(start = gutter, end = gutter, bottom = if (footer != null) Space.xxl else Space.xxxl + if (isTab) 0.dp else bottom),
                Arrangement.spacedBy(gap), content = content,
            )
        }
        if (footer != null) Footer(footer)
    }
}

/** A screen whose content fills the space between the title and the footer, such as a chat. */
@Composable
fun FilledScreen(title: String, isTab: Boolean, actions: (@Composable RowScope.() -> Unit)? = null, footer: (@Composable ColumnScope.() -> Unit)? = null, content: @Composable BoxScope.() -> Unit) {
    StatusBar(isLight = LocalTheme.current.isDark)
    Column(Modifier.fillMaxSize().background(LocalTheme.current.colors.bg.toColor()).imePadding(), horizontalAlignment = Alignment.CenterHorizontally) {
        ScreenHeader(title, onBack = if (isTab) null else LocalApp.current.nav::back, actions = actions)
        Box(Modifier.weight(1f).widthIn(max = CONTENT_WIDTH).fillMaxWidth().padding(horizontal = Space.cardGutter), content = content)
        if (footer != null) Footer(footer)
    }
}

@Composable
fun Footer(content: @Composable ColumnScope.() -> Unit) {
    val colors = LocalTheme.current.colors
    val bottom = WindowInsets.navigationBars.exclude(WindowInsets.ime).asPaddingValues().calculateBottomPadding()
    Column(Modifier.fillMaxWidth().background(colors.surface.toColor()), horizontalAlignment = Alignment.CenterHorizontally) {
        Divider()
        Column(Modifier.widthIn(max = CONTENT_WIDTH).fillMaxWidth().padding(start = Space.gutter, end = Space.gutter, top = Space.md, bottom = bottom.coerceAtLeast(Space.md)), Arrangement.spacedBy(Space.sm), content = content)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ScreenHeader(title: String, subtitle: String? = null, onBack: (() -> Unit)? = null, actions: (@Composable RowScope.() -> Unit)? = null) {
    val colors = LocalTheme.current.colors
    FlowRow(
        Modifier.widthIn(max = CONTENT_WIDTH).fillMaxWidth().padding(start = if (onBack == null) Space.gutter else Space.lg, end = Space.gutter, top = topInset(), bottom = Space.lg),
        horizontalArrangement = Arrangement.spacedBy(Space.sm),
        verticalArrangement = Arrangement.spacedBy(Space.md),
    ) {
        if (onBack != null) IconButton(AppIcon.CHEVRON_BACK, "Back", onBack, background = colors.surface)
        // The first line is centred on the back button and the actions, however many lines follow.
        // Room for the longest word, so that actions wrap below a title instead of breaking it.
        Column(Modifier.weight(1f).widthIn(min = (title.split(' ').maxOf { it.length } * 16).dp).padding(top = 3.dp), Arrangement.spacedBy(2.dp)) {
            Text(title, variant = TextVariant.H1, heading = true)
            if (!subtitle.isNullOrEmpty()) Text(subtitle, color = colors.textSecondary)
        }
        if (actions != null) Row(Modifier.heightIn(min = MIN_TOUCH), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically, actions)
    }
}

/** Colours the clock and battery at the top for the screen in front. */
@Composable
fun StatusBar(isLight: Boolean) {
    if (LocalIsFront.current) StatusBarIcons(isLight)
}
