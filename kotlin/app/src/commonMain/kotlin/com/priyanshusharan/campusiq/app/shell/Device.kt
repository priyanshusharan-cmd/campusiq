package com.priyanshusharan.campusiq.app.shell

import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.ImageBitmap
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.ThemeMode
import com.priyanshusharan.campusiq.reminders.ClassReminder
import com.priyanshusharan.campusiq.transfer.Question

enum class Haptic { SELECTION, SUCCESS }

/** A photo as the AI providers and the preview need it: at most 2400 points long, as JPEG, PNG or WebP. */
class Photo(val base64: String, val mimeType: String)

enum class PickerMode { DATE, TIME }

/** What the phone does for the app. Android and iPhone each have their own. Functions that fail throw. */
interface Device {
    val isIphone: Boolean

    /** Lets the phone's own parts, such as the keyboard and dialogs, look like the app. */
    fun useTheme(theme: ThemeMode) {}

    fun haptic(kind: Haptic)

    /** The phone's own dialog. False when it is dismissed in any way. */
    suspend fun confirm(question: Question): Boolean
    suspend fun alert(title: String, message: String)

    /** The text of the file the student picks, or null when they pick none. */
    suspend fun pickTextFile(): String?

    /** Opens the share sheet with a file that is written for it. */
    suspend fun shareText(fileName: String, text: String, title: String)

    /** Turns a web page into a PDF and opens the share sheet with it. */
    suspend fun sharePdf(fileName: String, html: String, title: String)

    /** Null when the student picks none. */
    suspend fun pickPhoto(): Photo?

    /** The photo the student copied, or null when there is none. */
    suspend fun pastePhoto(): Photo?

    /** Keeps the square part of a photo for the profile, and gives its address to save. The numbers are shares of its width. */
    suspend fun saveAvatar(photo: Photo, left: Float, top: Float, size: Float): String
    fun removeAvatar(uri: String)

    /** Where a saved photo is now: folders move when an iPhone updates the app. Null when it is gone. */
    fun locateAvatar(uri: String): String?
    fun loadAvatar(uri: String): ImageBitmap?
    fun decodePhoto(photo: Photo): ImageBitmap?

    fun openLink(url: String)
    fun openAppSettings()
    fun copyText(text: String)

    /** Work to finish after the app has left the screen, away from the screens, which are paused then. */
    fun finishInBackground(work: () -> Unit)

    /** Whether the phone has a passcode, fingerprint or face to ask for. */
    suspend fun canAuthenticate(): Boolean
    suspend fun authenticate(reason: String): Boolean

    /** Asks for permission when needed. False means the student has to allow notifications in the phone's settings. */
    suspend fun allowNotifications(): Boolean

    /** Replaces every planned reminder. */
    suspend fun planReminders(reminders: List<ClassReminder>)

    /** AI keys, in the phone's secure storage under the names the TypeScript app used. Empty when there is none, and empty text removes one. */
    fun readKey(provider: AiProvider): String
    fun writeKey(provider: AiProvider, key: String)
}

val LocalDevice = staticCompositionLocalOf<Device> { error("no device") }

/** The phone's back button or back swipe. */
@Composable
expect fun BackHandler(enabled: Boolean, onBack: () -> Unit)

/** The phone's own calendar or clock. `value`, `min` and `max` are "2026-12-22" or "09:00", or empty. */
@Composable
expect fun DateTimePicker(mode: PickerMode, value: String, min: String, max: String, isOpen: Boolean, label: String, onPick: (String) -> Unit, onClose: () -> Unit)

/** Called when the app comes to the front and when it leaves it. */
@Composable
expect fun OnAppState(onFront: () -> Unit, onBackground: () -> Unit)

/** The name a key was saved under by every version of the app. */
internal val AiProvider.keyName: String get() = "campusiq.${name.lowercase()}-api-key"
