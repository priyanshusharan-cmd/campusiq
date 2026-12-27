package com.priyanshusharan.campusiq.app.assistant

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.ai.changes.*
import com.priyanshusharan.campusiq.app.form.*
import com.priyanshusharan.campusiq.app.shell.*
import com.priyanshusharan.campusiq.app.theme.*
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.data.undo
import com.priyanshusharan.campusiq.schedule.localNow
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.subjectColors
import com.priyanshusharan.campusiq.app.form.Choice as Option

private class OpenRow(val section: Section, val index: Int, val isNew: Boolean = false)

/** Matches what the save rules accept. */
private const val MAX_SEMESTER = 20.0

/** Everything the assistant wants to change: what needs a look first, then the rest. Nothing is saved before the button. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun ReviewScreen(place: Place.Review) {
    val app = LocalApp.current
    val entry = LocalEntry.current
    val colors = LocalTheme.current.colors
    val chat = place.chat
    // What is saved now, so that nothing newer is overwritten.
    val saved = remember { app.data }
    var options by remember { mutableStateOf(ReviewOptions(chat.draftOf(place.messageId)?.semester ?: saved.currentSemester)) }
    var draft by remember { mutableStateOf(linkSubjects(chat.draftOf(place.messageId) ?: ActionDraft(), saved, options.semester)) }
    // Every edit is kept with the chat, so nothing is lost by closing the review.
    fun update(next: ActionDraft) {
        draft = next
        chat.updateDraft(place.messageId, next)
    }

    val problems = remember(draft, options) { findProblems(draft, saved, options, localNow()) }
    val plan = remember(draft, options) { try { saved.planChanges(draft.checked(), options.semester, localNow(), options.replaceWeekly, options.replaceDated) } catch (problem: ActionProblem) { problem } }
    val summary = (plan as? ChangePlan)?.summary.orEmpty()
    val blocker = (plan as? ActionProblem)?.message
    val batches = openBatches(draft)
    val labs = openLabMatches(draft)
    val editor = rememberSheetItem<OpenRow>()
    var onlyProblems by remember { mutableStateOf(false) }
    var saveError by remember { mutableStateOf<String?>(null) }

    val total = draft.count
    val questions = problems.size + labs.size + if (batches.isEmpty()) 0 else 1
    // Clashes with the old timetable have one answer, not one for each class.
    val canReplaceOld = !options.replaceWeekly && countClashes(problems) > 1

    fun save() {
        if (blocker != null) {
            saveError = toReadable(blocker)
            return
        }
        try {
            val now = localNow()
            val before = app.data
            val done = before.applyChanges(draft, options.semester, now, options.replaceWeekly, options.replaceDated, saved)
            app.change { done.data }
            val after = app.data
            chat.markSaved(place.messageId, draft, done.summary)
            val final = draft
            app.showToast(describeSaved(final, app.data.currentSemester), ToastAction("Undo") {
                app.change { it.undo(before, after) }
                chat.markUndone(place.messageId, final)
            })
            if (entry != null) app.nav.close(entry.id)
            // The screen that was opened to read one photo is done.
            if (app.nav.stack.lastOrNull()?.place is Place.ReadPhoto) app.nav.close()
        } catch (problem: ActionProblem) {
            saveError = problem.message
        }
    }

    @Composable
    fun ProposedRow(section: Section, index: Int, problem: RowProblem? = null) {
        val text = describeRow(draft, section, index, saved)
        ListRow(
            text.title, if (problem != null) describeProblem(draft, problem) else text.note, subtitleColor = if (problem != null) colors.danger else colors.textSecondary,
            hint = "Opens it to edit or leave out",
        ) { editor.open(OpenRow(section, index)) }
    }

    Screen(
        "Check Changes", gap = Space.lg,
        footer = {
            saveError?.let { Text(it, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.SMALL, color = colors.danger) }
            val wide = Modifier.fillMaxWidth()
            when {
                batches.isNotEmpty() -> Text("Choose your batch above. Then you can save.", wide, variant = TextVariant.SMALL, color = colors.textSecondary, align = TextAlign.Center)
                canReplaceOld -> Button("Replace My Old Timetable", { options = options.copy(replaceWeekly = true) }, wide, size = ButtonSize.LG)
                problems.isNotEmpty() -> Button("Fix ${countOf(problems.size, "problem")} First", { problems.first().let { editor.open(OpenRow(it.section, it.index)) } }, wide, size = ButtonSize.LG)
                else -> Button(if (total == 1) "Save This Change" else "Save All $total", ::save, wide, size = ButtonSize.LG, enabled = total > 0)
            }
        },
    ) {
        FigureSummary((if (questions > 0) questions else total).toString(), if (questions == 0) "ready to save" else if (questions == 1) "needs a look" else "need a look", describeContents(draft).ifEmpty { "Nothing left to save" })
        OptionsCard(draft, options, countClashes(problems), hasOldClasses = saved.subjectsOf(options.semester).let { subjects -> saved.timetable.any { entry -> subjects.any { it.id == entry.subjectId } } }, saved.profile?.currentSemester, { options = it }, ::update)
        if (batches.isNotEmpty()) QuestionCard("Which batch are you in?", "Some labs run at the same time for different batches. Only yours are added.") {
            for (batch in batches) Button("Batch $batch", { update(chooseBatch(draft, batch)) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
        }
        if (draft.notes.isNotEmpty()) Card {
            Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                Text("Good to Know", variant = TextVariant.BODY_SEMIBOLD)
                for (note in draft.notes) Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Icon(AppIcon.INFORMATION_CIRCLE, colors.textSecondary, size = 18.dp)
                    Text(note, Modifier.weight(1f), variant = TextVariant.SMALL, color = colors.textSecondary)
                }
            }
        }
        for (match in labs) QuestionCard("Is “${match.label}” part of ${match.subject}?", if (match.count == 1) "Used in one class" else "Used in ${match.count} classes") {
            Button("Yes", { update(confirmLabMatch(draft, match)) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
            Button("No, Choose Another", { editor.open(OpenRow(Section.CLASSES, draft.classes.indexOfFirst { it.mappedFrom == match.label })) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
        }
        if (problems.isNotEmpty()) Section("Needs a Look", action = (if (onlyProblems) "Show All" else "Only These") to { onlyProblems = !onlyProblems }) {
            Card(padding = 0.dp) { DividedList(problems, Space.lg) { ProposedRow(it.section, it.index, it) } }
        }
        if (!onlyProblems || problems.isEmpty()) for (group in groupRows(draft)) {
            val good = group.rows.filter { index -> problems.none { it.section == group.section && it.index == index } }
            if (good.isNotEmpty()) Section(group.title) { Card(padding = 0.dp) { DividedList(good, Space.lg) { ProposedRow(group.section, it) } } }
        }
        if (draft.subjects.isNotEmpty() || draft.classes.isNotEmpty()) FlowRow(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
            Button("Add a Subject", { update(addSubjectRow(draft)); editor.open(OpenRow(Section.SUBJECTS, draft.subjects.lastIndex, isNew = true)) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM, icon = AppIcon.ADD)
            if (draft.classes.isNotEmpty()) Button("Add a Class", { update(addClassRow(draft)); editor.open(OpenRow(Section.CLASSES, draft.classes.lastIndex, isNew = true)) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM, icon = AppIcon.ADD)
        }
        if (summary.isNotEmpty() || draft.message.isNotEmpty()) RowGroup(
            if (summary.isEmpty()) null else ({ Disclosure("Exactly What Will Change") { summary.forEach { Text(it, variant = TextVariant.SMALL, color = colors.textSecondary) } } }),
            if (draft.message.isEmpty()) null else ({ Disclosure("Note from the Assistant") { Text(draft.message, color = colors.textSecondary) } }),
        )
    }

    val row = editor.item
    if (row != null && row.index in 0..<draft.sizeOf(row.section)) key(row) {
        val fields = fieldsOf(draft, row.section, row.index, saved)
        var values by remember { mutableStateOf(readRow(draft, row.section, row.index)) }
        val title = remember { describeRow(draft, row.section, row.index, saved).title }
        val problem = remember { problems.find { it.section == row.section && it.index == row.index }?.message }
        fun close() {
            editor.close()
            saveError = null
        }
        Sheet(
            // Nothing is applied until "Done", so closing the sheet undoes the edit.
            editor.isOpen, { close(); if (row.isNew) update(removeRow(draft, row.section, row.index)) }, title, problem,
            footer = {
                Button("Done", { close(); update(editRow(draft, row.section, row.index, values, saved, options.semester)) }, Modifier.fillMaxWidth())
                Button("Don't Include This", { close(); update(removeRow(draft, row.section, row.index)) }, Modifier.fillMaxWidth(), ButtonStyle.DANGER)
            },
        ) {
            val names = (saved.subjectsOf(options.semester).map { it.name } + draft.subjects.map { it.name }).filter { it.isNotEmpty() }.distinct().sortedBy { it.lowercase() }.map { Option(it, it) }
            val byId = saved.subjectsOf(options.semester).map { Option(it.id, it.name) }
            Column(verticalArrangement = Arrangement.spacedBy(Space.lg)) {
                for (field in fields) {
                    // The start and the end of a class belong together, so they share a line.
                    val pair = if (field.key == "start") fields.find { it.key == "end" } else null
                    if (field.key == "end" && fields.any { it.key == "start" }) continue
                    Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                        for (item in listOfNotNull(field, pair)) Box(Modifier.weight(1f)) { FieldEditor(item, values[item.key].orEmpty(), names, byId, isNarrow = pair != null) { values = values + (item.key to it) } }
                    }
                }
            }
        }
    }
}

/** One question whose answer settles several rows. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun QuestionCard(title: String, detail: String, answers: @Composable () -> Unit) = Card {
    Text(title, variant = TextVariant.BODY_SEMIBOLD)
    Text(detail, variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
    FlowRow(Modifier.padding(top = Space.md), Arrangement.spacedBy(Space.sm), Arrangement.spacedBy(Space.sm)) { answers() }
}

/** Where the changes go, and what they replace. */
@Composable
private fun OptionsCard(draft: ActionDraft, options: ReviewOptions, clashes: Int, hasOldClasses: Boolean, currentSemester: Int?, onChange: (ReviewOptions) -> Unit, onUpdate: (ActionDraft) -> Unit) {
    val onlyMarks = draft.attendance.size + draft.attendanceRanges.size == draft.count
    if (!dependsOnSemester(draft) || (onlyMarks && options.semester == currentSemester)) return
    // A marksheet of an earlier semester is normal, a timetable of another one is easily a mistake.
    val isElsewhere = draft.classes.size + draft.subjects.size > 0 && currentSemester != null && options.semester != currentSemester
    val canReplace = draft.classes.isNotEmpty() && hasOldClasses
    RowGroup(
        {
            ListRow(
                "Semester", if (isElsewhere) "You are in semester $currentSemester, so you won't see these classes and subjects yet" else null, subtitleColor = LocalTheme.current.colors.danger,
                trailing = { Stepper("semester", options.semester.toDouble(), { onChange(options.copy(semester = it.toInt())); onUpdate(draft.copy(semester = it.toInt())) }, min = 1.0, max = MAX_SEMESTER) },
            )
        },
        if (!canReplace) null else ({
            val adding = if (clashes == 0) "Now: added to your old classes" else "Now: $clashes new ${if (clashes == 1) "class clashes" else "classes clash"} with old ones"
            SwitchRow("Replace My Timetable", options.replaceWeekly, { onChange(options.copy(replaceWeekly = it)) }, if (options.replaceWeekly) "Your old weekly classes are removed" else adding)
        }),
        if (!canReplace || !options.replaceWeekly) null else ({ SwitchRow("Replace Extra Classes Too", options.replaceDated, { onChange(options.copy(replaceDated = it)) }, "The ones on a single date") }),
        if (draft.reportedSgpa == null || draft.results.isNotEmpty()) null else ({
            Row(Modifier.padding(Space.lg), Arrangement.spacedBy(Space.md)) {
                NumberField("SGPA", draft.reportedSgpa, { onUpdate(draft.copy(reportedSgpa = it)) }, Modifier.weight(1f), max = 10.0, decimals = 2)
                NumberField("Credits", draft.reportedCredits, { onUpdate(draft.copy(reportedCredits = it)) }, Modifier.weight(1f), max = 100.0, decimals = 1)
            }
        }),
    )
}

/** Choices with short labels fit in one row. */
private const val SEGMENTS = 3
private val NO_SUBJECTS = NoChoices("No Subjects Yet", "Close this and add the missing subject first.", null)

/** A value the assistant wrote that matches no choice stays visible until it is replaced. */
private fun withCurrent(options: List<Option<String>>, value: String) = if (value.isEmpty() || options.any { it.value == value }) options else listOf(Option(value, value)) + options

/** The right control for one value of a proposed change. */
@Composable
private fun FieldEditor(field: ReviewField, value: String, subjects: List<Option<String>>, savedSubjects: List<Option<String>>, isNarrow: Boolean, onChange: (String) -> Unit) {
    val label = field.label
    when (val kind = field.kind) {
        is FieldKind.Text -> TextField(label, value, onChange, isMultiline = kind.isLong, maxLength = if (kind.isLong) 1000 else 400)
        is FieldKind.Number -> NumberField(label, value.toDoubleOrNull(), { onChange(it?.let(::plainNumber).orEmpty()) }, min = kind.min, max = kind.max, decimals = kind.decimals)
        is FieldKind.Date, is FieldKind.Time -> Column(horizontalAlignment = Alignment.End) {
            val isTime = kind is FieldKind.Time
            DateTimeField(if (isTime) PickerMode.TIME else PickerMode.DATE, label, value, onChange, isNarrow = isNarrow)
            val isOptional = (kind as? FieldKind.Time)?.isOptional ?: (kind as? FieldKind.Date)?.isOptional ?: false
            if (isOptional && value.isNotEmpty()) Button("Clear", { onChange("") }, Modifier.padding(top = Space.sm), ButtonStyle.SECONDARY, ButtonSize.SM)
        }
        is FieldKind.SubjectName -> Select(label, "Choose a subject", value, withCurrent(listOfNotNull(kind.all?.let { Option("", it) }) + subjects, value), onChange, empty = NO_SUBJECTS)
        FieldKind.SavedSubject -> Select(label, "Choose a subject", value, savedSubjects, onChange, empty = NO_SUBJECTS)
        is FieldKind.OneOf -> kind.choices.map { it.value to it.label }.let { choices ->
            if (choices.size > SEGMENTS) ChipField(label, choices, value, onChange) else SegmentedField(label, choices, value, onChange)
        }
        FieldKind.Color -> ColorPicker(value, onChange, label)
        FieldKind.Icon -> FieldFrame(label) { IconPicker(value, onChange, subjectColors.first()) {} }
    }
}
