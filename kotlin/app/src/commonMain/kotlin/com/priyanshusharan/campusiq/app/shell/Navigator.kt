package com.priyanshusharan.campusiq.app.shell

import com.priyanshusharan.campusiq.app.assistant.ChatSession
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.priyanshusharan.campusiq.app.ui.AppIcon
import com.priyanshusharan.campusiq.classes.NewClass

enum class Tab(val label: String, val icon: AppIcon) {
    HOME("Home", AppIcon.HOME),
    TIMETABLE("Timetable", AppIcon.CALENDAR),
    ASK("Ask", AppIcon.CHATBUBBLE_ELLIPSES),
    ATTENDANCE("Attendance", AppIcon.CHECKMARK_CIRCLE),
    GRADES("Grades", AppIcon.BAR_CHART),
}

enum class GradesTab { SEMESTER, ALL }

enum class SubjectTab { OVERVIEW, ATTENDANCE }

/** Every screen that opens on top of the tabs. */
sealed interface Place {
    data object Create : Place
    data class ClassForm(val new: NewClass = NewClass(), val editId: String? = null, val labsOnly: Boolean = false) : Place
    data class SubjectForm(val id: String? = null, val semester: Int? = null) : Place
    data class ImportSubjects(val semester: Int? = null) : Place
    data object Subjects : Place
    data object Classes : Place
    data object AttendanceGoals : Place
    data object Analytics : Place
    data class SubjectPage(val id: String, val tab: SubjectTab = SubjectTab.OVERVIEW) : Place
    data class SubjectMarks(val id: String) : Place
    data class Scorecard(val semester: Int) : Place
    data object Profile : Place
    data object EditProfile : Place
    data object CollegeTimings : Place
    data object GradingSetup : Place
    data object Settings : Place
    data object AssistantSettings : Place
    data object Chats : Place
    data class ReadPhoto(val isMarksheet: Boolean = false) : Place
    data class Review(val chat: ChatSession, val messageId: String) : Place
    data object About : Place
    data object Privacy : Place
}

class Entry(val id: Int, val place: Place)

/** Which screens are open. The last one is in front, and the tabs are below them all. */
@Stable
class Navigator {
    private var lastId = 0
    private val entries = mutableStateListOf<Entry>()
    val stack: List<Entry> get() = entries

    var tab by mutableStateOf(Tab.HOME)
        private set

    /** The part of Grades that was asked for. Grades takes it and clears it. */
    var gradesTab by mutableStateOf<GradesTab?>(null)

    var isMenuOpen by mutableStateOf(false)

    /** Screens that ask before they close, by their entry. */
    private val guards = mutableMapOf<Int, () -> Unit>()

    fun open(place: Place) {
        // A second tap of a double tap would open the same screen twice.
        if (entries.lastOrNull()?.place == place) return
        entries += Entry(++lastId, place)
    }

    /** Takes the place of the screen in front, so going back leads to where the student came from. */
    fun replace(place: Place) {
        close()
        open(place)
    }

    fun openTab(next: Tab, grades: GradesTab? = null) {
        entries.clear()
        guards.clear()
        tab = next
        if (grades != null) gradesTab = grades
    }

    /** Goes back, unless the screen in front wants to ask first. */
    fun back() {
        val front = entries.lastOrNull()
        val guard = front?.let { guards[it.id] }
        when {
            guard != null -> guard()
            front != null -> close()
            tab != Tab.HOME -> tab = Tab.HOME
        }
    }

    /** Goes back without asking. */
    fun close() {
        entries.removeLastOrNull()?.let { guards.remove(it.id) }
    }

    /** Closes one screen, wherever it is by now. */
    fun close(id: Int) {
        guards.remove(id)
        entries.removeAll { it.id == id }
    }

    fun guard(id: Int, ask: (() -> Unit)?) {
        if (ask == null) guards.remove(id) else guards[id] = ask
    }

    fun isGuarded(id: Int) = id in guards

    fun reset() = openTab(Tab.HOME)
}
