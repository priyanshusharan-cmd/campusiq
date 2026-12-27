package com.priyanshusharan.campusiq.app

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect

/** Set by the SwiftUI side, which owns the status bar. */
internal var onStatusBarChange: (Boolean) -> Unit = {}

@Composable
actual fun StatusBarIcons(isLight: Boolean) {
    DisposableEffect(isLight) {
        onStatusBarChange(isLight)
        onDispose {}
    }
}
