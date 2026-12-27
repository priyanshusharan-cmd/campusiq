package com.priyanshusharan.campusiq.app

import com.priyanshusharan.campusiq.ai.chat.PhotoTask
import com.priyanshusharan.campusiq.app.assistant.*
import androidx.compose.runtime.Composable
import com.priyanshusharan.campusiq.app.analytics.AnalyticsScreen
import com.priyanshusharan.campusiq.app.attendance.AttendanceGoalsScreen
import com.priyanshusharan.campusiq.app.attendance.AttendanceScreen
import com.priyanshusharan.campusiq.app.attendance.SubjectScreen
import com.priyanshusharan.campusiq.app.classes.ClassFormScreen
import com.priyanshusharan.campusiq.app.classes.ClassListScreen
import com.priyanshusharan.campusiq.app.grades.GradesScreen
import com.priyanshusharan.campusiq.app.grades.ScorecardScreen
import com.priyanshusharan.campusiq.app.grades.SubjectMarksScreen
import com.priyanshusharan.campusiq.app.grading.GradingSetupScreen
import com.priyanshusharan.campusiq.app.home.HomeScreen
import com.priyanshusharan.campusiq.app.info.AboutScreen
import com.priyanshusharan.campusiq.app.info.PrivacyScreen
import com.priyanshusharan.campusiq.app.more.CreateScreen
import com.priyanshusharan.campusiq.app.profile.EditProfileScreen
import com.priyanshusharan.campusiq.app.profile.ProfileScreen
import com.priyanshusharan.campusiq.app.settings.CollegeTimingsScreen
import com.priyanshusharan.campusiq.app.settings.SettingsScreen
import com.priyanshusharan.campusiq.app.shell.Place
import com.priyanshusharan.campusiq.app.shell.Tab
import com.priyanshusharan.campusiq.app.subjects.ImportSubjectsScreen
import com.priyanshusharan.campusiq.app.subjects.SubjectFormScreen
import com.priyanshusharan.campusiq.app.subjects.SubjectsScreen
import com.priyanshusharan.campusiq.app.timetable.TimetableScreen
import com.priyanshusharan.campusiq.app.ui.Screen

@Composable
internal fun TabScreen(tab: Tab) = when (tab) {
    Tab.HOME -> HomeScreen()
    Tab.TIMETABLE -> TimetableScreen()
    Tab.ASK -> AskScreen()
    Tab.ATTENDANCE -> AttendanceScreen()
    Tab.GRADES -> GradesScreen()
}

@Composable
internal fun PlaceScreen(place: Place) = when (place) {
    Place.Create -> CreateScreen()
    is Place.ClassForm -> ClassFormScreen(place)
    is Place.SubjectForm -> SubjectFormScreen(place)
    is Place.ImportSubjects -> ImportSubjectsScreen(place)
    Place.Subjects -> SubjectsScreen()
    Place.Classes -> ClassListScreen()
    Place.AttendanceGoals -> AttendanceGoalsScreen()
    Place.Analytics -> AnalyticsScreen()
    is Place.SubjectPage -> SubjectScreen(place.id)
    is Place.SubjectMarks -> SubjectMarksScreen(place.id)
    is Place.Scorecard -> ScorecardScreen(place.semester)
    Place.Profile -> ProfileScreen()
    Place.EditProfile -> EditProfileScreen()
    Place.CollegeTimings -> CollegeTimingsScreen()
    Place.GradingSetup -> GradingSetupScreen()
    Place.Settings -> SettingsScreen()
    Place.About -> AboutScreen()
    Place.Privacy -> PrivacyScreen()
    Place.AssistantSettings -> AssistantSettingsScreen()
    Place.Chats -> ChatsScreen()
    is Place.ReadPhoto -> ReadPhotoScreen(if (place.isMarksheet) PhotoTask.MARKSHEET else PhotoTask.TIMETABLE)
    is Place.Review -> ReviewScreen(place)
}
