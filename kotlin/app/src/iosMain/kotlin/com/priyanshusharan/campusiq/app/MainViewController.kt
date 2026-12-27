package com.priyanshusharan.campusiq.app

import androidx.compose.ui.window.ComposeUIViewController
import com.priyanshusharan.campusiq.app.shell.Links
import com.priyanshusharan.campusiq.data.AppRepository
import com.priyanshusharan.campusiq.data.AppStorage
import com.priyanshusharan.campusiq.data.AutomaticBackups
import com.priyanshusharan.campusiq.data.IosBackupFolder
import com.priyanshusharan.campusiq.data.IosFiles
import com.priyanshusharan.campusiq.data.IosOldStorage
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.SupervisorJob
import platform.UIKit.UIViewController

/** Lives as long as the app, so a change is still saved after a screen closes. */
private val parts by lazy {
    AppParts(AppRepository(AppStorage(IosFiles(), IosOldStorage()), CoroutineScope(SupervisorJob()), Dispatchers.IO), AutomaticBackups(IosBackupFolder()), IosDevice())
}

/** What the Xcode project in iosApp shows. `onStatusBar` is told whether the clock at the top has to be light. */
@Suppress("FunctionName", "unused")
fun MainViewController(onStatusBar: (Boolean) -> Unit): UIViewController {
    onStatusBarChange = onStatusBar
    return ComposeUIViewController { CampusApp(parts) }
}

/** Called for a `campusiq://` link. */
@Suppress("unused")
fun openLink(url: String) {
    Links.waiting = url
}
