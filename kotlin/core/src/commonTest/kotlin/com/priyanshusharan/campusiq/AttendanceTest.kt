package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.attendance.*
import com.priyanshusharan.campusiq.model.AttendanceStatus.ABSENT
import com.priyanshusharan.campusiq.model.AttendanceStatus.CANCELLED
import com.priyanshusharan.campusiq.model.AttendanceStatus.PRESENT
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.model.UNLIMITED
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.roundHalfUp
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AttendanceTest {
    private val noon = at(MONDAY, "12:00")

    /** Whole numbers throughout, so the check itself has no rounding. */
    private fun meets(present: Int, total: Int, target: Double) = present * 10_000L >= roundHalfUp(target * 100).toLong() * total

    @Test
    fun missesAndRecoveryMatchTheirDefinitionForEverySmallCase() {
        for (target in listOf(1.0, 33.3, 50.0, 60.0, 66.67, 70.0, 75.0, 80.0, 82.35, 85.0, 90.0, 95.0, 99.9, 100.0)) for (total in 1..60) for (present in 0..total) {
            val label = "$present/$total at $target%"
            val misses = canMiss(present, total, target)
            val needed = needToAttend(present, total, target)
            if (meets(present, total, target)) {
                assertEquals(0, needed, label)
                assertTrue(meets(present, total + misses, target) && !meets(present, total + misses + 1, target), label)
            } else {
                assertEquals(0, misses, label)
                if (needed == UNLIMITED) assertEquals(100.0, target, label)
                else assertTrue(meets(present + needed, total + needed, target) && !meets(present + needed - 1, total + needed - 1, target), label)
            }
        }
    }

    @Test
    fun extremeTargetsAndNoClassesHaveSensibleLimits() {
        assertEquals(UNLIMITED, canMiss(5, 10, 0.0))
        assertEquals(UNLIMITED, needToAttend(9, 10, 100.0))
        assertEquals(0, canMiss(0, 0, 75.0))
        assertEquals(100.0, attendancePercentage(0, 0))
        assertEquals(33.33, attendancePercentage(1, 3))
    }

    @Test
    fun oneClassNeverCountsTwice() {
        fun counts(entries: List<String>, entryId: String?) = summarizeSubject(maths, 75.0, sources(noon, entries.mapIndexed { i, id -> weekly(id, 0, if (i == 0) "09:00" else "11:00", if (i == 0) "10:00" else "11:30") }, listOf(mark("2026-12-07", ABSENT, entryId)))).let { it.present to it.absent }
        assertEquals(2 to 1, counts(listOf("new-id"), "old-id"))
        assertEquals(2 to 1, counts(listOf("new-id"), null))
        assertEquals(5 to 1, counts(listOf("new-id", "second"), "old-id"))
    }

    @Test
    fun markingFindsTheRecordThatAlreadyStandsForAClass() {
        val entries = listOf(weekly("first", 0), weekly("second", 0, "14:00", "15:00"))
        val old = mark(MONDAY, ABSENT, "old-id")
        val linked = mark(MONDAY, PRESENT, "second")
        assertEquals(old, findClassRecord("maths", MONDAY, "first", entries, listOf(old)))
        assertNull(findClassRecord("maths", MONDAY, "second", entries, listOf(old)))
        assertEquals(linked, findClassRecord("maths", MONDAY, "second", entries, listOf(old, linked)))
        assertNull(findClassRecord("maths", MONDAY, null, entries, listOf(old)))
    }

    @Test
    fun aPercentageJustUnderTheTargetNeverRoundsUpToIt() {
        assertEquals(listOf("84.6%", "84.9%", "84%", "85%"), listOf(84.62, 84.99, 84.2, 85.4).map { formatPercent(it, 85.0) })
    }

    @Test
    fun subjectsBelowTargetComeFirstAndSubjectsWithoutClassesLast() {
        val list = listOf(counted(0, 0, name = "New"), counted(9, 1, name = "Safe"), counted(6, 4, name = "Low"), counted(3, 1, name = "Edge"), counted(4, 6, name = "Lowest"), counted(1, 1, 0.0, "Free"))
        assertEquals(listOf("Lowest", "Low", "Edge", "Safe", "Free", "New"), sortByUrgency(list).map { it.subjectName })
    }

    @Test
    fun theSkipAnswerNeverSaysYesWhenSkippingBreaksTheTarget() {
        val safe = AttendanceOutlook(26, 84.6, 75.0, 3, 0)
        assertEquals(Answer("You Can Skip This One", "It takes you from 85% to 82%. You would have 2 misses left."), answerSkip(safe, 81.5))
        assertEquals("Don't Miss This One", answerSkip(safe.copy(canMiss = 0), 74.0).title)
        assertEquals("Don't Miss This One", answerSkip(safe.copy(percentage = 70.0, needToAttend = 4), 68.0).title)
        for (odd in listOf(safe.copy(canMiss = UNLIMITED, target = 0.0), safe.copy(percentage = 98.0, target = 100.0, needToAttend = UNLIMITED))) {
            assertTrue("$UNLIMITED" !in answerSkip(odd, 80.0).detail + describeOutlook(odd) + describeOutlookBriefly(odd))
        }
    }

    @Test
    fun theRecoveryForecastEndsOnTheClassThatReachesTheTarget() {
        val sources = sources(at("2026-12-22", "10:42"), listOf(weekly("w", 0)), semester = SemesterBounds("2026-12-01", "2027-01-31"))
        val recovery = forecastRecovery(counted(7, 3), sources)!!
        assertEquals(listOf(Triple("2026-12-28", 72.73, Weather.RAIN), Triple("2027-01-04", 75.0, Weather.CLOUDY)), recovery.steps.map { Triple(it.date, it.percentage, it.weather) })
        assertEquals("Attend the Next 2 to Be Safe", answerSubject(counted(7, 3), recovery).title)
        val tooLate = forecastRecovery(counted(2, 8), sources)!!
        assertEquals(Answer("You Can't Get Back to 75%", "Going to all 5 classes left gets you to 47%:"), answerSubject(counted(2, 8), tooLate))
    }

    @Test
    fun theTrendShowsEachMonthAndFinishesNow() {
        val records = listOf(mark("2026-10-26", ABSENT, "w"), mark("2026-11-02", PRESENT, "w"), mark("2026-12-14", ABSENT, "w"))
        val sources = sources(at("2026-12-22", "10:42"), listOf(weekly("w", 0)), records, SemesterBounds("2026-10-20", "2027-01-31"))
        assertEquals(listOf(TrendPoint("Oct", 0.0), TrendPoint("Nov", 83.33), TrendPoint("Dec", 77.78)), monthlyTrend(listOf(maths), 75.0, sources))
    }

    @Test
    fun historyAgreesWithTheTotals() {
        val entries = listOf(weekly("w", 0), weekly("lab", 0, "14:00", "16:00", ClassType.LAB))
        val records = listOf(mark("2026-12-07", ABSENT, "w"), mark("2026-12-14", CANCELLED, "lab"), mark("2026-12-09", ABSENT, "deleted"))
        val sources = sources(at("2026-12-22", "10:42"), entries, records)
        val classes = pastClasses("maths", sources)
        val summary = summarizeSubject(maths, 75.0, sources)
        assertEquals(
            listOf("21 ASSUMED LAB", "21 ASSUMED LECTURE", "14 CANCELLED LAB", "14 ASSUMED LECTURE", "09 ABSENT LECTURE", "07 ASSUMED LAB", "07 ABSENT LECTURE"),
            classes.map { "${it.date.takeLast(2)} ${it.status} ${it.type}" },
        )
        assertEquals(listOf(summary.present, summary.assumed, summary.absent, 7), listOf(HistoryFilter.PRESENT, HistoryFilter.ASSUMED, HistoryFilter.ABSENT, HistoryFilter.ALL).map { filter -> classes.count { it.matches(filter) } })
        val split = splitTheoryAndLab(maths, 75.0, sources)!!
        assertEquals(summary.totalClasses, split.theory.totalClasses + split.lab.totalClasses)
    }
}
