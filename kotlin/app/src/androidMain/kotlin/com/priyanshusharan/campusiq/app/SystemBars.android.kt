package com.priyanshusharan.campusiq.app

import androidx.activity.compose.LocalActivity
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.core.view.WindowCompat

@Composable
actual fun StatusBarIcons(isLight: Boolean) {
    val window = LocalActivity.current?.window ?: return
    SideEffect { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars = !isLight }
}
