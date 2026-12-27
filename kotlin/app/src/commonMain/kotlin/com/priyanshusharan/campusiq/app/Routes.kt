package com.priyanshusharan.campusiq.app

import androidx.compose.runtime.Composable
import com.priyanshusharan.campusiq.app.attendance.AttendanceGoalsScreen
import com.priyanshusharan.campusiq.app.attendance.AttendanceScreen
import com.priyanshusharan.campusiq.app.attendance.SubjectScreen
import com.priyanshusharan.campusiq.app.home.HomeScreen
import com.priyanshusharan.campusiq.app.more.CreateScreen
import com.priyanshusharan.campusiq.app.shell.LocalApp
import com.priyanshusharan.campusiq.app.shell.Place
import com.priyanshusharan.campusiq.app.shell.Tab
import com.priyanshusharan.campusiq.app.timetable.TimetableScreen
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.data.sampleData

@Composable
internal fun WelcomeRoute() {
    val app = LocalApp.current
    Screen("Welcome", isTab = true) { EmptyState(AppIcon.CALENDAR, "Nothing Here Yet", action = EmptyAction("Use Sample Data") { app.change { sampleData(app.today).let { it.copy(settings = it.settings.copy(onboardingCompleted = true)) } } }) }
}

@Composable
internal fun TabScreen(tab: Tab) = when (tab) {
    Tab.HOME -> HomeScreen()
    Tab.TIMETABLE -> TimetableScreen()
    Tab.ATTENDANCE -> AttendanceScreen()
    else -> Screen(tab.label, isTab = true) {}
}

@Composable
internal fun PlaceScreen(place: Place) = when (place) {
    Place.Create -> CreateScreen()
    Place.AttendanceGoals -> AttendanceGoalsScreen()
    is Place.SubjectPage -> SubjectScreen(place.id)
    else -> Screen(place.toString()) {}
}
