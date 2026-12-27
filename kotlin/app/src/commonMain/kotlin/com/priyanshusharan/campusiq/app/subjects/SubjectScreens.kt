package com.priyanshusharan.campusiq.app.subjects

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
import com.priyanshusharan.campusiq.classes.NewClass
import com.priyanshusharan.campusiq.classes.Repeat
import com.priyanshusharan.campusiq.data.removeSubject
import com.priyanshusharan.campusiq.data.updateSubject
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.subjects.*
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.transfer.*

/** Asks first, listing everything that goes. `beforeDelete` lets a screen about this subject close in time. */
fun AppModel.deleteSubject(subject: Subject, beforeDelete: () -> Unit = {}) = launch {
    val linked = data.describeSubjectData(listOf(subject))
    val question = Question("Delete ${subject.name}?", "${if (linked.isEmpty()) "" else "This also deletes its $linked. "}You cannot undo this.", "Delete Subject", isDestructive = true)
    if (!device.confirm(question)) return@launch
    beforeDelete()
    change { it.removeSubject(subject.id) }
    showToast("${subject.name} deleted")
}

/** This semester's subjects. */
@Composable
fun SubjectsScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val files = rememberFiles()
    val colors = LocalTheme.current.colors
    val subjects = app.data.activeSubjects
    var isMenuOpen by remember { mutableStateOf(false) }
    val selected = rememberSheetItem<String>()
    val semester = "Semester ${app.data.currentSemester}"
    fun add() = nav.open(Place.SubjectForm())
    Screen("Subjects", if (subjects.isEmpty()) semester else "$semester, ${countOf(subjects.sumOf { it.credits }, "credit")}", actions = if (subjects.isEmpty()) null else ({ AddButton("Add Subjects") { isMenuOpen = true } })) {
        if (subjects.isEmpty()) EmptyState(
            AppIcon.BOOK, "Add Your Subjects", "Your timetable, attendance and grades are all built on them.", EmptyAction("Add a Subject", ::add),
            listOf(EmptyAction("Import a Ready-made List") { nav.open(Place.ImportSubjects()) }),
        )
        else Card(padding = 0.dp) {
            DividedList(subjects, Space.lg) { subject ->
                Row(Modifier.padding(end = Space.xs), verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        Modifier.weight(1f).pressableRow("${subject.name}, ${describeSubject(subject)}") { nav.open(Place.SubjectPage(subject.id)) }.heightIn(min = 64.dp).padding(start = Space.lg, top = 10.dp, bottom = 10.dp),
                        Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
                    ) {
                        SubjectTile(subject)
                        Column(Modifier.weight(1f)) {
                            Text(subject.name, variant = TextVariant.BODY_SEMIBOLD)
                            Text(describeSubject(subject), variant = TextVariant.SMALL, color = colors.textSecondary)
                        }
                    }
                    IconButton(AppIcon.ELLIPSIS_HORIZONTAL, "More for ${subject.name}", { selected.open(subject.id) })
                }
            }
        }
    }
    ActionMenu(
        isMenuOpen, { isMenuOpen = false }, "Your Subjects",
        actions = listOf(
            MenuAction("Add a Subject", AppIcon.ADD, onClick = ::add),
            MenuAction("Import Subjects", AppIcon.DOWNLOAD, "From your college list or a file") { nav.open(Place.ImportSubjects()) },
            MenuAction("Export Subjects", AppIcon.SHARE, "As a file your classmates can import") { files.share(TransferKind.SUBJECTS) },
        ),
    )
    subjects.find { it.id == selected.item }?.let { subject ->
        val new = NewClass(subjectId = subject.id)
        ActionMenu(
            selected.isOpen, selected::close, subject.name,
            actions = listOfNotNull(
                MenuAction("Add a Weekly Class", AppIcon.CALENDAR) { nav.open(Place.ClassForm(new)) },
                if (subject.type == SubjectType.LAB) MenuAction("Add a Lab Class", AppIcon.FLASK) { nav.open(Place.ClassForm(new.copy(isLab = true))) } else null,
                MenuAction("Add an Extra Class", AppIcon.ADD_CIRCLE, "Happens on one date only") { nav.open(Place.ClassForm(new.copy(repeat = Repeat.ONCE, date = app.today.toString()))) },
                MenuAction("Edit Subject", AppIcon.CREATE) { nav.open(Place.SubjectForm(subject.id)) },
                MenuAction("Delete Subject", AppIcon.TRASH, isDestructive = true) { app.deleteSubject(subject) },
            ),
        )
    }
}

/** Adds a subject, or edits the one with this id. */
@Composable
fun SubjectFormScreen(place: Place.SubjectForm) {
    val app = LocalApp.current
    // Kept from when the form opened, so deleting the subject does not change the form while it closes.
    val editing = remember { place.id?.let { id -> app.data.subjects.find { it.id == id } } }
    if (place.id != null && editing == null) return Screen("Edit Subject") {
        EmptyState(AppIcon.BOOK, "This Subject Isn't Here Any More", "It may have been deleted.", EmptyAction("See Your Subjects") { app.nav.replace(Place.Subjects) })
    }
    val semester = place.semester ?: app.data.currentSemester
    val others = remember { app.data.subjects.filter { it.semesterId == (editing?.semesterId ?: semester.toString()) && it.id != place.id } }
    val initial = remember { editing?.toDraft() ?: SubjectDraft(color = pickColor(others.map { it.color })) }
    var draft by remember { mutableStateOf(initial) }
    var showsErrors by remember { mutableStateOf(false) }
    val leave = leaveGuard(draft != initial)
    val problems = validateSubject(draft, others.sumOf { it.credits }, editing?.credits ?: 0.0)
    val errors = if (showsErrors) problems else SubjectProblems()
    val preview = draft.applyTo(Subject(""))
    FormScreen(
        if (editing != null) "Edit Subject" else "Add a Subject", if (editing != null) "Save Subject" else "Add Subject",
        onSubmit = {
            if (!problems.isEmpty) showsErrors = true
            else {
                if (editing != null) app.change { data -> data.updateSubject(editing.id) { draft.applyTo(it) } }
                else {
                    val subject = draft.toSubject(semester)
                    app.change { it.copy(subjects = it.subjects + subject) }
                    app.showToast("${subject.name} added", ToastAction("Add Its Classes") { app.nav.open(Place.ClassForm(NewClass(subjectId = subject.id))) })
                }
                leave()
            }
        },
        subtitle = "Semester ${editing?.semesterId ?: semester}",
        remove = editing?.let { "Delete Subject" to { app.deleteSubject(it, leave); Unit } },
    ) {
        Card {
            Row(Modifier.readAs("Preview: ${draft.name.ifEmpty { "new subject" }}"), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
                SubjectTile(preview, 48.dp)
                Column(Modifier.weight(1f)) {
                    Text(preview.name.ifEmpty { "Your subject" }, variant = TextVariant.BODY_SEMIBOLD, color = LocalTheme.current.colors.run { if (preview.name.isEmpty()) textTertiary else textPrimary })
                    Text(describeSubject(preview), variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
                }
            }
        }
        TextField("Subject Name", draft.name, { draft = draft.copy(name = it) }, placeholder = "Enter subject name", isRequired = true, error = errors.name, capitalization = WORDS)
        TextField("Subject Code", draft.code, { draft = draft.copy(code = it) }, placeholder = "Enter subject code", capitalization = CAPITALS)
        FieldFrame("Credits", hint = "Use 0 for a course that does not count towards your SGPA.", error = errors.credits) {
            Stepper("credits", draft.credits, { draft = draft.copy(credits = it) }, 0.0, maxOf(MAX_SUBJECT_CREDITS.toDouble(), draft.credits), format = ::plainNumber)
        }
        SegmentedField("Type", listOf(SubjectType.THEORY to "Theory", SubjectType.LAB to "With Lab"), draft.type, { draft = draft.copy(type = it) })
        TextField("Teacher", draft.faculty, { draft = draft.copy(faculty = it) }, placeholder = "Enter teacher name", capitalization = WORDS)
        TextField("Description", draft.description, { draft = draft.copy(description = it) }, placeholder = "Enter a description", isMultiline = true, maxLength = 2000)
        ColorPicker(draft.color, { draft = draft.copy(color = it) })
        IconPicker(draft.icon, { draft = draft.copy(icon = it) }, draft.color) { SubjectTile(preview, 32.dp) }
    }
}

/** Fills a semester with subjects from a college's list or a file. */
@Composable
fun ImportSubjectsScreen(place: Place.ImportSubjects) {
    val app = LocalApp.current
    val files = rememberFiles()
    val colors = LocalTheme.current.colors
    val semester = place.semester ?: app.data.currentSemester
    val entry = LocalEntry.current
    var college by remember { mutableStateOf<PresetCollege?>(null) }
    var branch by remember { mutableStateOf<PresetBranch?>(null) }
    var list by remember { mutableStateOf<PresetList?>(null) }
    var chosen by remember { mutableStateOf(emptySet<PresetCourse>()) }
    var problem by remember { mutableStateOf<String?>(null) }
    val lists = branch?.lists.orEmpty().filter { semester in it.semesters }
    val ownText = app.data.profile?.branch.orEmpty()
    val own = college?.let { findOwnBranch(ownText, it.branches) }

    fun close() = entry?.let { app.nav.close(it.id) } ?: Unit
    fun goBack() {
        problem = null
        when {
            list != null && lists.size > 1 -> list = null
            branch != null -> { list = null; branch = null }
            college != null -> college = null
            else -> close()
        }
    }
    DisposableEffect(college, branch, list) {
        entry?.let { app.nav.guard(it.id, if (college == null) null else ::goBack) }
        onDispose { entry?.let { app.nav.guard(it.id, null) } }
    }
    fun pickList(next: PresetList) {
        list = next
        chosen = next.courses.filter { it.isUsuallyTaken }.toSet()
    }
    fun addByHand() {
        close()
        app.nav.open(Place.SubjectForm(semester = semester))
    }
    fun importChosen() {
        val courses = list?.courses.orEmpty().filter { it in chosen }
        if (courses.isEmpty()) {
            problem = "Tick at least one subject."
            return
        }
        val content = SemesterContent(semester, toImportedSubjects(courses))
        app.launch {
            // The list on screen already shows what is added. Only replacing something needs a question.
            if (app.data.subjectsOf(semester).isNotEmpty() && !app.device.confirm(app.data.replacementQuestion(content))) return@launch
            app.change { it.replaceSemester(content) }
            app.showToast("${countOf(courses.size, "subject")} added")
            close()
        }
    }

    val title = "Import Subjects"
    val inCollege = college
    val inBranch = branch
    val inList = list
    @Composable
    fun Problem() = problem?.let { Text(it, Modifier.semantics { liveRegion = LiveRegionMode.Polite }.padding(horizontal = Space.gutter - Space.cardGutter), variant = TextVariant.SMALL, color = colors.danger) } ?: Unit
    when {
        inCollege == null -> Screen(title, "Into semester $semester") {
            Section("Your College") {
                Card(padding = 0.dp) { DividedList(presetColleges, Space.lg) { item -> ListRow(item.name, countOf(item.branches.size, "branch", "branches"), icon = AppIcon.SCHOOL) { college = item } } }
            }
            Section("Not Listed?") {
                RowGroup(
                    { ListRow("Choose a File", "One that was exported from CampusIQ", icon = AppIcon.DOCUMENT_TEXT) { problem = null; files.import(null, semester, { problem = it }, ::close) } },
                    { ListRow("Add Them Yourself", icon = AppIcon.CREATE, onClick = ::addByHand) },
                )
                Problem()
            }
        }
        inBranch == null -> Screen(title, inCollege.name) {
            Section("Your Branch", footnote = "You will see the list for semester $semester.") {
                Card(padding = 0.dp) {
                    // The student's own branch comes first, so most people pick the top row.
                    DividedList(inCollege.branches.sortedByDescending { it === own }, Space.lg) { item ->
                        ListRow(item.name, if (item === own) "Matches your profile" else null) {
                            branch = item
                            // Most semesters have one list, so there is nothing to choose.
                            item.lists.filter { semester in it.semesters }.singleOrNull()?.let(::pickList)
                        }
                    }
                }
            }
        }
        inList == null -> Screen(title, "${inCollege.name}, ${inBranch.name}") {
            if (lists.isEmpty()) EmptyState(AppIcon.LIST, "No List for Semester $semester", "Your college has no ready-made list for it.", EmptyAction("Add Them Yourself", ::addByHand))
            else Section("Your List") {
                Card(padding = 0.dp) { DividedList(lists, Space.lg) { item -> ListRow(item.name, "${countOf(item.courses.size, "subject")}, ${countOf(item.courses.sumOf { it.credits }, "credit")}") { pickList(item) } } }
            }
        }
        else -> Screen(title, "${inBranch.name}, ${inList.name}", footer = {
            Problem()
            Button(if (chosen.isEmpty()) "Add Subjects" else "Add ${countOf(chosen.size, "subject")}", ::importChosen, Modifier.fillMaxWidth(), size = ButtonSize.LG)
        }) {
            if (own != null && own !== inBranch) Text("Your profile says $ownText. These are ${inBranch.name} subjects.", Modifier.padding(horizontal = Space.gutter - Space.cardGutter))
            val hasOptional = inList.courses.any { it.credits == 0 }
            Section("Pick What You Take", footnote = if (hasOptional) "Courses with no credits start unticked. Tick the ones you take. You can rename a course after adding it." else null) {
                Card(padding = 0.dp) {
                    DividedList(inList.courses, Space.lg) { course ->
                        val isChosen = course in chosen
                        val credits = countOf(course.credits, "credit")
                        Row(
                            Modifier.fillMaxWidth().pressableRow("${course.name}, $credits", role = Role.Checkbox, selected = isChosen, pressed = colors.surfacePressed) {
                                problem = null
                                chosen = if (isChosen) chosen - course else chosen + course
                            }.heightIn(min = 60.dp).padding(Space.lg, 10.dp),
                            Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
                        ) {
                            Tick(isChosen)
                            Column(Modifier.weight(1f)) {
                                Text(course.name, variant = TextVariant.BODY_SEMIBOLD)
                                Text("${course.code}, $credits", variant = TextVariant.SMALL, color = colors.textSecondary)
                            }
                        }
                    }
                }
            }
        }
    }
}
