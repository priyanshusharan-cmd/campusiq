package com.priyanshusharan.campusiq.app.grading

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
import com.priyanshusharan.campusiq.grading.*
import com.priyanshusharan.campusiq.model.DEFAULT_GRADE_SCHEME
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.joinWithAnd
import com.priyanshusharan.campusiq.text.plainNumber

private val GradingSection.label: String
    get() = when (this) {
        GradingSection.THEORY -> "Theory"
        GradingSection.LAB -> "Lab"
        GradingSection.SCALE -> "Grades"
        GradingSection.PASS -> "Pass"
    }

private val GradingSection.intro: String
    get() = when (this) {
        GradingSection.THEORY -> "For subjects without a lab."
        GradingSection.LAB -> "For subjects with a lab."
        GradingSection.SCALE -> "Which marks earn which grade."
        GradingSection.PASS -> "When a course counts as passed."
    }

/** How the college marks its courses. */
@Composable
fun GradingSetupScreen() {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val initial = remember { app.data.gradingDraft() }
    var draft by remember { mutableStateOf(initial) }
    var section by remember { mutableStateOf(GradingSection.THEORY) }
    var showsProblems by remember { mutableStateOf(false) }
    var isReviewing by remember { mutableStateOf(false) }
    val change = remember(draft, app.data) { app.data.planGrading(draft) }
    val problem = draft.problemSection
    val losses = change?.losses.orEmpty()
    fun saveNow() = app.changeWithUndo("Grading setup saved") { it.saveGrading(draft) }
    val leave = leaveGuard(draft != initial, if (problem == null && losses.isEmpty()) ::saveNow else null)
    fun commit() {
        isReviewing = false
        saveNow()
        leave()
    }
    Screen("Grading Setup", section.intro, footer = {
        if (showsProblems && problem == section) Text("Something here needs fixing before you can save.", Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.SMALL, color = colors.danger, align = TextAlign.Center)
        Button("Save", {
            when {
                problem != null -> { showsProblems = true; section = problem }
                losses.isNotEmpty() -> isReviewing = true
                else -> commit()
            }
        }, Modifier.fillMaxWidth())
    }) {
        SegmentedControl(GradingSection.entries.map { it to it.label }, section, { section = it }, "Rules to edit")
        when (section) {
            GradingSection.THEORY, GradingSection.LAB -> {
                val isLab = section == GradingSection.LAB
                key(isLab) { RulesForm(if (isLab) draft.lab else draft.theory, isLab, showsProblems) { draft = if (isLab) draft.copy(lab = it) else draft.copy(theory = it) } }
                val untouched = change?.untouched.orEmpty()
                val note = if (untouched.isEmpty()) "Changes apply to this semester's subjects. Marks you have entered stay."
                else "${joinWithAnd(untouched)} ${if (untouched.size == 1) "has its own tests and stays" else "have their own tests and stay"} as they are."
                Text(note, Modifier.padding(horizontal = Space.gutter - Space.cardGutter), variant = TextVariant.SMALL, color = colors.textSecondary)
            }
            GradingSection.SCALE -> ScaleForm(draft.scale) { draft = draft.copy(scale = it) }
            GradingSection.PASS -> PassForm(draft.passMark, draft.scale, showsProblems) { draft = draft.copy(passMark = it) }
        }
    }
    Sheet(isReviewing, { isReviewing = false }, "Some Marks Don't Fit", "Saving these rules removes the marks below. All your other marks stay.", footer = {
        Button("Go Back and Change the Rules", { isReviewing = false }, Modifier.fillMaxWidth())
        Button("Save and Remove These Marks", ::commit, Modifier.fillMaxWidth(), ButtonStyle.DANGER)
    }) {
        for ((subject, lost) in losses) Column {
            Text(subject, variant = TextVariant.BODY_SEMIBOLD)
            lost.forEach { Text(describeLostMark(it), color = colors.textSecondary) }
        }
    }
}

/** How one kind of subject is marked: tests, assignments, lab and the final exam. */
@Composable
private fun RulesForm(rules: MarkingRules, isLab: Boolean, showsProblems: Boolean, onChange: (MarkingRules) -> Unit) {
    val problems = if (showsProblems) findRuleProblems(rules, isLab) else emptyMap()
    Section("Tests (CIE)") {
        Card {
            Column(verticalArrangement = Arrangement.spacedBy(Space.lg)) {
                Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                    NumberField("How Many", rules.tests, { onChange(rules.copy(tests = it)) }, Modifier.weight(1f), 1.0, MOST_TESTS.toDouble(), isRequired = true, error = problems[RulesField.TESTS])
                    NumberField("Best Ones Counted", rules.bestOf, { onChange(rules.copy(bestOf = it)) }, Modifier.weight(1f), 1.0, rules.tests, isRequired = true, error = problems[RulesField.BEST_OF])
                }
                NumberField("Marks for Each Test", rules.testMarks, { onChange(rules.copy(testMarks = it)) }, max = 100.0, decimals = 1, isRequired = true, hint = "What it counts for after your college reduces it, such as 20.", error = problems[RulesField.TEST_MARKS])
            }
        }
    }
    Section(if (isLab) "Assignments and Lab" else "Assignments (AAT)") {
        Card(padding = 0.dp) {
            SwitchRow("Count Assignments", rules.hasAssignment, { onChange(rules.copy(hasAssignment = it)) })
            if (rules.hasAssignment || isLab) Column(Modifier.padding(start = Space.lg, end = Space.lg, bottom = Space.lg), Arrangement.spacedBy(Space.lg)) {
                if (rules.hasAssignment) NumberField("Marks for Assignments", rules.assignmentMarks, { onChange(rules.copy(assignmentMarks = it)) }, max = 100.0, decimals = 1, isRequired = true, error = problems[RulesField.ASSIGNMENT])
                if (isLab) NumberField("Marks for the Lab", rules.labMarks, { onChange(rules.copy(labMarks = it)) }, max = 100.0, decimals = 1, isRequired = true, error = problems[RulesField.LAB])
            }
        }
    }
    Section("Final Exam (SEE)") {
        Card { NumberField("Marks for the Final Exam", rules.examMarks, { onChange(rules.copy(examMarks = it)) }, max = 100.0, decimals = 1, isRequired = true, hint = "What it counts for, such as 50, even if the paper is out of 100.", error = problems[RulesField.EXAM]) }
    }
    RulesTotal(rules, isLab)
}

/** The sum behind the rules, checked while the student types. */
@Composable
private fun RulesTotal(rules: MarkingRules, isLab: Boolean) {
    val colors = LocalTheme.current.colors
    val problem = describeTotalProblem(rules.total)
    fun text(value: Double?) = plainNumber(value ?: 0.0)
    val parts = listOfNotNull(
        "Tests, ${text(rules.bestOf)} × ${text(rules.testMarks)}" to rules.testTotal,
        if (rules.hasAssignment) "Assignments" to rules.assignmentTotal else null,
        if (isLab) "Lab" to (rules.labMarks ?: 0.0) else null,
        "Internal Total" to rules.internal,
        "Final Exam" to (rules.examMarks ?: 0.0),
    )
    Section("How It Adds Up") {
        Card(padding = 0.dp) {
            for ((label, marks) in parts) {
                Row(Modifier.fillMaxWidth().readAs("$label, ${text(marks)}").heightIn(min = 46.dp).padding(Space.lg, Space.sm), verticalAlignment = Alignment.CenterVertically) {
                    Text(label, Modifier.weight(1f), color = colors.textSecondary)
                    Text(text(marks), tabular = true)
                }
                Divider(Modifier.padding(horizontal = Space.lg))
            }
            Row(Modifier.fillMaxWidth().semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }.heightIn(min = 54.dp).padding(Space.lg, Space.sm), Arrangement.spacedBy(Space.md), Alignment.CenterVertically) {
                Icon(if (problem != null) AppIcon.ALERT_CIRCLE else AppIcon.CHECKMARK_CIRCLE, if (problem != null) colors.danger else colors.success)
                Column(Modifier.weight(1f)) {
                    Text("Total", variant = TextVariant.BODY_SEMIBOLD)
                    if (problem != null) Text(problem, variant = TextVariant.SMALL, color = colors.danger)
                }
                Text(text(rules.total), variant = TextVariant.STAT, tabular = true)
            }
        }
    }
}

/** Which marks earn which grade, highest first. */
@Composable
private fun ScaleForm(rows: List<ScaleRow>, onChange: (List<ScaleRow>) -> Unit) {
    val colors = LocalTheme.current.colors
    val problems = findScaleProblems(rows)
    val editing = rememberSheetItem<String>()
    fun add() {
        val row = newScaleRow()
        onChange(rows.dropLast(1) + row + rows.takeLast(1))
        editing.open(row.id)
    }
    fun close() {
        editing.close()
        // Grades are typed in any order, so put them back in line once one is done.
        onChange(rows.sortedByDescending { it.minMarks ?: 0.0 })
    }
    Section("Grades", footnote = "Marks are out of 100. A mark just below a grade never rounds up into it.", action = "Add a Grade" to ::add) {
        Card(padding = 0.dp) {
            DividedList(rows, Space.lg) { row ->
                val problem = problems[row.id]
                ListRow(
                    row.letter.ifEmpty { "New Grade" }, problem ?: "From ${plainNumber(row.minMarks ?: 0.0)} marks", row.points?.let { countOf(it, "point") }, hint = "Edits this grade",
                    subtitleColor = if (problem != null) colors.danger else colors.textSecondary,
                ) { editing.open(row.id) }
            }
        }
        Button("Reset to the Standard Scale", { onChange(toScaleRows(DEFAULT_GRADE_SCHEME)) }, style = ButtonStyle.SECONDARY, icon = AppIcon.REFRESH)
    }
    rows.find { it.id == editing.item }?.let { row ->
        fun update(next: ScaleRow) = onChange(rows.map { if (it.id == next.id) next else it })
        Sheet(editing.isOpen, ::close, if (row.letter.isEmpty()) "New Grade" else "Grade ${row.letter}", footer = {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                if (rows.size > FEWEST_GRADES) Button("Remove", { editing.close(); onChange(rows - row) }, Modifier.weight(1f), ButtonStyle.DANGER)
                Button("Done", ::close, Modifier.weight(1f))
            }
        }) {
            TextField("Grade", row.letter, { update(row.copy(letter = it)) }, placeholder = "Enter grade", isRequired = true, capitalization = CAPITALS, maxLength = 3)
            NumberField("Grade Points", row.points, { update(row.copy(points = it)) }, max = MAX_POINTS.toDouble(), decimals = 1, isRequired = true)
            NumberField("Starts At", row.minMarks, { update(row.copy(minMarks = it)) }, max = 100.0, decimals = 2, isRequired = true, hint = "Out of 100.", suffix = "marks")
        }
    }
}

private fun describePassMark(passMark: Double?, scale: List<ScaleRow>): String {
    val rule = "A course below ${passMark?.let { "${plainNumber(it)} marks" } ?: "this mark"} counts as a backlog."
    val lowest = lowestPass(scale)
    val start = lowest?.minMarks
    if (start == null || passMark == null || start == passMark) return rule
    return "$rule Your lowest passing grade, ${lowest.letter}, starts at ${plainNumber(start)}. In most colleges the two are the same."
}

/** The marks below which a course is a backlog. */
@Composable
private fun PassForm(passMark: Double?, scale: List<ScaleRow>, showsProblems: Boolean, onChange: (Double?) -> Unit) {
    val colors = LocalTheme.current.colors
    val current = passMark ?: 0.0
    Section(footnote = describePassMark(passMark, scale)) {
        Card {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                IconButton(AppIcon.REMOVE, "Lower the Pass Mark", { onChange(current - 1) }, Modifier.padding(top = 28.dp), background = colors.surfaceMuted, enabled = current > 0)
                NumberField("Marks Needed to Pass", passMark, onChange, Modifier.weight(1f), max = 100.0, isRequired = true, suffix = "of 100", error = if (showsProblems && passMark == null) "Enter the pass mark." else null)
                IconButton(AppIcon.ADD, "Raise the Pass Mark", { onChange(current + 1) }, Modifier.padding(top = 28.dp), background = colors.surfaceMuted, enabled = current < 100)
            }
        }
    }
}
