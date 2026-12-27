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

class EmptyAction(val label: String, val onClick: () -> Unit)

/** `message` says what to do next, in one sentence. `others` are other ways to get there, as quiet text below. */
@Composable
fun EmptyState(icon: AppIcon, title: String, message: String? = null, action: EmptyAction? = null, others: List<EmptyAction> = emptyList(), modifier: Modifier = Modifier) {
    val colors = LocalTheme.current.colors
    Column(modifier.fillMaxWidth().padding(Space.xxl, Space.xxxl), Arrangement.spacedBy(Space.xs), Alignment.CenterHorizontally) {
        Box(Modifier.padding(bottom = Space.sm).size(64.dp).clip(CircleShape).background(colors.primarySoft.toColor()), Alignment.Center) { Icon(icon, colors.onPrimarySoft, size = 30.dp) }
        Text(title, variant = TextVariant.H3, align = TextAlign.Center, heading = true)
        if (message != null) Text(message, Modifier.widthIn(max = 320.dp), color = colors.textSecondary, align = TextAlign.Center)
        if (action != null) Button(action.label, action.onClick, Modifier.padding(top = Space.md))
        others.forEach { Button(it.label, it.onClick, style = ButtonStyle.QUIET) }
    }
}
