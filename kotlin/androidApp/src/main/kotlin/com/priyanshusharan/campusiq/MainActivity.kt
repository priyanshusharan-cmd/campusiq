package com.priyanshusharan.campusiq

import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.fragment.app.FragmentActivity
import com.priyanshusharan.campusiq.app.AndroidDevice
import com.priyanshusharan.campusiq.app.AppParts
import com.priyanshusharan.campusiq.app.CampusApp

/** A FragmentActivity because Android's fingerprint dialog needs one. */
class MainActivity : FragmentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = application as CampusApplication
        val parts = AppParts(app.repository, app.backups, AndroidDevice(this))
        setContent { CampusApp(parts) }
    }
}
