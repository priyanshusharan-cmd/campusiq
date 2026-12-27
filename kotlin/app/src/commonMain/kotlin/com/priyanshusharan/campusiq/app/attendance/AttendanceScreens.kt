package com.priyanshusharan.campusiq.app.attendance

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
import com.priyanshusharan.campusiq.app.form.*
import com.priyanshusharan.campusiq.app.sky.*
import com.priyanshusharan.campusiq.app.timetable.deleteClass
import com.priyanshusharan.campusiq.attendance.*
import com.priyanshusharan.campusiq.classes.*
import com.priyanshusharan.campusiq.data.*
import com.priyanshusharan.campusiq.model.*
import com.priyanshusharan.campusiq.schedule.*
import com.priyanshusharan.campusiq.subjects.describeSubject
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.theme.lightColors
import com.priyanshusharan.campusiq.timetable.isInSemester
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import kotlin.math.floor
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil

/** One subject's attendance: weather, what it means, and how it compares with the target. Without `onClick` it leads nowhere. */
@Composable
fun OutlookRow(attendance: SubjectAttendance, name: String = attendance.subjectName, onClick: (() -> Unit)? = null) {
    val colors = LocalTheme.current.colors
    val outlook = describeOutlook(attendance)
    val hasClasses = attendance.totalClasses > 0
    val shown = formatPercent(attendance.percentage, attendance.target)
    val isRain = attendance.weather == Weather.RAIN
    val spoken = listOfNotNull(name, if (hasClasses) shown else null, outlook, "Target ${plainNumber(attendance.target)}%").joinToString(", ")
    Row(
        Modifier.fillMaxWidth().then(if (onClick != null) Modifier.pressableRow(spoken, pressed = colors.surfacePressed, onClick = onClick) else Modifier.readAs(spoken)).padding(14.dp, 13.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
    ) {
        WeatherIcon(attendance.weather, size = 42.dp)
        Column(Modifier.weight(1f), Arrangement.spacedBy(Space.sm)) {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                Column(Modifier.weight(1f)) {
                    Text(name, variant = TextVariant.BODY_SEMIBOLD)
                    Text(outlook, variant = if (isRain) TextVariant.SMALL_SEMIBOLD else TextVariant.SMALL, color = if (isRain) colors.danger else colors.textSecondary)
                }
                if (hasClasses) Text(shown, variant = TextVariant.STAT, tabular = true)
            }
            Meter(if (hasClasses) attendance.percentage else 0.0, "$name attendance", target = attendance.target)
        }
    }
}

@Composable
fun AttendanceScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val data = app.data
    val attendance = remember(data, app.now) { sortByUrgency(data.subjectAttendance(app.now)) }
    val overall = summarizeOverall(attendance, data.settings.attendanceTarget)
    val hasTimetable = data.timetable.any { entry -> attendance.any { it.subjectId == entry.subjectId } }
    // Without these there is nothing to count, so the missing step is all the screen shows.
    if (attendance.isEmpty() || (overall.totalClasses == 0 && !hasTimetable)) {
        Screen("Attendance", isTab = true) {
            if (attendance.isEmpty()) EmptyState(AppIcon.BOOK, "Add Your Subjects First", "Then this screen shows how many classes you can miss in each one.", EmptyAction("Subjects") { nav.open(Place.Subjects) })
            else EmptyState(AppIcon.CALENDAR, "Add Your Weekly Classes", "Then this screen shows how many you can miss in each subject.", EmptyAction("Classes") { nav.open(Place.Classes) })
        }
        return
    }
    Screen("Attendance", isTab = true, gap = 14.dp) {
        val answer = describeOverall(overall)
        FigureSummary(if (overall.totalClasses > 0) formatPercent(overall.percentage, overall.target) else null, answer.title, answer.detail)
        Column(verticalArrangement = Arrangement.spacedBy(Space.md)) {
            Card(padding = 0.dp) { DividedList(attendance, Space.lg) { item -> OutlookRow(item) { nav.open(Place.SubjectPage(item.subjectId, SubjectTab.ATTENDANCE)) } } }
            TargetLegend(overall.target.takeIf { target -> attendance.all { it.target == target } })
        }
        if (overall.totalClasses > 0) {
            Column(verticalArrangement = Arrangement.spacedBy(Space.xxl)) {
                Section(footnote = if (overall.assumed == 0) null else "Not Marked classes are counted as Attended.") {
                    StatRow(listOf(Stat("Attended", "${overall.present}"), Stat("Missed", "${overall.absent}"), Stat("Not Marked", "${overall.assumed}")))
                }
                TrendSection(overall.target)
            }
        }
    }
}

/** Explains the tick on the bars, and leads to the place where the target is set. */
@Composable
private fun TargetLegend(target: Double?) {
    val colors = LocalTheme.current.colors
    val nav = LocalApp.current.nav
    val label = if (target == null) "Each Subject's Target" else "Your Target, ${plainNumber(target)}%"
    Row(Modifier.pressableRow("$label. Change") { nav.open(Place.AttendanceGoals) }.heightIn(min = MIN_TOUCH).padding(horizontal = 10.dp), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
        Box(Modifier.size(2.5.dp, 14.dp).clip(CircleShape).background(colors.textPrimary.toColor()))
        Text(label, variant = TextVariant.SMALL, color = colors.textSecondary)
        ButtonLabel("Change")
    }
}

/** Overall attendance month by month, against the target. */
@Composable
private fun TrendSection(target: Double) {
    val app = LocalApp.current
    val points = remember(app.data, app.now) { monthlyTrend(app.data.activeSubjects, target, app.data.attendanceSources(app.now)) }
    Section("Month by Month") {
        Card {
            if (points.size < 2) Text("The trend starts once you have classes in two different months.", color = LocalTheme.current.colors.textSecondary)
            else {
                // The axis starts a little below the lowest number, so small changes stay visible.
                val lowest = (points.map { it.value } + target).min()
                TrendChart(
                    points, min = (floor((lowest - 5) / 10) * 10).coerceAtLeast(0.0), max = 100.0, format = { formatPercent(it, target) },
                    summary = "Attendance by month: ${points.joinToString(", ") { "${it.label} ${formatPercent(it.value, target)}" }}. Target ${plainNumber(target)}%.",
                    target = target to "${plainNumber(target)}%",
                )
            }
        }
    }
}

private const val LOWEST_TARGET = 50.0

private fun describeResult(below: Int, total: Int): String = when {
    below == 0 -> if (total == 1) "Your subject meets its target." else "All your subjects meet their target."
    else -> "$below of $total ${if (total == 1) "subject is" else "subjects are"} below target."
}

/** The attendance a student aims for, overall and per subject. Changes apply right away. */
@Composable
fun AttendanceGoalsScreen() {
    val app = LocalApp.current
    val data = app.data
    val target = data.settings.attendanceTarget
    val attendance = remember(data, app.now) { data.subjectAttendance(app.now) }
    val counted = attendance.filter { it.totalClasses > 0 }
    val editing = rememberSheetItem<Subject>()
    Screen("Attendance Target", "Most colleges ask for 75% or 85%.") {
        Section(footnote = "Used for every subject without its own target.") {
            Card {
                // Colleges rarely ask for less, and the shorter range makes the slider easier to set.
                Slider("Overall Target", target, { next -> app.change { it.copy(settings = it.settings.copy(attendanceTarget = next)) } }, min = minOf(LOWEST_TARGET, target), max = 100.0) { "${plainNumber(it)}%" }
                if (counted.isNotEmpty()) Text(describeResult(counted.count { it.weather == Weather.RAIN }, counted.size), Modifier.padding(top = Space.md), color = LocalTheme.current.colors.textSecondary)
            }
        }
        if (data.activeSubjects.isEmpty()) EmptyState(AppIcon.BOOK, "No Subjects Yet", "Once you add subjects, each can have its own target.", EmptyAction("Subjects") { app.nav.open(Place.Subjects) })
        else Section("Each Subject") {
            Card(padding = 0.dp) {
                DividedList(data.activeSubjects, Space.lg) { subject ->
                    ListRow(subject.name, if (subject.attendanceTarget == null) null else "Own target", "${plainNumber(subject.attendanceTarget ?: target)}%", leading = { SubjectTile(subject) }) { editing.open(subject) }
                }
            }
        }
    }
    editing.item?.let { opened -> data.subjects.find { it.id == opened.id } }?.let { subject ->
        attendance.find { it.subjectId == subject.id }?.let { key(subject.id) { SubjectTargetSheet(subject, it, editing.isOpen, editing::close) } }
    }
}

/** Gives one subject its own target, or returns it to the overall one. */
@Composable
private fun SubjectTargetSheet(subject: Subject, attendance: SubjectAttendance, visible: Boolean, onClose: () -> Unit) {
    val app = LocalApp.current
    var draft by remember { mutableStateOf<Double?>(null) }
    val target = draft ?: attendance.target
    fun close() {
        draft = null
        onClose()
    }
    fun save(next: Double?) {
        app.change { data -> data.updateSubject(subject.id) { it.copy(attendanceTarget = next) } }
        close()
    }
    Sheet(visible, ::close, "Attendance Target", subject.name, footer = {
        Button("Save Target", { save(target) }, Modifier.fillMaxWidth())
        if (subject.attendanceTarget != null) Button("Use the Overall Target, ${plainNumber(app.data.settings.attendanceTarget)}%", { save(null) }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
    }) {
        val outlook = attendance.copy(target = target)
        Slider("Target", target, { draft = it }, 1.0, 100.0) { "${plainNumber(it)}%" }
        Row(horizontalArrangement = Arrangement.spacedBy(Space.md), verticalAlignment = Alignment.CenterVertically) {
            WeatherIcon(outlook.weather, size = 32.dp)
            Text(describeOutlook(outlook), Modifier.weight(1f), color = LocalTheme.current.colors.textSecondary)
        }
    }
}

/** One subject's attendance. Opens from anywhere a class or subject is shown. */
@Composable
fun SubjectScreen(id: String) {
    val app = LocalApp.current
    val entry = LocalEntry.current
    val subject = app.data.subjects.find { it.id == id }
    var wasThere by remember { mutableStateOf(false) }
    if (subject != null) {
        wasThere = true
        SubjectPage(subject)
        return
    }
    // Deleting happens in the edit form. Coming back from it, there is nothing left to show.
    val isFront = LocalIsFront.current
    LaunchedEffect(isFront) { if (wasThere && isFront && entry != null) app.nav.close(entry.id) }
    if (!wasThere) Screen("Subject") {
        EmptyState(AppIcon.BOOK, "This Subject Isn't Here Any More", "It may have been deleted.", EmptyAction("See Your Subjects") { app.nav.replace(Place.Subjects) })
    }
}

/** How far the sheet rises over the hills. */
private val OVERLAP = 24.dp

/** Room under the text for the campus. */
private val SCENE_HEIGHT = 172.dp

@Composable
private fun SubjectPage(subject: Subject) {
    val app = LocalApp.current
    val (colors, isDark) = LocalTheme.current
    val density = LocalDensity.current
    val target = app.data.settings.attendanceTarget
    val sources = remember(app.data, app.now) { app.data.attendanceSources(app.now) }
    val attendance = remember(sources, subject) { summarizeSubject(subject, target, sources) }
    val recovery = remember(sources, subject) { forecastRecovery(attendance, sources) }
    val past = remember(sources, subject) { pastClasses(subject.id, sources) }
    val byType = remember(sources, subject) { splitTheoryAndLab(subject, target, sources) }
    var headerHeight by remember { mutableStateOf(158.dp) }
    val height = headerHeight + SCENE_HEIGHT
    StatusBar(isLight = true)
    Column(Modifier.fillMaxSize().background(colors.bg.toColor()).verticalScroll(rememberScrollState()).padding(bottom = 40.dp + WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.fillMaxWidth().height(height - OVERLAP)) {
            val sky = when (attendance.weather) {
                Weather.RAIN -> Sky.RAIN
                Weather.CLOUDY -> Sky.CLOUDY
                else -> Sky.DAY
            }
            SkyScene(sky, app.now.time, sun = null, dimmed = isDark, Modifier.fillMaxWidth().requiredHeight(height).offset(y = OVERLAP / 2))
            // Names can take several lines, so the sky grows with the text.
            Column(Modifier.fillMaxWidth().onSizeChanged { headerHeight = with(density) { it.height.toDp() } }.padding(start = Space.gutter, end = Space.gutter, top = topInset()), Arrangement.spacedBy(10.dp)) {
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) {
                    IconButton(AppIcon.CHEVRON_BACK, "Back", app.nav::back, background = SKY_BUTTON, color = WHITE)
                    // Dark ink in both themes, because the sky behind it never turns light.
                    Box(Modifier.pressable("Edit ${subject.name}") { app.nav.open(Place.SubjectForm(subject.id)) }.clip(CircleShape).background(lightColors.textPrimary.copy(alpha = 0.34).toColor()).heightIn(min = MIN_TOUCH).padding(horizontal = 18.dp), Alignment.Center) {
                        Text("Edit", variant = TextVariant.BODY_SEMIBOLD, color = WHITE)
                    }
                }
                Column {
                    Text(subject.name, variant = TextVariant.H1, color = WHITE, heading = true)
                    Text(describeStanding(attendance), variant = TextVariant.BODY_MEDIUM, color = WHITE)
                }
            }
        }
        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = Corner.sheet, topEnd = Corner.sheet)).background(colors.bg.toColor()).widthIn(max = CONTENT_WIDTH).padding(start = Space.gutter, end = Space.gutter, top = 22.dp, bottom = Space.xl),
            Arrangement.spacedBy(Space.sm),
        ) {
            val answer = answerSubject(attendance, recovery)
            Text(answer.title, variant = TextVariant.H2, heading = true)
            Text(answer.detail, color = colors.textSecondary)
            if (recovery != null && recovery.steps.isNotEmpty()) ForecastStrip(attendance, recovery.steps)
            SubjectCalendar(subject, dayMarks(past))
        }
        Column(Modifier.widthIn(max = CONTENT_WIDTH).padding(start = Space.cardGutter, end = Space.cardGutter, top = Space.lg), Arrangement.spacedBy(Space.xxl)) {
            if (byType != null) RowGroup({ OutlookRow(byType.theory, "Theory") }, { OutlookRow(byType.lab, "Lab") })
            if (attendance.totalClasses > 0) WhatIfSection(attendance)
            if (past.isNotEmpty()) PastClasses(subject, past, hasBothTypes = byType != null)
            ScheduledClasses(subject)
            SubjectDetails(subject, attendance)
        }
    }
}

private fun describeStanding(attendance: SubjectAttendance): String = with(attendance) {
    val goal = "${plainNumber(target)}%"
    if (totalClasses == 0) "No Classes Yet, Target $goal" else "${formatPercent(percentage, target)}, ${comparePercent(percentage, target)} your $goal target"
}

/** More steps than this are summed up in the middle, so the class that reaches the target stays close. */
private const val MAX_STEPS = 7
private const val STEPS_BEFORE_GAP = 5

/** What attendance becomes after each of the next classes, like the days in a weather app. */
@Composable
private fun ForecastStrip(attendance: SubjectAttendance, steps: List<ForecastStep>) {
    val today = LocalApp.current.today
    val target = attendance.target
    val isLong = steps.size > MAX_STEPS
    fun label(date: String): String {
        val day = parseDate(date) ?: return date
        val ahead = today.daysUntil(day)
        return if (ahead == 0) "Today" else if (ahead < 7) day.dayName.take(3) else day.toShortText()
    }
    BoxWithConstraints(Modifier.wideBy(Space.gutter)) {
        val count = if (isLong) STEPS_BEFORE_GAP + 3 else steps.size + 1
        // Fills the width when there are few, and scrolls to the screen edge when there are many.
        val width = ((maxWidth - (Space.gutter - 6.dp) * 2 - Space.xs * (count - 1)) / count).coerceIn(56.dp, 96.dp)
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = Space.gutter - 6.dp), Arrangement.spacedBy(Space.xs), Alignment.CenterVertically) {
            Step("Now", Weather.RAIN, formatPercent(attendance.percentage, target), width, isCurrent = true)
            for (step in if (isLong) steps.take(STEPS_BEFORE_GAP) else steps) Step(label(step.date), step.weather, formatPercent(step.percentage, target), width)
            if (isLong) {
                Text("${steps.size - STEPS_BEFORE_GAP - 1} more", Modifier.widthIn(min = 52.dp), variant = TextVariant.SMALL_MEDIUM, color = LocalTheme.current.colors.textSecondary, align = TextAlign.Center)
                steps.last().let { Step(label(it.date), it.weather, formatPercent(it.percentage, target), width) }
            }
        }
    }
}

@Composable
private fun Step(label: String, weather: Weather, percent: String, width: Dp, isCurrent: Boolean = false) {
    val colors = LocalTheme.current.colors
    Column(
        Modifier.width(width).readAs("$label, $percent").clip(RoundedCornerShape(Corner.lg)).background(if (isCurrent) colors.primarySoft.toColor() else Color.Transparent).padding(top = 10.dp, bottom = Space.sm),
        Arrangement.spacedBy(6.dp), Alignment.CenterHorizontally,
    ) {
        Text(label, variant = TextVariant.SMALL_MEDIUM, color = colors.textSecondary, maxLines = 1)
        WeatherIcon(weather, size = 36.dp)
        Text(percent, variant = TextVariant.BODY_SEMIBOLD, tabular = true)
    }
}

/** Explained only when the calendar has one, to keep the usual legend to two words. */
private val RARE_MARKS = listOf(DayMark.ASSUMED, DayMark.CANCELLED, DayMark.HOLIDAY, DayMark.MIXED)

/** The subject's classes by day. Pressing a day marks it. */
@Composable
private fun SubjectCalendar(subject: Subject, marks: Map<String, DayMark>) {
    val app = LocalApp.current
    val day = rememberSheetItem<LocalDate>()
    Column {
        MonthCalendar(marks, listOf(DayMark.PRESENT, DayMark.ABSENT) + RARE_MARKS.filter { it in marks.values }, app.data.settings.weekStartsOn == 1, app.today, app.today, day::open)
        Text("Tap a day to mark it.", variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
    }
    DaySheet(subject, day)
}

/** One class on one date. `entryId` is missing only for old marks that were saved without a class. */
private data class MarkableClass(val subjectId: String, val date: String, val entryId: String?, val recordId: String? = null, val startTime: String? = null)

private fun AppData.statusOf(item: MarkableClass) = findClassRecord(item.subjectId, item.date, item.entryId, timetable, attendance)?.status

private fun AppData.mark(item: MarkableClass, status: AttendanceStatus?): AppData = when {
    status != null -> markAttendance(item.subjectId, item.date, status, item.entryId)
    item.entryId != null -> clearClassMark(item.subjectId, item.date, item.entryId)
    else -> copy(attendance = attendance.filter { it.id != item.recordId })
}

/** Marks one class on one date. A class on a later day can only be planned around. */
@Composable
private fun ClassMarkSheet(item: MarkableClass?, visible: Boolean, onClose: () -> Unit, subjectName: String) {
    val app = LocalApp.current
    if (item == null) return
    val isLater = item.date > app.today.toString()
    val time = listOfNotNull(formatDateShort(item.date), item.startTime?.let(::formatTime)).joinToString(", ")
    // Classes that are still to come count as attended, so only the others are worth saying ahead.
    StatusSheet(visible, onClose, subjectName, time, isLater, app.data.statusOf(item), if (isLater) listOf(AttendanceStatus.ABSENT, AttendanceStatus.CANCELLED) else AttendanceStatus.entries) { next ->
        app.change { it.mark(item, next) }
    }
}

/** What pressing a day in the calendar does: marks its class, asks which one, or offers an extra class. */
@Composable
private fun DaySheet(subject: Subject, sheet: SheetItem<LocalDate>) {
    val app = LocalApp.current
    val choice = rememberSheetItem<MarkableClass>()
    val date = sheet.item ?: return
    val text = date.toString()
    val bounds = app.data.profile?.bounds
    // Holidays are included, because a class may have taken place anyway.
    val classes = classesOnDate(app.data.timetable.filter { it.subjectId == subject.id }, text, bounds)
    val title = "${date.dayName} ${date.day} ${date.monthName}"
    fun item(entry: TimetableEntry) = MarkableClass(subject.id, text, entry.id, startTime = entry.startTime)
    fun go(place: Place) {
        sheet.close()
        app.nav.open(place)
    }
    when (classes.size) {
        0 -> {
            val isInside = isInSemester(text, bounds)
            Sheet(sheet.isOpen, sheet::close, title, footer = {
                if (isInside) Button("Add an Extra Class", { go(Place.ClassForm(NewClass(Repeat.ONCE, subject.id, date = text))) }, Modifier.fillMaxWidth())
                else Button("Change Semester Dates", { go(Place.EditProfile) }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
            }) {
                Text(if (isInside) "${subject.name} has no class on this day." else "This day is outside your semester, so its classes are not counted.", color = LocalTheme.current.colors.textSecondary)
            }
        }
        1 -> ClassMarkSheet(item(classes.single()), sheet.isOpen, sheet::close, subject.name)
        else -> {
            Sheet(sheet.isOpen, sheet::close, title, "Which class do you want to mark?") {
                Column(Modifier.wideBy(Space.lg)) {
                    DividedList(classes, Space.lg) { entry ->
                        val kind = listOf(if (entry.type == ClassType.LAB) "Lab" else "Theory", entry.room).filter { it.isNotEmpty() }.joinToString(", ")
                        ListRow(formatTime(entry.startTime), kind, app.data.statusOf(item(entry))?.label ?: "Not Marked") { choice.open(item(entry)) }
                    }
                }
            }
            ClassMarkSheet(choice.item, choice.isOpen, choice::close, subject.name)
        }
    }
}

private const val MAX_CLASSES = 40.0

/** Tries out missing or attending some classes. Nothing is saved. */
@Composable
private fun WhatIfSection(attendance: SubjectAttendance) {
    var plan by remember { mutableStateOf(WhatIfPlan.MISS) }
    var count by remember { mutableStateOf(1.0) }
    val result = describeWhatIf(attendance, plan, count.toInt())
    Section("What If") {
        Card {
            Column(verticalArrangement = Arrangement.spacedBy(Space.lg)) {
                SegmentedControl(listOf(WhatIfPlan.MISS to "I Miss", WhatIfPlan.ATTEND to "I Attend"), plan, { plan = it }, "What if")
                Row(horizontalArrangement = Arrangement.spacedBy(Space.md), verticalAlignment = Alignment.CenterVertically) {
                    Stepper("classes", count, { count = it }, 1.0, MAX_CLASSES)
                    Text(if (count == 1.0) "more class" else "more classes in a row", Modifier.weight(1f))
                }
                Row(Modifier.semantics { liveRegion = LiveRegionMode.Polite }, Arrangement.spacedBy(14.dp)) {
                    WeatherIcon(result.weather, size = 44.dp)
                    Column(Modifier.weight(1f)) {
                        Text(result.answer.title, variant = TextVariant.H3)
                        Text(result.answer.detail, color = LocalTheme.current.colors.textSecondary)
                    }
                }
            }
        }
    }
}

private const val RECENT = 4

private val HistoryFilter.label: String
    get() = when (this) {
        HistoryFilter.ALL -> "All"
        HistoryFilter.PRESENT -> "Attended"
        HistoryFilter.ABSENT -> "Missed"
        HistoryFilter.ASSUMED -> "Not Marked"
        HistoryFilter.CANCELLED -> "Cancelled"
        HistoryFilter.HOLIDAY -> "Holiday"
    }

/** The latest classes, and on request all of them with filters. Pressing one changes its mark. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PastClasses(subject: Subject, classes: List<PastClass>, hasBothTypes: Boolean) {
    var showsAll by remember { mutableStateOf(false) }
    var filter by remember { mutableStateOf(HistoryFilter.ALL) }
    var type by remember { mutableStateOf<ClassType?>(null) }
    val editing = rememberSheetItem<MarkableClass>()
    val ofType = if (hasBothTypes && type != null) classes.filter { it.type == type } else classes
    val shown = if (showsAll) ofType.filter { it.matches(filter) } else classes.take(RECENT)
    val action = if (classes.size <= RECENT) null else (if (showsAll) "Show Fewer" else "Show All ${classes.size}") to {
        showsAll = !showsAll
        filter = HistoryFilter.ALL
        type = null
    }
    Section("Past Classes", action = action) {
        if (showsAll) {
            if (hasBothTypes) SegmentedControl(listOf(null to "Both", ClassType.LECTURE to "Theory", ClassType.LAB to "Lab"), type, { type = it }, "Class type")
            FlowRow(Modifier.padding(horizontal = Space.gutter - Space.cardGutter, vertical = Space.xs), Arrangement.spacedBy(Space.sm), Arrangement.spacedBy(Space.sm)) {
                // A filter that finds nothing is left out, except the one in use.
                HistoryFilter.entries.filter { option -> option == filter || ofType.any { it.matches(option) } }.forEach { option -> Chip(option.label, { filter = option }, selected = option == filter) }
            }
        }
        if (shown.isEmpty()) Card { Text("No classes match this filter.", color = LocalTheme.current.colors.textSecondary) }
        else Card(padding = 0.dp) {
            DividedList(shown, Space.lg) { item -> PastClassRow(item) { editing.open(MarkableClass(subject.id, item.date, item.entryId, item.recordId, item.entry?.startTime)) } }
        }
    }
    ClassMarkSheet(editing.item, editing.isOpen, editing::close, subject.name)
}

/** One past class. Pressing it changes its mark. */
@Composable
private fun PastClassRow(item: PastClass, onClick: () -> Unit) {
    val colors = LocalTheme.current.colors
    val day = parseDate(item.date) ?: return
    val isMissed = item.status == HistoryStatus.ABSENT
    val (word, icon) = when (item.status) {
        HistoryStatus.PRESENT -> "Attended" to AppIcon.CHECKMARK
        HistoryStatus.ASSUMED -> "Not Marked" to AppIcon.CHECKMARK
        HistoryStatus.ABSENT -> "Missed" to AppIcon.CLOSE
        HistoryStatus.CANCELLED -> "Cancelled" to AppIcon.REMOVE
        HistoryStatus.HOLIDAY -> "Holiday" to AppIcon.SUNNY
    }
    fun describe(time: (String) -> String): String {
        val facts = item.entry?.let { listOf(time(it.startTime), if (item.type == ClassType.LAB) "lab" else "", it.room) } ?: listOf("No longer in your timetable")
        return (facts + word).filter { it.isNotEmpty() }.joinToString(", ")
    }
    Row(
        Modifier.fillMaxWidth().pressableRow("${day.dayName} ${day.day} ${day.monthName}, ${describe(::formatTime)}", "Changes the mark", pressed = colors.surfacePressed, onClick = onClick).heightIn(min = 62.dp).padding(Space.lg, 10.dp),
        Arrangement.spacedBy(Space.md), Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(day.toShortTextWithDay(), variant = TextVariant.BODY_SEMIBOLD)
            Text(describe(::formatShortTime), variant = TextVariant.SMALL, color = if (isMissed) colors.danger else colors.textSecondary)
        }
        Icon(icon, if (isMissed) colors.danger else colors.textSecondary)
    }
}

/** When this subject takes place, each with a menu to edit or delete it. */
@Composable
private fun ScheduledClasses(subject: Subject) {
    val app = LocalApp.current
    val classes = groupClassesBySubject(listOf(subject), app.data.timetable).single().classes
    val selected = rememberSheetItem<TimetableEntry>()
    fun add() = app.nav.open(Place.ClassForm(NewClass(subjectId = subject.id)))
    Section("Classes", action = if (classes.isEmpty()) null else "Add" to ::add) {
        if (classes.isEmpty()) Card {
            Text("Say when this subject takes place, and its attendance is counted for you.", Modifier.padding(bottom = Space.lg), color = LocalTheme.current.colors.textSecondary)
            Button("Add a Class", ::add, Modifier.fillMaxWidth())
        }
        else Card(padding = 0.dp) {
            DividedList(classes, Space.lg) { entry ->
                ListRow(describeClassDay(entry), describeClass(entry), trailing = { Icon(AppIcon.ELLIPSIS_HORIZONTAL, LocalTheme.current.colors.textSecondary) }, hint = "Edit or delete this class") { selected.open(entry) }
            }
        }
    }
    selected.item?.let { entry ->
        ActionMenu(
            selected.isOpen, selected::close, describeClassDay(entry), describeClass(entry),
            listOf(
                MenuAction("Edit Class", AppIcon.CREATE) { app.nav.open(Place.ClassForm(editId = entry.id)) },
                MenuAction("Delete Class", AppIcon.TRASH, isDestructive = true) { app.deleteClass(entry.id) },
            ),
        )
    }
}

/** The subject's facts, target and marks, each leading to where it can be changed. */
@Composable
private fun SubjectDetails(subject: Subject, attendance: SubjectAttendance) {
    val nav = LocalApp.current.nav
    var isEditing by remember { mutableStateOf(false) }
    RowGroup(
        {
            ListRow("Attendance Target", if (subject.attendanceTarget == null) "Same as your overall target" else "Only for this subject", "${plainNumber(attendance.target)}%", AppIcon.FLAG) { isEditing = true }
        },
        { ListRow("Marks and Grade", icon = AppIcon.SCHOOL) { nav.open(Place.SubjectMarks(subject.id)) } },
        {
            ListRow(
                describeSubject(subject), listOf(subject.faculty, subject.room, subject.description.orEmpty()).filter { it.isNotEmpty() }.joinToString(", "),
                leading = { SubjectTile(subject, 36.dp) }, hint = "Edits this subject",
            ) { nav.open(Place.SubjectForm(subject.id)) }
        },
    )
    SubjectTargetSheet(subject, attendance, isEditing) { isEditing = false }
}
