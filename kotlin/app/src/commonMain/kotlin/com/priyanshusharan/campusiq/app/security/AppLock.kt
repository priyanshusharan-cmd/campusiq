package com.priyanshusharan.campusiq.app.security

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
import com.priyanshusharan.campusiq.app.ui.*

/** Hides the app until the student unlocks it, on launch and after it was in the background. */
@Composable
fun AppLock(enabled: Boolean, content: @Composable () -> Unit) {
    val app = LocalApp.current
    var isUnlocked by remember { mutableStateOf(!enabled) }
    // Not shown before the first unlock. Afterwards it stays, so unsaved work survives the lock.
    var wasUnlocked by remember { mutableStateOf(!enabled) }
    var isAsking by remember { mutableStateOf(false) }
    val isLocked = enabled && !isUnlocked
    if (!enabled && !isUnlocked) isUnlocked = true
    fun ask() {
        if (isAsking) return
        isAsking = true
        app.launch {
            // Without a passcode or biometrics on the phone there is nothing to ask for, and no other way back in.
            val isAllowed = runCatching { !app.device.canAuthenticate() || app.device.authenticate("Unlock CampusIQ") }.getOrDefault(false)
            if (isAllowed) {
                isUnlocked = true
                wasUnlocked = true
            }
            isAsking = false
        }
    }
    LaunchedEffect(Unit) { if (isLocked) ask() }
    OnAppState(onFront = { if (isLocked) ask() }, onBackground = { if (enabled && !isAsking) isUnlocked = false })
    Box(Modifier.fillMaxSize()) {
        if (wasUnlocked || !enabled) Box(if (isLocked) Modifier.fillMaxSize().silent() else Modifier.fillMaxSize()) { content() }
        if (isLocked) LockScreen(::ask)
    }
}

@Composable
private fun LockScreen(onUnlock: () -> Unit) {
    val theme = LocalTheme.current
    StatusBar(isLight = theme.isDark)
    Column(Modifier.fillMaxSize().background(theme.colors.bg.toColor()).clickable(null, null) {}.padding(Space.xxxl), Arrangement.spacedBy(Space.sm, Alignment.CenterVertically), Alignment.CenterHorizontally) {
        Logo(96.dp)
        Text("CampusIQ is locked", variant = TextVariant.H2, align = TextAlign.Center, heading = true)
        Button("Unlock", onUnlock, Modifier.padding(top = Space.lg), icon = AppIcon.LOCK_OPEN)
    }
}
