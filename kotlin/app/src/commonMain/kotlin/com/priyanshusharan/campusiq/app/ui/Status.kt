package com.priyanshusharan.campusiq.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.priyanshusharan.campusiq.app.theme.Corner
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.theme.Space
import com.priyanshusharan.campusiq.app.theme.toColor
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.markLabel
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.ThemeColors

/** One look per status, so a colour never means two things. Icon and label carry it without colour. */
class StatusLook(val icon: AppIcon, val background: Rgb, val color: Rgb)

fun AttendanceStatus.look(colors: ThemeColors): StatusLook = when (this) {
    AttendanceStatus.PRESENT -> StatusLook(AppIcon.CHECKMARK, colors.successSoft, colors.success)
    AttendanceStatus.ABSENT -> StatusLook(AppIcon.CLOSE, colors.dangerSoft, colors.danger)
    AttendanceStatus.CANCELLED -> StatusLook(AppIcon.REMOVE, colors.warningSoft, colors.warning)
    AttendanceStatus.HOLIDAY -> StatusLook(AppIcon.SUNNY, colors.primarySoft, colors.onPrimarySoft)
}

/** What happened in a class, one tap each. A second tap takes it back, and gives null. */
@Composable
fun StatusChoices(current: AttendanceStatus?, isPlan: Boolean, onSelect: (AttendanceStatus?) -> Unit) {
    val colors = LocalTheme.current.colors
    val shape = RoundedCornerShape(Corner.lg)
    Row(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
        for (status in AttendanceStatus.entries) {
            val look = status.look(colors)
            val isSelected = status == current
            Column(
                Modifier.weight(1f).clip(shape)
                    .background((if (isSelected) look.background else colors.surfaceMuted).toColor())
                    .border(1.5.dp, if (isSelected) look.color.toColor() else Color.Transparent, shape)
                    .selectable(isSelected, role = Role.RadioButton) { onSelect(if (isSelected) null else status) }
                    .defaultMinSize(minHeight = 72.dp),
                verticalArrangement = Arrangement.spacedBy(Space.xs, Alignment.CenterVertically),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(look.icon, look.color, size = 24.dp)
                Text(markLabel(status, isPlan), variant = TextVariant.SMALL_SEMIBOLD, maxLines = 1)
            }
        }
    }
}
