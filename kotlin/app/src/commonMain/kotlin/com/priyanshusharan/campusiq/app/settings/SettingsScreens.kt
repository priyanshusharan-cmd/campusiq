package com.priyanshusharan.campusiq.app.settings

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
import com.priyanshusharan.campusiq.ai.info
import com.priyanshusharan.campusiq.app.assistant.readyProviders
import com.priyanshusharan.campusiq.app.form.*
import com.priyanshusharan.campusiq.app.setup.rememberCopies
import com.priyanshusharan.campusiq.app.subjects.rememberFiles
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.describeRecords
import com.priyanshusharan.campusiq.data.describeSavedData
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.ThemeMode
import com.priyanshusharan.campusiq.schedule.formatDate
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.theme.DEFAULT_ACCENT
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.darkColors
import com.priyanshusharan.campusiq.theme.ensureReadable
import com.priyanshusharan.campusiq.theme.lightColors
import com.priyanshusharan.campusiq.transfer.Question
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.withContext

private fun AppModel.set(change: (Settings) -> Settings) = change { it.copy(settings = change(it.settings)) }

@Composable
fun SettingsScreen() {
    val app = LocalApp.current
    val ready = app.readyProviders()
    Screen("Settings", gap = Space.lg) {
        AppearanceCard()
        RowGroup({ ListRow("AI Settings", value = ready.firstOrNull()?.let { it.id.info.name } ?: "Not Set Up", icon = AppIcon.CHATBUBBLE_ELLIPSES) { app.nav.open(Place.AssistantSettings) } })
        DeviceCards()
        DataCard()
    }
}

/** A setting with its current value. Pressing it opens the choices. */
@Composable
private fun <T> ChoiceRow(title: String, icon: AppIcon, options: List<Choice<T>>, value: T, onChange: (T) -> Unit) {
    var isOpen by remember { mutableStateOf(false) }
    ListRow(title, value = options.find { it.value == value }?.label, icon = icon) { isOpen = true }
    Sheet(isOpen, { isOpen = false }, title) {
        RadioRows(title, options, value) {
            onChange(it)
            isOpen = false
        }
    }
}

/** The first one is the app's own blue. It is saved under the value earlier versions used for "no choice made". */
private val ACCENTS = listOf(DEFAULT_ACCENT to "Blue", "#7A4FD6" to "Violet", "#0EA5E9" to "Sky blue", "#10B981" to "Emerald", "#F43F5E" to "Rose", "#F59E0B" to "Amber")

@Composable
private fun AppearanceCard() {
    val app = LocalApp.current
    val settings = app.data.settings
    val (colors, isDark) = LocalTheme.current
    // Shows each colour as buttons will really look, after it is adjusted to stay readable.
    fun applied(value: String) = if (value == DEFAULT_ACCENT) (if (isDark) darkColors else lightColors).primary else ensureReadable(Rgb.parse(value), colors.surface, colors.textPrimary)
    // The assistant can set any colour, so one that is not in the list stays selectable.
    val accents = if (ACCENTS.any { it.first == settings.accentColor }) ACCENTS else ACCENTS + (settings.accentColor to "Your own colour")
    RowGroup(
        { ChoiceRow("Theme", AppIcon.MOON, listOf(Choice(ThemeMode.SYSTEM, "Automatic", "Follows this device"), Choice(ThemeMode.LIGHT, "Light"), Choice(ThemeMode.DARK, "Dark")), settings.theme) { next -> app.set { it.copy(theme = next) } } },
        {
            val options = accents.map { (value, name) -> Choice(value, name) { Box(Modifier.size(26.dp).clip(CircleShape).background(applied(value).toColor())) } }
            ChoiceRow("Accent Colour", AppIcon.COLOR_PALETTE, options, settings.accentColor) { next -> app.set { it.copy(accentColor = next) } }
        },
        { ChoiceRow("Week Starts On", AppIcon.CALENDAR, listOf(Choice(0, "Monday"), Choice(1, "Sunday")), settings.weekStartsOn) { next -> app.set { it.copy(weekStartsOn = next) } } },
    )
}

/** Settings that need the phone itself: notifications, vibration and its screen lock. */
@Composable
private fun DeviceCards() {
    val app = LocalApp.current
    val device = app.device
    val settings = app.data.settings
    fun setReminders(isOn: Boolean) = app.launch {
        if (isOn && !device.allowNotifications()) {
            if (device.confirm(Question("Allow Notifications First", "CampusIQ can't remind you until you allow notifications in your phone's settings.", "Open Settings"))) device.openAppSettings()
            return@launch
        }
        app.set { it.copy(classReminders = isOn) }
    }
    // Turning the lock on or off needs the same unlock as opening the app, so nobody else can switch it off.
    fun setLock(isOn: Boolean) = app.launch {
        if (!device.canAuthenticate()) {
            // Without a screen lock on the phone the app can't lock either, so turning it off needs no proof.
            if (isOn) device.alert("Set up a screen lock first", "Add a passcode, fingerprint or face in your phone's settings, then turn on App lock.") else app.set { it.copy(appLockEnabled = false) }
            return@launch
        }
        if (device.authenticate(if (isOn) "Turn on App lock" else "Turn off App lock")) app.set { it.copy(appLockEnabled = isOn) }
    }
    RowGroup(
        { SwitchRow("Class Reminders", settings.classReminders, ::setReminders, icon = AppIcon.NOTIFICATIONS) },
        if (!settings.classReminders) null else ({
            ChoiceRow("Remind Me", AppIcon.TIME, listOf(5, 10, 15, 30).map { Choice(it, "$it minutes before") }, settings.reminderMinutesBefore) { next -> app.set { it.copy(reminderMinutesBefore = next) } }
        }),
    )
    RowGroup(
        {
            SwitchRow("Vibration", settings.hapticFeedback, { next ->
                app.set { it.copy(hapticFeedback = next) }
                // Felt only when it was just turned on.
                app.haptic(Haptic.SELECTION)
            }, icon = AppIcon.PHONE_PORTRAIT)
        },
        { SwitchRow("App Lock", settings.appLockEnabled, ::setLock, "Face, fingerprint or passcode", AppIcon.LOCK_CLOSED) },
    )
}

/** Taking a copy of everything, bringing it back, and removing it. */
@Composable
private fun DataCard() {
    val files = rememberFiles()
    var isRestoring by remember { mutableStateOf(false) }
    var isDeleting by remember { mutableStateOf(false) }
    Section(footnote = "CampusIQ keeps a backup of each day for a week on this phone, by itself. Export one before you change phones or delete the app.") {
        RowGroup(
            { ListRow("Export All Data", icon = AppIcon.DOWNLOAD, onClick = { files.exportBackup() }) },
            { ListRow("Restore a Backup", icon = AppIcon.REFRESH) { isRestoring = true } },
            { ListRow("Delete All Data", icon = AppIcon.TRASH, isDestructive = true) { isDeleting = true } },
        )
    }
    RestoreSheet(isRestoring) { isRestoring = false }
    DeleteSheet(isDeleting) { isDeleting = false }
}

/** The copies CampusIQ made by itself, and the choice of a file from somewhere else. */
@Composable
private fun RestoreSheet(visible: Boolean, onClose: () -> Unit) {
    val app = LocalApp.current
    val files = rememberFiles()
    val copies = rememberCopies(visible)
    Sheet(visible, onClose, "Restore a Backup", "You can check what is in it before anything is replaced.") {
        Column(Modifier.wideBy(Space.lg)) {
            for (copy in copies.orEmpty()) {
                ListRow(formatDate(copy.date, app.today), copy.backup.data.describeRecords(), icon = AppIcon.TIME) { onClose(); files.restoreCopy(copy.backup) }
                Divider(Modifier.padding(horizontal = Space.lg))
            }
            ListRow("Choose a File", "A backup you exported", icon = AppIcon.DOCUMENT_TEXT) { onClose(); files.restoreFromFile() }
        }
        if (copies?.isEmpty() == true) Text("CampusIQ hasn't made a copy yet. It makes one when you leave the app.", variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
    }
}

/** Returns the app to how it was on first launch, and says what could not be removed. */
private fun AppModel.deleteEverything() = launch {
    if (!device.confirm(Question("Delete Everything?", "This can't be undone.", "Delete", isDestructive = true))) return@launch
    data.profile?.avatarUri?.ifEmpty { null }?.let(device::removeAvatar)
    nav.reset()
    change { AppData() }
    val leftovers = withContext(Dispatchers.IO) {
        listOfNotNull(
            "your AI keys".takeIf { runCatching { (AiProvider.entries - AiProvider.COMPUTER).forEach { device.writeKey(it, "") } }.isFailure },
            "the automatic backups".takeIf { runCatching { backups.removeAll() }.isFailure },
        )
    }
    if (leftovers.isNotEmpty()) device.alert("Almost everything is deleted", "CampusIQ couldn't remove ${leftovers.joinToString(" and ")}. Uninstall the app to remove the rest.")
}

/** Lists what goes before it goes, and asks once more. */
@Composable
private fun DeleteSheet(visible: Boolean, onClose: () -> Unit) {
    val app = LocalApp.current
    val files = rememberFiles()
    val colors = LocalTheme.current.colors
    Sheet(visible, onClose, "Delete All Data", "This removes everything CampusIQ has saved on this device:", footer = {
        Button("Export a Copy First", { files.exportBackup() }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
        Button("Delete Everything", { onClose(); app.deleteEverything() }, Modifier.fillMaxWidth(), ButtonStyle.DANGER)
    }) {
        Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
            for (line in app.data.describeSavedData()) Row(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalAlignment = Alignment.CenterVertically) {
                Icon(AppIcon.CLOSE, colors.danger, size = 18.dp)
                Text(line, Modifier.weight(1f))
            }
        }
        Text("To bring your data back later, export a copy first. Files you exported and anything you sent to an AI provider are not affected.", variant = TextVariant.SMALL, color = colors.textSecondary)
    }
}

@Composable
fun CollegeTimingsScreen() {
    val app = LocalApp.current
    val initial = remember { app.data.settings.collegeStartTime to app.data.settings.collegeEndTime }
    var timings by remember { mutableStateOf(initial) }
    var showsError by remember { mutableStateOf(false) }
    val (start, end) = timings
    val leave = leaveGuard(timings != initial)
    val isEmptyDay = start == end
    FormScreen("College Timings", "Save", {
        if (isEmptyDay) showsError = true
        else {
            app.set { it.copy(collegeStartTime = start, collegeEndTime = end) }
            leave()
        }
    }) {
        Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            DateTimeField(PickerMode.TIME, "Day Starts", start, { timings = it to end; showsError = false }, Modifier.weight(1f))
            DateTimeField(PickerMode.TIME, "Day Ends", end, { timings = start to it; showsError = false }, Modifier.weight(1f), error = if (showsError && isEmptyDay) "The day must end at a different time than it starts." else null)
        }
        val runsPastMidnight = timeToMinutes(end) < timeToMinutes(start)
        Text(if (runsPastMidnight) "This day ends the next morning, as in evening colleges." else "Your timetable shows these hours. New classes must fit inside them.", color = LocalTheme.current.colors.textSecondary)
    }
}
