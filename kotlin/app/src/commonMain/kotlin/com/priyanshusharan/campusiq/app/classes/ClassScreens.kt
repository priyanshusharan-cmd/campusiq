package com.priyanshusharan.campusiq.app.classes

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
import com.priyanshusharan.campusiq.app.timetable.deleteClass
import com.priyanshusharan.campusiq.classes.*
import com.priyanshusharan.campusiq.data.markAttendance
import com.priyanshusharan.campusiq.data.undo as undoTo
import com.priyanshusharan.campusiq.model.*
import com.priyanshusharan.campusiq.schedule.*
import com.priyanshusharan.campusiq.text.countOf

/** Monday to Sunday in one row, one tap each. */
@Composable
private fun WeekdayField(value: Int?, onChange: (Int) -> Unit, error: String?) = FieldFrame("Day", isRequired = true, error = error) {
    val colors = LocalTheme.current.colors
    val shape = RoundedCornerShape(Corner.lg)
    Row(Modifier.semantics { contentDescription = "Day"; selectableGroup() }, Arrangement.spacedBy(6.dp)) {
        for (day in 0..6) {
            val isSelected = day == value
            val border = if (isSelected) colors.primary else if (error != null) colors.danger else colors.border
            Box(
                Modifier.weight(1f).pressableRow(dayNameOf(day), role = Role.RadioButton, selected = isSelected) { onChange(day) }.clip(shape)
                    .background((if (isSelected) colors.primary else colors.surface).toColor()).border(1.5.dp, border.toColor(), shape).heightIn(min = 50.dp),
                Alignment.Center,
            ) { Text(dayNameOf(day).take(3), variant = TextVariant.SMALL_SEMIBOLD, color = if (isSelected) colors.onPrimary else colors.textPrimary, maxLines = 1, maxScale = 1.2f) }
        }
    }
}

private val CountsFrom.label get() = if (this == CountsFrom.TODAY) "Today" else "Semester Start"
private val CountsFrom.hint get() = if (this == CountsFrom.TODAY) "Your attendance so far stays as it is." else "Past weeks count as attended until you mark the ones you missed."

/** Adds or edits a class: weekly or one-off, lecture or lab. */
@Composable
fun ClassFormScreen(place: Place.ClassForm) {
    val app = LocalApp.current
    val data = app.data
    val subjects = data.activeSubjects
    val today = app.today.toString()
    // Kept from when the form opened, so deleting the class does not change the form while it closes.
    val editing = remember { place.editId?.let { id -> data.timetable.find { it.id == id } } }
    if (place.editId != null && editing == null) return Screen("Edit Class") {
        EmptyState(AppIcon.CALENDAR, "This Class Isn't in Your Timetable", "It may have been deleted or replaced by an import.", EmptyAction("Open Timetable") { app.nav.openTab(Tab.TIMETABLE) })
    }
    if (subjects.isEmpty()) return Screen("Add a Class") {
        EmptyState(AppIcon.BOOK, "Add a Subject First", "Every class belongs to a subject. Once it's there, you can add its classes.", EmptyAction("Subjects") { app.nav.open(Place.Subjects) })
    }

    fun find(id: String) = subjects.find { it.id == id }
    var initial by remember { mutableStateOf(if (editing != null) toClassDraft(editing, find(editing.subjectId)) else data.newClassDraft(place.new, today)) }
    var draft by remember { mutableStateOf(initial) }
    var showsErrors by remember { mutableStateOf(false) }
    val leave = leaveGuard(draft != initial)
    val context = data.classFormContext(today, editing)
    val found = validateClass(draft, context)
    val errors = if (showsErrors) found else emptyMap()
    val subject = find(draft.subjectId)
    val hours = data.settings.collegeHours

    /** Saves a valid form and turns the timetable to it. Otherwise shows what is wrong. */
    fun save(): Boolean {
        if (subject == null || found.isNotEmpty()) {
            showsErrors = true
            return false
        }
        val entry = toEntry(draft, subject.color)
        val day = entry.date?.let(::parseDate) ?: weekDates(app.timetableDate?.takeIf { it.first == app.today }?.second ?: app.today, startsOnSunday = false)[entry.dayOfWeek]
        app.timetableDate = app.today to day
        app.change { it.saveClass(draft, subject, editing, app.now) }
        return true
    }

    fun saveAndAddAnother() {
        val before = app.data
        val text = if (subject != null && found.isEmpty()) describeAdded(toEntry(draft, subject.color)) else ""
        if (!save()) return
        val after = app.data
        // The form stays open, so nothing else says that the class was saved.
        app.showToast(text, ToastAction("Undo") { app.change { it.undoTo(before, after) } })
        // The same subject and room, ready for its next day and time.
        draft = draft.copy(day = null, startTime = "", endTime = "")
        initial = draft
        showsErrors = false
    }

    val isEditing = editing != null
    val isLab = draft.type == ClassType.LAB
    FormScreen(
        if (isEditing) "Edit Class" else "Add a Class", if (isEditing) "Save Class" else "Add Class", { if (save()) leave() },
        subtitle = if (!isEditing) null else if (draft.repeat == Repeat.WEEKLY) "Repeats every week" else "Extra class, only once",
        another = if (isEditing) null else "Save and Add Another" to ::saveAndAddAnother,
        remove = if (editing == null) null else "Delete Class" to {
            app.deleteClass(editing.id)
            leave()
        },
    ) {
        if (!isEditing) SegmentedControl(listOf(Repeat.WEEKLY to "Weekly Class", Repeat.ONCE to "Extra Class"), draft.repeat, { draft = draft.copy(repeat = it) }, "How often it takes place")
        val choices = subjects.filter { !place.labsOnly || it.type == SubjectType.LAB }.ifEmpty { subjects }
        SubjectField(choices, draft.subjectId, errors[ClassField.SUBJECT]) { id -> draft = suggestDetails(draft, id, data.timetable).copy(subjectId = id, faculty = find(id)?.faculty.orEmpty(), color = "") }
        if (draft.repeat == Repeat.WEEKLY) WeekdayField(draft.day, { draft = draft.copy(day = it) }, errors[ClassField.DAY])
        else DateTimeField(
            PickerMode.DATE, "Date", draft.date, { draft = draft.copy(date = it) }, isRequired = true, error = errors[ClassField.DATE],
            min = data.profile?.semesterStartDate.orEmpty(), max = data.profile?.semesterEndDate.orEmpty(),
        )
        Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            DateTimeField(PickerMode.TIME, "Starts", draft.startTime, { next -> moveStart(Hours(draft.startTime, draft.endTime), next).let { draft = draft.copy(startTime = it.startTime, endTime = it.endTime) } }, Modifier.weight(1f), isRequired = true, error = errors[ClassField.START])
            DateTimeField(PickerMode.TIME, "Ends", draft.endTime, { draft = draft.copy(endTime = it) }, Modifier.weight(1f), isRequired = true, error = errors[ClassField.END])
        }
        errors[ClassField.OVERLAP]?.let { message ->
            FormError(message, Modifier.offset(y = -Space.md))
            findWeeklyClash(draft, context)?.let { clash ->
                Button("Cancel ${find(clash.subjectId)?.name ?: "that class"} That Day", { app.change { it.markAttendance(clash.subjectId, draft.date, AttendanceStatus.CANCELLED, clash.id) } }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
            }
        }
        if (showsErrors && isOutsideCollegeHours(draft, hours)) Button("Change College Timings", { app.nav.open(Place.CollegeTimings) }, style = ButtonStyle.SECONDARY, size = ButtonSize.SM)
        if (draft.repeat == Repeat.WEEKLY && changesPastWeeks(draft.day, editing, data.profile?.bounds, today)) {
            SegmentedField("Counts From", listOf(CountsFrom.TODAY, CountsFrom.SEMESTER_START).map { it to it.label }, draft.countsFrom, { draft = draft.copy(countsFrom = it) }, draft.countsFrom.hint)
        }
        SegmentedField("Type", listOf(ClassType.LECTURE to "Lecture", ClassType.LAB to "Lab"), draft.type, { draft = draft.copy(type = it) })
        TextField(if (isLab) "Lab and Batch" else "Room", draft.room, { draft = draft.copy(room = it) }, placeholder = if (isLab) "Enter lab and batch" else "Enter room number", capitalization = WORDS)
        if (subject != null) {
            TextField("Teacher", draft.faculty, { draft = draft.copy(faculty = it) }, placeholder = "Enter teacher name", hint = "Saved for all ${subject.name} classes.", capitalization = WORDS)
            ColorPicker(draft.color.ifEmpty { subject.color }, { draft = draft.copy(color = it) }, "Colour in the Timetable")
        }
    }
}

/** Picks one of this semester's subjects. */
@Composable
private fun SubjectField(subjects: List<Subject>, value: String, error: String?, onChange: (String) -> Unit) = Select(
    "Subject", "Choose a subject", value, subjects.map { Choice(it.id, it.name, it.code.ifEmpty { null }) { SubjectTile(it, 32.dp) } }, onChange, isRequired = true, error = error,
)

/** This semester's classes, subject by subject. */
@Composable
fun ClassListScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val groups = groupClassesBySubject(app.data.activeSubjects, app.data.timetable)
    if (groups.isEmpty()) return Screen("Classes") {
        EmptyState(AppIcon.BOOK, "Add Your Subjects First", "Then add the classes of each one, or import a whole timetable.", EmptyAction("Subjects") { nav.open(Place.Subjects) })
    }
    Screen("Classes", "${countClasses(groups.sumOf { it.classes.size })} in ${countOf(groups.size, "subject")}", actions = { AddButton("Add a Class") { nav.open(Place.ClassForm()) } }, gap = Space.lg) {
        for (group in groups) {
            Card(padding = 0.dp) {
                ListRow(group.subject.name, describeSubjectClasses(group), leading = { SubjectTile(group.subject) })
                for (entry in group.classes) {
                    Divider(Modifier.padding(horizontal = Space.lg))
                    ListRow(describeClassDay(entry), describeClass(entry), leading = { Spacer(Modifier.width(40.dp)) }, hint = "Edits this class") { nav.open(Place.ClassForm(editId = entry.id)) }
                }
            }
        }
    }
}
