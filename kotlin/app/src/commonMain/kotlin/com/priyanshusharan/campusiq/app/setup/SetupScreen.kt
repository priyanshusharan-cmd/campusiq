package com.priyanshusharan.campusiq.app.setup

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
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import com.priyanshusharan.campusiq.app.profile.*
import com.priyanshusharan.campusiq.app.sky.Sky
import com.priyanshusharan.campusiq.app.sky.SkyScene
import com.priyanshusharan.campusiq.app.subjects.rememberFiles
import com.priyanshusharan.campusiq.data.AutomaticCopy
import com.priyanshusharan.campusiq.data.describeRecords
import com.priyanshusharan.campusiq.profile.saveProfile
import com.priyanshusharan.campusiq.schedule.formatDate
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.today.SunPosition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.withContext

/** The copies CampusIQ made by itself, newest first. Null until they have been read. */
@Composable
fun rememberCopies(enabled: Boolean = true): List<AutomaticCopy>? {
    val app = LocalApp.current
    return produceState<List<AutomaticCopy>?>(null, enabled) { if (enabled) value = withContext(Dispatchers.IO) { runCatching { app.backups.read() }.getOrDefault(emptyList()) } }.value
}

/** First launch: the semester, then the quickest way to get a timetable in. */
@Composable
fun SetupScreen() {
    val app = LocalApp.current
    val form = rememberProfileForm()
    // Someone who closed the app on the last step does not have to start over.
    var hasSemester by remember { mutableStateOf(!app.data.profile?.semesterStartDate.isNullOrEmpty()) }
    BackHandler(hasSemester && LocalIsFront.current) { hasSemester = false }
    fun finish() = app.change { it.copy(settings = it.settings.copy(onboardingCompleted = true)) }
    if (hasSemester) SubjectsStep(form.values.name, ::finish) { hasSemester = false }
    else SemesterStep(form) {
        if (form.check()) {
            app.change { it.saveProfile(form.values) }
            hasSemester = true
        }
    }
}

/** How far the sheet rises over the hills. */
private val OVERLAP = 22.dp

/** The sky with what this step is about, and a sheet to fill in below it. The day begins with the first step, and its sun rises with the second. */
@Composable
private fun SetupFrame(progress: String, title: String, detail: String, sun: Double? = null, onBack: (() -> Unit)? = null, footer: (@Composable ColumnScope.() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val (colors, isDark) = LocalTheme.current
    val density = LocalDensity.current
    val now = LocalApp.current.now
    // The text wraps and grows with the student's text size, so the scene starts where it ends.
    var textHeight by remember { mutableStateOf(150.dp) }
    val height = textHeight + if (sun == null) 184.dp else 226.dp
    val bottom = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    StatusBar(isLight = true)
    Column(Modifier.fillMaxSize().background(colors.bg.toColor()).imePadding(), horizontalAlignment = Alignment.CenterHorizontally) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().height(height - OVERLAP)) {
                SkyScene(if (sun == null) Sky.EVENING else Sky.DAY, now.time, sun?.let { SunPosition(it, emptyList()) }, dimmed = isDark, Modifier.fillMaxWidth().requiredHeight(height).offset(y = OVERLAP / 2))
                Column(Modifier.fillMaxWidth().onSizeChanged { textHeight = with(density) { it.height.toDp() } }.padding(start = Space.gutter, end = Space.gutter, top = topInset())) {
                    Row(Modifier.heightIn(min = MIN_TOUCH), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
                        if (onBack != null) IconButton(AppIcon.CHEVRON_BACK, "Back", onBack, background = SKY_BUTTON, color = WHITE)
                        Text(progress, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.BODY_SEMIBOLD, color = WHITE)
                    }
                    Text(title, Modifier.padding(top = Space.sm), variant = TextVariant.H1, color = WHITE, heading = true)
                    Text(detail, variant = TextVariant.BODY_MEDIUM, color = WHITE)
                }
            }
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = Corner.sheet, topEnd = Corner.sheet)).background(colors.bg.toColor()).widthIn(max = CONTENT_WIDTH)
                    .padding(start = Space.gutter, end = Space.gutter, top = Space.xxl, bottom = Space.xxl + if (footer == null) bottom else 0.dp),
                Arrangement.spacedBy(Space.xl), content = content,
            )
        }
        if (footer != null) Footer(footer)
    }
}

/** Asks only for what attendance needs. The dates are filled in with the usual ones. */
@Composable
private fun SemesterStep(form: ProfileForm, onContinue: () -> Unit) {
    val app = LocalApp.current
    val files = rememberFiles()
    val colors = LocalTheme.current.colors
    val reveal = remember { ErrorReveal() }
    // Asked on the first visit only, not to someone who comes back to correct a date.
    val isNew = app.data.profile == null
    CompositionLocalProvider(LocalErrorReveal provides reveal) {
        SetupFrame("Step 1 of 2", "Welcome to CampusIQ", "Know which classes you can skip", footer = {
            Button("Continue", { onContinue(); reveal.markAttempt() }, Modifier.fillMaxWidth(), size = ButtonSize.LG)
            if (isNew) Button("Restore a Backup", { files.restoreFromFile() }, Modifier.align(Alignment.CenterHorizontally), ButtonStyle.SECONDARY, ButtonSize.SM)
            Text("Everything is saved only on this device.", Modifier.fillMaxWidth(), variant = TextVariant.SMALL, color = colors.textSecondary, align = TextAlign.Center)
        }) {
            if (isNew) RestoreOffer()
            SemesterPicker(form)
            Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                SemesterDateFields(form)
                Text("These are the usual dates. Change them if your college's are different.", variant = TextVariant.SMALL, color = colors.textSecondary)
            }
            SegmentedField(
                "Attendance Your College Needs", listOf(75.0, 80.0, 85.0, 90.0).map { it to "${it.toInt()}%" }, app.data.settings.attendanceTarget,
                { target -> app.change { it.copy(settings = it.settings.copy(attendanceTarget = target)) } }, "You can set any number later, also for one subject.",
            )
            NameField(form)
            Box(Modifier.wideBy(Space.lg)) {
                Disclosure("Add College, Branch and More") { Column(verticalArrangement = Arrangement.spacedBy(Space.xl)) { DetailFields(form) } }
            }
        }
    }
}

/** Offered once, and only when this phone still has a backup. "Skip" ends it. */
@Composable
private fun RestoreOffer() {
    val app = LocalApp.current
    val files = rememberFiles()
    var isSkipped by remember { mutableStateOf(false) }
    val latest = rememberCopies()?.firstOrNull() ?: return
    if (isSkipped) return
    Card {
        Text("Backup Found", variant = TextVariant.H3, heading = true)
        Text("From ${formatDate(latest.date, app.today)}, with ${latest.backup.data.describeRecords()}.", color = LocalTheme.current.colors.textSecondary)
        Row(Modifier.padding(top = Space.md), Arrangement.spacedBy(Space.sm)) {
            Button("Restore", { files.restoreCopy(latest.backup) })
            Button("Skip", { isSkipped = true }, style = ButtonStyle.SECONDARY)
        }
    }
}

/** Three ways to get a timetable into the app, quickest first. */
@Composable
private fun SubjectsStep(name: String, onFinish: () -> Unit, onBack: () -> Unit) {
    val app = LocalApp.current
    val semester = app.data.currentSemester
    val count = app.data.activeSubjects.size
    val first = name.trim().substringBefore(' ')
    val title = if (count > 0) "You're all set" else "Almost there"
    SetupFrame(
        "Step 2 of 2", if (first.isEmpty()) title else "$title, $first", if (count > 0) "${countOf(count, "subject")} added. Add more now or later." else "How do you want to add your timetable?", sun = 0.36, onBack = onBack,
    ) {
        Column(Modifier.wideBy(Space.lg)) {
            ListRow("Use a Photo of It", "AI reads it and you check the result", icon = AppIcon.CAMERA) { app.nav.open(Place.ReadPhoto()) }
            ListRow("Import a List", "Ready-made, or a file from a classmate", icon = AppIcon.DOWNLOAD) { app.nav.open(Place.ImportSubjects(semester)) }
            ListRow("Type It In", "One subject at a time", icon = AppIcon.CREATE) { app.nav.open(Place.SubjectForm()) }
        }
        if (count > 0) Button("Finish", onFinish, Modifier.fillMaxWidth(), size = ButtonSize.LG)
        else Button("Skip for Now", onFinish, Modifier.align(Alignment.CenterHorizontally), ButtonStyle.SECONDARY)
    }
}
