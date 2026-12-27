package com.priyanshusharan.campusiq.app.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.coerceAtLeast
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.StatusBarIcons
import com.priyanshusharan.campusiq.app.sky.SkyScene
import com.priyanshusharan.campusiq.app.theme.Corner
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.Space
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.app.ui.AppIcon
import com.priyanshusharan.campusiq.app.ui.EmptyState
import com.priyanshusharan.campusiq.app.ui.NO_VALUE
import com.priyanshusharan.campusiq.app.ui.Sheet
import com.priyanshusharan.campusiq.app.ui.Stat
import com.priyanshusharan.campusiq.app.ui.StatRow
import com.priyanshusharan.campusiq.app.ui.StatusChoices
import com.priyanshusharan.campusiq.app.ui.Text
import com.priyanshusharan.campusiq.app.ui.TextVariant
import com.priyanshusharan.campusiq.attendance.Answer
import com.priyanshusharan.campusiq.attendance.findClassRecord
import com.priyanshusharan.campusiq.attendance.summarizeOverall
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.classesOn
import com.priyanshusharan.campusiq.data.clearClassMark
import com.priyanshusharan.campusiq.data.markAttendance
import com.priyanshusharan.campusiq.data.sampleData
import com.priyanshusharan.campusiq.data.subjectAttendance
import com.priyanshusharan.campusiq.data.upcomingDay
import com.priyanshusharan.campusiq.grading.finalSgpa
import com.priyanshusharan.campusiq.grading.formatProjectedSgpa
import com.priyanshusharan.campusiq.grading.projectSgpa
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.SubjectClass
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.dayStatus
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.today.SkyMode
import com.priyanshusharan.campusiq.today.describeDay
import com.priyanshusharan.campusiq.today.headline
import com.priyanshusharan.campusiq.today.skyMode
import com.priyanshusharan.campusiq.today.sunPosition
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

/** How far the sheet rises over the hills. */
private val OVERLAP = 22.dp

/** Room under the headline for the campus and the sun's path. */
private val SCENE_HEIGHT = 234.dp

/** Date bar plus a two-line headline. Shorter headlines keep the same sky, so the page does not jump. */
private val TYPICAL_CONTENT = 206.dp

@Composable
fun HomeScreen(data: AppData, now: LocalDateTime, onChange: ((AppData) -> AppData) -> Unit) {
    val (colors, isDark) = LocalTheme.current
    val density = LocalDensity.current
    val scroll = rememberScrollState()
    var headerHeight by remember { mutableStateOf(TYPICAL_CONTENT) }
    var opened by remember { mutableStateOf<SubjectClass?>(null) }
    var isSheetOpen by remember { mutableStateOf(false) }

    val today = now.date
    val classes = remember(data, today) { data.classesOn(today) }
    val upcoming = remember(data, today) { data.upcomingDay(today) }
    val status = dayStatus(classes, now.minuteOfDay)
    val mode = skyMode(now)
    val skyHeight = headerHeight.coerceAtLeast(TYPICAL_CONTENT) + SCENE_HEIGHT

    val isSetUp = data.profile?.semesterStartDate != null && data.activeSubjects.isNotEmpty()

    fun markOf(item: SubjectClass) = findClassRecord(item.subject.id, today.toString(), item.id, data.timetable, data.attendance)?.status
    fun mark(item: SubjectClass, next: AttendanceStatus?) = onChange {
        if (next == null) it.clearClassMark(item.subject.id, today.toString(), item.id)
        else it.markAttendance(item.subject.id, today.toString(), next, item.id)
    }

    // The page's own background is behind the clock once the sheet has covered the sky.
    val topInset = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
    val isSkyCovered by remember(skyHeight, topInset) { derivedStateOf { scroll.value > with(density) { (skyHeight - OVERLAP - topInset / 2).toPx() } } }
    StatusBarIcons(isLight = isDark || !isSkyCovered)

    BoxWithConstraints(Modifier.fillMaxSize().background(colors.bg.toColor())) {
        val screenHeight = maxHeight
        // Stays in place, like the headline, while the sheet moves up over it.
        SkyScene(mode, now.time, sunPosition(classes, now), dimmed = isDark && mode != SkyMode.NIGHT, Modifier.fillMaxWidth().height(skyHeight))
        Column(Modifier.fillMaxSize().verticalScroll(scroll)) {
            Box(Modifier.fillMaxWidth().height(skyHeight - OVERLAP).graphicsLayer { translationY = scroll.value.toFloat() }) {
                SkyHeader(
                    date = today,
                    headline = if (isSetUp) headline(status, classes.size, today, upcoming, data.events[today.toString()]) else welcome(data.profile?.name.orEmpty()),
                    modifier = Modifier
                        .onSizeChanged { headerHeight = with(density) { it.height.toDp() } }
                        .padding(top = (topInset + 4.dp).coerceAtLeast(44.dp)),
                )
            }
            Column(
                Modifier.fillMaxWidth().heightIn(min = screenHeight - skyHeight + OVERLAP)
                    .clip(RoundedCornerShape(topStart = Corner.sheet, topEnd = Corner.sheet))
                    .background(colors.bg.toColor())
                    .padding(bottom = Space.xxxl + WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()),
            ) {
                // Setting up a semester comes with phase 5. Until then sample data stands in for it.
                if (!isSetUp) EmptyState(AppIcon.CALENDAR, "Nothing Here Yet", "This version can't add a semester yet. Look around with a sample one.", "Use Sample Data", { onChange { sampleData(today) } })
                else DayPlan(
                    data, now, classes, status, upcoming,
                    markOf = ::markOf,
                    onMark = ::mark,
                    onOpen = { opened = it; isSheetOpen = true },
                )
                Totals(data, now)
            }
        }
        opened?.let { item ->
            Sheet(isSheetOpen, onClose = { isSheetOpen = false }, title = item.subject.name, message = "${describeDay(today, today)}, ${formatTime(item.startTime)}") {
                StatusChoices(markOf(item), isPlan = timeToMinutes(item.startTime) > now.minuteOfDay) {
                    mark(item, it)
                    isSheetOpen = false
                }
            }
        }
    }
}

private fun welcome(name: String): Answer {
    val first = name.trim().substringBefore(' ')
    return Answer(if (first.isEmpty()) "Hello" else "Hello, $first", "Let's set up your semester")
}

@Composable
private fun SkyHeader(date: LocalDate, headline: Answer, modifier: Modifier) {
    Column(modifier.padding(horizontal = Space.gutter)) {
        Box(Modifier.heightIn(min = 44.dp), contentAlignment = Alignment.CenterStart) {
            Text("${date.dayName} ${date.day} ${date.monthName}", variant = TextVariant.BODY_SEMIBOLD, color = WHITE, maxLines = 1)
        }
        Text(headline.title, Modifier.padding(top = 14.dp), variant = TextVariant.HERO, color = WHITE, heading = true, maxLines = 3)
        Text(headline.detail, Modifier.padding(top = 4.dp), variant = TextVariant.BODY_MEDIUM, color = WHITE)
    }
}

/** Attendance, CGPA and SGPA. Hidden while there are none: three dashes say nothing to someone who has just started. */
@Composable
private fun Totals(data: AppData, now: LocalDateTime) {
    val stats = remember(data, now) {
        val overall = summarizeOverall(data.subjectAttendance(now), data.settings.attendanceTarget)
        val semester = data.semesters.find { it.number == data.currentSemester }
        val final = finalSgpa(semester, data.activeSubjects)
        val projection = projectSgpa(data.activeSubjects, data.gradeScheme, data.settings, final)
        listOf(
            Stat("Attendance", if (overall.totalClasses > 0) formatPercent(overall.percentage, overall.target) else NO_VALUE),
            Stat("CGPA", if (data.cgpa > 0) fixedDecimals(data.cgpa, 2) else NO_VALUE),
            Stat(if (final != null) "SGPA" else "Expected SGPA", formatProjectedSgpa(projection.value, projection.basis)),
        )
    }
    if (stats.any { it.value != NO_VALUE }) StatRow(stats, Modifier.padding(start = Space.cardGutter, end = Space.cardGutter, top = Space.lg))
}
