package com.priyanshusharan.campusiq.app.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.sky.WeatherIcon
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.Space
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.attendance.OverallAttendance
import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.attendance.Weather
import com.priyanshusharan.campusiq.attendance.answerSkip
import com.priyanshusharan.campusiq.attendance.attendancePercentage
import com.priyanshusharan.campusiq.attendance.describeOutlookBriefly
import com.priyanshusharan.campusiq.attendance.isBelowTarget
import com.priyanshusharan.campusiq.attendance.summarizeOverall
import com.priyanshusharan.campusiq.attendance.weather
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.subjectAttendance
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.SubjectClass
import com.priyanshusharan.campusiq.model.label
import com.priyanshusharan.campusiq.schedule.DayStatus
import com.priyanshusharan.campusiq.schedule.formatShortTime
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.text.capitalise
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.today.UpcomingDay
import com.priyanshusharan.campusiq.today.describeDay
import kotlinx.datetime.LocalDateTime

/** Can I skip the next class, and the rest of the day. After the last class: how it went, and the next day. */
@Composable
internal fun DayPlan(
    data: AppData,
    now: LocalDateTime,
    classes: List<SubjectClass>,
    status: DayStatus<SubjectClass>,
    upcoming: UpcomingDay?,
    markOf: (SubjectClass) -> AttendanceStatus?,
    onMark: (SubjectClass, AttendanceStatus?) -> Unit,
    onOpen: (SubjectClass) -> Unit,
    onOpenSubject: (SubjectClass) -> Unit,
    onAddClasses: () -> Unit,
) {
    val attendance = remember(data, now) { data.subjectAttendance(now) }
    fun attendanceOf(item: SubjectClass) = attendance.find { it.subjectId == item.subject.id }
    fun hasStarted(item: SubjectClass) = timeToMinutes(item.startTime) <= now.minuteOfDay

    @Composable
    fun TodayList(items: List<SubjectClass>) = ClassList(items) { item ->
        ClassRow(item, attendanceOf(item), markOf(item), hasStarted(item), hint = "Mark attendance, edit or delete") { onOpen(item) }
    }

    val focus = status.current ?: status.next
    // What is still to come matters more than what is over.
    val (over, ahead) = classes.filter { it.id != focus?.id }.partition(::hasStarted)

    Column(Modifier.padding(start = Space.gutter, end = Space.gutter, top = 22.dp, bottom = Space.sm), verticalArrangement = Arrangement.spacedBy(Space.md)) {
        if (focus != null) {
            attendanceOf(focus)?.let { NextClassAnswer(focus, it, isRunning = status.current != null, markOf(focus)) { next -> onMark(focus, next) } }
            TodayList(ahead + over)
            return@Column
        }
        if (over.isNotEmpty()) DaySummary(over.map(markOf), summarizeOverall(attendance, data.settings.attendanceTarget))
        if (upcoming != null) {
            DayTitle(describeDay(upcoming.date, now.date))
            ClassList(upcoming.classes) { item -> ClassRow(item, attendanceOf(item), status = null, hasStarted = false, hint = "Opens the subject") { onOpenSubject(item) } }
        }
        if (over.isNotEmpty()) {
            DayTitle("Today")
            TodayList(over)
        }
        if (upcoming == null && classes.isEmpty()) {
            EmptyState(AppIcon.CALENDAR, "Add Your Weekly Classes", "Then Home tells you what's next and whether you can skip it.", EmptyAction("Classes", onAddClasses))
        }
    }
}

@Composable
private fun DayTitle(title: String) = Text(title, Modifier.padding(top = Space.sm), variant = TextVariant.H3, heading = true)

private fun decisionText(status: AttendanceStatus) = when (status) {
    AttendanceStatus.PRESENT -> "You're Going"
    AttendanceStatus.ABSENT -> "You're Skipping This One"
    AttendanceStatus.CANCELLED -> "This Class Is Cancelled"
    AttendanceStatus.HOLIDAY -> "This Class Is Off for a Holiday"
}

/** Answers "can I skip it?" for the class that is next or running, and records the decision. */
@Composable
private fun NextClassAnswer(
    item: SubjectClass,
    attendance: SubjectAttendance,
    isRunning: Boolean,
    status: AttendanceStatus?,
    onMark: (AttendanceStatus?) -> Unit,
) {
    var isChanging by remember { mutableStateOf(false) }
    val colors = LocalTheme.current.colors
    val answer = answerSkip(attendance, attendancePercentage(attendance.present, attendance.totalClasses + 1))
    Column(verticalArrangement = Arrangement.spacedBy(Space.lg)) {
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            WeatherIcon(attendance.weather, size = 48.dp)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(status?.let(::decisionText) ?: answer.title, variant = TextVariant.H2, heading = true)
                val detail = if (status == null) answer.detail else "${item.subject.name} is at ${formatPercent(attendance.percentage, attendance.target)}."
                Text(detail, color = colors.textSecondary)
            }
        }
        if (status != null) {
            Button("Change", { isChanging = true }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(if (isRunning) "I'm Here" else "I'm Going", { onMark(AttendanceStatus.PRESENT) }, Modifier.weight(1f))
                Button(if (isRunning) "I'm Not There" else "I'll Skip It", { onMark(AttendanceStatus.ABSENT) }, Modifier.weight(1f), ButtonStyle.SECONDARY)
            }
        }
    }
    StatusSheet(isChanging, { isChanging = false }, item.subject.name, "Today, ${formatTime(item.startTime)}", isPlan = !isRunning, status, onSelect = onMark)
}

@Composable
private fun ClassList(classes: List<SubjectClass>, row: @Composable (SubjectClass) -> Unit) {
    val divider = LocalTheme.current.colors.divider.toColor()
    Column {
        classes.forEachIndexed { index, item ->
            if (index > 0) Box(Modifier.fillMaxWidth().height(0.5.dp).background(divider))
            row(item)
        }
    }
}

/** "Room 203, Don't Miss It" from whatever is known about the class. */
private fun describeClass(item: SubjectClass, attendance: SubjectAttendance?, status: AttendanceStatus?, hasStarted: Boolean): String {
    val state = when {
        status != null -> status.label
        hasStarted -> "Not Marked"
        else -> attendance?.let(::describeOutlookBriefly).orEmpty()
    }
    return capitalise(listOf(item.entry.room.trim().ifEmpty { item.subject.faculty.trim() }, state).filter { it.isNotEmpty() }.joinToString(", "))
}

/** One class in a day: when, what, where, and how it went or whether it can be missed. */
@Composable
private fun ClassRow(item: SubjectClass, attendance: SubjectAttendance?, status: AttendanceStatus?, hasStarted: Boolean, hint: String, onClick: () -> Unit) {
    val colors = LocalTheme.current.colors
    val weather = if (status == null && !hasStarted) attendance?.weather else null
    val isUrgent = weather == Weather.RAIN
    val note = describeClass(item, attendance, status, hasStarted)
    val label = listOf(formatTime(item.startTime), item.subject.name, note).filter { it.isNotEmpty() }.joinToString(", ")
    Row(
        Modifier.pressableRow(label, hint, onClick = onClick).fillMaxWidth().heightIn(min = 62.dp).padding(vertical = Space.sm),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(formatShortTime(item.startTime), Modifier.width(54.dp), variant = TextVariant.BODY_SEMIBOLD, color = colors.textSecondary, tabular = true)
        Column(Modifier.weight(1f)) {
            Text(item.subject.name, variant = TextVariant.BODY_SEMIBOLD)
            if (note.isNotEmpty()) Text(note, variant = if (isUrgent) TextVariant.SMALL_SEMIBOLD else TextVariant.SMALL, color = if (isUrgent) colors.danger else colors.textSecondary)
        }
        if (status != null) status.look(colors).let { Icon(it.icon, it.color, size = 24.dp) }
        if (weather != null) WeatherIcon(weather, size = 34.dp)
    }
}

/** How the day went, once the last class is over. */
@Composable
private fun DaySummary(statuses: List<AttendanceStatus?>, overall: OverallAttendance) {
    val unmarked = statuses.count { it == null }
    val held = statuses.filter { it != AttendanceStatus.CANCELLED && it != AttendanceStatus.HOLIDAY }
    val attended = held.count { it == AttendanceStatus.PRESENT }
    val title = when {
        unmarked == 1 -> "1 Class to Mark"
        unmarked > 1 -> "$unmarked Classes to Mark"
        held.isEmpty() -> "No Classes Were Held Today"
        attended == held.size -> "You Went to Every Class"
        else -> "You Went to $attended of ${held.size} Classes"
    }
    val detail = when {
        unmarked > 0 -> "Not Marked classes are counted as Attended."
        overall.totalClasses == 0 -> "Your attendance appears here once classes are counted."
        else -> "You are at ${formatPercent(overall.percentage, overall.target)} overall, ${if (overall.isBelowTarget) "below" else "above"} your ${plainNumber(overall.target)}% target."
    }
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(title, variant = TextVariant.H2, heading = true)
        Text(detail, color = LocalTheme.current.colors.textSecondary)
    }
}
