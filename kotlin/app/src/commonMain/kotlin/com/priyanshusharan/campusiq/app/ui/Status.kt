package com.priyanshusharan.campusiq.app.ui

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
import com.priyanshusharan.campusiq.attendance.DayMark
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.label
import com.priyanshusharan.campusiq.model.markLabel
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.ThemeColors
import com.priyanshusharan.campusiq.theme.WHITE
import com.priyanshusharan.campusiq.theme.lightColors
import com.priyanshusharan.campusiq.theme.mix

/** One look per status, so a colour never means two things. Icon and label carry it without colour. */
class StatusLook(val icon: AppIcon, val background: Rgb, val color: Rgb)

fun AttendanceStatus.look(colors: ThemeColors): StatusLook = when (this) {
    AttendanceStatus.PRESENT -> StatusLook(AppIcon.CHECKMARK, colors.successSoft, colors.success)
    AttendanceStatus.ABSENT -> StatusLook(AppIcon.CLOSE, colors.dangerSoft, colors.danger)
    AttendanceStatus.CANCELLED -> StatusLook(AppIcon.REMOVE, colors.warningSoft, colors.warning)
    AttendanceStatus.HOLIDAY -> StatusLook(AppIcon.SUNNY, colors.primarySoft, colors.onPrimarySoft)
}

/** What a calendar day says, in full for screen readers. */
val DayMark.label: String
    get() = when (this) {
        DayMark.PRESENT -> AttendanceStatus.PRESENT.label
        DayMark.ABSENT -> AttendanceStatus.ABSENT.label
        DayMark.CANCELLED -> AttendanceStatus.CANCELLED.label
        DayMark.HOLIDAY -> AttendanceStatus.HOLIDAY.label
        DayMark.ASSUMED -> "Not Marked, Counted as Attended"
        DayMark.MIXED -> "Some Attended, Some Missed"
    }

/** The same in the two words a calendar legend has room for. */
val DayMark.legend: String
    get() = when (this) {
        DayMark.ASSUMED -> "Not Marked"
        DayMark.MIXED -> "Some Missed"
        else -> label
    }

/** How a calendar day is drawn: a filled disc, a ring, or both. `strike` crosses out a class that did not take place. */
class DayDisc(val fill: Rgb? = null, val ring: Rgb? = null, val text: Rgb, val strike: Boolean = false)

/** The same in both themes, dark enough for white numbers and light enough to stand out at night. */
private val SLATE = mix(lightColors.rain, lightColors.textPrimary, 0.2)

/** Attended is a light disc and missed a dark one, so they differ without colour too. A ring means "not marked". */
fun DayMark.disc(colors: ThemeColors): DayDisc {
    val sun = mix(colors.sun, WHITE, 0.25)
    return when (this) {
        DayMark.PRESENT -> DayDisc(fill = sun, text = lightColors.textPrimary)
        DayMark.ASSUMED -> DayDisc(ring = sun, text = colors.textPrimary)
        DayMark.ABSENT -> DayDisc(fill = SLATE, text = WHITE)
        DayMark.MIXED -> DayDisc(fill = SLATE, ring = sun, text = WHITE)
        DayMark.CANCELLED -> DayDisc(fill = colors.track, text = colors.textSecondary, strike = true)
        DayMark.HOLIDAY -> DayDisc(fill = colors.primarySoft, text = colors.onPrimarySoft)
    }
}

/** What happened in a class or on a day, one tap each. A second tap takes it back, and gives null. */
@Composable
fun StatusChoices(
    current: AttendanceStatus?,
    isPlan: Boolean,
    choices: List<AttendanceStatus> = AttendanceStatus.entries,
    /** What is being marked, for screen readers. */
    label: String = "Attendance",
    onSelect: (AttendanceStatus?) -> Unit,
) {
    val colors = LocalTheme.current.colors
    val shape = RoundedCornerShape(Corner.lg)
    BoxWithConstraints {
        val variant = if (maxWidth < 310.dp) TextVariant.CAPTION_BOLD else TextVariant.SMALL_SEMIBOLD
        Row(Modifier.fillMaxWidth().semantics { contentDescription = label; selectableGroup() }, Arrangement.spacedBy(Space.sm)) {
            for (status in choices) {
                val look = status.look(colors)
                val isSelected = status == current
                Column(
                    Modifier.weight(1f)
                        .pressableRow(hint = if (isSelected) "Removes this mark" else null, role = Role.RadioButton, selected = isSelected) { onSelect(if (isSelected) null else status) }
                        .clip(shape).background((if (isSelected) look.background else colors.surfaceMuted).toColor())
                        .border(1.5.dp, if (isSelected) look.color.toColor() else Color.Transparent, shape)
                        .heightIn(min = 72.dp).padding(horizontal = 2.dp),
                    Arrangement.spacedBy(Space.xs, Alignment.CenterVertically), Alignment.CenterHorizontally,
                ) {
                    Icon(look.icon, look.color, size = 24.dp)
                    Text(markLabel(status, isPlan), variant = variant, maxLines = 1, maxScale = 1.15f)
                }
            }
        }
    }
}

/** Marks one class. `time` is its date and time in words. */
@Composable
fun StatusSheet(visible: Boolean, onClose: () -> Unit, subject: String, time: String, isPlan: Boolean, current: AttendanceStatus?, choices: List<AttendanceStatus> = AttendanceStatus.entries, onSelect: (AttendanceStatus?) -> Unit) {
    val app = LocalApp.current
    Sheet(visible, onClose, subject, time) {
        StatusChoices(current, isPlan, choices) {
            app.haptic(Haptic.SUCCESS)
            onSelect(it)
            onClose()
        }
    }
}
