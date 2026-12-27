package com.priyanshusharan.campusiq.app

import androidx.compose.runtime.Composable

/** Whether the clock and battery at the top are drawn light or dark, to stay readable on what is behind them. */
@Composable
expect fun StatusBarIcons(isLight: Boolean)
