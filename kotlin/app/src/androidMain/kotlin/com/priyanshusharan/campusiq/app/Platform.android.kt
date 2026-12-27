package com.priyanshusharan.campusiq.app.shell

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.text.format.DateFormat
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.priyanshusharan.campusiq.schedule.localNow
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toTimeText
import java.util.Calendar
import kotlinx.datetime.LocalDate
import kotlinx.datetime.number

@Composable
actual fun BackHandler(enabled: Boolean, onBack: () -> Unit) = androidx.activity.compose.BackHandler(enabled, onBack)

private fun LocalDate.toMillis(): Long = Calendar.getInstance().apply { clear(); set(year, month.number - 1, day) }.timeInMillis

@Composable
actual fun DateTimePicker(mode: PickerMode, value: String, min: String, max: String, isOpen: Boolean, label: String, onPick: (String) -> Unit, onClose: () -> Unit) {
    if (!isOpen) return
    val context = LocalContext.current
    val pick by rememberUpdatedState(onPick)
    val close by rememberUpdatedState(onClose)
    DisposableEffect(Unit) {
        val now = localNow()
        val dialog = when (mode) {
            PickerMode.DATE -> {
                val shown = parseDate(value) ?: now.date
                DatePickerDialog(context, { _, year, month, day -> pick(LocalDate(year, month + 1, day).toString()) }, shown.year, shown.month.number - 1, shown.day).apply {
                    parseDate(min)?.let { datePicker.minDate = it.toMillis() }
                    parseDate(max)?.let { datePicker.maxDate = it.toMillis() }
                }
            }
            PickerMode.TIME -> {
                val minute = if (value.isEmpty()) now.hour * 60 else timeToMinutes(value)
                TimePickerDialog(context, { _, hour, minutes -> pick(toTimeText(hour * 60 + minutes)) }, minute / 60, minute % 60, DateFormat.is24HourFormat(context))
            }
        }
        dialog.setOnDismissListener { close() }
        dialog.show()
        onDispose { dialog.setOnDismissListener(null); dialog.dismiss() }
    }
}

@Composable
actual fun OnAppState(onFront: () -> Unit, onBackground: () -> Unit) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val front by rememberUpdatedState(onFront)
    val background by rememberUpdatedState(onBackground)
    DisposableEffect(lifecycle) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_START) front()
            if (event == Lifecycle.Event.ON_STOP) background()
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }
}
