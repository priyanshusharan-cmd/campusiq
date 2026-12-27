@file:OptIn(ExperimentalForeignApi::class, BetaInteropApi::class, ExperimentalEncodingApi::class)

package com.priyanshusharan.campusiq.app

import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.toComposeImageBitmap
import com.priyanshusharan.campusiq.app.shell.Device
import com.priyanshusharan.campusiq.app.shell.Haptic
import com.priyanshusharan.campusiq.app.shell.Photo
import com.priyanshusharan.campusiq.app.shell.keyName
import com.priyanshusharan.campusiq.data.documentsFolder
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.ThemeMode
import com.priyanshusharan.campusiq.reminders.ClassReminder
import com.priyanshusharan.campusiq.transfer.Question
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.io.encoding.Base64
import kotlin.io.encoding.ExperimentalEncodingApi
import kotlin.time.Clock
import kotlinx.cinterop.BetaInteropApi
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.readBytes
import kotlinx.cinterop.useContents
import kotlinx.cinterop.usePinned
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.jetbrains.skia.Image
import platform.CoreGraphics.CGRectMake
import platform.CoreGraphics.CGSizeMake
import platform.Foundation.NSData
import platform.Foundation.NSDateComponents
import platform.Foundation.NSError
import platform.Foundation.NSFileManager
import platform.Foundation.NSMutableData
import platform.Foundation.NSTemporaryDirectory
import platform.Foundation.NSURL
import platform.Foundation.NSValue
import platform.Foundation.create
import platform.Foundation.dataWithContentsOfFile
import platform.Foundation.dataWithContentsOfURL
import platform.Foundation.setValue
import platform.Foundation.writeToFile
import platform.LocalAuthentication.LAContext
import platform.LocalAuthentication.LAPolicyDeviceOwnerAuthentication
import platform.PhotosUI.PHPickerConfiguration
import platform.PhotosUI.PHPickerFilter
import platform.PhotosUI.PHPickerResult
import platform.PhotosUI.PHPickerViewController
import platform.PhotosUI.PHPickerViewControllerDelegateProtocol
import platform.UIKit.*
import platform.UniformTypeIdentifiers.UTTypeData
import platform.UniformTypeIdentifiers.UTTypeImage
import platform.UniformTypeIdentifiers.UTTypeJSON
import platform.UserNotifications.UNAuthorizationOptionAlert
import platform.UserNotifications.UNAuthorizationOptionSound
import platform.UserNotifications.UNCalendarNotificationTrigger
import platform.UserNotifications.UNMutableNotificationContent
import platform.UserNotifications.UNNotification
import platform.UserNotifications.UNNotificationPresentationOptionBanner
import platform.UserNotifications.UNNotificationPresentationOptionList
import platform.UserNotifications.UNNotificationPresentationOptionSound
import platform.UserNotifications.UNNotificationPresentationOptions
import platform.UserNotifications.UNNotificationRequest
import platform.UserNotifications.UNNotificationSound
import platform.UserNotifications.UNUserNotificationCenter
import platform.UserNotifications.UNUserNotificationCenterDelegateProtocol
import platform.WebKit.WKNavigation
import platform.WebKit.WKNavigationDelegateProtocol
import platform.WebKit.WKWebView
import platform.darwin.DISPATCH_QUEUE_PRIORITY_DEFAULT
import platform.darwin.NSObject
import platform.darwin.dispatch_async
import platform.darwin.dispatch_get_global_queue
import platform.darwin.dispatch_get_main_queue

/** Enough to read small print in a timetable, and far below the size limit of the AI providers. */
private const val MAX_EDGE = 2400.0

/** Twice the largest size it is shown at. */
private const val AVATAR_EDGE = 512.0
private const val UNREADABLE_PHOTO = "Could not read this photo. Try another one."

/** The page the TypeScript app printed on, in points. */
private const val PAGE_WIDTH = 612.0
private const val PAGE_HEIGHT = 792.0

private fun NSData.toBytes(): ByteArray = if (length == 0uL) ByteArray(0) else checkNotNull(bytes).readBytes(length.toInt())
private fun ByteArray.toData(): NSData = if (isEmpty()) NSData() else usePinned { NSData.create(bytes = it.addressOf(0), length = size.toULong()) }

private fun <T> CancellableContinuation<T>.answer(value: T) {
    if (isActive) resume(value)
}

private val mainWindow: UIWindow?
    get() = UIApplication.sharedApplication.connectedScenes.filterIsInstance<UIWindowScene>().flatMap { it.windows.filterIsInstance<UIWindow>() }.let { windows -> windows.find { it.isKeyWindow() } ?: windows.firstOrNull() }

/** The screen in front, which is the only one that can open another. */
private fun frontScreen(): UIViewController {
    var screen = checkNotNull(mainWindow?.rootViewController) { "The app is not on screen." }
    while (true) screen = screen.presentedViewController?.takeUnless { it.isBeingDismissed() } ?: return screen
}

private fun UIImage.edges(): Pair<Double, Double> = size.useContents { width to height }

/** Draws a photo at another size, the right way up. One pixel for each point. */
private fun draw(width: Double, height: Double, drawing: () -> Unit): UIImage {
    val format = UIGraphicsImageRendererFormat().apply { scale = 1.0; opaque = true }
    return UIGraphicsImageRenderer(CGSizeMake(width, height), format).imageWithActions { drawing() }
}

private fun toPhoto(image: UIImage): Photo {
    val (width, height) = image.edges().let { (width, height) -> width * image.scale to height * image.scale }
    val scale = (MAX_EDGE / maxOf(width, height)).coerceAtMost(1.0)
    val scaled = draw(width * scale, height * scale) { image.drawInRect(CGRectMake(0.0, 0.0, width * scale, height * scale)) }
    val data = UIImageJPEGRepresentation(scaled, 0.8) ?: error(UNREADABLE_PHOTO)
    return Photo(Base64.encode(data.toBytes()), "image/jpeg")
}

private class PhotoPicked(private val onDone: (PHPickerResult?) -> Unit) : NSObject(), PHPickerViewControllerDelegateProtocol {
    override fun picker(picker: PHPickerViewController, didFinishPicking: List<*>) {
        picker.dismissViewControllerAnimated(true, null)
        onDone(didFinishPicking.firstOrNull() as? PHPickerResult)
    }
}

private class FilePicked(private val onDone: (NSURL?) -> Unit) : NSObject(), UIDocumentPickerDelegateProtocol {
    override fun documentPicker(controller: UIDocumentPickerViewController, didPickDocumentsAtURLs: List<*>) = onDone(didPickDocumentsAtURLs.firstOrNull() as? NSURL)
    override fun documentPickerWasCancelled(controller: UIDocumentPickerViewController) = onDone(null)
}

private class PageLoaded(private val onDone: (NSError?) -> Unit) : NSObject(), WKNavigationDelegateProtocol {
    override fun webView(webView: WKWebView, didFinishNavigation: WKNavigation?) = onDone(null)

    @Suppress("CONFLICTING_OVERLOADS")
    override fun webView(webView: WKWebView, didFailProvisionalNavigation: WKNavigation?, withError: NSError) = onDone(withError)
}

/** Shows a reminder even while the app is open. */
private class ShowReminders : NSObject(), UNUserNotificationCenterDelegateProtocol {
    override fun userNotificationCenter(center: UNUserNotificationCenter, willPresentNotification: UNNotification, withCompletionHandler: (UNNotificationPresentationOptions) -> Unit) =
        withCompletionHandler(UNNotificationPresentationOptionBanner or UNNotificationPresentationOptionList or UNNotificationPresentationOptionSound)
}

internal class IosDevice : Device {
    override val isIphone = true
    private val keys = IosKeys()
    private val showReminders = ShowReminders()
    private val notifications get() = UNUserNotificationCenter.currentNotificationCenter()

    /** iOS keeps no hold on who listens to a picker, so it would be gone before the answer. */
    private var listener: NSObject? = null

    init {
        notifications.delegate = showReminders
    }

    override fun useTheme(theme: ThemeMode) {
        mainWindow?.overrideUserInterfaceStyle = when (theme) {
            ThemeMode.SYSTEM -> UIUserInterfaceStyle.UIUserInterfaceStyleUnspecified
            ThemeMode.LIGHT -> UIUserInterfaceStyle.UIUserInterfaceStyleLight
            ThemeMode.DARK -> UIUserInterfaceStyle.UIUserInterfaceStyleDark
        }
    }

    override fun haptic(kind: Haptic) = when (kind) {
        Haptic.SELECTION -> UISelectionFeedbackGenerator().selectionChanged()
        Haptic.SUCCESS -> UINotificationFeedbackGenerator().notificationOccurred(UINotificationFeedbackType.UINotificationFeedbackTypeSuccess)
    }

    override suspend fun confirm(question: Question): Boolean = withContext(Dispatchers.Main) {
        suspendCancellableCoroutine { waiting ->
            val dialog = UIAlertController.alertControllerWithTitle(question.title, question.message, UIAlertControllerStyleAlert)
            dialog.addAction(UIAlertAction.actionWithTitle("Cancel", UIAlertActionStyleCancel) { waiting.answer(false) })
            dialog.addAction(UIAlertAction.actionWithTitle(question.confirm, if (question.isDestructive) UIAlertActionStyleDestructive else UIAlertActionStyleDefault) { waiting.answer(true) })
            frontScreen().presentViewController(dialog, true, null)
        }
    }

    override suspend fun alert(title: String, message: String) = withContext(Dispatchers.Main) {
        suspendCancellableCoroutine { waiting ->
            val dialog = UIAlertController.alertControllerWithTitle(title, message, UIAlertControllerStyleAlert)
            dialog.addAction(UIAlertAction.actionWithTitle("OK", UIAlertActionStyleDefault) { waiting.answer(Unit) })
            frontScreen().presentViewController(dialog, true, null)
        }
    }

    override suspend fun pickTextFile(): String? {
        val file = withContext(Dispatchers.Main) {
            suspendCancellableCoroutine<NSURL?> { waiting ->
                val picker = UIDocumentPickerViewController(forOpeningContentTypes = listOf(UTTypeJSON, UTTypeData), asCopy = true)
                picker.delegate = FilePicked { waiting.answer(it) }.also { listener = it }
                frontScreen().presentViewController(picker, true, null)
            }
        } ?: return null
        return withContext(Dispatchers.IO) { checkNotNull(NSData.dataWithContentsOfURL(file)) { "Can't open this file." }.toBytes().decodeToString() }
    }

    private suspend fun share(fileName: String, data: NSData) {
        val folder = "${NSTemporaryDirectory()}shared"
        withContext(Dispatchers.IO) {
            // Only the file that is being shared is kept.
            NSFileManager.defaultManager.removeItemAtPath(folder, null)
            NSFileManager.defaultManager.createDirectoryAtPath(folder, true, null, null)
            check(data.writeToFile("$folder/$fileName", true)) { "Can't write the file." }
        }
        withContext(Dispatchers.Main) {
            val screen = frontScreen()
            val sheet = UIActivityViewController(listOf(NSURL.fileURLWithPath("$folder/$fileName")), null)
            // An iPad shows it as a bubble, which has to point somewhere.
            sheet.popoverPresentationController?.apply {
                sourceView = screen.view
                screen.view.bounds.useContents { sourceRect = CGRectMake(size.width / 2, size.height / 2, 1.0, 1.0) }
                permittedArrowDirections = 0uL
            }
            screen.presentViewController(sheet, true, null)
        }
    }

    override suspend fun shareText(fileName: String, text: String, title: String) = share(fileName, text.encodeToByteArray().toData())

    override suspend fun sharePdf(fileName: String, html: String, title: String) = share(fileName, withContext(Dispatchers.Main) { print(html) })

    private suspend fun print(html: String): NSData {
        val page = CGRectMake(0.0, 0.0, PAGE_WIDTH, PAGE_HEIGHT)
        val view = WKWebView(page)
        suspendCancellableCoroutine { waiting ->
            view.navigationDelegate = PageLoaded { error -> if (error == null) waiting.answer(Unit) else if (waiting.isActive) waiting.resumeWithException(IllegalStateException(error.localizedDescription)) }.also { listener = it }
            view.loadHTMLString(html, null)
        }
        val renderer = UIPrintPageRenderer()
        renderer.addPrintFormatter(view.viewPrintFormatter(), startingAtPageAtIndex = 0)
        renderer.setValue(NSValue.valueWithCGRect(page), forKey = "paperRect")
        renderer.setValue(NSValue.valueWithCGRect(page), forKey = "printableRect")
        val data = NSMutableData()
        UIGraphicsBeginPDFContextToData(data, page, null)
        for (index in 0L until renderer.numberOfPages) {
            UIGraphicsBeginPDFPage()
            renderer.drawPageAtIndex(index, UIGraphicsGetPDFContextBounds())
        }
        UIGraphicsEndPDFContext()
        view.navigationDelegate = null
        return data
    }

    override suspend fun pickPhoto(): Photo? {
        val picked = withContext(Dispatchers.Main) {
            suspendCancellableCoroutine<PHPickerResult?> { waiting ->
                val picker = PHPickerViewController(PHPickerConfiguration().apply { filter = PHPickerFilter.imagesFilter; selectionLimit = 1 })
                picker.delegate = PhotoPicked { waiting.answer(it) }.also { listener = it }
                // Swiping the picker down is no answer to iOS, so it can only be closed with its own buttons.
                picker.modalInPresentation = true
                frontScreen().presentViewController(picker, true, null)
            }
        } ?: return null
        val data = suspendCancellableCoroutine<NSData?> { waiting -> picked.itemProvider.loadDataRepresentationForTypeIdentifier(UTTypeImage.identifier) { data, _ -> waiting.answer(data) } }
        return withContext(Dispatchers.Default) { data?.let { UIImage.imageWithData(it) }?.let(::toPhoto) ?: error(UNREADABLE_PHOTO) }
    }

    override suspend fun pastePhoto(): Photo? {
        val pasteboard = UIPasteboard.generalPasteboard
        if (!pasteboard.hasImages) return null
        val image = pasteboard.image ?: return null
        return withContext(Dispatchers.Default) { toPhoto(image) }
    }

    override fun decodePhoto(photo: Photo): ImageBitmap? = runCatching { Image.makeFromEncoded(Base64.decode(photo.base64)).toComposeImageBitmap() }.getOrNull()

    private fun avatarPath(uri: String) = "$documentsFolder/${uri.substringAfterLast('/')}"

    override suspend fun saveAvatar(photo: Photo, left: Float, top: Float, size: Float): String = withContext(Dispatchers.Default) {
        val image = UIImage.imageWithData(Base64.decode(photo.base64).toData()) ?: error(UNREADABLE_PHOTO)
        val (width, height) = image.edges()
        val scale = AVATAR_EDGE / (size * width)
        val part = draw(AVATAR_EDGE, AVATAR_EDGE) { image.drawInRect(CGRectMake(-left * width * scale, -top * width * scale, width * scale, height * scale)) }
        val name = "avatar-${Clock.System.now().toEpochMilliseconds()}.jpg"
        check(UIImageJPEGRepresentation(part, 0.85)?.writeToFile("$documentsFolder/$name", true) == true) { "Can't save the photo." }
        checkNotNull(NSURL.fileURLWithPath("$documentsFolder/$name").absoluteString)
    }

    override fun removeAvatar(uri: String) {
        NSFileManager.defaultManager.removeItemAtPath(avatarPath(uri), null)
    }

    override fun locateAvatar(uri: String): String? = avatarPath(uri).takeIf { NSFileManager.defaultManager.fileExistsAtPath(it) }?.let { NSURL.fileURLWithPath(it).absoluteString }

    override fun loadAvatar(uri: String): ImageBitmap? = NSData.dataWithContentsOfFile(avatarPath(uri))?.let { data -> runCatching { Image.makeFromEncoded(data.toBytes()).toComposeImageBitmap() }.getOrNull() }

    override fun openLink(url: String) {
        NSURL.URLWithString(url)?.let { UIApplication.sharedApplication.openURL(it, emptyMap<Any?, Any>(), null) }
    }

    override fun openAppSettings() = openLink(UIApplicationOpenSettingsURLString)

    override fun copyText(text: String) {
        UIPasteboard.generalPasteboard.string = text
    }

    override fun finishInBackground(work: () -> Unit) {
        val app = UIApplication.sharedApplication
        var task = UIBackgroundTaskInvalid
        fun end() {
            if (task != UIBackgroundTaskInvalid) app.endBackgroundTask(task)
            task = UIBackgroundTaskInvalid
        }
        task = app.beginBackgroundTaskWithExpirationHandler(::end)
        dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT.toLong(), 0uL)) {
            work()
            dispatch_async(dispatch_get_main_queue(), ::end)
        }
    }

    override suspend fun canAuthenticate(): Boolean = LAContext().canEvaluatePolicy(LAPolicyDeviceOwnerAuthentication, null)

    override suspend fun authenticate(reason: String): Boolean = withContext(Dispatchers.Main) {
        // While the app is still opening, iOS refuses without showing anything.
        while (UIApplication.sharedApplication.applicationState != UIApplicationState.UIApplicationStateActive) delay(50)
        askForUnlock(reason)
    }

    private suspend fun askForUnlock(reason: String): Boolean = suspendCancellableCoroutine { waiting ->
        LAContext().evaluatePolicy(LAPolicyDeviceOwnerAuthentication, reason) { isAllowed, _ -> waiting.answer(isAllowed) }
    }

    override suspend fun allowNotifications(): Boolean = suspendCancellableCoroutine { waiting ->
        notifications.requestAuthorizationWithOptions(UNAuthorizationOptionAlert or UNAuthorizationOptionSound) { isAllowed, _ -> waiting.answer(isAllowed) }
    }

    override suspend fun planReminders(reminders: List<ClassReminder>) {
        // Also clears what the TypeScript app had planned, which would otherwise come twice.
        notifications.removeAllPendingNotificationRequests()
        for (reminder in reminders) {
            val content = UNMutableNotificationContent().apply {
                setTitle(reminder.title)
                setBody(reminder.body)
                setSound(UNNotificationSound.defaultSound)
            }
            val time = NSDateComponents().apply {
                year = reminder.at.year.toLong()
                month = (reminder.at.month.ordinal + 1).toLong()
                day = reminder.at.day.toLong()
                hour = reminder.at.hour.toLong()
                minute = reminder.at.minute.toLong()
            }
            val request = UNNotificationRequest.requestWithIdentifier("${reminder.entryId}-${reminder.at}", content, UNCalendarNotificationTrigger.triggerWithDateMatchingComponents(time, false))
            notifications.addNotificationRequest(request, null)
        }
    }

    override fun readKey(provider: AiProvider): String = keys.read(provider.keyName).orEmpty()

    override fun writeKey(provider: AiProvider, key: String) = if (key.isBlank()) keys.remove(provider.keyName) else keys.write(provider.keyName, key.trim())
}
