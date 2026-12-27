package com.priyanshusharan.campusiq.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.util.AtomicFile
import java.io.File

/** Files in a folder of their own, which only this app can open. */
class AndroidFiles(context: Context) : TextFiles {
    private val folder = File(context.filesDir, "data")

    override fun read(name: String): String? {
        val file = AtomicFile(File(folder, name))
        // An interrupted write leaves the previous version, which AtomicFile brings back.
        return if (file.baseFile.exists() || File(folder, "$name.bak").exists()) file.readFully().decodeToString() else null
    }

    override fun write(name: String, text: String) {
        check(folder.isDirectory || folder.mkdirs()) { "The data folder can't be created." }
        val file = AtomicFile(File(folder, name))
        val stream = file.startWrite()
        try {
            stream.write(text.encodeToByteArray())
            file.finishWrite(stream)
        } catch (error: Throwable) {
            file.failWrite(stream)
            throw error
        }
    }
}

/** AsyncStorage of the TypeScript app: a database with one table of names and texts. */
class AndroidOldStorage(private val context: Context) : OldStorage {
    override fun read(key: String): String? {
        val file = context.getDatabasePath("RKStorage")
        if (!file.exists()) return null
        // Writable, because SQLite may first have to finish what the old app was writing when it stopped. No row is ever changed.
        SQLiteDatabase.openDatabase(file.path, null, SQLiteDatabase.OPEN_READWRITE).use { database ->
            // A window holds about 2 MB, and a row larger than that cannot be read whole. Long texts are read in parts.
            val length = database.rawQuery("SELECT length(value) FROM catalystLocalStorage WHERE key = ?", arrayOf(key)).use { if (it.moveToFirst()) it.getInt(0) else return null }
            return buildString(length) {
                for (start in 1..length step PART) {
                    database.rawQuery("SELECT substr(value, $start, $PART) FROM catalystLocalStorage WHERE key = ?", arrayOf(key)).use {
                        check(it.moveToFirst()) { "$key can't be read." }
                        append(it.getString(0))
                    }
                }
            }
        }
    }

    private companion object {
        const val PART = 250_000
    }
}

/** The folder the TypeScript app kept its daily copies in, so that those can still be restored. */
class AndroidBackupFolder(context: Context) : BackupFolder {
    private val folder = File(context.filesDir, "Backups")

    override fun list(): List<String> = folder.list().orEmpty().toList()

    override fun read(name: String): String = File(folder, name).readText()

    override fun write(name: String, text: String) {
        folder.mkdirs()
        File(folder, name).writeText(text)
    }

    override fun remove(name: String) {
        File(folder, name).delete()
    }
}
