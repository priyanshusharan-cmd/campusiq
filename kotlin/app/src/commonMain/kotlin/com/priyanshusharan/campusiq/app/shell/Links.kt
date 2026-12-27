package com.priyanshusharan.campusiq.app.shell

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.priyanshusharan.campusiq.classes.NewClass
import com.priyanshusharan.campusiq.classes.Repeat

/** A `campusiq://` link the phone opened the app with, until its screen is shown. */
object Links {
    var waiting by mutableStateOf<String?>(null)
}

private val TABS = mapOf("" to Tab.HOME, "schedule" to Tab.TIMETABLE, "campus-ai" to Tab.ASK, "attendance" to Tab.ATTENDANCE, "gpa" to Tab.GRADES)

private val PLACES = mapOf(
    "about" to Place.About, "academics/attendance-goals" to Place.AttendanceGoals, "academics/classes" to Place.Classes, "academics/subjects" to Place.Subjects, "analytics" to Place.Analytics, "chats" to Place.Chats,
    "college-timings" to Place.CollegeTimings, "create" to Place.Create, "create-class" to Place.ClassForm(), "create-extra-class" to Place.ClassForm(NewClass(Repeat.ONCE)), "create-lab" to Place.ClassForm(NewClass(isLab = true), labsOnly = true),
    "create-subject" to Place.SubjectForm(), "grading-setup" to Place.GradingSetup, "import-subjects" to Place.ImportSubjects(), "privacy-policy" to Place.Privacy, "profile" to Place.Profile, "profile/edit" to Place.EditProfile,
    "settings" to Place.Settings, "settings/assistant" to Place.AssistantSettings, "timetable-photo" to Place.ReadPhoto(),
)

/** Opens the screen a link names, under the addresses the app always had. An unknown one opens Home. */
fun Navigator.openLink(link: String) {
    val path = link.substringAfter("://").substringBefore('?').substringBefore('#').trim('/')
    val place = PLACES[path] ?: path.removePrefix("attendance/").takeIf { it != path && it.isNotEmpty() }?.let { Place.SubjectPage(it) }
    openTab(TABS[path] ?: Tab.HOME)
    if (place != null) open(place)
}
