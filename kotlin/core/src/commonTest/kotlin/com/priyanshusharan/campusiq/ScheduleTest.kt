package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.Hours
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.schedule.*
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.datetime.LocalDate

class ScheduleTest {
    private val today = LocalDate(2026, 12, 21)

    @Test
    fun timesCompareByClock() {
        assertEquals(listOf(545, 545, 0, 750, 870, 0), listOf("09:05", "9:05", "12:00 AM", "12:30 pm", "02:30 PM", "").map(::timeToMinutes))
        assertEquals("2:05 PM", formatTime("14:05"))
        assertEquals("12:00 AM", formatTime("0:00"))
    }

    @Test
    fun anExtraClassHappensOnlyOnItsDate() {
        val entries = listOf(weekly("late", 0, "10:00", "11:00"), weekly("early", 0, "9:00", "10:00"), extra("extra", MONDAY, "12:00", "13:00"))
        assertEquals(listOf("early", "late", "extra"), classesOnDate(entries, MONDAY).map { it.id })
        assertEquals(listOf("early", "late"), classesOnDate(entries, "2026-12-28").map { it.id })
        assertEquals(listOf("early", "late"), weeklyClasses(entries, 0).map { it.id })
    }

    @Test
    fun holidaysAndDatesOutsideTheSemesterHaveNoClasses() {
        val entries = listOf(weekly("monday", 0), extra("extra", MONDAY, "12:00", "13:00"))
        assertEquals(0, classesOnDate(entries, MONDAY, events = mapOf(MONDAY to DayEvent.HOLIDAY)).size)
        assertEquals(0, classesOnDate(entries, MONDAY, SemesterBounds(end = "2026-12-20")).size)
        assertEquals(0, classesOnDate(entries, MONDAY, SemesterBounds(start = "2026-12-22")).size)
        assertEquals(2, classesOnDate(entries, MONDAY, SemesterBounds(MONDAY, MONDAY)).size)
        assertEquals(2, classesOnDate(entries, MONDAY).size)
    }

    @Test
    fun aClassIsOverOnceItsEndPassesAlsoAfterMidnight() {
        assertFalse(hasClassEnded(weekly("day", 0), MONDAY, at(MONDAY, "09:59")))
        assertTrue(hasClassEnded(weekly("day", 0), MONDAY, at(MONDAY, "10:00")))
        val night = weekly("night", 0, "23:00", "00:30")
        assertFalse(hasClassEnded(night, MONDAY, at("2026-12-22", "00:29")))
        assertTrue(hasClassEnded(night, MONDAY, at("2026-12-22", "00:30")))
    }

    @Test
    fun aClassFitsHoursThatRunPastMidnight() {
        val night = Hours("18:00", "02:00")
        assertEquals(listOf(true, true, false, false), listOf("23:30" to "00:30", "00:30" to "01:30", "01:30" to "02:30", "17:00" to "18:30").map { isWithinHours(Hours(it.first, it.second), night) })
    }

    @Test
    fun followsAStudentThroughTheDay() {
        val classes = listOf(weekly("a", 0, "9:00", "10:00"), weekly("b", 0, "11:00", "12:00"), weekly("c", 0, "23:00", "00:30"))
        fun status(time: String) = with(dayStatus(classes, timeToMinutes(time))) { listOf(current?.id, next?.id, minutesToNext, minutesLeft, remaining, done) }
        assertEquals(listOf(null, "a", 15, null, 3, 0), status("08:45"))
        assertEquals(listOf("a", "b", 120, 60, 3, 0), status("09:00"))
        assertEquals(listOf(null, "b", 60, null, 2, 1), status("10:00"))
        assertEquals(listOf("c", null, null, 60, 1, 2), status("23:30"))
    }

    @Test
    fun anUnreadableDateIsShownAsMissing() {
        assertEquals("No date", formatDate("not a date", today))
        assertEquals("No date", formatDateShort(""))
        assertEquals("Tue 22 Dec", formatDateShort("2026-12-22"))
        assertEquals(listOf("Today", "Tomorrow", "Yesterday", "25 Dec"), listOf(MONDAY, "2026-12-22", "2026-12-20", "2026-12-25").map { formatDate(it, today) })
        assertFalse(isRealDate("2026-02-31"))
        assertTrue(isRealDate("2028-02-29"))
    }

    @Test
    fun weeksStartWhereTheStudentWants() {
        assertEquals("2026-12-21", weekDates(LocalDate(2026, 12, 27), startsOnSunday = false).first().toString())
        assertEquals("2026-12-27", weekDates(LocalDate(2026, 12, 27), startsOnSunday = true).first().toString())
        assertEquals("December – January 2027", formatMonths(weekDates(LocalDate(2027, 1, 1), startsOnSunday = false), today))
    }
}
