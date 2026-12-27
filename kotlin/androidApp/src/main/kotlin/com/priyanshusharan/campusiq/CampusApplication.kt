package com.priyanshusharan.campusiq

import android.app.Application
import com.priyanshusharan.campusiq.data.AndroidBackupFolder
import com.priyanshusharan.campusiq.data.AndroidFiles
import com.priyanshusharan.campusiq.data.AndroidOldStorage
import com.priyanshusharan.campusiq.data.AppRepository
import com.priyanshusharan.campusiq.data.AppStorage
import com.priyanshusharan.campusiq.data.AutomaticBackups
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

class CampusApplication : Application() {
    /** Lives as long as the app, so a change is still saved after a screen closes. */
    val repository by lazy { AppRepository(AppStorage(AndroidFiles(this), AndroidOldStorage(this)), CoroutineScope(SupervisorJob()), Dispatchers.IO) }
    val backups by lazy { AutomaticBackups(AndroidBackupFolder(this)) }
}
