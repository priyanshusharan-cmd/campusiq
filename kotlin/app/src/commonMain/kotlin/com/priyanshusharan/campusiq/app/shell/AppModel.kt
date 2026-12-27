package com.priyanshusharan.campusiq.app.shell

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import com.priyanshusharan.campusiq.ai.ask.Assistant
import com.priyanshusharan.campusiq.app.assistant.ChatSession
import kotlinx.coroutines.Job
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.AppRepository
import com.priyanshusharan.campusiq.data.AppState
import com.priyanshusharan.campusiq.data.AutomaticBackups
import com.priyanshusharan.campusiq.data.undo
import com.priyanshusharan.campusiq.schedule.localNow
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

class ToastAction(val label: String, val onPress: () -> Unit)

class Toast(val id: Int, val text: String, val action: ToastAction?)

fun currentMinute(): LocalDateTime = localNow().let { LocalDateTime(it.year, it.month, it.day, it.hour, it.minute) }

/** What every screen works with: the saved data, the time, where to go, and the phone. */
@Stable
class AppModel(private val repository: AppRepository, val backups: AutomaticBackups, val device: Device, val assistant: Assistant, private val scope: CoroutineScope) {
    val nav = Navigator()

    /** The chat of the Ask tab. An answer keeps coming while the student looks at another tab. */
    val chat = ChatSession(this)

    /** Shown only once the data is loaded. */
    var data by mutableStateOf((repository.state.value as? AppState.Ready)?.data ?: AppData())
        private set

    /** The time to the minute. Screens that show it change once a minute, not once a second. */
    var now by mutableStateOf(currentMinute())
        private set

    val today: LocalDate get() = now.date

    var toast by mutableStateOf<Toast?>(null)
        private set
    private var lastToast = 0

    /** The day the timetable shows. Chosen on `first`, so tomorrow starts on tomorrow. */
    var timetableDate by mutableStateOf<Pair<LocalDate, LocalDate>?>(null)

    fun refresh() {
        now = currentMinute()
        (repository.state.value as? AppState.Ready)?.let { data = it.data }
    }

    fun change(transform: (AppData) -> AppData) {
        repository.change(transform)
        refresh()
    }

    /** For a change the screen does not show by itself. Undo keeps everything the student did since. */
    fun changeWithUndo(text: String, transform: (AppData) -> AppData) {
        val before = data
        change(transform)
        val after = data
        showToast(text, ToastAction("Undo") { change { it.undo(before, after) } })
    }

    /**
     * For what the screen itself does not show: something deleted or replaced that can be undone, or that failed.
     * A change the student can see needs no message. Errors belong next to their field.
     */
    fun showToast(text: String, action: ToastAction? = null) {
        toast = Toast(++lastToast, text, action)
    }

    fun hideToast(id: Int) {
        if (toast?.id == id) toast = null
    }

    fun haptic(kind: Haptic) {
        if (data.settings.hapticFeedback) device.haptic(kind)
    }

    /** Work that goes on when its screen closes. */
    fun launch(work: suspend CoroutineScope.() -> Unit): Job = scope.launch(block = work)
}

val LocalApp = staticCompositionLocalOf<AppModel> { error("no app") }

/** The screen this is on, for closing it and for asking first. Null on a tab. */
val LocalEntry = staticCompositionLocalOf<Entry?> { null }

/** Whether the screen is the one in front. Screens below stay as they were, so nothing typed is lost. */
val LocalIsFront = staticCompositionLocalOf { true }
