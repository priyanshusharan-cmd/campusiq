package com.priyanshusharan.campusiq

import android.content.Intent
import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.fragment.app.FragmentActivity
import com.priyanshusharan.campusiq.app.AndroidDevice
import com.priyanshusharan.campusiq.app.AppParts
import com.priyanshusharan.campusiq.app.CampusApp
import com.priyanshusharan.campusiq.app.shell.Links

/** A FragmentActivity because Android's fingerprint dialog needs one. */
class MainActivity : FragmentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = application as CampusApplication
        val parts = AppParts(app.repository, app.backups, AndroidDevice(this))
        // After a restart by the system the link was already followed.
        if (savedInstanceState == null) follow(intent)
        setContent { CampusApp(parts) }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        follow(intent)
    }

    private fun follow(intent: Intent) {
        if (intent.scheme == "campusiq") Links.waiting = intent.dataString
    }
}
