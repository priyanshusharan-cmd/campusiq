package com.priyanshusharan.campusiq.app

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.priyanshusharan.campusiq.app.home.HomeScreen
import com.priyanshusharan.campusiq.app.theme.CampusTheme
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.app.ui.AppIcon
import com.priyanshusharan.campusiq.app.ui.EmptyState
import com.priyanshusharan.campusiq.data.AppRepository
import com.priyanshusharan.campusiq.data.AppState
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.schedule.localNow
import kotlinx.coroutines.delay
import kotlinx.datetime.LocalDateTime

/** The time to the minute. Screens that show it change once a minute, not once a second. */
@Composable
private fun rememberCurrentMinute(): State<LocalDateTime> {
    fun minute() = localNow().let { LocalDateTime(it.year, it.month, it.day, it.hour, it.minute) }
    val now = remember { mutableStateOf(minute()) }
    LaunchedEffect(Unit) {
        while (true) {
            delay((60 - localNow().second) * 1000L)
            now.value = minute()
        }
    }
    return now
}

/** The whole app. What is built so far is listed in docs/KOTLIN_MIGRATION.md. */
@Composable
fun CampusApp(repository: AppRepository) {
    val state by repository.state.collectAsState()
    val now by rememberCurrentMinute()
    LaunchedEffect(repository) { repository.load() }
    CampusTheme((state as? AppState.Ready)?.data?.settings ?: Settings()) {
        when (val current = state) {
            // Reading takes a moment. A spinner would only flash.
            AppState.Loading -> Box(Modifier.fillMaxSize().background(LocalTheme.current.colors.bg.toColor()))
            is AppState.Failed -> UnreadableScreen(onRetry = repository::load)
            is AppState.Ready -> HomeScreen(current.data, now, onChange = repository::change)
        }
    }
}

/** Better than an empty app, which would look as if everything was lost. */
@Composable
private fun UnreadableScreen(onRetry: () -> Unit) {
    val theme = LocalTheme.current
    StatusBarIcons(isLight = theme.isDark)
    Box(Modifier.fillMaxSize().background(theme.colors.bg.toColor()), contentAlignment = Alignment.Center) {
        EmptyState(AppIcon.ALERT_CIRCLE, "Your Data Couldn't Be Opened", "Nothing was changed or deleted. Try again, or restart your phone first.", "Try Again", onRetry)
    }
}
