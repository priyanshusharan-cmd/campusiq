@file:OptIn(ExperimentalForeignApi::class, BetaInteropApi::class)

package com.priyanshusharan.campusiq.app.shell

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.UIKitView
import com.priyanshusharan.campusiq.app.theme.LocalTheme
import com.priyanshusharan.campusiq.app.ui.Button
import com.priyanshusharan.campusiq.app.ui.Sheet
import com.priyanshusharan.campusiq.schedule.localNow
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toTimeText
import com.priyanshusharan.campusiq.theme.Rgb
import kotlinx.cinterop.BetaInteropApi
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.ObjCAction
import kotlinx.datetime.LocalDate
import kotlinx.datetime.number
import platform.Foundation.NSCalendar
import platform.Foundation.NSCalendarUnitDay
import platform.Foundation.NSCalendarUnitHour
import platform.Foundation.NSCalendarUnitMinute
import platform.Foundation.NSCalendarUnitMonth
import platform.Foundation.NSCalendarUnitYear
import platform.Foundation.NSDate
import platform.Foundation.NSDateComponents
import platform.Foundation.NSNotificationCenter
import platform.Foundation.NSOperationQueue
import platform.Foundation.NSSelectorFromString
import platform.UIKit.UIApplicationDidEnterBackgroundNotification
import platform.UIKit.UIApplicationWillEnterForegroundNotification
import platform.UIKit.UIColor
import platform.UIKit.UIControlEventValueChanged
import platform.UIKit.UIDatePicker
import platform.UIKit.UIDatePickerMode
import platform.UIKit.UIDatePickerStyle
import platform.UIKit.UIUserInterfaceStyle
import platform.darwin.NSObject

/** An iPhone has no back button. Swiping from the edge is part of the screens themselves. */
@Composable
actual fun BackHandler(enabled: Boolean, onBack: () -> Unit) = Unit

private fun Rgb.toUi() = UIColor(red = red / 255.0, green = green / 255.0, blue = blue / 255.0, alpha = alpha)

private fun toDate(day: LocalDate, minute: Int): NSDate? = NSCalendar.currentCalendar.dateFromComponents(
    NSDateComponents().apply {
        year = day.year.toLong()
        month = day.month.number.toLong()
        setDay(day.day.toLong())
        hour = (minute / 60).toLong()
        setMinute((minute % 60).toLong())
    },
)

private fun toText(mode: PickerMode, date: NSDate): String {
    val units = NSCalendarUnitYear or NSCalendarUnitMonth or NSCalendarUnitDay or NSCalendarUnitHour or NSCalendarUnitMinute
    val parts = NSCalendar.currentCalendar.components(units, date)
    return if (mode == PickerMode.TIME) toTimeText((parts.hour * 60 + parts.minute).toInt()) else LocalDate(parts.year.toInt(), parts.month.toInt(), parts.day.toInt()).toString()
}

/** Tells Kotlin when the student turns the wheels or taps a day. */
private class PickerTarget(val onPick: (NSDate) -> Unit) : NSObject() {
    @ObjCAction
    fun changed(picker: UIDatePicker) = onPick(picker.date)
}

@Composable
actual fun DateTimePicker(mode: PickerMode, value: String, min: String, max: String, isOpen: Boolean, label: String, onPick: (String) -> Unit, onClose: () -> Unit) {
    val theme = LocalTheme.current
    val pick by rememberUpdatedState(onPick)
    val now = localNow()
    val shown = if (mode == PickerMode.TIME) toDate(now.date, if (value.isEmpty()) now.hour * 60 + now.minute else timeToMinutes(value)) else toDate(parseDate(value) ?: now.date, 12 * 60)
    Sheet(isOpen, onClose, label, footer = {
        Button("Done", {
            if (value.isEmpty()) shown?.let { pick(toText(mode, it)) }
            onClose()
        }, Modifier.fillMaxWidth())
    }) {
        val target = remember { PickerTarget { pick(toText(mode, it)) } }
        UIKitView(
            factory = {
                UIDatePicker().apply {
                    datePickerMode = if (mode == PickerMode.TIME) UIDatePickerMode.UIDatePickerModeTime else UIDatePickerMode.UIDatePickerModeDate
                    preferredDatePickerStyle = if (mode == PickerMode.TIME) UIDatePickerStyle.UIDatePickerStyleWheels else UIDatePickerStyle.UIDatePickerStyleInline
                    parseDate(min)?.let { minimumDate = toDate(it, 0) }
                    parseDate(max)?.let { maximumDate = toDate(it, 24 * 60 - 1) }
                    backgroundColor = theme.colors.surface.toUi()
                    addTarget(target, NSSelectorFromString("changed:"), UIControlEventValueChanged)
                }
            },
            modifier = Modifier.fillMaxWidth().height(if (mode == PickerMode.TIME) 216.dp else 360.dp),
            update = { picker ->
                picker.overrideUserInterfaceStyle = if (theme.isDark) UIUserInterfaceStyle.UIUserInterfaceStyleDark else UIUserInterfaceStyle.UIUserInterfaceStyleLight
                picker.tintColor = theme.colors.primary.toUi()
                shown?.let { if (toText(mode, picker.date) != toText(mode, it)) picker.setDate(it, false) }
            },
        )
    }
}

@Composable
actual fun OnAppState(onFront: () -> Unit, onBackground: () -> Unit) {
    val front by rememberUpdatedState(onFront)
    val background by rememberUpdatedState(onBackground)
    DisposableEffect(Unit) {
        val center = NSNotificationCenter.defaultCenter
        val observers = listOf(
            center.addObserverForName(UIApplicationWillEnterForegroundNotification, null, NSOperationQueue.mainQueue) { front() },
            center.addObserverForName(UIApplicationDidEnterBackgroundNotification, null, NSOperationQueue.mainQueue) { background() },
        )
        front()
        onDispose { observers.forEach { center.removeObserver(it) } }
    }
}
