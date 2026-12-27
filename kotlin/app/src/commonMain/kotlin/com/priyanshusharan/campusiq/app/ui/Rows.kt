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
import com.priyanshusharan.campusiq.theme.Rgb

/** Hairlines between the items of a list. */
@Composable
fun Divider(modifier: Modifier = Modifier) = Box(modifier.fillMaxWidth().height(0.6.dp).background(LocalTheme.current.colors.divider.toColor()))

/** Each item under the one before, with a line between them. */
@Composable
fun <T> DividedList(items: List<T>, inset: Dp = 0.dp, row: @Composable (T) -> Unit) = Column {
    items.forEachIndexed { index, item ->
        if (index > 0) Divider(Modifier.padding(horizontal = inset))
        row(item)
    }
}

/** A card of rows with hairlines between them. */
@Composable
fun RowGroup(vararg rows: (@Composable () -> Unit)?) = Card(padding = 0.dp) { DividedList(rows.filterNotNull(), Space.lg) { it() } }

@Composable
fun ListRow(
    title: String,
    subtitle: String? = null,
    /** Current value, shown before the arrow. */
    value: String? = null,
    icon: AppIcon? = null,
    /** Replaces the icon, for subject tiles and avatars. */
    leading: (@Composable () -> Unit)? = null,
    /** Replaces the value and arrow, for switches and small buttons. */
    trailing: (@Composable () -> Unit)? = null,
    /** Replaces the spoken text, such as when a compact time needs its AM or PM. */
    label: String? = null,
    hint: String? = null,
    isDestructive: Boolean = false,
    subtitleColor: Rgb = LocalTheme.current.colors.textSecondary,
    onClick: (() -> Unit)? = null,
) {
    val colors = LocalTheme.current.colors
    val press = if (onClick == null) Modifier else Modifier.pressableRow(label ?: listOfNotNull(title, value, subtitle).joinToString(", "), hint, pressed = colors.surfacePressed, onClick = onClick)
    Row(
        Modifier.fillMaxWidth().then(press).heightIn(min = 56.dp).padding(Space.lg, 10.dp),
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (leading != null) leading() else if (icon != null) Icon(icon, if (isDestructive) colors.danger else colors.primary, size = 23.dp)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
            Text(title, variant = TextVariant.BODY_MEDIUM, color = if (isDestructive) colors.danger else colors.textPrimary)
            if (!subtitle.isNullOrEmpty()) Text(subtitle, variant = TextVariant.SMALL, color = subtitleColor)
        }
        if (trailing != null) trailing()
        else {
            if (!value.isNullOrEmpty()) Text(value, Modifier.widthIn(max = 170.dp), color = colors.textSecondary, tabular = true, align = TextAlign.End)
            if (onClick != null && !isDestructive) Icon(AppIcon.CHEVRON_FORWARD, colors.textTertiary, size = 18.dp)
        }
    }
}

/** A titled block on a screen. The title sits close to its content and far from the block above. */
@Composable
fun Section(
    title: String? = null,
    modifier: Modifier = Modifier,
    /** Short note under the content, for legends and explanations. */
    footnote: String? = null,
    action: Pair<String, () -> Unit>? = null,
    /** Lines the title up with content that has no card around it. */
    flush: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) {
    val inset = if (flush) 0.dp else Space.gutter - Space.cardGutter
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        if (title != null) {
            Row(Modifier.fillMaxWidth().heightIn(min = 40.dp).padding(horizontal = inset), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
                Text(title, Modifier.weight(1f), variant = TextVariant.H3, heading = true)
                if (action != null) Button(action.first, action.second, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
            }
        }
        content()
        if (footnote != null) Text(footnote, Modifier.padding(horizontal = inset), variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
    }
}

/** A heading that shows and hides its content. */
@Composable
fun Disclosure(title: String, content: @Composable ColumnScope.() -> Unit) {
    val colors = LocalTheme.current.colors
    var isOpen by remember { mutableStateOf(false) }
    Column {
        Row(
            Modifier.fillMaxWidth().pressableRow(pressed = colors.surfacePressed) { isOpen = !isOpen }.semantics { stateDescription = if (isOpen) "Expanded" else "Collapsed" }
                .heightIn(min = 54.dp).padding(Space.lg, Space.sm),
            Arrangement.spacedBy(Space.md), Alignment.CenterVertically,
        ) {
            Text(title, Modifier.weight(1f), variant = TextVariant.BODY_SEMIBOLD)
            Icon(if (isOpen) AppIcon.CHEVRON_UP else AppIcon.CHEVRON_DOWN, colors.textSecondary, size = 20.dp)
        }
        if (isOpen) Column(Modifier.padding(start = Space.lg, end = Space.lg, bottom = Space.lg), Arrangement.spacedBy(Space.sm), content = content)
    }
}

/** The answer at the top of a screen: a number, what it is and what it rests on. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FigureSummary(value: String?, title: String, detail: String) {
    val spoken = listOfNotNull(title, value, detail).joinToString(", ")
    FlowRow(
        Modifier.fillMaxWidth().padding(horizontal = Space.gutter - Space.cardGutter).readAs(spoken),
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalArrangement = Arrangement.spacedBy(Space.xs),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        if (value != null) Text(value, variant = TextVariant.FIGURE, tabular = true)
        Column(Modifier.weight(1f).widthIn(min = 170.dp), Arrangement.spacedBy(2.dp)) {
            Text(title, variant = TextVariant.BODY_SEMIBOLD)
            Text(detail, variant = TextVariant.DETAIL, color = LocalTheme.current.colors.textSecondary)
        }
    }
}
