package com.priyanshusharan.campusiq.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.Space
import com.priyanshusharan.campusiq.app.theme.toColor

/** `message` says what to do next, in one sentence. */
@Composable
fun EmptyState(icon: AppIcon, title: String, message: String, action: String, onAction: () -> Unit, modifier: Modifier = Modifier) {
    val colors = LocalTheme.current.colors
    Column(modifier.fillMaxWidth().padding(Space.xxl, Space.xxxl), Arrangement.spacedBy(Space.xs), Alignment.CenterHorizontally) {
        Box(Modifier.padding(bottom = Space.sm).size(64.dp).clip(CircleShape).background(colors.primarySoft.toColor()), Alignment.Center) {
            Icon(icon, colors.onPrimarySoft, size = 30.dp)
        }
        Text(title, variant = TextVariant.H3, align = TextAlign.Center, heading = true)
        Text(message, Modifier.widthIn(max = 320.dp), color = colors.textSecondary, align = TextAlign.Center)
        Button(action, onAction, Modifier.padding(top = Space.md))
    }
}
