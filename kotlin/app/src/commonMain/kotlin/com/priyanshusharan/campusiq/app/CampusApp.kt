package com.priyanshusharan.campusiq.app

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.priyanshusharan.campusiq.ai.ask.createAssistant
import com.priyanshusharan.campusiq.app.more.MenuScreen
import com.priyanshusharan.campusiq.app.security.AppLock
import com.priyanshusharan.campusiq.app.setup.SetupScreen
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.CampusTheme
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.data.AppRepository
import com.priyanshusharan.campusiq.data.AppState
import com.priyanshusharan.campusiq.data.AutomaticBackups
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.profile.withCurrentSemester
import com.priyanshusharan.campusiq.reminders.planReminders
import com.priyanshusharan.campusiq.schedule.localNow
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** What the app needs from the phone it runs on. Made once, and kept while screens come and go. */
class AppParts(val repository: AppRepository, val backups: AutomaticBackups, val device: Device) {
    val assistant = createAssistant { withContext(Dispatchers.IO) { device.readKey(it) } }
}

/** The whole app. */
@Composable
fun CampusApp(parts: AppParts) {
    val state by parts.repository.state.collectAsState()
    LaunchedEffect(parts) { parts.repository.load() }
    val settings = (state as? AppState.Ready)?.data?.settings
    if (settings != null) LaunchedEffect(settings.theme) { parts.device.useTheme(settings.theme) }
    CompositionLocalProvider(LocalDevice provides parts.device) {
        CampusTheme(settings ?: Settings()) {
            when (state) {
                // Reading takes a moment. A spinner would only flash.
                AppState.Loading -> Box(Modifier.fillMaxSize().background(LocalTheme.current.colors.bg.toColor()))
                is AppState.Failed -> UnreadableScreen(onRetry = parts.repository::load)
                is AppState.Ready -> LoadedApp(parts)
            }
        }
    }
}

/** Better than an empty app, which would look as if everything was lost. */
@Composable
private fun UnreadableScreen(onRetry: () -> Unit) {
    val theme = LocalTheme.current
    StatusBarIcons(isLight = theme.isDark)
    Box(Modifier.fillMaxSize().background(theme.colors.bg.toColor()), contentAlignment = Alignment.Center) {
        EmptyState(AppIcon.ALERT_CIRCLE, "Your Data Couldn't Be Opened", "Nothing was changed or deleted. Try again, or restart your phone first.", EmptyAction("Try Again", onRetry))
    }
}

@Composable
private fun LoadedApp(parts: AppParts) {
    val scope = rememberCoroutineScope()
    val app = remember(parts) { AppModel(parts.repository, parts.backups, parts.device, parts.assistant, scope) }
    val overlays = remember { Overlays() }
    KeepCurrent(app, parts)
    CompositionLocalProvider(LocalApp provides app, LocalOverlays provides overlays) {
        Box(Modifier.fillMaxSize().background(LocalTheme.current.colors.bg.toColor())) {
            AppLock(app.data.settings.appLockEnabled) {
                // A screen reader stays in the sheet that is open.
                Box(if (overlays.isAnyOpen) Modifier.fillMaxSize().silent() else Modifier.fillMaxSize()) { MainApp(app) }
                OverlayHost(overlays)
                ToastHost(app)
            }
        }
    }
}

@Composable
private fun MainApp(app: AppModel) {
    val nav = app.nav
    val isSetUp = app.data.settings.onboardingCompleted
    val link = Links.waiting
    if (link != null && isSetUp) LaunchedEffect(link) {
        Links.waiting = null
        nav.openLink(link)
    }
    BackHandler(nav.stack.isNotEmpty() || (isSetUp && nav.tab != Tab.HOME), nav::back)
    // Setting up opens the same screens as the rest of the app, such as the subject form.
    Box(if (nav.isMenuOpen) Modifier.fillMaxSize().silent() else Modifier.fillMaxSize()) {
        StackHost(nav, canSwipeBack = app.device.isIphone, tabs = { if (isSetUp) TabsHost(nav) { TabScreen(it) } else SetupScreen() }) { PlaceScreen(it.place) }
    }
    MenuDrawer(nav) { MenuScreen() }
}

/** Everything that runs beside the screens: the clock, the reminders, the daily copy and warnings. */
@Composable
private fun KeepCurrent(app: AppModel, parts: AppParts) {
    LaunchedEffect(app) {
        parts.repository.state.collect { app.refresh() }
    }
    LaunchedEffect(app) {
        while (true) {
            delay((60 - localNow().second) * 1000L)
            app.refresh()
        }
    }
    LaunchedEffect(app) {
        // A photo that was moved by an update, or is gone, must never show as a blank circle.
        val saved = app.data.profile?.avatarUri
        if (!saved.isNullOrEmpty()) app.device.locateAvatar(saved).let { found -> if (found != saved) app.change { it.copy(profile = it.profile?.copy(avatarUri = found)) } }
    }
    // Results and plans are saved with the semester, so the current one always has a record.
    LaunchedEffect(app.data.profile, app.data.semesters) { if (app.data.withCurrentSemester() != app.data) app.change { it.withCurrentSemester() } }
    // At launch even when they are off, which clears what an earlier version had planned.
    LaunchedEffect(app) {
        snapshotFlow { with(app.data) { listOf(timetable, events, attendance, subjects, profile, settings.classReminders, settings.reminderMinutesBefore) } }.distinctUntilChanged().collect {
            // An import changes many things in a row. Only the last one counts.
            delay(300)
            runCatching { app.device.planReminders(app.data.planReminders(localNow())) }
        }
    }
    OnAppState(onFront = app::refresh, onBackground = {
        val data = app.data
        val today = app.today
        // A copy that fails is taken the next time. The student's data itself is already saved.
        app.device.finishInBackground { runCatching { app.backups.save(data, today) } }
    })
    val state by parts.repository.state.collectAsState()
    val ready = state as? AppState.Ready
    LaunchedEffect(ready?.problems?.isNotEmpty() == true) {
        if (ready?.problems?.isNotEmpty() == true) app.device.alert("Couldn't open some of your data", "It is still on this device and has not been changed. Close CampusIQ and open it again before you add anything.")
    }
    var hasWarned by remember { mutableStateOf(false) }
    LaunchedEffect(ready?.isUnsaved) {
        if (ready?.isUnsaved != true || hasWarned) return@LaunchedEffect
        hasWarned = true
        app.device.alert("Couldn't save your data", "Your latest changes aren't saved on this device. Free up some storage space, then try again.")
    }
}
