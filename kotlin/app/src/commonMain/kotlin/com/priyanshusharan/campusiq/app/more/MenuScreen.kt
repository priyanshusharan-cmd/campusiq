package com.priyanshusharan.campusiq.app.more

import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.text.plainNumber

const val APP_VERSION = "3.0.0"

/** Every place without a tab. */
@Composable
fun MenuScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val profile = app.data.profile
    fun open(place: Place): () -> Unit = {
        nav.isMenuOpen = false
        nav.open(place)
    }
    val bottom = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = topInset(), bottom = bottom + Space.xxl)) {
        Row(Modifier.padding(start = Space.gutter, end = Space.cardGutter, bottom = Space.lg), verticalAlignment = Alignment.CenterVertically) {
            Text("Menu", Modifier.weight(1f), variant = TextVariant.H1, heading = true)
            IconButton(AppIcon.CLOSE, "Close Menu", { nav.isMenuOpen = false }, background = LocalTheme.current.colors.surfaceMuted)
        }
        Column(Modifier.padding(horizontal = Space.cardGutter), Arrangement.spacedBy(Space.lg)) {
            val details = if (profile == null) "Add your name and college" else listOf(profile.enrollmentNumber, "Semester ${app.data.currentSemester}").filter { it.isNotEmpty() }.joinToString(", ")
            RowGroup({ ListRow(profile?.name.orEmpty().ifEmpty { "Your Profile" }, details, leading = { Avatar(profile?.name, profile?.avatarUri, 48.dp) }, onClick = open(Place.Profile)) })
            RowGroup(
                { ListRow("Subjects", icon = AppIcon.BOOK, onClick = open(Place.Subjects)) },
                { ListRow("Classes", icon = AppIcon.ALBUMS, onClick = open(Place.Classes)) },
                { ListRow("Analytics", icon = AppIcon.TRENDING_UP, onClick = open(Place.Analytics)) },
            )
            RowGroup(
                { ListRow("Attendance Target", value = "${plainNumber(app.data.settings.attendanceTarget)}%", icon = AppIcon.FLAG, onClick = open(Place.AttendanceGoals)) },
                { ListRow("College Timings", icon = AppIcon.TIME, onClick = open(Place.CollegeTimings)) },
                { ListRow("Grading Setup", icon = AppIcon.CALCULATOR, onClick = open(Place.GradingSetup)) },
            )
            RowGroup(
                { ListRow("Settings", icon = AppIcon.SETTINGS, onClick = open(Place.Settings)) },
                { ListRow("About", value = APP_VERSION, icon = AppIcon.INFORMATION_CIRCLE, onClick = open(Place.About)) },
            )
        }
    }
}

/** Everything a student can add, in one list. */
@Composable
fun CreateScreen() {
    val nav = LocalApp.current.nav
    // Takes this list's place, so saving returns to where the student came from.
    fun open(place: Place): () -> Unit = { nav.replace(place) }
    Screen("Add Something") {
        RowGroup(
            { ListRow("Subjects", icon = AppIcon.BOOK, onClick = open(Place.Subjects)) },
            { ListRow("Classes", icon = AppIcon.CALENDAR, onClick = open(Place.Classes)) },
            { ListRow("Marks", icon = AppIcon.SCHOOL, onClick = { nav.openTab(Tab.GRADES, GradesTab.ALL) }) },
            { ListRow("Timetable from a Photo", "You check every class before it is saved", icon = AppIcon.CAMERA, onClick = open(Place.ReadPhoto())) },
        )
    }
}
