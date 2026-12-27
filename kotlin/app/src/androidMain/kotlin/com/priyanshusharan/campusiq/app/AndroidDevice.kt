package com.priyanshusharan.campusiq.app

import android.Manifest
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import android.print.writePdf
import android.provider.Settings
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.exifinterface.media.ExifInterface
import androidx.fragment.app.FragmentActivity
import com.priyanshusharan.campusiq.app.shell.Device
import com.priyanshusharan.campusiq.app.shell.Haptic
import com.priyanshusharan.campusiq.app.shell.Photo
import com.priyanshusharan.campusiq.app.shell.keyName
import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.reminders.ClassReminder
import com.priyanshusharan.campusiq.transfer.Question
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.concurrent.thread
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext

/** Enough to read small print in a timetable, and far below the size limit of the AI providers. */
private const val MAX_EDGE = 2400

/** Twice the largest size it is shown at. */
private const val AVATAR_EDGE = 512

internal const val UNREADABLE_PHOTO = "Could not read this photo. Try another one."

/** Asks another app for something and waits for the answer. Has to be made before the activity has started. */
private class Request<I, O>(activity: FragmentActivity, contract: ActivityResultContract<I, O>) {
    private var waiting: CompletableDeferred<O>? = null
    private val launcher = activity.registerForActivityResult(contract) { waiting?.complete(it) }

    suspend fun ask(input: I): O {
        waiting?.cancel()
        val answer = CompletableDeferred<O>().also { waiting = it }
        launcher.launch(input)
        return answer.await()
    }
}

class AndroidDevice(private val activity: FragmentActivity) : Device {
    override val isIphone = false
    private val pickFile = Request(activity, ActivityResultContracts.GetContent())
    private val pickImage = Request(activity, ActivityResultContracts.PickVisualMedia())
    private val askPermission = Request(activity, ActivityResultContracts.RequestPermission())
    private val keys = AndroidKeys(activity)
    private val reminders = Reminders(activity.applicationContext)

    override fun haptic(kind: Haptic) {
        val constant = if (kind == Haptic.SUCCESS && Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.CLOCK_TICK
        activity.window.decorView.performHapticFeedback(constant)
    }

    override suspend fun confirm(question: Question): Boolean = withContext(Dispatchers.Main) {
        suspendCancellableCoroutine { waiting ->
            val dialog = AlertDialog.Builder(activity).setTitle(question.title).setMessage(question.message)
                .setNegativeButton("Cancel") { _, _ -> if (waiting.isActive) waiting.resume(false) }
                .setPositiveButton(question.confirm) { _, _ -> if (waiting.isActive) waiting.resume(true) }
                .setOnCancelListener { if (waiting.isActive) waiting.resume(false) }
                .show()
            waiting.invokeOnCancellation { dialog.dismiss() }
        }
    }

    override suspend fun alert(title: String, message: String) = withContext(Dispatchers.Main) {
        suspendCancellableCoroutine { waiting ->
            AlertDialog.Builder(activity).setTitle(title).setMessage(message).setPositiveButton("OK", null)
                .setOnDismissListener { if (waiting.isActive) waiting.resume(Unit) }.show()
        }
    }

    // Phones often do not recognise .json files by type, so any file can be picked and is checked after.
    override suspend fun pickTextFile(): String? = pickFile.ask("*/*")?.let { uri ->
        withContext(Dispatchers.IO) { checkNotNull(activity.contentResolver.openInputStream(uri)).use { it.readBytes().decodeToString() } }
    }

    private fun newFile(name: String): File = File(activity.cacheDir, "shared").run {
        mkdirs()
        // Only the file that is being shared is kept.
        listFiles()?.forEach { it.delete() }
        File(this, name)
    }

    private fun share(file: File, type: String, title: String) {
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.files", file)
        val send = Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        send.clipData = ClipData.newRawUri(file.name, uri)
        activity.startActivity(Intent.createChooser(send, title))
    }

    override suspend fun shareText(fileName: String, text: String, title: String) {
        val file = withContext(Dispatchers.IO) { newFile(fileName).apply { writeText(text) } }
        share(file, "application/json", title)
    }

    override suspend fun sharePdf(fileName: String, html: String, title: String) {
        val file = newFile(fileName)
        withContext(Dispatchers.Main) {
            suspendCancellableCoroutine { waiting ->
                val page = WebView(activity)
                page.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView, url: String?) = view.createPrintDocumentAdapter(fileName).writePdf(file) { error ->
                        page.destroy()
                        if (waiting.isActive) if (error == null) waiting.resume(Unit) else waiting.resumeWithException(IllegalStateException(error))
                    }
                }
                page.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
            }
        }
        share(file, "application/pdf", title)
    }

    override suspend fun pickPhoto(): Photo? =
        pickImage.ask(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))?.let { withContext(Dispatchers.IO) { readPhoto(it) } }

    override suspend fun pastePhoto(): Photo? {
        val clip = activity.getSystemService(ClipboardManager::class.java).primaryClip?.takeIf { it.itemCount > 0 } ?: return null
        val uri = clip.getItemAt(0).uri ?: return null
        if (activity.contentResolver.getType(uri)?.startsWith("image/") != true) return null
        return withContext(Dispatchers.IO) { readPhoto(uri) }
    }

    private fun readPhoto(uri: Uri): Photo {
        val bitmap = runCatching { loadScaled(uri) }.getOrNull() ?: error(UNREADABLE_PHOTO)
        val bytes = ByteArrayOutputStream().also { bitmap.compress(Bitmap.CompressFormat.JPEG, 80, it) }.toByteArray()
        return Photo(Base64.encodeToString(bytes, Base64.NO_WRAP), "image/jpeg")
    }

    /** At most `MAX_EDGE` long and the right way up. */
    private fun loadScaled(uri: Uri): Bitmap? {
        val bytes = activity.contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: return null
        val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
        var sample = 1
        while (maxOf(size.outWidth, size.outHeight) / (sample * 2) >= MAX_EDGE) sample *= 2
        val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return null
        val turn = ExifInterface(bytes.inputStream()).rotationDegrees.toFloat()
        val scale = (MAX_EDGE.toFloat() / maxOf(bitmap.width, bitmap.height)).coerceAtMost(1f)
        if (turn == 0f && scale == 1f) return bitmap
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, Matrix().apply { postScale(scale, scale); postRotate(turn) }, true)
    }

    private fun decode(photo: Photo): Bitmap? = Base64.decode(photo.base64, Base64.DEFAULT).let { BitmapFactory.decodeByteArray(it, 0, it.size) }

    override fun decodePhoto(photo: Photo): ImageBitmap? = runCatching { decode(photo) }.getOrNull()?.asImageBitmap()

    override suspend fun saveAvatar(photo: Photo, left: Float, top: Float, size: Float): String = withContext(Dispatchers.IO) {
        val bitmap = decode(photo) ?: error(UNREADABLE_PHOTO)
        val width = bitmap.width
        val edge = (size * width).toInt().coerceIn(1, minOf(width, bitmap.height))
        val part = Bitmap.createBitmap(bitmap, (left * width).toInt().coerceIn(0, width - edge), (top * width).toInt().coerceIn(0, bitmap.height - edge), edge, edge)
        val file = File(activity.filesDir, "avatar-${System.currentTimeMillis()}.jpg")
        file.outputStream().use { Bitmap.createScaledBitmap(part, AVATAR_EDGE, AVATAR_EDGE, true).compress(Bitmap.CompressFormat.JPEG, 85, it) }
        Uri.fromFile(file).toString()
    }

    private fun avatarFile(uri: String) = File(activity.filesDir, uri.substringAfterLast('/'))

    override fun removeAvatar(uri: String) {
        avatarFile(uri).delete()
    }

    override fun locateAvatar(uri: String): String? = avatarFile(uri).takeIf { it.isFile }?.let { Uri.fromFile(it).toString() }

    override fun loadAvatar(uri: String): ImageBitmap? = BitmapFactory.decodeFile(avatarFile(uri).path)?.asImageBitmap()

    override fun openLink(url: String) {
        try {
            activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: ActivityNotFoundException) {
            // A phone without a browser or mail app has nothing to open it with.
        }
    }

    override fun openAppSettings() = activity.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", activity.packageName, null)))

    override fun copyText(text: String) = activity.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("CampusIQ", text))

    override fun finishInBackground(work: () -> Unit) {
        thread { work() }
    }

    override suspend fun canAuthenticate(): Boolean = BiometricManager.from(activity).canAuthenticate(BIOMETRIC_WEAK or DEVICE_CREDENTIAL) == BiometricManager.BIOMETRIC_SUCCESS

    override suspend fun authenticate(reason: String): Boolean = withContext(Dispatchers.Main) {
        suspendCancellableCoroutine { waiting ->
            val prompt = BiometricPrompt(
                activity, ContextCompat.getMainExecutor(activity),
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        if (waiting.isActive) waiting.resume(true)
                    }

                    override fun onAuthenticationError(code: Int, message: CharSequence) {
                        if (waiting.isActive) waiting.resume(false)
                    }
                },
            )
            prompt.authenticate(BiometricPrompt.PromptInfo.Builder().setTitle(reason).setAllowedAuthenticators(BIOMETRIC_WEAK or DEVICE_CREDENTIAL).build())
        }
    }

    override suspend fun allowNotifications(): Boolean {
        if (Build.VERSION.SDK_INT >= 33) askPermission.ask(Manifest.permission.POST_NOTIFICATIONS)
        return NotificationManagerCompat.from(activity).areNotificationsEnabled()
    }

    override suspend fun planReminders(reminders: List<ClassReminder>) = withContext(Dispatchers.IO) { this@AndroidDevice.reminders.replace(reminders) }

    override fun readKey(provider: AiProvider): String = keys.read(provider.keyName).orEmpty()

    override fun writeKey(provider: AiProvider, key: String) = if (key.isBlank()) keys.remove(provider.keyName) else keys.write(provider.keyName, key.trim())
}
