package com.priyanshusharan.campusiq.app.analytics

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
import com.priyanshusharan.campusiq.app.form.SegmentedControl
import com.priyanshusharan.campusiq.app.grades.GradeLine
import com.priyanshusharan.campusiq.app.grades.SgpaTrend
import com.priyanshusharan.campusiq.app.subjects.rememberFiles
import com.priyanshusharan.campusiq.attendance.*
import com.priyanshusharan.campusiq.grading.*
import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.reports.Analytics
import com.priyanshusharan.campusiq.reports.analytics
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber

private enum class AnalyticsTab(val label: String) { OVERVIEW("Overview"), MARKS("Marks"), GRADES("Grades"), ATTENDANCE("Attendance") }

@Composable
fun AnalyticsScreen() {
    val app = LocalApp.current
    val files = rememberFiles()
    val analytics = remember(app.data, app.now) { app.data.analytics(app.now) }
    var tab by remember { mutableStateOf(AnalyticsTab.OVERVIEW) }
    // Results stay readable between semesters, when there are no subjects yet.
    val needsSubjects = analytics.outlook.subjects.isEmpty() && tab != AnalyticsTab.GRADES
    Screen("Analytics", actions = if (needsSubjects) null else ({ Button("Save as PDF", { files.shareReport() }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM) })) {
        SegmentedControl(AnalyticsTab.entries.map { it to it.label }, tab, { tab = it }, "What to compare")
        if (needsSubjects) EmptyState(AppIcon.TRENDING_UP, "Nothing to Show Yet", "Add this semester's subjects. Their marks and attendance appear here as charts.", EmptyAction("Subjects") { app.nav.open(Place.Subjects) })
        else when (tab) {
            AnalyticsTab.OVERVIEW -> Overview(analytics)
            AnalyticsTab.MARKS -> Marks(analytics)
            AnalyticsTab.GRADES -> Grades(analytics)
            AnalyticsTab.ATTENDANCE -> Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                val overall = analytics.overall
                val answer = describeOverall(overall)
                FigureSummary(if (overall.totalClasses > 0) formatPercent(overall.percentage, overall.target) else null, answer.title, answer.detail)
                AttendanceBars(analytics.attendance, describeTargetLine(analytics.attendance) + if (overall.assumed > 0) " Not Marked classes are counted as Attended." else "", isDetailed = true)
            }
        }
    }
}

/** CGPA, attendance and expected SGPA, and how the first two developed. */
@Composable
private fun Overview(analytics: Analytics) {
    val nav = LocalApp.current.nav
    val overall = analytics.overall
    val projection = analytics.outlook.projection
    StatRow(
        listOf(
            Stat("CGPA", if (analytics.cgpa > 0) fixedDecimals(analytics.cgpa, 2) else NO_VALUE) { nav.openTab(Tab.GRADES, GradesTab.ALL) },
            Stat("Attendance", if (overall.totalClasses > 0) formatPercent(overall.percentage, overall.target) else NO_VALUE) { nav.openTab(Tab.ATTENDANCE) },
            Stat(if (analytics.outlook.isFinished) "SGPA" else "Expected SGPA", formatProjectedSgpa(projection.value, projection.basis)) { nav.openTab(Tab.GRADES, GradesTab.SEMESTER) },
        ),
    )
    if (analytics.semesters.count { it.result != null } < 2) Section("SGPA by Semester") {
        Text("Add the results of two semesters to see how your SGPA changes.", Modifier.padding(horizontal = Space.gutter - Space.cardGutter), color = LocalTheme.current.colors.textSecondary)
    }
    else SgpaTrend(analytics.semesters)
    AttendanceBars(analytics.attendance, describeTargetLine(analytics.attendance), title = "Attendance by Subject")
}

/** Explains the tick, and names the target when every subject has the same one. */
private fun describeTargetLine(attendance: List<SubjectAttendance>): String {
    val target = attendance.map { it.target }.distinct().singleOrNull() ?: return "The line is each subject's target."
    return "The line is your target, ${plainNumber(target)}%."
}

/** Attendance of every subject against its own target. `isDetailed` adds the numbers behind each bar. */
@Composable
private fun AttendanceBars(attendance: List<SubjectAttendance>, footnote: String, title: String? = null, isDetailed: Boolean = false) {
    val nav = LocalApp.current.nav
    val colors = LocalTheme.current.colors
    Section(title, footnote = footnote) {
        Card(padding = 0.dp) {
            DividedList(attendance, Space.lg) { item ->
                val hasClasses = item.totalClasses > 0
                val value = if (hasClasses) formatPercent(item.percentage, item.target) else NO_VALUE
                val outlook = describeOutlook(item)
                val note = if (!isDetailed) null else if (hasClasses) "${item.present} of ${item.totalClasses}, ${item.absent} Missed, $outlook" else outlook
                val spoken = listOfNotNull(item.subjectName, if (hasClasses) value else "No Classes Yet", note, "target ${plainNumber(item.target)}%").joinToString(", ")
                Column(Modifier.pressableRow(spoken, pressed = colors.surfacePressed) { nav.open(Place.SubjectPage(item.subjectId, SubjectTab.ATTENDANCE)) }.padding(Space.lg, 14.dp), Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                        Column(Modifier.weight(1f)) {
                            Text(item.subjectName, variant = TextVariant.BODY_SEMIBOLD)
                            if (note != null) Text(note, variant = TextVariant.SMALL, color = if (item.weather == Weather.RAIN) colors.danger else colors.textSecondary)
                        }
                        Text(value, variant = TextVariant.STAT, tabular = true)
                    }
                    Meter(if (hasClasses) item.percentage else 0.0, "${item.subjectName} attendance", target = item.target)
                }
            }
        }
    }
}

/** Every mark entered this semester, test by test. */
@Composable
private fun Marks(analytics: Analytics) {
    val app = LocalApp.current
    val marked = analytics.outlook.subjects.map { it to listTests(componentsOf(it, app.data.settings)) }.filter { (_, tests) -> tests.any { it.isMarked } }
    if (marked.isEmpty()) return EmptyState(AppIcon.SCHOOL, "No Marks Yet", "Open a subject in Grades and add its first marks.", EmptyAction("Grades") { app.nav.openTab(Tab.GRADES, GradesTab.SEMESTER) })
    for ((subject, tests) in marked) Section(subject.name) { Card(padding = 0.dp) { DividedList(tests, Space.lg) { TestBar(it) } } }
}

@Composable
private fun TestBar(test: AssessmentComponent) {
    val earned = test.earnedMarks
    val marks = if (earned == null) "Not yet" else "${formatMarks(earned)} of ${formatMarks(test.maxMarks)}"
    Column(Modifier.readAs("${test.name}, $marks").padding(Space.lg, Space.md), Arrangement.spacedBy(Space.sm)) {
        Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            Text(test.name, Modifier.weight(1f))
            Text(marks, variant = if (earned == null) TextVariant.BODY else TextVariant.BODY_SEMIBOLD, color = LocalTheme.current.colors.run { if (earned == null) textSecondary else textPrimary }, tabular = true)
        }
        if (earned != null) Meter(if (test.maxMarks > 0) earned / test.maxMarks * 100 else 0.0, "${test.name} marks")
    }
}

/** The saved results of every semester, newest first. */
@Composable
private fun Grades(analytics: Analytics) {
    val app = LocalApp.current
    val data = app.data
    val saved = analytics.semesters.filter { it.result != null }.reversed()
    if (saved.isEmpty()) return EmptyState(AppIcon.SCHOOL, "No Semester Results Yet", "Add the result of a semester and its grades show up here.", EmptyAction("Add a Result") { app.nav.openTab(Tab.GRADES, GradesTab.ALL) })
    for (item in saved) {
        val result = item.result ?: continue
        val rows = scorecardRows(item.semester, data.gradeEntries, data.subjectsOf(item.number)).filter { it.gradePoint.isNotEmpty() }
        Section("Semester ${item.number}, SGPA ${fixedDecimals(result.points, 2)}", footnote = if (rows.isEmpty()) "Only the total was saved, for ${countOf(result.credits, "credit")}." else null) {
            if (rows.isNotEmpty()) Card(padding = 0.dp) {
                DividedList(rows, Space.lg) { row ->
                    val grade = describeResult(row, data.gradeScheme, data.settings.passingMarks)
                    Box(Modifier.heightIn(min = 48.dp).readAs("${row.name}, ${grade.text}, ${grade.letter}").padding(Space.lg, Space.md), Alignment.CenterStart) { GradeLine(row.name, grade) }
                }
            }
        }
    }
}
