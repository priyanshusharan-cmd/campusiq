package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.data.*
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.Profile
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.runTest

private class MemoryFiles(val texts: MutableMap<String, String> = mutableMapOf()) : TextFiles {
    var failing: (String) -> Boolean = { false }
    val writes = mutableListOf<String>()

    override fun read(name: String) = texts[name]
    override fun write(name: String, text: String) {
        if (failing(name)) error("disk full")
        writes += name
        texts[name] = text
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class AppStorageTest {
    private val nothing = OldStorage { null }
    private val semester = AppData(
        profile = Profile(id = "p", name = "Asha", currentSemester = 3),
        subjects = listOf(maths),
        timetable = listOf(weekly("w", 0)),
        attendance = listOf(mark(MONDAY, AttendanceStatus.ABSENT, "w")),
    )
    private val oldTexts = semester.toStores().mapKeys { it.key.key }

    @Test
    fun theFirstStartBringsEverythingOverAndLaterStartsDoNotLookBack() {
        val files = MemoryFiles()
        val first = AppStorage(files, oldTexts::get).load()
        assertEquals(semester, first.data)
        assertTrue(first.isImported)
        val second = AppStorage(files) { error("must not read the old app again") }.load()
        assertEquals(semester, second.data)
        assertFalse(second.isImported)
    }

    @Test
    fun aNewStudentStartsEmpty() {
        val loaded = AppStorage(MemoryFiles(), nothing).load()
        assertEquals(AppData(), loaded.data)
        assertFalse(loaded.isImported)
    }

    @Test
    fun oldDataThatCannotBeOpenedStopsTheAppInsteadOfStartingEmpty() {
        val files = MemoryFiles()
        assertFailsWith<IllegalStateException> { AppStorage(files) { error("database is locked") }.load() }
        assertTrue(files.texts.isEmpty())
        assertEquals(semester, AppStorage(files, oldTexts::get).load().data, "the next start tries again")
    }

    @Test
    fun anImportThatWasCutShortStartsAgain() {
        val files = MemoryFiles().apply { failing = { it == StoreName.ATTENDANCE.key } }
        assertFailsWith<IllegalStateException> { AppStorage(files, oldTexts::get).load() }
        files.failing = { false }
        assertEquals(semester, AppStorage(files, oldTexts::get).load().data)
    }

    @Test
    fun whatCannotBeReadIsKeptAsideOnce() {
        val damaged = """{"state":"""
        val files = MemoryFiles()
        val loaded = AppStorage(files) { if (it == StoreName.EXAMS.key) damaged else oldTexts[it] }.load()
        assertEquals(setOf(StoreName.EXAMS), loaded.problems)
        assertEquals(damaged, files.texts[rescueName(StoreName.EXAMS)])
        files.texts[StoreName.EXAMS.key] = "{ damaged again"
        AppStorage(files, nothing).load()
        assertEquals(damaged, files.texts[rescueName(StoreName.EXAMS)], "the first copy holds the most")
    }

    @Test
    fun onlyWhatChangedIsWritten() {
        val files = MemoryFiles()
        val storage = AppStorage(files, oldTexts::get)
        val data = storage.load().data
        files.writes.clear()
        storage.save(data)
        assertEquals(emptyList(), files.writes)
        storage.save(data.clearClassMark("maths", MONDAY, "w"))
        assertEquals(listOf(StoreName.ATTENDANCE.key), files.writes)
    }

    private fun TestScope.repository(files: MemoryFiles, old: OldStorage = OldStorage(oldTexts::get)) =
        AppRepository(AppStorage(files, old), this, StandardTestDispatcher(testScheduler))

    @Test
    fun changesShowAtOnceAndSurviveARestart() = runTest {
        val files = MemoryFiles()
        val app = repository(files).apply { load() }
        advanceUntilIdle()
        app.change { it.clearClassMark("maths", MONDAY, "w") }
        assertEquals(0, assertIs<AppState.Ready>(app.state.value).data.attendance.size)
        advanceUntilIdle()
        assertEquals(0, AppStorage(files, nothing).load().data.attendance.size)
    }

    @Test
    fun aFullDiskIsReportedAndTheNextChangeSavesBoth() = runTest {
        val files = MemoryFiles()
        val app = repository(files).apply { load() }
        advanceUntilIdle()
        files.failing = { true }
        app.change { it.clearClassMark("maths", MONDAY, "w") }
        advanceUntilIdle()
        assertTrue(assertIs<AppState.Ready>(app.state.value).isUnsaved)
        files.failing = { false }
        app.change { it.copy(profile = it.profile?.copy(name = "Asha R")) }
        advanceUntilIdle()
        assertFalse(assertIs<AppState.Ready>(app.state.value).isUnsaved)
        val saved = AppStorage(files, nothing).load().data
        assertEquals("Asha R" to 0, saved.profile?.name to saved.attendance.size)
    }

    @Test
    fun aFailedStartCanBeTriedAgain() = runTest {
        var isLocked = true
        val app = repository(MemoryFiles()) { if (isLocked) error("locked") else oldTexts[it] }
        app.load()
        advanceUntilIdle()
        assertIs<AppState.Failed>(app.state.value)
        isLocked = false
        app.load()
        advanceUntilIdle()
        assertEquals(semester, assertIs<AppState.Ready>(app.state.value).data)
    }
}
