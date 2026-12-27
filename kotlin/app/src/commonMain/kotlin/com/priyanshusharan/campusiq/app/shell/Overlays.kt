package com.priyanshusharan.campusiq.app.shell

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier

/** Sheets lie over the whole app, also over the tab bar, wherever they are written. */
@Stable
class Overlays {
    internal val shown = mutableStateListOf<Overlay>()
    val isAnyOpen get() = shown.isNotEmpty()
}

@Stable
internal class Overlay(content: @Composable () -> Unit) {
    var content by mutableStateOf(content)
}

val LocalOverlays = staticCompositionLocalOf<Overlays> { error("no overlays") }

/** Draws `content` over the whole app for as long as this is on the screen. */
@Composable
fun OverApp(content: @Composable () -> Unit) {
    val overlays = LocalOverlays.current
    val overlay = remember { Overlay(content) }
    SideEffect { overlay.content = content }
    DisposableEffect(overlays) {
        overlays.shown += overlay
        onDispose { overlays.shown -= overlay }
    }
}

@Composable
internal fun OverlayHost(overlays: Overlays) {
    Box(Modifier.fillMaxSize()) { overlays.shown.forEach { key(it) { it.content() } } }
}
