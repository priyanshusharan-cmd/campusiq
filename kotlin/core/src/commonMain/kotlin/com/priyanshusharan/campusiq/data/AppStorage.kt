package com.priyanshusharan.campusiq.data

/** Texts by name, on this device. Every function may throw when the device cannot read or write. */
interface TextFiles {
    fun read(name: String): String?

    /** Replaces the whole file or nothing of it. */
    fun write(name: String, text: String)
}

/** Where the TypeScript app kept its stores. Only ever read. Gives null when that app was never here, and throws when it cannot be read. */
fun interface OldStorage {
    fun read(key: String): String?
}

/** Where a store that cannot be read is kept, so that nothing the student saved is thrown away. */
fun rescueName(store: StoreName) = "${store.key}.unreadable"

/** Written last, so an import that was interrupted starts again. */
private const val READY = "ready"

class LoadedData(
    val data: AppData,
    /** Stores with something in them that could not be read. A copy of each was kept. */
    val problems: Set<StoreName>,
    /** Whether this start brought the data over from the TypeScript app. */
    val isImported: Boolean,
)

/** Loads and saves everything. Never starts empty because of an error: that throws, and the app says so instead. */
class AppStorage(private val files: TextFiles, private val old: OldStorage) {
    private var saved: Map<StoreName, String> = emptyMap()

    fun load(): LoadedData = if (files.read(READY) != null) loadOwn() else import()

    private fun loadOwn(): LoadedData {
        val result = readStores(files::read)
        keepUnreadable(result.problems)
        // What was read, so that only real changes are written. Upgrades count as a change.
        saved = StoreName.entries.mapNotNull { name -> files.read(name.key)?.let { name to it } }.toMap()
        return LoadedData(result.data, result.problems.keys, isImported = false)
    }

    private fun import(): LoadedData {
        val texts = StoreName.entries.associateWith { old.read(it.key) }
        val result = readStores { key -> texts.entries.first { it.key.key == key }.value }
        keepUnreadable(result.problems)
        save(result.data)
        check(readStores(files::read).data == result.data) { "The copied data differs from what was read." }
        files.write(READY, "1")
        return LoadedData(result.data, result.problems.keys, isImported = texts.values.any { it != null })
    }

    /** The first copy wins. A later one may already miss what could not be read. */
    private fun keepUnreadable(problems: Map<StoreName, String>) = problems.forEach { (store, text) ->
        if (files.read(rescueName(store)) == null) files.write(rescueName(store), text)
    }

    /** Writes the stores that changed. */
    fun save(data: AppData) {
        for ((store, text) in data.toStores()) {
            if (saved[store] == text) continue
            files.write(store.key, text)
            saved = saved + (store to text)
        }
    }
}
