@file:OptIn(ExperimentalForeignApi::class, BetaInteropApi::class)

package com.priyanshusharan.campusiq.data

import kotlinx.cinterop.BetaInteropApi
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.ObjCObjectVar
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.alloc
import kotlinx.cinterop.memScoped
import kotlinx.cinterop.ptr
import kotlinx.cinterop.usePinned
import kotlinx.cinterop.value
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import platform.CoreCrypto.CC_MD5
import platform.CoreCrypto.CC_MD5_DIGEST_LENGTH
import platform.Foundation.NSApplicationSupportDirectory
import platform.Foundation.NSBundle
import platform.Foundation.NSDocumentDirectory
import platform.Foundation.NSError
import platform.Foundation.NSFileManager
import platform.Foundation.NSSearchPathForDirectoriesInDomains
import platform.Foundation.NSString
import platform.Foundation.NSUTF8StringEncoding
import platform.Foundation.NSUserDomainMask
import platform.Foundation.stringWithContentsOfFile
import platform.Foundation.writeToFile

private fun folderFor(directory: ULong) = NSSearchPathForDirectoriesInDomains(directory, NSUserDomainMask, true).first() as String
private val supportFolder: String get() = folderFor(NSApplicationSupportDirectory)

/** The only folder a student can see, under "On My iPhone" in Files. */
val documentsFolder: String get() = folderFor(NSDocumentDirectory)

private fun fileExists(path: String) = NSFileManager.defaultManager.fileExistsAtPath(path)

/** Runs a call that reports through an NSError, and throws what it reported. */
private fun <T> orThrow(what: String, call: (kotlinx.cinterop.CPointer<ObjCObjectVar<NSError?>>) -> T?): T = memScoped {
    val error = alloc<ObjCObjectVar<NSError?>>()
    call(error.ptr) ?: throw IllegalStateException("$what: ${error.value?.localizedDescription}")
}

private fun readText(path: String): String = orThrow("Can't read") { NSString.stringWithContentsOfFile(path, NSUTF8StringEncoding, it) }

private fun saveText(folder: String, name: String, text: String) {
    orThrow("Can't make the folder") { NSFileManager.defaultManager.createDirectoryAtPath(folder, true, null, it).takeIf { made -> made } }
    @Suppress("CAST_NEVER_SUCCEEDS")
    orThrow("Can't save") { (text as NSString).writeToFile("$folder/$name", true, NSUTF8StringEncoding, it).takeIf { written -> written } }
}

/** Files in a folder of their own, which only this app can open. */
class IosFiles(private val folder: String = "$supportFolder/CampusIQ") : TextFiles {
    override fun read(name: String): String? = "$folder/$name".let { if (fileExists(it)) readText(it) else null }

    override fun write(name: String, text: String) = saveText(folder, name, text)
}

/** The daily copies, where the student finds them in the Files app. */
class IosBackupFolder(private val folder: String = "$documentsFolder/Backups") : BackupFolder {
    override fun list(): List<String> = NSFileManager.defaultManager.contentsOfDirectoryAtPath(folder, null).orEmpty().map { it.toString() }

    override fun read(name: String): String = readText("$folder/$name")

    override fun write(name: String, text: String) = saveText(folder, name, text)

    override fun remove(name: String) {
        NSFileManager.defaultManager.removeItemAtPath("$folder/$name", null)
    }
}

/** AsyncStorage of the TypeScript app: a list of names and short texts, and a file for each long text. */
class IosOldStorage(
    private val folder: String = "$supportFolder/${NSBundle.mainBundle.bundleIdentifier}/RCTAsyncLocalStorage_V1",
) : OldStorage {
    private val manifest by lazy {
        val path = "$folder/manifest.json"
        if (fileExists(path)) Json.parseToJsonElement(readText(path)) as JsonObject else JsonObject(emptyMap())
    }

    override fun read(key: String): String? {
        val entry = manifest[key] ?: return null
        if (entry !is JsonNull) return entry.jsonPrimitive.content
        // The old app too treats a missing file as nothing saved.
        return "$folder/${md5(key)}".let { if (fileExists(it)) readText(it) else null }
    }
}

internal fun md5(text: String): String {
    val bytes = text.encodeToByteArray()
    val digest = UByteArray(CC_MD5_DIGEST_LENGTH)
    bytes.usePinned { input -> digest.usePinned { output -> CC_MD5(input.addressOf(0), bytes.size.toUInt(), output.addressOf(0)) } }
    return digest.joinToString("") { it.toString(16).padStart(2, '0') }
}
