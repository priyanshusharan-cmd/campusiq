package com.priyanshusharan.campusiq.app.timetable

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
import com.priyanshusharan.campusiq.attendance.DayMark
import com.priyanshusharan.campusiq.attendance.Weather
import com.priyanshusharan.campusiq.attendance.weather
import com.priyanshusharan.campusiq.app.sky.WeatherIcon
import com.priyanshusharan.campusiq.app.form.SegmentedControl
import com.priyanshusharan.campusiq.app.subjects.rememberFiles
import com.priyanshusharan.campusiq.classes.NewClass
import com.priyanshusharan.campusiq.classes.Repeat
import com.priyanshusharan.campusiq.classes.countClasses
import com.priyanshusharan.campusiq.data.clearClassMark
import com.priyanshusharan.campusiq.data.markAttendance
import com.priyanshusharan.campusiq.data.subjectAttendance
import com.priyanshusharan.campusiq.model.*
import com.priyanshusharan.campusiq.schedule.*
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.ThemeColors
import com.priyanshusharan.campusiq.theme.ensureReadable
import com.priyanshusharan.campusiq.theme.mix
import com.priyanshusharan.campusiq.timetable.*
import com.priyanshusharan.campusiq.transfer.TransferKind
import androidx.compose.foundation.Canvas
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import kotlinx.datetime.LocalDate

private enum class TimetableView(val label: String) { DAY("Day"), WEEK("Week"), MONTH("Month") }

/** Free time on one day, in minutes after midnight. */
private class FreeTime(val date: LocalDate, val range: MinuteRange)

/** The student's classes by day, week or month. */
@Composable
fun TimetableScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val data = app.data
    val now = app.now
    val files = rememberFiles()
    if (data.activeSubjects.isEmpty()) {
        Screen("Timetable", isTab = true) {
            EmptyState(
                AppIcon.BOOK, "Start with Your Subjects", "Then add their classes, and your week appears here.", EmptyAction("Subjects") { nav.open(Place.Subjects) },
                listOf(EmptyAction("Read It from a Photo") { nav.open(Place.ReadPhoto()) }, EmptyAction("Import a Classmate's Timetable") { files.import(TransferKind.TIMETABLE, data.currentSemester) }),
            )
        }
        return
    }

    var view by remember { mutableStateOf(TimetableView.DAY) }
    val hours = data.settings.collegeHours
    val today = collegeDate(now, hours)
    // The day being looked at stays when the student comes back, and returns to today on a new day.
    val date = app.timetableDate?.takeIf { it.first == now.date }?.second ?: today
    fun select(next: LocalDate) { app.timetableDate = now.date to next }
    val classSheet = rememberSheetItem<ScheduledClass>()
    val freeSheet = rememberSheetItem<FreeTime>()
    val daySheet = rememberSheetItem<LocalDate>()
    val attendance = remember(data, now) { data.subjectAttendance(now) }
    val week = weekDates(date, startsOnSunday = data.settings.weekStartsOn == 1)
    val days = remember(data, now, week) { hideFreeWeekend(week.map { data.schedule(it, now, attendance) }, date) }
    val day = remember(data, now, date) { data.schedule(date, now, attendance) }
    fun addClass() = nav.open(Place.ClassForm(NewClass(day = date.dayIndex, date = date.toString())))
    fun openDay(next: LocalDate) {
        select(next)
        view = TimetableView.DAY
    }

    val colors = LocalTheme.current.colors
    StatusBar(isLight = LocalTheme.current.isDark)
    // The timeline runs from edge to edge, so each part brings its own side padding.
    Column(Modifier.fillMaxSize().background(colors.bg.toColor()).verticalScroll(rememberScrollState()).padding(top = topInset(), bottom = Space.xxxl), Arrangement.spacedBy(Space.md), Alignment.CenterHorizontally) {
        Column(Modifier.widthIn(max = CONTENT_WIDTH).fillMaxWidth().padding(horizontal = Space.gutter)) {
            Row(Modifier.padding(bottom = Space.md).heightIn(min = 40.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Timetable", Modifier.weight(1f), variant = TextVariant.H1, heading = true)
                AddMenu(::addClass)
            }
            ViewBar(view, { view = it }) { weeks -> select(date.plusDays(weeks * 7)) }
            if (view != TimetableView.MONTH) {
                val shown = if (view == TimetableView.DAY) listOf(date) else week
                Row(Modifier.heightIn(min = MIN_TOUCH), verticalAlignment = Alignment.CenterVertically) {
                    Text(formatMonths(shown, today), Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.H3, heading = true)
                    if (today !in shown) TodayLink { select(today) }
                }
            }
        }
        Column(Modifier.widthIn(max = CONTENT_WIDTH)) {
            when (view) {
                TimetableView.DAY -> {
                    DayPicker(days, date, ::select) { daySheet.open(date) }
                    Spacer(Modifier.height(18.dp))
                    if (day.classes.isEmpty()) DayWithoutClasses(day, ::addClass) { daySheet.open(date) }
                    else DayTimeline(day, classSheet::open) { freeSheet.open(FreeTime(date, it)) }
                }
                TimetableView.WEEK -> WeekGrid(days, ::openDay, classSheet::open) { on, slot -> freeSheet.open(FreeTime(on, slot)) }
                TimetableView.MONTH -> MonthView(date, daySheet::open)
            }
        }
    }
    ClassSheet(classSheet)
    FreeTimeMenu(freeSheet)
    DayMenu(daySheet, if (view == TimetableView.MONTH) ::openDay else null)
}

/** One plus for everything that fills the timetable, and for passing it on. */
@Composable
private fun AddMenu(onAddClass: () -> Unit) {
    val app = LocalApp.current
    val files = rememberFiles()
    var isOpen by remember { mutableStateOf(false) }
    AddButton("Add to Your Timetable") { isOpen = true }
    ActionMenu(
        isOpen, { isOpen = false }, "Your Timetable",
        actions = listOf(
            MenuAction("Add a Class", AppIcon.ADD, onClick = onAddClass),
            MenuAction("Read It from a Photo", AppIcon.CAMERA, "AI reads it and you check the result") { app.nav.open(Place.ReadPhoto()) },
            MenuAction("Import a Classmate's Timetable", AppIcon.DOWNLOAD, "Replaces this semester's subjects and classes") { files.import(TransferKind.TIMETABLE, app.data.currentSemester) },
            MenuAction("Share My Timetable", AppIcon.SHARE, "Your subjects and classes, without attendance or marks") { files.share(TransferKind.TIMETABLE) },
        ),
    )
}

/** Switches between day, week and month, and moves by a week. The month has its own arrows. */
@Composable
private fun ViewBar(view: TimetableView, onChange: (TimetableView) -> Unit, onMove: (Int) -> Unit) = Row(verticalAlignment = Alignment.CenterVertically) {
    SegmentedControl(TimetableView.entries.map { it to it.label }, view, onChange, "Timetable view", Modifier.weight(1f))
    // Keeps its width in the month view, so the switch does not move under the finger.
    Row(Modifier.width(76.dp).offset(x = 8.dp)) {
        if (view != TimetableView.MONTH) {
            IconButton(AppIcon.CHEVRON_BACK, "Previous Week", { onMove(-1) }, Modifier.width(38.dp))
            IconButton(AppIcon.CHEVRON_FORWARD, "Next Week", { onMove(1) }, Modifier.width(38.dp))
        }
    }
}

/** More dots than this go in two rows of four. Screen readers get the exact count. */
private const val ONE_ROW = 5
private const val MAX_DOTS = 8

private fun describeDate(date: LocalDate, isToday: Boolean, event: DayEvent?, classes: Int) =
    listOfNotNull("${date.dayName} ${date.day} ${date.monthName}", if (isToday) "today" else null, if (event != null) "Holiday" else countClasses(classes)).joinToString(", ")

/** The days of the week as buttons, with a dot for every class. A second tap opens the day, which its arrow hints at. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DayPicker(days: List<DaySchedule>, selected: LocalDate, onSelect: (LocalDate) -> Unit, onOpen: () -> Unit) = BoxWithConstraints(Modifier.padding(horizontal = Space.gutter)) {
    val colors = LocalTheme.current.colors
    // A button narrower than this shows an icon instead of the word "Holiday".
    val hasRoomForWord = (maxWidth - 6.dp * (days.size - 1)) / days.size >= 52.dp
    val shape = RoundedCornerShape(Corner.lg)
    Row(Modifier.semantics { contentDescription = "Day"; selectableGroup() }, Arrangement.spacedBy(6.dp)) {
        for ((date, isToday, _, event, classes) in days) {
            val isSelected = date == selected
            val ink = if (isSelected) colors.onPrimary else colors.textPrimary
            val quiet = if (isSelected) colors.onPrimary else mix(colors.textTertiary, colors.bg, 0.2)
            Column(
                Modifier.weight(1f).pressableRow(describeDate(date, isToday, event, classes.size), if (isSelected) "Marks the whole day" else null, role = Role.RadioButton, selected = isSelected) { if (isSelected) onOpen() else onSelect(date) }
                    .clip(shape).background((if (isSelected) colors.primary else colors.surface).toColor())
                    .border(1.dp, if (isToday && !isSelected) colors.primary.toColor() else Color.Transparent, shape).padding(top = 8.dp, bottom = 7.dp),
                Arrangement.spacedBy(1.dp), Alignment.CenterHorizontally,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(date.dayName.take(3), variant = TextVariant.CAPTION, color = ink, maxScale = 1.2f)
                    if (isSelected) Icon(AppIcon.CHEVRON_DOWN, ink, size = 12.dp)
                }
                Text("${date.day}", variant = TextVariant.STAT, color = ink, maxScale = 1.2f)
                Box(Modifier.height(16.dp), Alignment.Center) {
                    when {
                        event != null && hasRoomForWord -> Text("Holiday", variant = TextVariant.CAPTION, color = if (isSelected) ink else colors.textSecondary, maxScale = 1f, maxLines = 1)
                        event != null -> Icon(AppIcon.SUNNY, quiet, size = 14.dp)
                        else -> FlowRow(
                            Modifier.widthIn(max = if (classes.size > ONE_ROW) 29.dp else 50.dp), Arrangement.spacedBy(3.dp, Alignment.CenterHorizontally), Arrangement.spacedBy(3.dp),
                        ) { repeat(classes.size.coerceAtMost(MAX_DOTS)) { Box(Modifier.size(5.dp).clip(CircleShape).background(quiet.toColor())) } }
                    }
                }
            }
        }
    }
}

/** Says why a day is empty and what can be done about it. */
@Composable
private fun DayWithoutClasses(day: DaySchedule, onAddClass: () -> Unit, onChangeDay: () -> Unit) {
    val app = LocalApp.current
    val bounds = app.data.profile?.bounds
    fun long(text: String?) = text?.let(::parseDate)?.let { "${it.day} ${it.monthName}" }
    when {
        day.event != null -> EmptyState(AppIcon.SUNNY, "Holiday", "Regular classes are off and don't count towards your attendance.", EmptyAction("Change This Day", onChangeDay))
        !day.isInSemester -> {
            val isBefore = !bounds?.start.isNullOrEmpty() && day.date.toString() < bounds.start.orEmpty()
            EmptyState(
                AppIcon.CALENDAR, if (isBefore) "Before Your Semester" else "After Your Semester",
                if (isBefore) "It starts on ${long(bounds?.start)}." else "It ends on ${long(bounds?.end) ?: "an earlier day"}.",
                EmptyAction("Change Semester Dates") { app.nav.open(Place.EditProfile) },
            )
        }
        else -> EmptyState(AppIcon.CALENDAR, "No classes on ${day.date.dayName}", "Add one that repeats every week, or an extra class for just this day.", EmptyAction("Add Class", onAddClass))
    }
}

private val RAIL_LEFT = 58.dp
private val RAIL_WIDTH = 6.dp
private val BLOCKS_LEFT = 74.dp

/** Space above and below a block. */
private val BLOCK_INSET = 3.dp
private val SUN_SIZE = 36.dp

/** The "Now" label needs this many free points above and below. */
private const val NOW_LABEL_REACH = 14

/** One day from its first class to its last, beside the daylight. Runs from edge to edge. */
@Composable
private fun DayTimeline(day: DaySchedule, onClass: (ScheduledClass) -> Unit, onFree: (MinuteRange) -> Unit) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val hours = app.data.settings.collegeHours
    val placed = placeClasses(day.classes, hours) { it.item }
    val taken = placed.map { it.range }
    val span = timelineSpan(day.classes.map { it.item }, hours, app.now.takeIf { day.isToday })
    // Points per minute.
    val scale = hourHeight(taken).toFloat() * LocalDensity.current.fontScale.coerceAtLeast(1f) / 60
    val height = ((span.window.end - span.window.start) * scale).dp
    fun place(minute: Int) = ((minute - span.window.start) * scale).dp
    BoxWithConstraints(Modifier.fillMaxWidth().height(height + BLOCK_INSET * 2)) {
        val width = maxWidth - BLOCKS_LEFT - Space.gutter
        for (minute in hourMarks(span.window)) {
            Text(formatShortTime(toTimeText(minute)), Modifier.offset(y = place(minute) - 7.dp).width(46.dp), variant = TextVariant.SMALL_MEDIUM, color = colors.textSecondary, align = TextAlign.End, tabular = true, maxScale = 1.15f)
        }
        Canvas(Modifier.offset(RAIL_LEFT, BLOCK_INSET).size(RAIL_WIDTH, height)) {
            val steps = (span.window.end - span.window.start) / 30
            val stops = Array(steps + 1) { it.toFloat() / steps to daylightColor(span.window.start + it * 30).toColor() }
            drawRoundRect(Brush.verticalGradient(*stops), cornerRadius = CornerRadius(size.width / 2))
        }
        Box(Modifier.offset(x = BLOCKS_LEFT).width(width).fillMaxHeight()) {
            FreeSlots(taken, span.window, ::place, onPress = onFree)
            for ((item, range, lane, lanes) in placed) {
                key(item.item.id) {
                    val laneWidth = width / lanes
                    Box(Modifier.offset(laneWidth * lane, place(range.start) + BLOCK_INSET).width(laneWidth).padding(end = if (lane < lanes - 1) 6.dp else 0.dp)) {
                        ClassBlock(item, day.isToday, place(range.end) - place(range.start) - BLOCK_INSET * 2, isNarrow = lanes > 1) { onClass(item) }
                    }
                }
            }
        }
        span.now?.let { minute ->
            val reach = (NOW_LABEL_REACH / scale).toInt()
            val hasRoom = listOf(minute - reach, minute, minute + reach).all { isFreeAt(it, taken) }
            Row(Modifier.offset(RAIL_LEFT + RAIL_WIDTH / 2 - SUN_SIZE / 2, place(minute) + BLOCK_INSET - SUN_SIZE / 2), Arrangement.spacedBy(6.dp), Alignment.CenterVertically) {
                NowSun(SUN_SIZE)
                if (hasRoom) Text("Now, ${formatShortTime(toTimeText(minute))}", variant = TextVariant.SMALL_SEMIBOLD, maxScale = 1.2f)
            }
        }
    }
}

/** The sky at night, at sunrise and sunset, in the morning and at noon, matching the steps of `daylight`. */
private val SKY = listOf(
    Rgb.parse("#33408F"), Rgb.parse("#FFB37A"), mix(Rgb.parse("#5FA2EE"), Rgb.parse("#D3E9FF"), 0.35), mix(Rgb.parse("#5FA2EE"), Rgb.parse("#1C66CC"), 0.5),
)

private fun daylightColor(minute: Int): Rgb {
    val light = daylight(minute)
    val step = light.toInt().coerceAtMost(SKY.size - 2)
    return mix(SKY[step], SKY[step + 1], light - step)
}

/** The sun that marks the current time. Its rim is cut out of the page behind it. */
@Composable
private fun NowSun(size: Dp) {
    val colors = LocalTheme.current.colors
    Canvas(Modifier.size(size)) {
        val unit = this.size.width / 36
        drawCircle(colors.sun.toColor().copy(alpha = 0.35f), 17 * unit)
        drawCircle(colors.sun.toColor(), 11 * unit)
        drawCircle(colors.bg.toColor(), 11 * unit, style = Stroke(3 * unit))
    }
}

/** The time between classes, as places to add one. */
@Composable
private fun FreeSlots(taken: List<MinuteRange>, window: MinuteRange, place: (Int) -> Dp, isQuiet: Boolean = false, onPress: (MinuteRange) -> Unit) {
    for (slot in freeGaps(taken, window).flatMap(::splitIntoSlots)) {
        val label = "Free at ${formatTime(toTimeText(slot.start))}, add a class"
        Box(
            Modifier.offset(y = place(slot.start)).fillMaxWidth().height(place(slot.end) - place(slot.start)).clip(RoundedCornerShape(Corner.lg))
                .pressableRow(label, pressed = LocalTheme.current.colors.primarySoft) { onPress(slot) }
                // A week of them would be too many to step through.
                .then(if (isQuiet) Modifier.silent() else Modifier),
        )
    }
}

/** Heights at normal text size from which the note fits under the name, and a name may take two lines. */
private const val ROOM_FOR_NOTE = 41
private const val ROOM_FOR_LONG_NAME = 63

/** The outlook tints the block, and its text darkens to match. Finished classes are grey. */
private fun tint(colors: ThemeColors, isSettled: Boolean, weather: Weather?): Pair<Rgb, Rgb> {
    fun darken(color: Rgb) = mix(color, colors.textPrimary, 0.35)
    return when {
        isSettled -> colors.surface to colors.textSecondary
        weather == Weather.RAIN -> mix(colors.surface, colors.rain, 0.24) to darken(colors.danger)
        weather == Weather.CLOUDY -> colors.warningSoft to darken(colors.warning)
        else -> colors.primarySoft to darken(colors.onPrimarySoft)
    }
}

/** One class on the timeline: its name, one line about it, and the outlook. */
@Composable
private fun ClassBlock(item: ScheduledClass, isToday: Boolean, height: Dp, isNarrow: Boolean, onClick: () -> Unit) {
    val colors = LocalTheme.current.colors
    val entry = item.item.entry
    val isSettled = item.status != null || item.moment == ClassMoment.PAST
    val weather = if (isSettled) null else item.attendance?.weather
    val (background, ink) = tint(colors, isSettled, weather)
    val room = height.value / LocalDensity.current.fontScale.coerceAtLeast(1f)
    val hasNote = room >= ROOM_FOR_NOTE
    val spoken = listOf(item.item.subject.name, formatTimeRange(entry), if (entry.type == ClassType.LAB) "lab" else "", entry.room, item.describeState(isToday)).filter { it.isNotEmpty() }.joinToString(", ")
    Row(
        Modifier.fillMaxWidth().height(height).pressableRow(spoken, "Mark attendance, edit or delete", onClick = onClick).clip(RoundedCornerShape(Corner.lg)).background(background.toColor())
            .padding(start = if (isNarrow) 10.dp else Space.lg, end = if (isNarrow) Space.sm else Space.md),
        Arrangement.spacedBy(10.dp), Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(item.item.subject.name, variant = if (hasNote) TextVariant.BUTTON else TextVariant.SMALL_SEMIBOLD, color = ink, maxLines = if (room >= ROOM_FOR_LONG_NAME) 2 else 1)
            if (hasNote) Text(item.note, variant = TextVariant.SMALL, color = ink, maxLines = 1)
        }
        if (hasNote && !isNarrow) {
            if (item.status != null) Icon(item.status!!.look(colors).icon, ink, size = 24.dp)
            else if (weather != null) WeatherIcon(weather, size = 34.dp)
        }
    }
}

private val LABEL_WIDTH = 38.dp
private const val WEEK_HOUR = 56f

/** The whole week at a glance, with today picked out. */
@Composable
private fun WeekGrid(days: List<DaySchedule>, onOpenDay: (LocalDate) -> Unit, onClass: (ScheduledClass) -> Unit, onFree: (LocalDate, MinuteRange) -> Unit) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val hours = app.data.settings.collegeHours
    val labels = remember(app.data.subjects) { shortLabels(app.data.activeSubjects) }
    val span = timelineSpan(days.flatMap { day -> day.classes.map { it.item } }, hours, app.now.takeIf { days.any { it.isToday } })
    fun place(minute: Int) = ((minute - span.window.start) * WEEK_HOUR / 60).dp
    Column(Modifier.padding(start = Space.sm, end = Space.md)) {
        Row(Modifier.padding(start = LABEL_WIDTH, bottom = 6.dp), Arrangement.spacedBy(4.dp)) {
            for (day in days) {
                val ink = if (day.isToday) colors.onPrimary else colors.textPrimary
                Column(
                    Modifier.weight(1f).pressableRow(describeDate(day.date, day.isToday, day.event, day.classes.size), "Opens this day") { onOpenDay(day.date) }.clip(RoundedCornerShape(14.dp))
                        .background(if (day.isToday) colors.primary.toColor() else Color.Transparent).heightIn(min = 50.dp).padding(vertical = 5.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(day.date.dayName.take(3), variant = TextVariant.CAPTION, color = ink, maxScale = 1.15f)
                    Text("${day.date.day}", variant = TextVariant.H3, color = ink, maxScale = 1.15f)
                    if (day.event != null) Icon(AppIcon.SUNNY, if (day.isToday) ink else colors.textSecondary, size = 14.dp)
                }
            }
        }
        Box(Modifier.fillMaxWidth().height(place(span.window.end))) {
            for (minute in hourMarks(span.window).dropLast(1)) {
                Column(Modifier.offset(y = place(minute)).fillMaxWidth()) {
                    Divider()
                    Text(formatShortTime(toTimeText(minute)).replace(":00", ""), Modifier.padding(top = 4.dp).width(30.dp), variant = TextVariant.CAPTION, color = colors.textSecondary, align = TextAlign.Center, tabular = true, maxScale = 1.1f)
                }
            }
            Row(Modifier.fillMaxSize().padding(start = LABEL_WIDTH), Arrangement.spacedBy(4.dp)) {
                for (day in days) {
                    val placed = placeClasses(day.classes, hours) { it.item }
                    val background = if (day.isToday) mix(colors.surface, colors.primarySoft, 0.75).toColor() else if (day.event != null) colors.surface.toColor() else Color.Transparent
                    BoxWithConstraints(Modifier.weight(1f).fillMaxHeight()) {
                        val width = maxWidth
                        Box(Modifier.matchParentSize().clip(RoundedCornerShape(14.dp)).background(background))
                        if (day.event == null) FreeSlots(placed.map { it.range }, span.window, ::place, isQuiet = true) { onFree(day.date, it) }
                        for ((item, range, lane, lanes) in placed) {
                            key(item.item.id) {
                                WeekBlock(
                                    item, labels[item.item.subject.id] ?: item.item.subject.shortName, day.isToday,
                                    Modifier.offset(width / lanes * lane, place(range.start) + 2.dp).size(width / lanes, place(range.end) - place(range.start) - 4.dp),
                                ) { onClass(item) }
                            }
                        }
                        if (day.isToday && span.now != null) Box(Modifier.offset(x = (-14).dp, y = place(span.now!!) - 12.dp)) { NowSun(24.dp) }
                    }
                }
            }
        }
    }
}

/** One class in the week, tinted by its subject and small enough to fit a week on a phone. */
@Composable
private fun WeekBlock(item: ScheduledClass, label: String, isToday: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val (colors, isDark) = LocalTheme.current
    val isOff = item.status == AttendanceStatus.CANCELLED || item.status == AttendanceStatus.HOLIDAY
    val own = Rgb.parse(item.item.color)
    val background = if (isOff) colors.surface else mix(colors.surface, own, if (isDark) 0.3 else 0.16)
    val ink = if (isOff) colors.textSecondary else ensureReadable(mix(own, colors.textPrimary, 0.3), background, colors.textPrimary)
    val spoken = listOf(item.item.subject.name, formatTimeRange(item.item), item.item.entry.room, item.describeState(isToday)).filter { it.isNotEmpty() }.joinToString(", ")
    Box(modifier.pressableRow(spoken, "Mark attendance, edit or delete", onClick = onClick).clip(RoundedCornerShape(13.dp)).background(background.toColor()).padding(start = 6.dp, end = 1.dp, top = 6.dp)) {
        Text(label, variant = TextVariant.CAPTION_BOLD, color = ink, maxLines = 1, maxScale = 1.15f, strike = isOff)
    }
}

/** Explained when a day uses them. Attended and missed always are. */
private val RARER_MARKS = listOf(DayMark.MIXED, DayMark.CANCELLED, DayMark.ASSUMED, DayMark.HOLIDAY)

/** A month of attendance and holidays. */
@Composable
private fun MonthView(date: LocalDate, onPressDay: (LocalDate) -> Unit) {
    val app = LocalApp.current
    val marks = remember(app.data, app.now) { app.data.monthMarks(app.now) }
    Column(Modifier.padding(horizontal = Space.gutter), Arrangement.spacedBy(Space.sm)) {
        MonthCalendar(marks, listOf(DayMark.PRESENT, DayMark.ABSENT) + RARER_MARKS.filter { it in marks.values }, app.data.settings.weekStartsOn == 1, app.today, date, onPressDay)
        Text("Tap a day to mark all its classes at once.", variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
    }
}

private const val LONGEST_SUGGESTION = 60

/** Adds a class at the time that was tapped: every week, or an extra class on that day. */
@Composable
private fun FreeTimeMenu(sheet: SheetItem<FreeTime>) {
    val nav = LocalApp.current.nav
    val slot = sheet.item ?: return
    val start = toTimeText(slot.range.start)
    val end = toTimeText(minOf(slot.range.end, slot.range.start + LONGEST_SUGGESTION))
    val day = slot.date
    val name = "${day.dayName} ${day.day} ${day.monthName}"
    val new = NewClass(day = day.dayIndex, date = day.toString(), startTime = start, endTime = end)
    ActionMenu(
        sheet.isOpen, sheet::close, "Free at ${formatTime(start)}", "Add a class on $name?",
        listOf(
            MenuAction("Weekly Class", AppIcon.REFRESH, "Every ${day.dayName}, ${formatTimeRange(Hours(start, end))}") { nav.open(Place.ClassForm(new)) },
            MenuAction("Extra Class", AppIcon.ADD_CIRCLE, "Only on $name") { nav.open(Place.ClassForm(new.copy(repeat = Repeat.ONCE))) },
        ),
    )
}

/** A class on a later day can only be planned around. */
private val LATER_DAY = listOf(AttendanceStatus.ABSENT, AttendanceStatus.CANCELLED)

/** Everything a student can do with one class. Marking it is the first thing in reach. */
@Composable
fun ClassSheet(sheet: SheetItem<ScheduledClass>) {
    val app = LocalApp.current
    val opened = sheet.item ?: return
    val date = opened.date
    val today = collegeDate(app.now, app.data.settings.collegeHours)
    // As it is now, because marking changes it while the sheet slides away.
    val item = remember(app.data, app.now, opened) { app.data.schedule(date, app.now).classes.find { it.item.id == opened.item.id } ?: opened }
    val (entry, subject) = item.item
    val details = listOf(date.toShortTextWithDay(), formatTimeRange(entry), if (entry.type == ClassType.LAB) "lab" else "", entry.room, subject.faculty).filter { it.isNotEmpty() }.joinToString(", ")
    val state = item.describeState(date == today)
    fun closeAnd(action: () -> Unit): () -> Unit = {
        sheet.close()
        action()
    }
    Sheet(sheet.isOpen, sheet::close, subject.name, if (state.isEmpty()) details else "$details. $state.") {
        StatusChoices(item.status, isPlan = item.moment == ClassMoment.LATER, if (date > today) LATER_DAY else AttendanceStatus.entries) { next ->
            app.haptic(Haptic.SUCCESS)
            app.change { if (next == null) it.clearClassMark(subject.id, date.toString(), entry.id) else it.markAttendance(subject.id, date.toString(), next, entry.id) }
            sheet.close()
        }
        // Rows bring their own padding, so they line up with the sheet's title.
        Column(Modifier.wideBy(Space.lg)) {
            ListRow("Open Subject", icon = AppIcon.BOOK, onClick = closeAnd { app.nav.open(Place.SubjectPage(subject.id)) })
            ListRow("Edit Class", icon = AppIcon.CREATE, onClick = closeAnd { app.nav.open(Place.ClassForm(editId = entry.id)) })
            ListRow("Delete Class", if (entry.isWeekly) "Removes it from every ${date.dayName}" else null, icon = AppIcon.TRASH, isDestructive = true, onClick = closeAnd { app.deleteClass(entry.id) })
        }
    }
}

/** Takes a class out of the timetable, with Undo. Its attendance marks stay saved, so Undo brings everything back. */
fun AppModel.deleteClass(id: String) = changeWithUndo("Class deleted") { data -> data.copy(timetable = data.timetable.filter { it.id != id }) }

/** Marks a whole day with the same buttons that mark one class. `onOpenDay` is left out where its classes are already on the screen. */
@Composable
private fun DayMenu(sheet: SheetItem<LocalDate>, onOpenDay: ((LocalDate) -> Unit)?) {
    val app = LocalApp.current
    val date = sheet.item ?: return
    val today = app.today
    val summary = remember(app.data, date) { app.data.summarizeDay(date.toString()) }
    val current = summary.status
    fun change(next: AttendanceStatus?) {
        app.haptic(Haptic.SUCCESS)
        app.changeWithUndo(describeDayChange(next)) { it.changeDay(date.toString(), next) }
        sheet.close()
    }
    fun closeAnd(action: () -> Unit): () -> Unit = {
        sheet.close()
        action()
    }
    Sheet(sheet.isOpen, sheet::close, "${date.dayName} ${date.day} ${date.monthName}", summary.describe(isPast = date < today)) {
        StatusChoices(current, isPlan = date > today, summary.choices(date, today), "The Whole Day", ::change)
        if (summary.records.isNotEmpty() && current == null) Button("Clear All Marks", { change(null) }, Modifier.align(Alignment.CenterHorizontally), ButtonStyle.SECONDARY, ButtonSize.SM)
        Column(Modifier.wideBy(Space.lg)) {
            if (onOpenDay != null && summary.classes > 0) ListRow("Open This Day", icon = AppIcon.CALENDAR, onClick = closeAnd { onOpenDay(date) })
            if (summary.event == null && isInSemester(date.toString(), app.data.profile?.bounds)) {
                ListRow("Add an Extra Class", icon = AppIcon.ADD, onClick = closeAnd { app.nav.open(Place.ClassForm(NewClass(Repeat.ONCE, date = date.toString()))) })
            }
        }
    }
}
