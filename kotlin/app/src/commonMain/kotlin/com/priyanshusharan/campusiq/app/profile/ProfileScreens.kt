package com.priyanshusharan.campusiq.app.profile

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
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.grading.describeProjection
import com.priyanshusharan.campusiq.grading.formatProjectedSgpa
import com.priyanshusharan.campusiq.grading.gpaLabel
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.profile.*
import com.priyanshusharan.campusiq.reports.semesterOutlook
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.text.capitalise
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.transfer.Question
import kotlinx.datetime.LocalDate

/** The profile being filled in. Errors appear after a check and clear field by field as they are fixed. */
@Stable
class ProfileForm(data: AppData, private val today: LocalDate) {
    val initial = toProfileValues(data.profile).let { saved ->
        if (saved.semesterStartDate.isNotEmpty() || saved.semesterEndDate.isNotEmpty()) saved else saved.withDates(suggestSemesterDates(today, saved.currentSemester))
    }
    var values by mutableStateOf(initial)
        private set
    var errors by mutableStateOf<ProfileErrors>(emptyMap())
        private set
    private val semesters = data.semesters
    private var hasOwnDates = false

    fun change(field: ProfileField?, next: ProfileValues) {
        values = next
        if (field != null) errors = errors - field
        if (field == ProfileField.START || field == ProfileField.END) hasOwnDates = true
    }

    fun changeSemester(semester: Int) {
        change(ProfileField.SEMESTER, values.copy(currentSemester = semester))
        // Another semester has other dates: the ones it had before, or the usual ones. Dates the student typed stay.
        if (hasOwnDates) return
        values = values.withDates(findSemesterDates(semesters, semester) ?: suggestSemesterDates(today, semester))
        errors = errors - ProfileField.START - ProfileField.END
    }

    /** True when the profile can be saved. Otherwise the errors say what to fix. */
    fun check(): Boolean {
        errors = validateProfile(values, today)
        return errors.isEmpty()
    }
}

@Composable
fun rememberProfileForm(): ProfileForm = LocalApp.current.let { app -> remember { ProfileForm(app.data, app.today) } }

/** Five-year courses have ten. A higher saved number stays selectable. */
private const val USUAL_SEMESTERS = 10

/** One tap instead of a keyboard. */
@Composable
fun SemesterPicker(form: ProfileForm) {
    val colors = LocalTheme.current.colors
    val value = form.values.currentSemester
    val error = form.errors[ProfileField.SEMESTER]
    val shape = RoundedCornerShape(Corner.lg)
    FieldFrame("Which Semester Are You In?", isRequired = true, error = error) {
        Column(Modifier.semantics { contentDescription = "Semester"; selectableGroup() }, Arrangement.spacedBy(Space.sm)) {
            for (row in (1..maxOf(USUAL_SEMESTERS, value ?: 0)).chunked(5)) Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                for (semester in row) {
                    val isSelected = semester == value
                    val border = if (isSelected) colors.primary else if (error != null) colors.danger else colors.border
                    Box(
                        Modifier.weight(1f).pressableRow("Semester $semester", role = Role.RadioButton, selected = isSelected) { form.changeSemester(semester) }.clip(shape)
                            .background((if (isSelected) colors.primary else colors.surface).toColor()).border(1.5.dp, border.toColor(), shape).heightIn(min = 48.dp),
                        Alignment.Center,
                    ) { Text("$semester", variant = TextVariant.BODY_SEMIBOLD, color = if (isSelected) colors.onPrimary else colors.textPrimary, tabular = true) }
                }
                repeat(5 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
fun SemesterDateFields(dates: SemesterDates, errors: ProfileErrors, onChange: (ProfileField, SemesterDates) -> Unit) = BoxWithConstraints {
    // Two date fields need this much room next to each other.
    val isRow = maxWidth >= 300.dp
    @Composable
    fun fields(modifier: Modifier) {
        DateTimeField(PickerMode.DATE, "Classes Start", dates.start, { onChange(ProfileField.START, dates.copy(start = it)) }, modifier, isNarrow = true, isRequired = true, error = errors[ProfileField.START])
        DateTimeField(PickerMode.DATE, "Classes End", dates.end, { onChange(ProfileField.END, dates.copy(end = it)) }, modifier, isNarrow = true, isRequired = true, error = errors[ProfileField.END], min = dates.start)
    }
    if (isRow) Row(horizontalArrangement = Arrangement.spacedBy(Space.md)) { fields(Modifier.weight(1f)) } else Column(verticalArrangement = Arrangement.spacedBy(Space.lg)) { fields(Modifier) }
}

@Composable
fun SemesterDateFields(form: ProfileForm) = SemesterDateFields(form.values.dates, form.errors) { field, dates -> form.change(field, form.values.withDates(dates)) }

@Composable
fun NameField(form: ProfileForm) = TextField("Full Name", form.values.name, { form.change(null, form.values.copy(name = it)) }, placeholder = "Enter your full name", capitalization = WORDS)

/** Nothing here is needed to count attendance or grades. */
@Composable
fun DetailFields(form: ProfileForm) {
    val values = form.values
    TextField("College", values.college, { form.change(null, values.copy(college = it)) }, placeholder = "Enter your college name", capitalization = WORDS)
    TextField("Branch", values.branch, { form.change(null, values.copy(branch = it)) }, placeholder = "Enter your branch", hint = "Used to find ready-made subject lists.", capitalization = WORDS)
    TextField("Section", values.section, { form.change(null, values.copy(section = it)) }, placeholder = "Enter your section", capitalization = CAPITALS)
    TextField("Roll Number", values.enrollmentNumber, { form.change(null, values.copy(enrollmentNumber = it)) }, placeholder = "Enter your roll number", capitalization = CAPITALS)
    TextField("Email", values.email, { form.change(ProfileField.EMAIL, values.copy(email = it)) }, placeholder = "Enter your email address", error = form.errors[ProfileField.EMAIL], keyboard = KeyboardType.Email, isPlain = true)
    DateTimeField(PickerMode.DATE, "Date of Birth", values.dob, { form.change(ProfileField.DOB, values.copy(dob = it)) }, error = form.errors[ProfileField.DOB])
}

@Composable
fun EditProfileScreen() {
    val app = LocalApp.current
    val form = rememberProfileForm()
    val leave = leaveGuard(form.values != form.initial)
    val saved = remember { app.data.profile?.currentSemester }
    val next = form.values.currentSemester
    val switches = saved != null && saved != next
    fun save() {
        if (!form.check()) return
        app.launch {
            val question = Question("Switch to Semester $next?", "Home, Timetable and Attendance will show semester $next. Everything from semester $saved stays saved, and you can switch back at any time.", "Switch Semester")
            if (switches && !app.device.confirm(question)) return@launch
            app.change { it.saveProfile(form.values) }
            leave()
        }
    }
    FormScreen("Edit Profile", "Save", ::save) {
        NameField(form)
        SemesterPicker(form)
        SemesterDateFields(form)
        Text(
            if (switches) "Check these dates for semester $next. Attendance is counted between them." else "Attendance is counted between these dates.",
            Modifier.offset(y = -Space.sm), variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary,
        )
        DetailFields(form)
    }
}

private fun showDate(value: String): String = parseDate(value)?.let { "${it.day} ${it.monthName.take(3)} ${it.year}" }.orEmpty()

/** A name with its number on the right, like the subjects in Attendance and Grades. */
@Composable
private fun FigureRow(title: String, note: String, figure: String, onClick: (() -> Unit)? = null) {
    val spoken = listOf(title, if (figure == NO_VALUE) "no number yet" else figure, note).joinToString(", ")
    Row(
        Modifier.fillMaxWidth().then(if (onClick != null) Modifier.pressableRow(spoken, pressed = LocalTheme.current.colors.surfacePressed, onClick = onClick) else Modifier.readAs(spoken)).heightIn(min = 62.dp).padding(Space.lg, 10.dp),
        Arrangement.spacedBy(Space.md), Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, variant = TextVariant.BODY_SEMIBOLD)
            Text(note, variant = TextVariant.SMALL, color = LocalTheme.current.colors.textSecondary)
        }
        Text(figure, variant = TextVariant.STAT, tabular = true)
    }
}

@Composable
fun ProfileScreen() {
    val app = LocalApp.current
    val nav = app.nav
    val data = app.data
    val values = toProfileValues(data.profile)
    val semester = data.currentSemester
    val outlook = remember(data) { data.semesterOutlook() }
    val credits = summarizeCredits(data.semesters)
    var isFinishing by remember { mutableStateOf(false) }
    val details = listOf("College" to values.college, "Section" to values.section, "Roll Number" to values.enrollmentNumber, "Email" to values.email, "Date of Birth" to showDate(values.dob))
    val (missing, known) = details.partition { it.second.isEmpty() }
    fun edit() = nav.open(Place.EditProfile)
    Screen("Profile", actions = { Button("Edit", ::edit, size = ButtonSize.SM) }, gap = Space.lg) {
        Row(Modifier.padding(horizontal = Space.gutter - Space.cardGutter), Arrangement.spacedBy(Space.lg), Alignment.CenterVertically) {
            AvatarEditor()
            Column(Modifier.weight(1f)) {
                Text(values.name.ifEmpty { "Your name" }, variant = TextVariant.H2)
                Text(capitalise(listOf(values.branch, "semester $semester").filter { it.isNotEmpty() }.joinToString(", ")), color = LocalTheme.current.colors.textSecondary)
            }
        }
        RowGroup(
            {
                FigureRow(
                    if (outlook.isFinished) "SGPA" else "Expected SGPA", if (outlook.isFinished) "From your saved results" else capitalise(describeProjection(outlook.projection)),
                    formatProjectedSgpa(outlook.projection.value, outlook.projection.basis),
                ) { nav.openTab(Tab.GRADES, GradesTab.SEMESTER) }
            },
            { FigureRow("CGPA", if (data.cgpa > 0) capitalise(gpaLabel(data.cgpa).lowercase()) else "Appears with your first results", if (data.cgpa > 0) fixedDecimals(data.cgpa, 2) else NO_VALUE) { nav.openTab(Tab.GRADES, GradesTab.ALL) } },
            { FigureRow("Credits Earned", describeCredits(credits), if (credits.registered > 0) plainNumber(credits.completed) else NO_VALUE) },
        )
        RowGroup(
            { ListRow("Classes Start", value = showDate(values.semesterStartDate).ifEmpty { "Not added" }) },
            { ListRow("Classes End", value = showDate(values.semesterEndDate).ifEmpty { "Not added" }) },
            { ListRow("Finish Semester $semester") { isFinishing = true } },
        )
        Card(padding = 0.dp) {
            DividedList(known, Space.lg) { (title, value) -> ListRow(title, value = value) }
            if (known.isNotEmpty() && missing.isNotEmpty()) Divider(Modifier.padding(horizontal = Space.lg))
            if (missing.isNotEmpty()) ListRow("Add ${missing.joinToString(", ") { it.first.lowercase() }}", onClick = ::edit)
        }
    }
    key(semester) { FinishSemesterSheet(isFinishing, { isFinishing = false }, semester) }
}

/** Moves on to the next semester. It asks for the new dates, because attendance is counted between them. */
@Composable
private fun FinishSemesterSheet(visible: Boolean, onClose: () -> Unit, semester: Int) {
    val app = LocalApp.current
    val colors = LocalTheme.current.colors
    val data = app.data
    val next = semester + 1
    var edited by remember { mutableStateOf<SemesterDates?>(null) }
    var errors by remember { mutableStateOf<ProfileErrors>(emptyMap()) }
    var resultsLater by remember { mutableStateOf(false) }
    val results = data.semesters.find { it.number == semester }
    val missing = describeMissingResults(results, data.subjectsOf(semester))
    val dates = edited ?: findSemesterDates(data.semesters, next) ?: suggestNextDates(app.today, next, data.profile?.semesterEndDate)
    if (missing != null && !resultsLater) return Sheet(visible, onClose, "Add Semester $semester Results?", missing, footer = {
        Button("Add Results", { onClose(); app.nav.open(Place.Scorecard(semester)) }, Modifier.fillMaxWidth())
        Button("They're Not Out Yet", { resultsLater = true }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
    }) { Text("You can also add them later, in Grades.", color = colors.textSecondary) }
    val message = if (missing != null) "Semester $semester stays saved. Add its results in Grades when they are out." else "Semester $semester stays saved in Grades with an SGPA of ${fixedDecimals(results?.sgpa ?: 0.0, 2)}."
    Sheet(visible, onClose, "Start Semester $next", message, footer = {
        Button("Start Semester $next", {
            errors = validateSemesterDates(dates)
            if (errors.isEmpty()) {
                onClose()
                app.changeWithUndo("Semester $next started") { it.startSemester(next, dates) }
            }
        }, Modifier.fillMaxWidth())
    }) {
        SemesterDateFields(dates, errors) { field, changed ->
            edited = changed
            errors = errors - field
        }
        Text("These are the usual dates. Change them if your college's are different.", variant = TextVariant.SMALL, color = colors.textSecondary)
    }
}

/** The profile photo. Pressing it offers to change or remove it. */
@Composable
private fun AvatarEditor() {
    val app = LocalApp.current
    val profile = app.data.profile
    val uri = profile?.avatarUri?.ifEmpty { null }
    var isMenuOpen by remember { mutableStateOf(false) }
    var photo by remember { mutableStateOf<Photo?>(null) }
    fun setUri(next: String?) = app.change { it.copy(profile = (it.profile ?: Profile(newId())).copy(avatarUri = next)) }
    fun choose() = app.launch {
        runCatching { app.device.pickPhoto() }.onSuccess { photo = it }.onFailure { app.device.alert("Couldn't use this photo", it.message ?: "Try another one.") }
    }
    Box(Modifier.pressable(if (uri != null) "Change your photo" else "Add a photo") { isMenuOpen = true }) { Avatar(profile?.name, uri, 64.dp) }
    ActionMenu(
        isMenuOpen, { isMenuOpen = false }, "Profile Photo",
        actions = listOfNotNull(
            MenuAction(if (uri != null) "Choose Another Photo" else "Choose a Photo", AppIcon.IMAGE, onClick = ::choose),
            if (uri == null) null else MenuAction("Remove Photo", AppIcon.TRASH, isDestructive = true) {
                setUri(null)
                app.device.removeAvatar(uri)
            },
        ),
    )
    photo?.let { picked ->
        CropSheet(picked, onClose = { photo = null }) { left, top, size ->
            app.launch {
                runCatching { app.device.saveAvatar(picked, left, top, size) }.onSuccess { saved ->
                    setUri(saved)
                    uri?.let(app.device::removeAvatar)
                    photo = null
                }.onFailure { app.device.alert("Couldn't use this photo", it.message ?: "Try another one.") }
            }
        }
    }
}

/** Moves and enlarges a photo under a round window. `onSave` gets the chosen square, as shares of the photo's width. */
@Composable
private fun CropSheet(photo: Photo, onClose: () -> Unit, onSave: (left: Float, top: Float, size: Float) -> Unit) {
    val device = LocalDevice.current
    val bitmap: ImageBitmap = remember(photo) { device.decodePhoto(photo) } ?: return
    var zoom by remember { mutableFloatStateOf(1f) }
    /** The middle of the window, in shares of the photo's width. */
    var centre by remember { mutableStateOf(Offset(0.5f, bitmap.height.toFloat() / bitmap.width / 2)) }
    val ratio = bitmap.height.toFloat() / bitmap.width
    fun edge() = minOf(1f, ratio) / zoom
    fun clamp(point: Offset) = Offset(point.x.coerceIn(edge() / 2, 1 - edge() / 2), point.y.coerceIn(edge() / 2, ratio - edge() / 2))
    Sheet(true, onClose, "Your Photo", "Drag to move it, and pinch to make it larger.", footer = {
        Button("Use This Photo", { onSave(centre.x - edge() / 2, centre.y - edge() / 2, edge()) }, Modifier.fillMaxWidth())
    }) {
        val side = 260.dp
        val pixels = with(LocalDensity.current) { side.toPx() }
        Box(
            Modifier.align(Alignment.CenterHorizontally).size(side).clip(CircleShape).pointerInput(Unit) {
                detectTransformGestures { _, pan, pinch, _ ->
                    zoom = (zoom * pinch).coerceIn(1f, 5f)
                    centre = clamp(centre - pan * (edge() / pixels))
                }
            },
        ) {
            Canvas(Modifier.fillMaxSize()) {
                val scale = size.width / (edge() * bitmap.width)
                val topLeft = Offset(size.width / 2 - centre.x * bitmap.width * scale, size.height / 2 - centre.y * bitmap.width * scale)
                drawImage(bitmap, dstOffset = IntOffset(topLeft.x.toInt(), topLeft.y.toInt()), dstSize = IntSize((bitmap.width * scale).toInt(), (bitmap.height * scale).toInt()))
            }
        }
        Slider("Size", zoom.toDouble(), { zoom = it.toFloat(); centre = clamp(centre) }, 1.0, 5.0, 0.1) { "${fixedDecimals(it, 1)}×" }
    }
}
