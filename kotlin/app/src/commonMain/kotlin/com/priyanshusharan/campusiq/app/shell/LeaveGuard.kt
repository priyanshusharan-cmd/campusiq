package com.priyanshusharan.campusiq.app.shell

import androidx.compose.runtime.*
import com.priyanshusharan.campusiq.transfer.Question

private val LEAVE = Question("Leave Without Saving?", "Your changes on this screen will be lost.", "Leave", isDestructive = true)

/**
 * Asks before a screen with unsaved changes closes, whether by its back button, a swipe or the phone's own back.
 * With `asks` off it closes right away and offers to save afterwards, for screens to try things out on. Leave `save`
 * out while there is something to fix first. Returns how to close the screen without asking, for after saving.
 */
@Composable
fun leaveGuard(hasChanges: Boolean, save: (() -> Unit)? = null, asks: Boolean = true): () -> Unit {
    val app = LocalApp.current
    val entry = LocalEntry.current ?: return {}
    val saveNow by rememberUpdatedState(save)
    DisposableEffect(entry, hasChanges, asks) {
        app.nav.guard(entry.id, if (!hasChanges) null else if (asks) ({ app.launch { if (app.device.confirm(LEAVE)) app.nav.close(entry.id) } }) else ({
            val action = saveNow
            app.nav.close(entry.id)
            app.showToast("You left without saving", action?.let { ToastAction("Save", it) })
        }))
        onDispose { app.nav.guard(entry.id, null) }
    }
    return remember(entry) { { app.nav.close(entry.id) } }
}
