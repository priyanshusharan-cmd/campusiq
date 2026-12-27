package com.priyanshusharan.campusiq.app.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.coerceAtLeast
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.sky.SkyScene
import com.priyanshusharan.campusiq.app.sky.toSky
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.app.timetable.ClassSheet
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.attendance.Answer
import com.priyanshusharan.campusiq.attendance.findClassRecord
import com.priyanshusharan.campusiq.data.classesOn
import com.priyanshusharan.campusiq.data.clearClassMark
import com.priyanshusharan.campusiq.data.markAttendance
import com.priyanshusharan.campusiq.data.overallAttendance
import com.priyanshusharan.campusiq.data.upcomingDay
import com.priyanshusharan.campusiq.grading.formatProjectedSgpa
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.SubjectClass
import com.priyanshusharan.campusiq.reports.semesterOutlook
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.dayStatus
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.timetable.ScheduledClass
import com.priyanshusharan.campusiq.timetable.schedule
import com.priyanshusharan.campusiq.today.SkyMode
import com.priyanshusharan.campusiq.today.headline
import com.priyanshusharan.campusiq.today.skyMode
import com.priyanshusharan.campusiq.today.sunPosition
import kotlinx.datetime.LocalDate

/** How far the sheet rises over the hills. */
private val OVERLAP = 22.dp

/** Room under the headline for the campus and the sun's path. */
private val SCENE_HEIGHT = 234.dp

/** Date bar plus a two-line headline. Shorter headlines keep the same sky, so the page does not jump. */
private val TYPICAL_CONTENT = 206.dp

@Composable
fun HomeScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val data = app.data
    val now = app.now
    val (colors, isDark) = LocalTheme.current
    val density = LocalDensity.current
    val scroll = rememberScrollState()
    var headerHeight by remember { mutableStateOf(TYPICAL_CONTENT) }
    val opened = rememberSheetItem<ScheduledClass>()

    val today = now.date
    val classes = remember(data, today) { data.classesOn(today) }
    val upcoming = remember(data, today) { data.upcomingDay(today) }
    val status = dayStatus(classes, now.minuteOfDay)
    val mode = skyMode(now)
    val skyHeight = headerHeight.coerceAtLeast(TYPICAL_CONTENT) + SCENE_HEIGHT

    val hasSemester = data.profile?.bounds?.let { !it.start.isNullOrEmpty() && !it.end.isNullOrEmpty() } == true
    val hasSubjects = data.activeSubjects.isNotEmpty()

    fun markOf(item: SubjectClass) = findClassRecord(item.subject.id, today.toString(), item.id, data.timetable, data.attendance)?.status
    fun mark(item: SubjectClass, next: AttendanceStatus?) = app.change {
        if (next == null) it.clearClassMark(item.subject.id, today.toString(), item.id)
        else it.markAttendance(item.subject.id, today.toString(), next, item.id)
    }

    // The page's own background is behind the clock once the sheet has covered the sky.
    val top = topInset()
    val isSkyCovered by remember(skyHeight, top) { derivedStateOf { scroll.value > with(density) { (skyHeight - OVERLAP - top / 2).toPx() } } }
    StatusBar(isLight = isDark || !isSkyCovered)

    BoxWithConstraints(Modifier.fillMaxSize().background(colors.bg.toColor())) {
        val screenHeight = maxHeight
        // Stays in place, like the headline, while the sheet moves up over it.
        SkyScene(mode.toSky(), now.time, sunPosition(classes, now), dimmed = isDark && mode != SkyMode.NIGHT, Modifier.fillMaxWidth().height(skyHeight))
        Column(Modifier.fillMaxSize().verticalScroll(scroll)) {
            Box(Modifier.fillMaxWidth().height(skyHeight - OVERLAP).graphicsLayer { translationY = scroll.value.toFloat() }) {
                SkyHeader(
                    date = today,
                    mode = mode,
                    headline = if (hasSemester && hasSubjects) headline(status, classes.size, today, upcoming, data.events[today.toString()]) else welcome(data.profile?.name.orEmpty()),
                    modifier = Modifier.onSizeChanged { headerHeight = with(density) { it.height.toDp() } }.padding(top = top),
                )
            }
            Column(
                Modifier.fillMaxWidth().heightIn(min = screenHeight - skyHeight + OVERLAP)
                    .clip(RoundedCornerShape(topStart = Corner.sheet, topEnd = Corner.sheet)).background(colors.bg.toColor()).padding(bottom = Space.xxxl),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Column(Modifier.widthIn(max = CONTENT_WIDTH)) {
                    when {
                        !hasSemester -> EmptyState(AppIcon.CALENDAR, "Add Your Semester Dates", "CampusIQ counts your classes between the first and last day of the semester.", EmptyAction("Add Dates") { nav.open(Place.EditProfile) })
                        !hasSubjects -> EmptyState(AppIcon.BOOK, "Start with Your Subjects", "Then add their classes, and Home will tell you what's next and whether you can skip it.", EmptyAction("Subjects") { nav.open(Place.Subjects) })
                        else -> DayPlan(
                            data, now, classes, status, upcoming,
                            markOf = ::markOf,
                            onMark = ::mark,
                            onOpen = { item -> data.schedule(today, now).classes.find { it.item.id == item.id }?.let(opened::open) },
                            onOpenSubject = { nav.open(Place.SubjectPage(it.subject.id)) },
                            onAddClasses = { nav.open(Place.Classes) },
                        )
                    }
                    Totals()
                }
            }
        }
    }
    ClassSheet(opened)
}

private fun welcome(name: String): Answer {
    val first = name.trim().substringBefore(' ')
    return Answer(if (first.isEmpty()) "Hello" else "Hello, $first", "Let's set up your semester")
}

@Composable
private fun SkyHeader(date: LocalDate, mode: SkyMode, headline: Answer, modifier: Modifier) {
    val app = LocalApp.current
    val profile = app.data.profile
    BoxWithConstraints(modifier.padding(horizontal = Space.gutter)) {
        // On narrow screens the full date does not fit beside the buttons.
        val isNarrow = maxWidth.value / LocalDensity.current.fontScale < 330
        Column {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalAlignment = Alignment.CenterVertically) {
                val text = if (isNarrow) "${date.dayName.take(3)} ${date.day} ${date.monthName.take(3)}" else "${date.dayName} ${date.day} ${date.monthName}"
                Text(text, Modifier.weight(1f), variant = TextVariant.BODY_SEMIBOLD, color = WHITE, maxLines = 1)
                IconButton(AppIcon.ADD, "Add a Class, Subject or Marks", { app.nav.open(Place.Create) }, background = if (mode == SkyMode.NIGHT) NIGHT_SKY_BUTTON else SKY_BUTTON, color = WHITE)
                Box(Modifier.size(MIN_TOUCH).pressable("Menu and profile") { app.nav.isMenuOpen = true }) { Avatar(profile?.name, profile?.avatarUri, MIN_TOUCH, onSky = true) }
            }
            Text(headline.title, Modifier.padding(top = 14.dp), variant = TextVariant.HERO, color = WHITE, heading = true, maxLines = 3)
            Text(headline.detail, Modifier.padding(top = 4.dp), variant = TextVariant.BODY_MEDIUM, color = WHITE)
        }
    }
}

/** Attendance, CGPA and SGPA. Hidden while there are none: three dashes say nothing to someone who has just started. */
@Composable
private fun Totals() {
    val app = LocalApp.current
    val data = app.data
    val nav = app.nav
    val stats = remember(data, app.now) {
        val overall = data.overallAttendance(app.now)
        val outlook = data.semesterOutlook()
        listOf(
            Stat("Attendance", if (overall.totalClasses > 0) formatPercent(overall.percentage, overall.target) else NO_VALUE) { nav.openTab(Tab.ATTENDANCE) },
            Stat("CGPA", if (data.cgpa > 0) fixedDecimals(data.cgpa, 2) else NO_VALUE) { nav.openTab(Tab.GRADES, GradesTab.ALL) },
            Stat(if (outlook.isFinished) "SGPA" else "Expected SGPA", formatProjectedSgpa(outlook.projection.value, outlook.projection.basis)) { nav.openTab(Tab.GRADES, GradesTab.SEMESTER) },
        )
    }
    if (stats.any { it.value != NO_VALUE }) StatRow(stats, Modifier.padding(start = Space.cardGutter, end = Space.cardGutter, top = Space.lg))
}
