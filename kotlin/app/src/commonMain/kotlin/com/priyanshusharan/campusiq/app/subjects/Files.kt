package com.priyanshusharan.campusiq.app.subjects

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import com.priyanshusharan.campusiq.app.shell.AppModel
import com.priyanshusharan.campusiq.app.shell.LocalApp
import com.priyanshusharan.campusiq.app.shell.ToastAction
import com.priyanshusharan.campusiq.data.Backup
import com.priyanshusharan.campusiq.data.parseBackup
import com.priyanshusharan.campusiq.data.restore
import com.priyanshusharan.campusiq.data.restoreQuestion
import com.priyanshusharan.campusiq.data.toBackupText
import com.priyanshusharan.campusiq.data.undo
import com.priyanshusharan.campusiq.reports.fullReport
import com.priyanshusharan.campusiq.reports.renderReport
import com.priyanshusharan.campusiq.schedule.isOngoing
import com.priyanshusharan.campusiq.schedule.localNow
import com.priyanshusharan.campusiq.transfer.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.withContext

/** Sharing and importing files, with the outcome shown to the student. */
class Files(private val app: AppModel) {
    private val device get() = app.device

    /** Shares this semester's subjects, or the timetable with them, as a file others can import. */
    fun share(kind: TransferKind) = app.launch {
        val data = app.data
        val subjects = data.activeSubjects
        val name = kind.label.lowercase()
        if (subjects.isEmpty()) return@launch device.alert("Couldn't share your $name", "Add a subject first, then you can export it.")
        val ids = subjects.mapTo(mutableSetOf()) { it.id }
        val text = when (kind) {
            TransferKind.SUBJECTS -> subjectsFile(data.profile, subjects)
            TransferKind.TIMETABLE -> timetableFile(data.profile, subjects, data.timetable.filter { it.subjectId in ids && it.isOngoing })
        }
        runCatching { device.shareText(transferFileName(kind, data.profile), text, "Share $name") }
            .onFailure { device.alert("Couldn't share your $name", "Your $name could not be exported. Check that there is free storage, then try again.") }
    }

    /**
     * Lets the student pick a file, checks all of it, asks before replacing anything, then saves it in one step.
     * `expected` is the kind of file the screen is for. `onProblem` shows what is wrong, by default in a dialog.
     */
    fun import(expected: TransferKind?, semester: Int, onProblem: (suspend (String) -> Unit)? = null, onDone: () -> Unit = {}) = app.launch {
        suspend fun refuse(reason: String) = "$reason Nothing was changed.".let { onProblem?.invoke(it) ?: device.alert("Couldn't import that file", it) }
        val text = runCatching { device.pickTextFile() }.getOrElse { return@launch refuse("The file could not be opened. Try choosing it again.") } ?: return@launch
        val file = try {
            parseTransferFile(text)
        } catch (problem: FileProblem) {
            return@launch refuse("This file cannot be imported. ${problem.message}")
        }
        findMismatch(file, expected, semester)?.let { return@launch refuse(it) }
        val content = SemesterContent(semester, file.subjects, file.classes.takeIf { file.kind == TransferKind.TIMETABLE })
        if (!device.confirm(app.data.replacementQuestion(content))) return@launch
        app.change { it.replaceSemester(content) }
        app.showToast("${file.kind.label} imported")
        onDone()
    }

    /** Shares everything the student has saved, as one readable file. */
    fun exportBackup() = app.launch {
        runCatching { device.shareText("CampusIQ_Backup.json", app.data.toBackupText(), "Export CampusIQ data") }
            .onFailure { device.alert("Couldn't export your data", it.message ?: "Check that there is free storage, then try again.") }
    }

    fun restoreFromFile(onDone: () -> Unit = {}) = app.launch {
        val title = "Couldn't restore the backup"
        val text = runCatching { device.pickTextFile() }.getOrElse { return@launch device.alert(title, "The file couldn't be opened. Nothing was changed. Try choosing it again.") } ?: return@launch
        val backup = try {
            parseBackup(text)
        } catch (problem: FileProblem) {
            return@launch device.alert(title, "This file can't be restored. ${problem.message} Nothing was changed.")
        }
        restore(backup, onDone)
    }

    fun restoreCopy(backup: Backup, onDone: () -> Unit = {}) = app.launch { restore(backup, onDone) }

    private suspend fun restore(backup: Backup, onDone: () -> Unit) {
        val before = app.data
        if (!device.confirm(before.restoreQuestion(backup, app.today))) return
        app.change { it.restore(backup) }
        // The photo is a file of its own, which a backup from another device does not have.
        app.data.profile?.avatarUri?.let { saved -> device.locateAvatar(saved).let { found -> if (found != saved) app.change { it.copy(profile = it.profile?.copy(avatarUri = found)) } } }
        val after = app.data
        onDone()
        app.showToast("Backup restored", ToastAction("Undo") { app.change { it.undo(before, after) } })
    }

    fun shareReport() = app.launch {
        runCatching {
            val today = localNow().date
            val html = withContext(Dispatchers.IO) { renderReport(app.data.fullReport(localNow()), today) }
            device.sharePdf("CampusIQ_Report_$today.pdf", html, "CampusIQ Analytics Report")
        }.onFailure { device.alert("Couldn't make the report", it.message ?: "Try again.") }
    }
}

@Composable
fun rememberFiles(): Files = LocalApp.current.let { app -> remember(app) { Files(app) } }
