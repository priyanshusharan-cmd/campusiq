package com.priyanshusharan.campusiq.app.grades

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
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.sp
import com.priyanshusharan.campusiq.app.form.*
import com.priyanshusharan.campusiq.app.subjects.deleteSubject
import com.priyanshusharan.campusiq.attendance.TrendPoint
import com.priyanshusharan.campusiq.grading.*
import com.priyanshusharan.campusiq.model.*
import com.priyanshusharan.campusiq.reports.SemesterOutlook
import com.priyanshusharan.campusiq.reports.semesterOutlook
import com.priyanshusharan.campusiq.subjects.MAX_SEMESTER_CREDITS
import com.priyanshusharan.campusiq.text.*
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.ThemeColors
import com.priyanshusharan.campusiq.theme.mix
import com.priyanshusharan.campusiq.transfer.Question
import kotlin.math.ceil
import kotlin.math.floor

private fun two(value: Double) = fixedDecimals(value, 2)
private fun one(value: Double) = fixedDecimals(value, 1)

/** The SGPA the student is aiming for and what it takes. Kept above the two parts of Grades, so switching does not reset it. */
@Stable
private class TargetPlan {
    var chosen by mutableStateOf<Double?>(null)
    var style by mutableStateOf(PlanStyle.EVEN)
}

@Composable
fun GradesScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val outlook = remember(app.data) { app.data.semesterOutlook() }
    val plan = remember { TargetPlan() }
    var part by remember { mutableStateOf(GradesTab.SEMESTER) }
    LaunchedEffect(nav.gradesTab) {
        nav.gradesTab?.let { part = it }
        nav.gradesTab = null
    }
    if (part == GradesTab.ALL) {
        BackHandler(LocalIsFront.current) { part = GradesTab.SEMESTER }
        AllSemesters(outlook, onBack = { part = GradesTab.SEMESTER }) { sgpa ->
            plan.chosen = sgpa
            part = GradesTab.SEMESTER
            app.showToast("Your plan now aims for ${one(sgpa)}")
        }
        return
    }
    fun openScorecard() = nav.open(Place.Scorecard(outlook.number))
    Screen("Grades", isTab = true, actions = {
        when {
            outlook.isFinished -> Button("Edit Results", ::openScorecard, size = ButtonSize.SM)
            outlook.projection.basis == ScoreBasis.FINAL -> Button("Save Results", ::openScorecard, size = ButtonSize.SM)
            outlook.subjects.isNotEmpty() -> Button("Analytics", { nav.open(Place.Analytics) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
        }
    }) { ThisSemester(outlook, plan) { part = GradesTab.ALL } }
}

/** Where this semester is heading and what the student has to score. */
@Composable
private fun ThisSemester(outlook: SemesterOutlook, plan: TargetPlan, onShowAll: () -> Unit) {
    val app = LocalApp.current
    val projection = outlook.projection
    fun openSubject(id: String) = app.nav.open(Place.SubjectMarks(id))
    if (outlook.subjects.isEmpty() && !outlook.isFinished) {
        EmptyState(AppIcon.SCHOOL, "No Subjects Yet", "Add your semester ${outlook.number} subjects and their marks to see what you need in the finals.", EmptyAction("Subjects") { app.nav.open(Place.Subjects) })
        CgpaRow(onShowAll)
        return
    }
    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        if (outlook.isFinished) {
            FigureSummary(projection.value?.let(::two), "Semester ${outlook.number} SGPA", "your final result")
            SemesterResults(outlook)
        } else {
            FigureSummary(projection.value?.let(::formatEstimate), "Expected SGPA", describeProjection(projection))
            SubjectForecasts(outlook.needs, ::openSubject)
            Box(Modifier.padding(horizontal = Space.gutter - Space.cardGutter)) { BarKey(outlook.needs) }
        }
        CgpaRow(onShowAll)
    }
    // With every mark in there is nothing left to plan.
    if (projection.best != null && projection.basis != ScoreBasis.FINAL) PlanCard(outlook, plan, ::openSubject)
}

/** A subject's name with its grade at the end of the line: "Data Structures … heading for 86 A". */
@Composable
internal fun GradeLine(name: String, grade: GradeText) {
    val colors = LocalTheme.current.colors
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(Space.md)) {
        Text(name, Modifier.weight(1f).alignByBaseline(), variant = TextVariant.BODY_SEMIBOLD)
        Text(grade.text, Modifier.alignByBaseline(), variant = TextVariant.DETAIL, color = if (grade.isProblem) colors.danger else colors.textSecondary, tabular = true)
        Text(grade.letter, Modifier.alignByBaseline(), variant = TextVariant.STAT)
    }
}

@Composable
private fun SemesterResults(outlook: SemesterOutlook) {
    val data = LocalApp.current.data
    val rows = scorecardRows(outlook.semester, data.gradeEntries, outlook.subjects)
    if (rows.isEmpty()) Text("Only the total was saved. Press Edit results to add them by subject.", Modifier.padding(horizontal = Space.gutter - Space.cardGutter), variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
    else Card(padding = 0.dp) {
        DividedList(rows, Space.lg) { row ->
            val grade = describeResult(row, data.gradeScheme, data.settings.passingMarks)
            Box(Modifier.heightIn(min = 48.dp).readAs("${row.name}, ${grade.text}, ${grade.letter}").padding(Space.lg, Space.md), Alignment.CenterStart) { GradeLine(row.name, grade) }
        }
    }
}

/** What a subject could still gain. */
private fun gainColor(colors: ThemeColors): Rgb = mix(colors.surface, colors.rainDrop, 0.32)

/** The circle that shows where a subject is heading. */
@Composable
private fun BarMarker(modifier: Modifier = Modifier) {
    val colors = LocalTheme.current.colors
    Box(modifier.size(18.dp).clip(CircleShape).background(colors.surface.toColor()).border(4.dp, colors.textPrimary.toColor(), CircleShape))
}

/** Where a subject is heading, on the way to the most it can still reach. Both out of 100. */
@Composable
private fun RangeBar(expected: Double?, possible: Double, label: String) = BoxWithConstraints(Modifier.fillMaxWidth().height(10.dp).clearAndSetSemantics {
    contentDescription = label
    progressBarRangeInfo = ProgressBarRangeInfo(floor(expected ?: 0.0).toFloat().coerceIn(0f, 100f), 0f..100f)
}) {
    val colors = LocalTheme.current.colors
    val width = maxWidth
    fun share(value: Double) = (value / 100).coerceIn(0.0, 1.0).toFloat()
    @Composable
    fun bar(part: Float, color: Rgb) = Box(Modifier.width(width * part).fillMaxHeight().clip(CircleShape).background(color.toColor()))
    bar(1f, colors.track)
    bar(share(possible), gainColor(colors))
    if (expected != null) {
        bar(share(expected), colors.sun)
        BarMarker(Modifier.requiredSize(18.dp).offset(x = width * share(expected) - 9.dp))
    }
}

/** What the circle and the colours on the bars stand for. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun BarKey(needs: List<SubjectNeeds>) = FlowRow(horizontalArrangement = Arrangement.spacedBy(Space.lg), verticalArrangement = Arrangement.spacedBy(Space.xs)) {
    val colors = LocalTheme.current.colors
    for ((part, label) in barKey(needs)) {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            val swatch = when (part) {
                BarPart.EXPECTED -> colors.sun
                BarPart.GAIN -> gainColor(colors)
                BarPart.LOST -> colors.track
                BarPart.MARKER -> null
            }
            if (swatch == null) BarMarker() else Box(Modifier.size(24.dp, 10.dp).clip(CircleShape).background(swatch.toColor()))
            Text(label, variant = TextVariant.SMALL, color = colors.textSecondary)
        }
    }
}

/** Where every subject is heading, and how much is still open. */
@Composable
private fun SubjectForecasts(needs: List<SubjectNeeds>, onOpen: (String) -> Unit) = Card(padding = 0.dp) {
    Column(Modifier.padding(top = 6.dp, bottom = Space.sm)) {
        DividedList(needs, Space.lg) { item ->
            val grade = describeExpected(item)
            val name = item.subject.name
            val spoken = "$name, ${grade.text}${if (item.expected != null) ", grade ${grade.letter}" else ""}. ${formatMarks(item.secured)} marks so far, ${formatMarks(item.possible)} at best."
            Column(Modifier.pressableRow(spoken, "Opens its marks") { onOpen(item.subject.id) }.padding(start = Space.lg, end = Space.lg, top = 11.dp, bottom = 14.dp), Arrangement.spacedBy(Space.md)) {
                GradeLine(name, grade)
                RangeBar(item.expected?.percent, item.possible, "$name, expected marks out of 100")
            }
        }
    }
}

private val PlanStyle.label get() = if (this == PlanStyle.EVEN) "Spread Evenly" else "Easiest Way"

/** What the chosen way of planning asks of the student. */
private val PlanStyle.detail: String
    get() = if (this == PlanStyle.EVEN) "Score about the same share of the remaining marks in every subject." else "Score the fewest marks in total. Some subjects need more, others only a pass."

/** An SGPA to aim for, how to spread the work, and the marks each subject then needs. */
@Composable
private fun PlanCard(outlook: SemesterOutlook, plan: TargetPlan, onOpen: (String) -> Unit) {
    val colors = LocalTheme.current.colors
    val best = outlook.projection.best ?: 0.0
    val limit = targetLimit(best)
    val target = minOf(plan.chosen ?: suggestTarget(outlook.projection.value, best), limit)
    val result = remember(outlook, target, plan.style) { planSemester(outlook.needs, target, plan.style) }
    val open = result.goals.filter { it.needs.open > 0 }
    val onlyFinals = open.isNotEmpty() && open.all { it.needs.lastTest != null }
    Section(if (onlyFinals) "What You Need in the Finals" else "What You Still Need", footnote = describeLostTarget(plan.chosen?.takeIf { it > limit }, limit)) {
        Card(padding = 0.dp) {
            Column(Modifier.padding(start = Space.lg, end = Space.lg, top = Space.md, bottom = Space.lg), Arrangement.spacedBy(Space.md)) {
                Text("Choose the SGPA you want. Each subject then shows the marks it still needs.", variant = TextVariant.SMALL, color = colors.textSecondary)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Target SGPA", Modifier.weight(1f), variant = TextVariant.BODY_SEMIBOLD)
                    Stepper("target SGPA", target, { plan.chosen = it }, minOf(LOWEST_TARGET, limit), limit, TARGET_STEP, ::one)
                }
                SegmentedControl(PlanStyle.entries.map { it to it.label }, plan.style, { plan.style = it }, "How to spread the work")
                Text(plan.style.detail, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.SMALL, color = colors.textSecondary)
            }
            for ((needs, goal) in result.goals) {
                Divider(Modifier.padding(horizontal = Space.lg))
                val grade = describeGoal(needs, goal)
                Box(Modifier.pressableRow("${needs.subject.name}, ${grade.text} ${grade.letter}", "Opens its marks", pressed = colors.surfacePressed) { onOpen(needs.subject.id) }.heightIn(min = 48.dp).padding(Space.lg, Space.md), Alignment.CenterStart) {
                    GradeLine(needs.subject.name, grade)
                }
            }
        }
    }
}

/** The CGPA so far. Opens every semester behind it. */
@Composable
private fun CgpaRow(onClick: () -> Unit) {
    val data = LocalApp.current.data
    val count = data.semesters.count { semesterResult(it, data.gradeEntries) != null }
    val title = if (count > 0) "CGPA After ${countOf(count, "semester")}" else "Add Earlier Semesters"
    Card(padding = 0.dp, onClick = onClick, label = if (count > 0) "$title, ${two(data.cgpa)}" else title) {
        Row(Modifier.heightIn(min = 54.dp).padding(Space.lg, Space.md), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
            Text(title, Modifier.weight(1f), variant = TextVariant.BODY_SEMIBOLD)
            if (count > 0) Text(two(data.cgpa), variant = TextVariant.STAT, tabular = true)
            Icon(AppIcon.CHEVRON_FORWARD, LocalTheme.current.colors.textTertiary, size = 18.dp)
        }
    }
}

/** The CGPA, how each semester added to it, and what a higher one takes. */
@Composable
private fun AllSemesters(outlook: SemesterOutlook, onBack: () -> Unit, onPlan: (Double) -> Unit) {
    val data = LocalApp.current.data
    val semesters = remember(data) { listSemesters(data.semesters, data.gradeEntries, outlook.number) }
    val results = semesters.count { it.result != null }
    Screen("All Semesters", isTab = true, onBack = onBack) {
        FigureSummary(
            if (results > 0) two(data.cgpa) else null, if (results > 0) "CGPA After ${countOf(results, "semester")}" else "No CGPA Yet",
            if (results == 0) "Open a semester below to add its result" else "roughly ${one(cgpaToPercentage(data.cgpa))}%, colleges differ",
        )
        SgpaTrend(semesters)
        SemesterList(semesters)
        CgpaPlanner(semesters, outlook, onPlan)
    }
}

/** SGPA per semester. Needs two results, because one point is not a trend. */
@Composable
fun SgpaTrend(semesters: List<SemesterSummary>) {
    val points = semesters.mapNotNull { item -> item.result?.let { TrendPoint("Sem ${item.number}", it.points) } }
    if (points.size < 2) return
    Section("SGPA by Semester") {
        Card {
            // Room under the lowest point, so a small change does not look like a crash.
            TrendChart(
                points, min = (floor(points.minOf { it.value }) - 1).coerceAtLeast(0.0), max = ceil(points.maxOf { it.value }), format = ::two, height = 140.0,
                summary = "SGPA by semester. ${points.joinToString(". ") { "${it.label}, ${two(it.value)}" }}.",
            )
        }
    }
}

private fun describeSemester(item: SemesterSummary): String {
    val result = item.result ?: return if (item.isCurrent) "In progress" else "Add your result"
    val isPartial = !isScorecardComplete(item.semester?.sgpaSubjects.orEmpty())
    return listOfNotNull(if (isPartial) "Some results missing" else gpaLabel(result.points), "${plainNumber(result.credits)} credits", if (item.isCurrent) "this semester" else null).joinToString(", ")
}

/** Every semester with its SGPA. Each opens its scorecard. */
@Composable
private fun SemesterList(semesters: List<SemesterSummary>) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val managing = rememberSheetItem<SemesterSummary>()
    fun open(number: Int) = app.nav.open(Place.Scorecard(number))
    Section("Semesters") {
        Card(padding = 0.dp) {
            DividedList(semesters, Space.lg) { item ->
                val title = "Semester ${item.number}"
                val description = describeSemester(item)
                val sgpa = item.result?.let { two(it.points) }
                Row(Modifier.padding(end = Space.xs), verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        Modifier.weight(1f).pressableRow(listOfNotNull(title, sgpa?.let { "SGPA $it" }, description).joinToString(", "), "Opens its scorecard", pressed = colors.surfacePressed) { open(item.number) }
                            .heightIn(min = 64.dp).padding(start = Space.lg, end = Space.xs, top = 10.dp, bottom = 10.dp),
                        Arrangement.spacedBy(Space.md), Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f), Arrangement.spacedBy(1.dp)) {
                            Text(title, variant = TextVariant.BODY_SEMIBOLD)
                            Text(description, variant = TextVariant.SMALL, color = if (sgpa != null || item.isCurrent) colors.textSecondary else colors.primary)
                        }
                        Text(sgpa ?: NO_VALUE, variant = TextVariant.STAT, tabular = true, color = if (sgpa != null) colors.textPrimary else colors.textTertiary)
                    }
                    if (sgpa != null) IconButton(AppIcon.ELLIPSIS_HORIZONTAL, "More for $title", { managing.open(item) }) else Spacer(Modifier.width(MIN_TOUCH))
                }
            }
        }
    }
    managing.item?.let { item ->
        ActionMenu(
            managing.isOpen, managing::close, "Semester ${item.number}",
            actions = listOf(
                MenuAction("Open Scorecard", AppIcon.CREATE) { open(item.number) },
                MenuAction("Delete Result", AppIcon.TRASH, isDestructive = true) { app.deleteResult(item) },
            ),
        )
    }
}

private fun AppModel.deleteResult(item: SemesterSummary) = launch {
    val semester = item.semester ?: return@launch
    val entries = data.gradeEntries.count { it.semesterId == semester.id }
    val rows = maxOf(semester.sgpaSubjects?.size ?: 0, entries)
    val lost = listOfNotNull(item.result?.let { "its SGPA of ${two(it.points)}" }, if (rows > 0) countOf(rows, "subject result") else null).joinToString(" and ")
    val question = Question("Delete the Semester ${item.number} Result?", "This deletes $lost and changes your CGPA. Your subjects, classes and attendance stay.", "Delete Result", isDestructive = true)
    if (!device.confirm(question)) return@launch
    changeWithUndo("Semester ${item.number} result deleted") { data ->
        val kept = data.semesters.filter { it.id != semester.id }
        // The current semester keeps an empty record, which the app needs for its plans.
        val empty = Semester(semester.id, semester.name, semester.number, semester.startDate, semester.endDate, isCurrent = true)
        data.copy(semesters = if (item.isCurrent) kept + empty else kept, gradeEntries = data.gradeEntries.filter { it.semesterId != semester.id })
    }
}

private const val LOWEST_CGPA = 4.0

private fun describeCgpaPlan(plan: CgpaPlan, target: Double, best: Double): String = when (plan.status) {
    CgpaPlan.Status.SAFE -> "Your CGPA stays at ${one(target)} or above whatever you score this semester."
    CgpaPlan.Status.REACHABLE -> "You need an SGPA of ${two(plan.requiredSgpa)} this semester. The best still possible is ${two(best)}."
    CgpaPlan.Status.OUT_OF_REACH -> "Not possible this semester. Even with an SGPA of ${two(best)}, the best still possible, your CGPA would be ${two(plan.highestCgpa)}."
}

/** From a CGPA the student wants to the SGPA this semester has to bring. `onPlan` makes an SGPA the target of this semester's plan. */
@Composable
private fun CgpaPlanner(semesters: List<SemesterSummary>, outlook: SemesterOutlook, onPlan: (Double) -> Unit) {
    if (outlook.isFinished) return
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val results = semesters.filter { !it.isCurrent }.mapNotNull { it.result }
    val best = outlook.projection.best
    Section("Target CGPA") {
        if (results.isEmpty() || best == null) {
            val hint = if (results.isEmpty()) "Add the result of an earlier semester to see what this one has to bring." else "Add your subjects and their credits for this semester to see what it has to bring."
            Text(hint, Modifier.padding(horizontal = Space.gutter - Space.cardGutter), color = colors.textSecondary)
            return@Section
        }
        val target = app.data.settings.targetCGPA.takeIf { it >= LOWEST_CGPA } ?: suggestCgpaTarget(calcCgpa(results))
        val plan = planCgpa(results, outlook.subjects.sumOf { it.credits }, target, best)
        // Rounded up to a step of the target, so reaching it is always enough.
        val sgpa = minOf(ceil(plan.requiredSgpa * 10 - 1e-9) / 10, targetLimit(best))
        Card {
            Column(verticalArrangement = Arrangement.spacedBy(Space.md)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("After This Semester", Modifier.weight(1f), variant = TextVariant.BODY_SEMIBOLD)
                    Stepper("target CGPA", target, { next -> app.change { it.copy(settings = it.settings.copy(targetCGPA = next)) } }, LOWEST_CGPA, 10.0, 0.1, ::one)
                }
                Text(describeCgpaPlan(plan, target, best), Modifier.semantics { liveRegion = LiveRegionMode.Polite }, color = colors.textSecondary)
                if (plan.status == CgpaPlan.Status.REACHABLE) Button("Plan for ${one(sgpa)} This Semester", { onPlan(sgpa) }, style = ButtonStyle.SECONDARY)
            }
        }
    }
}

private val MARKS_PATTERN = Regex("""^\d{0,3}(\.\d{0,2})?$""")

/** A small number box for lists of marks, where a labelled field in every row would be too much. */
@Composable
private fun MarkInput(label: String, value: Double?, onChange: (Double?) -> Unit, hasProblem: Boolean, focus: FocusRequester = remember { FocusRequester() }) {
    val theme = LocalTheme.current
    val colors = theme.colors
    val manager = LocalFocusManager.current
    var isFocused by remember { mutableStateOf(false) }
    // Keeps partial input such as "8." while it is being typed.
    var draft by remember { mutableStateOf<TextFieldValue?>(null) }
    val shape = RoundedCornerShape(12.dp)
    val border = if (hasProblem) colors.danger else if (isFocused) colors.primary else colors.border
    val text = value?.let(::plainNumber).orEmpty()
    BasicTextField(
        draft ?: TextFieldValue(text),
        onValueChange = { next ->
            val typed = next.text.replace(',', '.')
            if (!MARKS_PATTERN.matches(typed)) return@BasicTextField
            val hasChanged = typed != (draft?.text ?: text)
            draft = next.copy(text = typed)
            if (hasChanged) onChange(typed.toDoubleOrNull())
        },
        Modifier.width(66.dp).focusRequester(focus).onFocusChanged {
            if (it.isFocused && !isFocused) draft = TextFieldValue(text, TextRange(0, text.length))
            if (!it.isFocused) draft = null
            isFocused = it.isFocused
        }.semantics { contentDescription = label },
        textStyle = TextStyle(colors.textPrimary.toColor(), TextVariant.BODY_SEMIBOLD.size.sp, TextVariant.BODY_SEMIBOLD.weight, fontFamily = theme.fonts, fontFeatureSettings = "tnum", textAlign = TextAlign.Center),
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { manager.clearFocus() }),
        cursorBrush = SolidColor(colors.primary.toColor()),
    ) { field ->
        Box(Modifier.clip(shape).border(1.5.dp, border.toColor(), shape).heightIn(min = MIN_TOUCH).padding(horizontal = 6.dp), Alignment.Center) {
            if (text.isEmpty() && draft?.text.isNullOrEmpty()) Text(NO_VALUE, color = colors.textTertiary)
            field()
        }
    }
}

/** Everything about one subject's marks: enter them, try out targets, and see what they lead to. */
@Composable
fun SubjectMarksScreen(id: String) {
    val app = LocalApp.current
    val subject = app.data.subjects.find { it.id == id }
    if (subject != null) return SubjectMarksEditor(subject)
    Screen("Marks") {
        EmptyState(AppIcon.SCHOOL, "This Subject Isn't Here", "It may have been deleted. Your other subjects are on the Grades screen.", EmptyAction("Open Grades") { app.nav.openTab(Tab.GRADES) })
    }
}

@Composable
private fun SubjectMarksEditor(subject: Subject) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val scheme = app.data.gradeScheme
    val settings = app.data.settings
    val initial = remember { SubjectMarks(componentsOf(subject, settings), subject.targets) }
    var components by remember { mutableStateOf(initial.components) }
    var draft by remember { mutableStateOf(createDraft(initial)) }
    var showsProblems by remember { mutableStateOf(false) }
    val current = applyDraft(components, draft)
    val problems = findMarkProblems(components, draft)
    val hasChanges = components != initial.components || draft != createDraft(initial)
    fun saveNow() = app.change { it.saveMarks(subject.id, current) }
    val leave = leaveGuard(hasChanges, if (problems.isEmpty()) ::saveNow else null, asks = false)
    val needs = subjectNeeds(subject.copy(components = current.components, targetMarks = current.targets), scheme, settings)
    val expected = needs.expected
    val hasError = showsProblems && problems.isNotEmpty()

    Screen(
        subject.name, describeCourse(ScorecardRow("", code = subject.code, credits = plainNumber(subject.credits))),
        footer = {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.md), verticalAlignment = Alignment.CenterVertically) {
                val outcome = if (hasError) "Check the marks in red" else if (expected != null) "${formatMarks(expected.percent)} of 100, ${withArticle(expected.grade.gradeLetter)}" else "No marks yet"
                Text(outcome, Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.BODY_SEMIBOLD, color = if (hasError) colors.danger else colors.textPrimary, tabular = true)
                Button("Save Marks", {
                    if (problems.isNotEmpty()) showsProblems = true
                    else {
                        saveNow()
                        leave()
                    }
                })
            }
        },
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            FigureSummary(
                expected?.let { formatMarks(it.percent) }, if (expected != null) "${if (needs.open == 0.0) "You have" else "Heading for"} ${withArticle(expected.grade.gradeLetter)}" else "No Marks Yet",
                if (expected != null) "out of 100, ${basisWords(expected.basis)}" else capitalise(basisWords(null)),
            )
            ScoreRange(needs)
        }
        val groups = groupTests(components)
        groups.forEachIndexed { index, group ->
            Section(group.title, footnote = listOfNotNull(group.note, HOW_TO.takeIf { index == groups.lastIndex }).joinToString(" ").ifEmpty { null }) {
                Card(padding = 0.dp) {
                    DividedList(group.tests, Space.lg) { test -> MarkRow(test, draft[test.id] ?: TestDraft(), if (showsProblems) problems[test.id] else null) { draft = draft + (test.id to it) } }
                }
            }
        }
        if (needs.open > 0) GradeNeeds(needs, scheme)
        if (expected != null) {
            val credits = app.data.subjects.filter { it.semesterId == subject.semesterId }.sumOf { it.credits }
            SgpaEffectSection(sgpaEffect(subject.credits, credits, expected.grade, scheme), expected.percent)
        }
        if (!followsRules(components, settings, subject.type == SubjectType.LAB)) {
            RulesNotice(subject, current) {
                components = it.components
                draft = createDraft(it)
            }
        }
    }
}

/** Offers to rebuild the tests from the college's rules when they differ. */
@Composable
private fun RulesNotice(subject: Subject, current: SubjectMarks, onReplace: (SubjectMarks) -> Unit) {
    val app = LocalApp.current
    fun apply() = app.launch {
        val migrated = migrateMarks(current, app.data.settings, subject.type == SubjectType.LAB)
        val question = Question(
            "Some Marks Will Be Removed", "Your grading setup has no place for:\n\n${migrated.lost.joinToString("\n", transform = ::describeLostMark)}\n\nNothing is saved until you press Save.", "Remove Them", isDestructive = true,
        )
        if (migrated.lost.isEmpty() || app.device.confirm(question)) onReplace(migrated.marks)
    }
    Column(Modifier.padding(horizontal = Space.gutter - Space.cardGutter), Arrangement.spacedBy(Space.md)) {
        Text("These tests are different from the ones in your grading setup.", variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
        Button("Use My Grading Setup", ::apply, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
    }
}

/** From the marks already safe to the highest total still possible, with the grade at each point. */
@Composable
private fun ScoreRange(needs: SubjectNeeds) {
    val expected = needs.expected
    val points = listOf(
        Triple("Safe Now", formatMarks(needs.secured), needs.options.first().grade.gradeLetter),
        Triple("Heading For", expected?.let { formatMarks(it.percent) } ?: NO_VALUE, expected?.grade?.gradeLetter.orEmpty()),
        Triple("At Best", formatMarks(needs.possible), needs.options.last().grade.gradeLetter),
    )
    Card {
        Column(Modifier.padding(top = Space.xs), Arrangement.spacedBy(Space.lg)) {
            RangeBar(expected?.percent, needs.possible, "Expected marks out of 100")
            Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                for ((label, marks, grade) in points) {
                    Column(Modifier.weight(1f).readAs("$label: ${if (marks == NO_VALUE) "No Marks Yet" else "$marks, grade $grade"}")) {
                        Text("$marks $grade".trim(), variant = TextVariant.STAT, tabular = true)
                        Text(label, variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
                    }
                }
            }
        }
    }
}

private class TestGroup(val title: String, val note: String?, val tests: MutableList<AssessmentComponent>)

private const val HOW_TO = "Type a mark you have, or drag to try what you are aiming for."

private fun describeGroup(group: AssessmentComponent): String {
    val total = "for up to ${formatMarks(group.weight)} marks"
    return when (val best = group.bestOf) {
        null -> "All of them count, $total."
        1 -> "Only your best one counts, $total."
        else -> "Your best $best count, $total."
    }
}

/** Best-of groups stand on their own; single tests next to each other share a block. */
private fun groupTests(components: List<AssessmentComponent>): List<TestGroup> {
    val groups = mutableListOf<TestGroup>()
    var singles: TestGroup? = null
    for (component in components) {
        if (component.type == ComponentType.GROUPED) {
            groups += TestGroup(component.name, describeGroup(component), component.tests.toMutableList())
            singles = null
        } else singles?.tests?.add(component) ?: TestGroup(if (groups.isEmpty()) "Marks" else "Other Marks", null, mutableListOf(component)).let {
            singles = it
            groups += it
        }
    }
    return groups
}

/** One test: its mark by typing or dragging, and a tick once the student has it. */
@Composable
private fun MarkRow(test: AssessmentComponent, draft: TestDraft, problem: String?, onChange: (TestDraft) -> Unit) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val focus = remember { FocusRequester() }
    val shown = minOf(draft.marks ?: 0.0, test.maxMarks)
    val state = if (draft.isDone) "I Have This Mark" else if (draft.marks == null) "No Mark Yet" else "I'm Aiming for This"
    // Only worth saying when a paper out of 100 counts for less, or more.
    val adds = if (draft.marks != null && test.maxMarks != test.weight && test.maxMarks > 0) "adds ${formatMarks(shown / test.maxMarks * test.weight)} of ${formatMarks(test.weight)}" else null
    Column(Modifier.padding(start = Space.lg, end = Space.lg, top = Space.md, bottom = Space.xs)) {
        Row(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalAlignment = Alignment.CenterVertically) {
            Row(
                Modifier.weight(1f).pressableRow("I have my ${test.name} mark", role = Role.Checkbox, selected = draft.isDone) {
                    app.haptic(Haptic.SELECTION)
                    onChange(draft.copy(isDone = !draft.isDone))
                    if (!draft.isDone && draft.marks == null) focus.requestFocus()
                }.heightIn(min = MIN_TOUCH),
                Arrangement.spacedBy(Space.md), Alignment.CenterVertically,
            ) {
                if (draft.isDone) Icon(AppIcon.CHECKMARK_CIRCLE, colors.primary, size = 24.dp)
                else Box(Modifier.size(24.dp).padding(2.5.dp).border(1.9.dp, colors.textTertiary.toColor(), CircleShape))
                Column(Modifier.weight(1f)) {
                    Text(test.name, variant = TextVariant.BODY_SEMIBOLD)
                    Text(problem ?: listOfNotNull(state, adds).joinToString(", "), variant = TextVariant.SMALL, color = if (problem != null) colors.danger else colors.textSecondary)
                }
            }
            MarkInput("${test.name}, out of ${formatMarks(test.maxMarks)}", draft.marks, { onChange(typeMark(draft, it)) }, problem != null, focus)
            Text("of ${formatMarks(test.maxMarks)}", Modifier.widthIn(min = 38.dp), variant = TextVariant.SMALL, color = colors.textSecondary, tabular = true)
        }
        SliderTrack(shown, { onChange(draft.copy(marks = it)) }, 0.0, test.maxMarks, 0.5, "${test.name} marks", if (draft.marks == null) colors.cloud else colors.primary) { "${formatMarks(it)} of ${formatMarks(test.maxMarks)}" }
    }
}

/** What every passing grade takes in the marks that are left, highest grade first. */
@Composable
private fun GradeNeeds(needs: SubjectNeeds, scheme: GradeScheme) {
    val highest = needs.options.last().grade.gradePoints
    val outOfReach = scheme.boundaries.filter { it.gradePoints > highest }.map { it to "Out of reach" }
    val withinReach = needs.options.map { it.grade to if (it.needed == 0.0) "Already safe" else "${formatMarks(it.needed)} of ${formatMarks(needs.open)}" }
    val rows = (outOfReach + withinReach).filter { it.first.gradePoints > 0 }.sortedByDescending { it.first.gradePoints }
    Section("What Each Grade Needs", footnote = needs.lastTest?.let { "Marks in $it." } ?: "Marks in everything that is left, together.") {
        Card(padding = 0.dp) {
            DividedList(rows, Space.lg) { (grade, text) ->
                Row(Modifier.fillMaxWidth().readAs("${grade.gradeLetter}, $text").heightIn(min = 46.dp).padding(Space.lg, Space.sm), Arrangement.spacedBy(Space.md), Alignment.CenterVertically) {
                    Text(grade.gradeLetter, Modifier.weight(1f), variant = TextVariant.BODY_SEMIBOLD)
                    Text(text, color = LocalTheme.current.colors.textSecondary, tabular = true)
                }
            }
        }
    }
}

/** What this subject means for the whole semester. `expected` is out of 100. */
@Composable
private fun SgpaEffectSection(effect: SgpaEffect?, expected: Double) {
    if (effect == null) return Section("Effect on Your SGPA") {
        Text("This subject has no credits, so it doesn't change your SGPA.", Modifier.padding(horizontal = Space.gutter - Space.cardGutter), color = LocalTheme.current.colors.textSecondary)
    }
    val lost = effect.most - effect.adds
    Section("Effect on Your SGPA", footnote = if (lost > 0) "You're ${formatMarks(100 - expected)} marks and ${two(lost)} SGPA short of the most this subject can give." else "This subject gives you all it can.") {
        StatRow(listOf(Stat("It Adds", two(effect.adds)), Stat("At Most", two(effect.most)), Stat("One Grade Lower", effect.oneGradeLower?.let { "−${two(it)}" } ?: NO_VALUE)))
    }
}

private class Figure(val value: String?, val title: String, val detail: String)

/** The SGPA while typing, and what it covers. */
private fun figureOf(draft: ScorecardDraft, passingMarks: Double): Figure {
    val summary = summarizeScorecard(draft.rows, passingMarks)
    val isReported = summary.sgpa == null && draft.reported.sgpa != null
    val value = summary.sgpa ?: draft.reported.sgpa ?: return Figure(null, "No Results Yet", "Type the SGPA or your marks below")
    val missing = if (isReported) 0 else draft.rows.count { (wholeTextNumber(it.credits) ?: 0.0) > 0 && it.totalMarks.isEmpty() && it.gradePoint.isEmpty() }
    val detail = listOfNotNull(
        countOf(if (isReported) draft.reported.credits ?: 0.0 else summary.totalCredits, "credit"),
        if (summary.backlogCount > 0) countOf(summary.backlogCount, "backlog") else null,
        if (missing > 0) "${countOf(missing, "result")} missing" else null,
    ).joinToString(", ")
    return Figure(two(value), "${if (isReported) "Reported SGPA" else "SGPA"}, ${gpaLabel(value).lowercase()}", detail)
}

private const val LAST_SEMESTER = 20

/** The results of one semester. */
@Composable
fun ScorecardScreen(number: Int) {
    val app = LocalApp.current
    if (number !in 1..LAST_SEMESTER) return Screen("Scorecard") {
        EmptyState(AppIcon.SCHOOL, "There Is No Such Semester", "Pick one of your semesters on the Grades screen.", EmptyAction("Open Grades") { app.nav.openTab(Tab.GRADES, GradesTab.ALL) })
    }
    val data = app.data
    val scheme = data.gradeScheme
    val passing = data.settings.passingMarks
    val initial = remember { data.scorecardDraft(number) }
    val isPrefilled = remember { initial.rows != scorecardRows(data.semesters.find { it.number == number }, data.gradeEntries, data.subjectsOf(number)) }
    var draft by remember { mutableStateOf(initial) }
    var start by remember { mutableStateOf(initial) }
    var showsProblems by remember { mutableStateOf(false) }
    var isMenuOpen by remember { mutableStateOf(false) }
    val editing = rememberSheetItem<String>()

    // Subjects can be added or deleted from here, on a screen of their own.
    val subjects = data.subjectsOf(number)
    var known by remember { mutableStateOf(subjects.mapTo(mutableSetOf()) { it.id }.toSet()) }
    LaunchedEffect(subjects) {
        val ids = subjects.mapTo(mutableSetOf()) { it.id }
        val gone = known - ids
        fun follow(from: ScorecardDraft) = from.copy(rows = mergeScorecardRows(from.rows.filter { it.id !in gone }, subjects.filter { it.id !in known && it.id !in from.hidden }))
        draft = follow(draft)
        start = follow(start)
        known = ids
    }

    val problems = findScorecardProblems(draft.rows, draft.reported)
    fun saveNow() = app.changeWithUndo("Semester $number saved") { it.saveScorecard(number, draft) }
    val leave = leaveGuard(draft != start || isPrefilled && draft != initial, if (problems.isEmpty) ::saveNow else null)
    fun edit(id: String, change: (ScorecardRow) -> ScorecardRow) { draft = draft.copy(rows = draft.rows.map { if (it.id == id) change(it) else it }) }
    fun addSubject() = app.nav.open(Place.SubjectForm(semester = number))

    val figure = figureOf(draft, passing)
    Screen("Semester $number", actions = { IconButton(AppIcon.ELLIPSIS_HORIZONTAL, "More for This Semester", { isMenuOpen = true }) }, footer = {
        Button("Save", {
            if (!problems.isEmpty) showsProblems = true
            else {
                saveNow()
                leave()
            }
        }, Modifier.fillMaxWidth())
    }) {
        FigureSummary(figure.value, figure.title, figure.detail)
        // Typing a total is the quickest way to add a semester, until there are results that say more.
        @Composable
        fun total() = Section(if (draft.rows.isEmpty()) "From Your Marksheet" else "Or Just the Total", footnote = "Enough for your CGPA. Results by subject replace it once you add them.") {
            Card {
                Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                    NumberField("SGPA", draft.reported.sgpa, { draft = draft.copy(reported = draft.reported.copy(sgpa = it)) }, Modifier.weight(1f), max = 10.0, decimals = 2, placeholder = "Enter SGPA", error = if (showsProblems) problems.sgpa else null)
                    NumberField("Credits", draft.reported.credits, { draft = draft.copy(reported = draft.reported.copy(credits = it)) }, Modifier.weight(1f), max = 60.0, decimals = 1, placeholder = "Enter credits", error = if (showsProblems) problems.credits else null)
                }
            }
        }
        if (draft.rows.isEmpty()) total()
        val note = when {
            draft.rows.isEmpty() -> "Their marks work out the SGPA for you."
            isPrefilled -> "Filled in from your marks. Press Save to keep them."
            else -> "Marks are out of 100. You can save now and add missing ones later."
        }
        Section(if (draft.rows.isEmpty()) "Or Add Results by Subject" else countOf(draft.rows.size, "subject"), footnote = note, action = "Add Subject" to ::addSubject) {
            if (draft.rows.isNotEmpty()) Card(padding = 0.dp) {
                DividedList(draft.rows, Space.lg) { row ->
                    key(row.id) { ResultRow(row, scheme, passing, if (showsProblems) problems.rows[row.id] else null, { marks -> edit(row.id) { it.with(resultFromMarks(marks, scheme)) } }) { editing.open(row.id) } }
                }
            }
            val hidden = draft.hidden.count { id -> subjects.any { it.id == id } }
            if (hidden > 0) Button("Bring Back ${countOf(hidden, "subject")} Taken Off", { draft = data.showHidden(draft, number) }, style = ButtonStyle.SECONDARY)
        }
        if (draft.rows.isNotEmpty() && !hasGradedCourse(draft.rows)) total()
    }
    draft.rows.find { it.id == editing.item }?.let { row ->
        ResultSheet(row, scheme, editing.isOpen, editing::close, { edit(row.id, it) }, onRemove = {
            val before = draft
            editing.close()
            draft = draft.copy(rows = draft.rows.filter { it.id != row.id }, hidden = draft.hidden + row.id)
            app.showToast("${row.name} taken off this scorecard", ToastAction("Undo") {
                val at = before.rows.indexOf(row).coerceAtMost(draft.rows.size)
                draft = draft.copy(rows = draft.rows.toMutableList().apply { add(at, row) }, hidden = draft.hidden - row.id)
            })
        }, onDelete = data.subjects.find { it.id == row.id }?.let { subject -> { app.deleteSubject(subject, editing::close) } })
    }
    ActionMenu(
        isMenuOpen, { isMenuOpen = false }, "Semester $number",
        actions = listOf(
            MenuAction("Add a Subject", AppIcon.ADD, onClick = ::addSubject),
            MenuAction("Import Subjects", AppIcon.DOWNLOAD, "From your college or a file") { app.nav.open(Place.ImportSubjects(number)) },
            MenuAction("Clear All Results", AppIcon.REFRESH, isDestructive = true, enabled = draft.rows.isNotEmpty()) {
                app.launch {
                    val question = Question("Clear All Results?", "This empties the marks and grades of ${countOf(draft.rows.size, "subject")} on this screen. Nothing changes until you save.", "Clear Results", isDestructive = true)
                    if (app.device.confirm(question)) draft = draft.copy(rows = draft.rows.map { it.with(NO_RESULT) })
                }
            },
        ),
    )
}

/** One course: type its marks, read its grade. */
@Composable
private fun ResultRow(row: ScorecardRow, scheme: GradeScheme, passingMarks: Double, problem: String?, onMarks: (Double?) -> Unit, onEdit: () -> Unit) {
    val colors = LocalTheme.current.colors
    val grade = resultGrade(row, scheme, passingMarks)
    val isBacklog = grade?.isBacklog == true
    Row(Modifier.heightIn(min = 68.dp).padding(start = Space.lg, end = Space.xs, top = Space.sm, bottom = Space.sm), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(row.name.ifEmpty { "Unnamed subject" }, variant = TextVariant.BODY_SEMIBOLD)
            Text(problem ?: listOfNotNull(describeCourse(row), if (isBacklog) "backlog" else null).joinToString(", "), variant = TextVariant.SMALL, color = if (problem != null || isBacklog) colors.danger else colors.textSecondary)
        }
        MarkInput("${row.name} marks, out of 100", wholeTextNumber(row.totalMarks), onMarks, problem != null)
        val spoken = if (grade == null) "No grade yet" else "Grade ${grade.letter}, ${plainNumber(grade.points)} points"
        Text(grade?.letter ?: NO_VALUE, Modifier.widthIn(min = 34.dp).semantics { contentDescription = spoken }, variant = TextVariant.STAT, align = TextAlign.Center)
        IconButton(AppIcon.CREATE, "Edit ${row.name}", onEdit, Modifier.offset(x = -Space.xs))
    }
}

/** The parts of a result that rarely change: its grade without marks, name, code and credits, and taking it away. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ResultSheet(row: ScorecardRow, scheme: GradeScheme, visible: Boolean, onClose: () -> Unit, onChange: ((ScorecardRow) -> ScorecardRow) -> Unit, onRemove: () -> Unit, onDelete: (() -> Unit)?) =
    Sheet(visible, onClose, row.name.ifEmpty { "Result" }, "Changes here only affect this scorecard.", footer = { Button("Done", onClose, Modifier.fillMaxWidth()) }) {
        FieldFrame("Grade", hint = if (row.totalMarks.isNotEmpty()) "Worked out from the marks. Picking one here clears them." else "Pick one if your marksheet shows no marks.") {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                for (grade in scheme.boundaries) Chip(grade.gradeLetter, { onChange { it.with(resultFromGrade(grade)) } }, selected = wholeTextNumber(row.gradePoint) == grade.gradePoints)
            }
        }
        TextField("Subject Name", row.name, { name -> onChange { it.copy(name = name) } }, placeholder = "Enter subject name")
        Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            TextField("Subject Code", row.code, { code -> onChange { it.copy(code = code) } }, Modifier.weight(1f), placeholder = "Enter subject code", capitalization = KeyboardCapitalization.Characters)
            NumberField("Credits", wholeTextNumber(row.credits), { credits -> onChange { it.copy(credits = credits?.let(::plainNumber).orEmpty()) } }, Modifier.weight(1f), max = MAX_SEMESTER_CREDITS, decimals = 1)
        }
        Button("Take Off This Scorecard", onRemove, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY, icon = AppIcon.REMOVE_CIRCLE)
        if (onDelete != null) Button("Delete the Subject Everywhere", onDelete, Modifier.fillMaxWidth(), ButtonStyle.DANGER, icon = AppIcon.TRASH)
    }
