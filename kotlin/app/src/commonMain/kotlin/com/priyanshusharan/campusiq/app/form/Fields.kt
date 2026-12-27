package com.priyanshusharan.campusiq.app.form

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
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.sp
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.state.ToggleableState
import kotlin.math.round
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.app.ui.*
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.readableOn
import com.priyanshusharan.campusiq.theme.subjectColors

/** Scrolls a form to its first error whenever saving fails, so the message is needed only once, at its field. */
@Stable
class ErrorReveal {
    /** Counts the times the student tried to save. */
    var attempt by mutableIntStateOf(0)
        private set
    private var shownFor = 0

    fun markAttempt() {
        attempt++
    }

    /** Fields ask in the order they are in, so only the highest one gets a yes. */
    internal fun claim(): Boolean = (shownFor != attempt).also { shownFor = attempt }
}

val LocalErrorReveal = staticCompositionLocalOf<ErrorReveal?> { null }

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun Modifier.revealed(hasError: Boolean): Modifier {
    val reveal = LocalErrorReveal.current ?: return this
    val requester = remember { BringIntoViewRequester() }
    LaunchedEffect(reveal.attempt) { if (reveal.attempt > 0 && hasError && reveal.claim()) requester.bringIntoView() }
    return bringIntoViewRequester(requester)
}

/** Label above, control, then hint or error below. Shared by every form control. */
@Composable
fun FieldFrame(label: String, modifier: Modifier = Modifier, isRequired: Boolean = false, hint: String? = null, error: String? = null, content: @Composable () -> Unit) {
    val colors = LocalTheme.current.colors
    Column(modifier.revealed(error != null), Arrangement.spacedBy(6.dp)) {
        Row {
            Text(label, variant = TextVariant.SMALL_SEMIBOLD)
            if (isRequired) Text(" *", Modifier.readAs("required"), variant = TextVariant.SMALL_SEMIBOLD, color = colors.danger)
        }
        content()
        val note = error ?: hint
        if (note != null) Text(note, if (error != null) Modifier.semantics { liveRegion = LiveRegionMode.Polite } else Modifier, variant = TextVariant.SMALL, color = if (error != null) colors.danger else colors.textSecondary)
    }
}

/** An error about several fields together, such as a class that overlaps another one. */
@Composable
fun FormError(message: String, modifier: Modifier = Modifier) =
    Text(message, modifier.revealed(true).semantics { liveRegion = LiveRegionMode.Polite }, variant = TextVariant.SMALL, color = LocalTheme.current.colors.danger)

/** The frame shared by the forms that add or edit one thing. `another` and `remove` are label and action. */
@Composable
fun FormScreen(
    title: String,
    submitLabel: String,
    onSubmit: () -> Unit,
    subtitle: String? = null,
    /** A second way to save, such as staying to add the next one. */
    another: Pair<String, () -> Unit>? = null,
    /** Shown at the end of the form when editing. */
    remove: Pair<String, () -> Unit>? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val reveal = remember { ErrorReveal() }
    CompositionLocalProvider(LocalErrorReveal provides reveal) {
        Screen(
            title, subtitle, gap = Space.xl, gutter = Space.gutter,
            footer = {
                Button(submitLabel, { onSubmit(); reveal.markAttempt() }, Modifier.fillMaxWidth(), size = ButtonSize.LG)
                if (another != null) Button(another.first, { another.second(); reveal.markAttempt() }, Modifier.fillMaxWidth(), ButtonStyle.SECONDARY)
            },
        ) {
            content()
            if (remove != null) Button(remove.first, remove.second, Modifier.padding(top = Space.sm), ButtonStyle.DANGER, icon = AppIcon.TRASH)
        }
    }
}

/** Box shared by text fields, selects and date fields so they line up in a form. */
@Composable
fun Modifier.fieldBox(hasError: Boolean = false, isFocused: Boolean = false, background: Rgb = LocalTheme.current.colors.surface): Modifier {
    val colors = LocalTheme.current.colors
    val shape = RoundedCornerShape(Corner.lg)
    val border = if (hasError) colors.danger else if (isFocused) colors.primary else colors.border
    return fillMaxWidth().clip(shape).background(background.toColor()).border(1.5.dp, border.toColor(), shape).heightIn(min = 50.dp).padding(horizontal = Space.lg)
}

@Composable
fun TextField(
    label: String,
    value: String,
    onChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    isRequired: Boolean = false,
    hint: String? = null,
    error: String? = null,
    /** Unit after the value, such as "marks" or "%". */
    suffix: String? = null,
    isMultiline: Boolean = false,
    capitalization: KeyboardCapitalization = KeyboardCapitalization.Sentences,
    keyboard: KeyboardType = KeyboardType.Text,
    maxLength: Int = 200,
    isPlain: Boolean = false,
    transformation: VisualTransformation = VisualTransformation.None,
    trailing: (@Composable () -> Unit)? = null,
    onBlur: () -> Unit = {},
    onDone: (() -> Unit)? = null,
) = FieldFrame(label, modifier, isRequired, hint, error) {
    val theme = LocalTheme.current
    val focus = LocalFocusManager.current
    var isFocused by remember { mutableStateOf(false) }
    BasicTextField(
        value, { if (it.length <= maxLength) onChange(it) },
        Modifier.fillMaxWidth().onFocusChanged {
            if (isFocused && !it.isFocused) onBlur()
            isFocused = it.isFocused
        }.semantics { contentDescription = if (isRequired) "$label, required" else label; if (error != null) error(error) },
        textStyle = TextStyle(color = theme.colors.textPrimary.toColor(), fontFamily = theme.fonts, fontWeight = TextVariant.BODY.weight, fontSize = TextVariant.BODY.size.sp),
        singleLine = !isMultiline,
        keyboardOptions = KeyboardOptions(if (isPlain) KeyboardCapitalization.None else capitalization, if (isPlain) false else null, keyboard, if (isMultiline) ImeAction.Default else ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { focus.clearFocus(); onDone?.invoke() }),
        cursorBrush = SolidColor(theme.colors.primary.toColor()),
        visualTransformation = transformation,
    ) { field ->
        Row(Modifier.fieldBox(error != null, isFocused).then(if (isMultiline) Modifier.heightIn(min = 104.dp).padding(vertical = 12.dp) else Modifier), Arrangement.spacedBy(Space.sm), if (isMultiline) Alignment.Top else Alignment.CenterVertically) {
            Box(Modifier.weight(1f)) {
                if (value.isEmpty() && placeholder.isNotEmpty()) Text(placeholder, color = theme.colors.textTertiary, maxLines = if (isMultiline) 3 else 1)
                field()
            }
            if (suffix != null) Text(suffix, color = theme.colors.textSecondary)
            trailing?.invoke()
        }
    }
}

/** Accepts only numbers, and says so when one is out of range. Null when the field is empty. */
@Composable
fun NumberField(
    label: String,
    value: Double?,
    onChange: (Double?) -> Unit,
    modifier: Modifier = Modifier,
    min: Double = 0.0,
    max: Double? = null,
    /** Digits allowed after the decimal point. */
    decimals: Int = 0,
    placeholder: String = "",
    isRequired: Boolean = false,
    hint: String? = null,
    error: String? = null,
    suffix: String? = null,
) {
    // Keeps partial input such as "8." while it is being typed.
    var draft by remember { mutableStateOf<String?>(null) }
    val pattern = remember(decimals) { Regex(if (decimals > 0) """^\d*(\.\d{0,$decimals})?$""" else """^\d*$""") }
    val isOutOfRange = value != null && (value < min || (max != null && value > max))
    val rangeError = if (max == null) "Enter ${plainNumber(min)} or more." else "Enter a number from ${plainNumber(min)} to ${plainNumber(max)}."
    TextField(
        label, draft ?: value?.let(::plainNumber).orEmpty(),
        onChange = { next ->
            val text = next.replace(',', '.')
            if (!pattern.matches(text)) return@TextField
            draft = text
            onChange(text.toDoubleOrNull())
        },
        modifier, placeholder, isRequired, hint, error ?: if (isOutOfRange) rangeError else null, suffix,
        keyboard = if (decimals > 0) KeyboardType.Decimal else KeyboardType.Number, maxLength = 9, onBlur = { draft = null },
    )
}

/** Two to four short, exclusive choices that are all visible at once. */
@Composable
fun <T> SegmentedControl(options: List<Pair<T, String>>, value: T, onChange: (T) -> Unit, label: String, modifier: Modifier = Modifier) {
    val colors = LocalTheme.current.colors
    val app = LocalApp.current
    // With more than three choices, a long label gets more of the width than a short one.
    val isCrowded = options.size > 3
    Row(modifier.fillMaxWidth().clip(CircleShape).background(colors.track.toColor()).padding(3.dp).semantics { contentDescription = label; selectableGroup() }, Arrangement.spacedBy(2.dp)) {
        for ((option, name) in options) {
            val isSelected = option == value
            Box(
                Modifier.weight(if (isCrowded) name.length + 4f else 1f).pressableRow(role = Role.RadioButton, selected = isSelected) {
                    if (!isSelected) {
                        app.haptic(Haptic.SELECTION)
                        onChange(option)
                    }
                }.clip(CircleShape).background(if (isSelected) colors.raised.toColor() else Color.Transparent).heightIn(min = 40.dp).padding(horizontal = if (isCrowded) 6.dp else 10.dp),
                Alignment.Center,
            ) { Text(name, variant = if (isSelected) TextVariant.SMALL_SEMIBOLD else TextVariant.SMALL_MEDIUM, color = if (isSelected) colors.textPrimary else colors.textSecondary, align = TextAlign.Center, maxLines = 1) }
        }
    }
}

@Composable
fun <T> SegmentedField(label: String, options: List<Pair<T, String>>, value: T, onChange: (T) -> Unit, hint: String? = null) =
    FieldFrame(label, hint = hint) { SegmentedControl(options, value, onChange, label) }

/** One choice out of five to eight short ones, all visible at once. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> ChipField(label: String, options: List<Pair<T, String>>, value: T?, onChange: (T) -> Unit, isRequired: Boolean = false, error: String? = null) = FieldFrame(label, isRequired = isRequired, error = error) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        for ((option, name) in options) Chip(name, { onChange(option) }, selected = option == value)
    }
}

class Choice<T>(val value: T, val label: String, val description: String? = null, val leading: (@Composable () -> Unit)? = null)

/** One choice from a list, separated by hairlines. Goes inside a card or a sheet, which bring the side padding. */
@Composable
fun <T> RadioRows(label: String, options: List<Choice<T>>, value: T, onChange: (T) -> Unit) = Column(Modifier.semantics { contentDescription = label; selectableGroup() }) {
    val colors = LocalTheme.current.colors
    DividedList(options) { option ->
        val isSelected = option.value == value
        Row(Modifier.fillMaxWidth().pressableRow(role = Role.RadioButton, selected = isSelected) { onChange(option.value) }.heightIn(min = 56.dp).padding(vertical = 9.dp), Arrangement.spacedBy(Space.md), Alignment.CenterVertically) {
            option.leading?.invoke()
            Column(Modifier.weight(1f)) {
                Text(option.label, variant = TextVariant.BODY_SEMIBOLD)
                if (option.description != null) Text(option.description, variant = TextVariant.SMALL, color = colors.textSecondary)
            }
            if (isSelected) Icon(AppIcon.CHECKMARK, colors.primary)
        }
    }
}

/** Shown when there is nothing to choose from. */
class NoChoices(val title: String, val message: String, val action: EmptyAction?)

/** Opens its options in a sheet. For two to four short options use SegmentedField instead. */
@Composable
fun <T> Select(label: String, placeholder: String, value: T?, options: List<Choice<T>>, onChange: (T) -> Unit, modifier: Modifier = Modifier, isRequired: Boolean = false, hint: String? = null, error: String? = null, empty: NoChoices? = null) {
    val colors = LocalTheme.current.colors
    val focus = LocalFocusManager.current
    var isOpen by remember { mutableStateOf(false) }
    val selected = options.find { it.value == value }
    FieldFrame(label, modifier, isRequired, hint, error) {
        Row(
            Modifier.pressableRow("$label${if (isRequired) ", required" else ""}, ${selected?.label ?: placeholder}", "Opens a list of choices") { focus.clearFocus(); isOpen = true }.fieldBox(error != null),
            Arrangement.spacedBy(Space.sm), Alignment.CenterVertically,
        ) {
            selected?.leading?.invoke()
            Text(selected?.label ?: placeholder, Modifier.weight(1f), color = if (selected != null) colors.textPrimary else colors.textTertiary, maxLines = 1)
            Icon(AppIcon.CHEVRON_DOWN, colors.textSecondary, size = 20.dp)
        }
    }
    Sheet(isOpen, { isOpen = false }, label) {
        if (options.isEmpty() && empty != null) EmptyState(AppIcon.LIST, empty.title, empty.message, empty.action?.let { action -> EmptyAction(action.label) { isOpen = false; action.onClick() } })
        Column(Modifier.wideBy(Space.sm).semantics { selectableGroup() }, Arrangement.spacedBy(2.dp)) {
            for (option in options) {
                val isSelected = option.value == value
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(Corner.lg)).background(if (isSelected) colors.primarySoft.toColor() else Color.Transparent)
                        .pressableRow(role = Role.RadioButton, selected = isSelected) { onChange(option.value); isOpen = false }.heightIn(min = 52.dp).padding(Space.md, Space.sm),
                    Arrangement.spacedBy(Space.md), Alignment.CenterVertically,
                ) {
                    option.leading?.invoke()
                    Column(Modifier.weight(1f)) {
                        Text(option.label, variant = TextVariant.BODY_MEDIUM, color = if (isSelected) colors.onPrimarySoft else colors.textPrimary)
                        if (option.description != null) Text(option.description, variant = TextVariant.SMALL, color = colors.textSecondary)
                    }
                    if (isSelected) Icon(AppIcon.CHECKMARK, colors.onPrimarySoft)
                }
            }
        }
    }
}

/** `isNarrow` leaves the weekday out. */
private fun showValue(mode: PickerMode, value: String, isNarrow: Boolean): String = when (mode) {
    PickerMode.TIME -> formatTime(value)
    PickerMode.DATE -> parseDate(value)?.let { (if (isNarrow) "" else "${it.dayName.take(3)}, ") + "${it.day} ${it.monthName.take(3)} ${it.year}" }.orEmpty()
}

/** `value` is "2026-12-22" or "09:00", or empty when nothing is chosen. `min` and `max` are for dates. */
@Composable
fun DateTimeField(mode: PickerMode, label: String, value: String, onChange: (String) -> Unit, modifier: Modifier = Modifier, isNarrow: Boolean = false, isRequired: Boolean = false, hint: String? = null, error: String? = null, min: String = "", max: String = "") {
    val colors = LocalTheme.current.colors
    val focus = LocalFocusManager.current
    var isOpen by remember { mutableStateOf(false) }
    val spoken = "$label${if (isRequired) ", required" else ""}, ${if (value.isEmpty()) "not set" else showValue(mode, value, false)}"
    FieldFrame(label, modifier, isRequired, hint, error) {
        Row(Modifier.pressableRow(spoken) { focus.clearFocus(); isOpen = true }.fieldBox(error != null), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
            val placeholder = if (mode == PickerMode.DATE) "Choose a date" else "Choose a time"
            Text(if (value.isEmpty()) placeholder else showValue(mode, value, isNarrow), Modifier.weight(1f), color = if (value.isEmpty()) colors.textTertiary else colors.textPrimary, maxLines = 1)
            Icon(if (mode == PickerMode.DATE) AppIcon.CALENDAR else AppIcon.TIME, colors.textSecondary, size = 20.dp)
        }
    }
    DateTimePicker(mode, value, min, max, isOpen, label, onChange) { isOpen = false }
}

@Composable
fun SwitchRow(title: String, checked: Boolean, onChange: (Boolean) -> Unit, subtitle: String? = null, icon: AppIcon? = null, enabled: Boolean = true) {
    val colors = LocalTheme.current.colors
    val shift by animateFloatAsState(if (checked) 1f else 0f, tween(180, easing = SoftEase))
    Row(
        Modifier.fillMaxWidth().clickable(null, null, enabled = enabled, role = Role.Switch) { onChange(!checked) }.semantics { toggleableState = ToggleableState(checked) }
            .heightIn(min = 56.dp).padding(Space.lg, 10.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
    ) {
        if (icon != null) Icon(icon, colors.primary, size = 23.dp)
        Column(Modifier.weight(1f), Arrangement.spacedBy(1.dp)) {
            Text(title, variant = TextVariant.BODY_MEDIUM, color = if (enabled) colors.textPrimary else colors.textSecondary)
            if (subtitle != null) Text(subtitle, variant = TextVariant.SMALL, color = colors.textSecondary)
        }
        Box(Modifier.size(51.dp, 31.dp).graphicsLayer { alpha = if (enabled) 1f else 0.5f }.clip(CircleShape).background((if (checked) colors.primary else colors.border).toColor())) {
            Box(Modifier.offset(x = 2.dp + 20.dp * shift, y = 2.dp).size(27.dp).clip(CircleShape).background((if (checked) colors.onPrimary else WHITE).toColor()))
        }
    }
}

/** Minus, value and plus. `label` is what is being counted, such as "classes to miss". */
@Composable
fun Stepper(label: String, value: Double, onChange: (Double) -> Unit, min: Double = 0.0, max: Double = 1e9, step: Double = 1.0, format: (Double) -> String = ::plainNumber) {
    val colors = LocalTheme.current.colors
    val app = LocalApp.current
    // Steps such as 0.1 pick up floating-point noise, so round to the step's own precision.
    val precision = plainNumber(step).substringAfter('.', "").length
    fun change(by: Double) {
        app.haptic(Haptic.SELECTION)
        onChange(fixedDecimals(value + by, precision).toDouble().coerceIn(min, max))
    }
    Row(Modifier.clip(CircleShape).background(colors.surfaceMuted.toColor()).padding(3.dp), Arrangement.spacedBy(4.dp), Alignment.CenterVertically) {
        IconButton(AppIcon.REMOVE, "Lower $label", { change(-step) }, background = colors.raised, enabled = value > min)
        Text(format(value), Modifier.widthIn(min = 48.dp).semantics { liveRegion = LiveRegionMode.Polite; contentDescription = "$label: ${format(value)}" }, variant = TextVariant.STAT, tabular = true, align = TextAlign.Center)
        IconButton(AppIcon.ADD, "Raise $label", { change(step) }, background = colors.raised, enabled = value < max)
    }
}

/** Drag for speed, minus and plus for precision. */
@Composable
fun Slider(label: String, value: Double, onChange: (Double) -> Unit, min: Double, max: Double, step: Double = 1.0, format: (Double) -> String = ::plainNumber) {
    val colors = LocalTheme.current.colors
    val app = LocalApp.current
    fun nudge(by: Double) {
        app.haptic(Haptic.SELECTION)
        onChange((value + by).coerceIn(min, max))
    }
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(label, Modifier.weight(1f).alignByBaseline(), variant = TextVariant.BODY_MEDIUM)
            Text(format(value), Modifier.alignByBaseline(), variant = TextVariant.STAT, tabular = true)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(AppIcon.REMOVE, "Lower $label", { nudge(-step) }, background = colors.surfaceMuted, enabled = value > min)
            SliderTrack(value, onChange, min, max, step, label, colors.primary, Modifier.weight(1f), format)
            IconButton(AppIcon.ADD, "Raise $label", { nudge(step) }, background = colors.surfaceMuted, enabled = value < max)
        }
    }
}

/** The part of a slider that is dragged. */
@Composable
fun SliderTrack(value: Double, onChange: (Double) -> Unit, min: Double, max: Double, step: Double, label: String, color: Rgb, modifier: Modifier = Modifier, format: (Double) -> String) {
    val colors = LocalTheme.current.colors
    val current by rememberUpdatedState(onChange)
    BoxWithConstraints(modifier.fillMaxWidth().height(MIN_TOUCH)) {
        val thumb = 26.dp
        val room = maxWidth - thumb
        fun toValue(x: Float, density: Density): Double = with(density) {
            val share = ((x - thumb.toPx() / 2) / room.toPx()).coerceIn(0f, 1f)
            (min + round(share * (max - min) / step) * step).coerceIn(min, max)
        }
        val share = ((value - min) / (max - min)).coerceIn(0.0, 1.0).toFloat()
        Box(
            Modifier.fillMaxSize().pointerInputDrag { x, density -> current(toValue(x, density)) }.semantics {
                contentDescription = label
                stateDescription = format(value)
                progressBarRangeInfo = ProgressBarRangeInfo(value.toFloat(), min.toFloat()..max.toFloat())
                setProgress { onChange(it.toDouble().coerceIn(min, max)); true }
            },
            Alignment.CenterStart,
        ) {
            Box(Modifier.fillMaxWidth().height(5.dp).clip(CircleShape).background(colors.track.toColor()))
            Box(Modifier.width(room * share + thumb / 2).height(5.dp).clip(CircleShape).background(color.toColor()))
            Box(Modifier.offset(x = room * share).size(thumb).clip(CircleShape).background(color.toColor()))
        }
    }
}

/** Names keep the choices usable without seeing the colours. */
private val COLOR_NAMES = mapOf(
    "#2050E0" to "Blue", "#D8401F" to "Orange red", "#0A7A5E" to "Green", "#B52A78" to "Pink", "#FFBE1A" to "Yellow", "#0B7C93" to "Teal",
    "#6A3FC4" to "Purple", "#A8480B" to "Rust", "#3F7D20" to "Leaf green", "#C22B45" to "Red", "#3A5A8C" to "Slate blue", "#8A5A00" to "Bronze",
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ColorPicker(value: String, onChange: (String) -> Unit, label: String = "Colour", choices: List<String> = subjectColors) = FieldFrame(label) {
    val colors = LocalTheme.current.colors
    // A colour saved by an older version stays selectable.
    val options = if (value.isEmpty() || value in choices) choices else listOf(value) + choices
    FlowRow(Modifier.wideBy(4.dp).semantics { selectableGroup() }, Arrangement.spacedBy(6.dp), Arrangement.spacedBy(6.dp)) {
        for (color in options) {
            val isSelected = color == value
            val fill = Rgb.parse(color)
            Box(
                Modifier.size(MIN_TOUCH).pressableRow(COLOR_NAMES[color] ?: "Current colour", role = Role.RadioButton, selected = isSelected) { onChange(color) }
                    .border(2.5.dp, if (isSelected) colors.textPrimary.toColor() else Color.Transparent, CircleShape).padding(5.dp).clip(CircleShape).background(fill.toColor()),
                Alignment.Center,
            ) { if (isSelected) Icon(AppIcon.CHECKMARK, readableOn(fill), size = 20.dp) }
        }
    }
}

private val ICON_GROUPS = listOf(
    "Subjects" to listOf("book", "library", "planet", "flask", "beaker", "earth", "extension-puzzle", "school", "calculator", "language", "leaf"),
    "Technology" to listOf("code-slash", "layers", "hardware-chip", "server", "settings", "phone-portrait", "laptop", "desktop", "wifi", "game-controller", "bug", "terminal"),
    "Business" to listOf("trending-up", "briefcase", "bar-chart", "pie-chart", "cash", "card", "wallet", "business"),
    "Arts" to listOf("color-palette", "brush", "color-wand", "camera", "musical-notes", "image"),
    "Sports" to listOf("bicycle", "football", "basketball", "fitness", "tennisball", "walk"),
    "More" to listOf("shield-checkmark", "bulb", "compass", "construct", "hammer", "key", "magnet", "map", "megaphone", "mic", "paper-plane", "pin", "rocket", "star", "timer", "trophy"),
)

/** An empty `value` means "use the subject's artwork". `color` is the subject's, used for the selected icon. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IconPicker(value: String, onChange: (String) -> Unit, color: String, preview: @Composable () -> Unit) {
    val colors = LocalTheme.current.colors
    var isOpen by remember { mutableStateOf(false) }
    fun pick(icon: String) {
        onChange(icon)
        isOpen = false
    }
    FieldFrame("Icon") {
        Row(Modifier.pressableRow("Icon, ${if (value.isEmpty()) "subject artwork" else value.replace('-', ' ')}") { isOpen = true }.fieldBox(), Arrangement.spacedBy(Space.sm), Alignment.CenterVertically) {
            preview()
            Text(if (value.isEmpty()) "Artwork chosen for you" else "Change icon", Modifier.weight(1f))
            Icon(AppIcon.CHEVRON_FORWARD, colors.textSecondary, size = 20.dp)
        }
    }
    Sheet(isOpen, { isOpen = false }, "Choose an Icon", "Without an icon, the subject keeps its own artwork.") {
        Row(
            Modifier.fillMaxWidth().pressableRow { pick("") }.clip(RoundedCornerShape(Corner.lg)).background((if (value.isEmpty()) colors.primarySoft else colors.surfaceMuted).toColor()).heightIn(min = 50.dp).padding(horizontal = Space.lg),
            Arrangement.SpaceBetween, Alignment.CenterVertically,
        ) {
            Text("Use Artwork", variant = TextVariant.BODY_MEDIUM)
            if (value.isEmpty()) Icon(AppIcon.CHECKMARK, colors.onPrimarySoft)
        }
        for ((title, icons) in ICON_GROUPS) {
            Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                Text(title, variant = TextVariant.SMALL_SEMIBOLD, color = colors.textSecondary)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    for (icon in icons) {
                        val isSelected = icon == value
                        val background = if (isSelected) Rgb.parse(color) else colors.surfaceMuted
                        Box(Modifier.size(48.dp).pressableRow(icon.replace('-', ' '), selected = isSelected) { pick(icon) }.clip(RoundedCornerShape(14.dp)).background(background.toColor()), Alignment.Center) {
                            SubjectGlyph(icon, if (isSelected) readableOn(background) else colors.textPrimary, 24.dp)
                        }
                    }
                }
            }
        }
    }
}

/** Follows a finger from the moment it touches, and leaves scrolling up and down to the page. */
private fun Modifier.pointerInputDrag(onMove: (Float, Density) -> Unit): Modifier = pointerInput(Unit) {
    detectTapGestures { onMove(it.x, this) }
}.pointerInput(Unit) {
    detectHorizontalDragGestures { change, _ ->
        change.consume()
        onMove(change.position.x, this)
    }
}

/** For names, which start every word with a capital. */
val WORDS = KeyboardCapitalization.Words

/** For codes such as "CS401". */
val CAPITALS = KeyboardCapitalization.Characters
