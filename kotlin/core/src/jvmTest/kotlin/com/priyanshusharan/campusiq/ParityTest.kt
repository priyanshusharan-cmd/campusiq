package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.attendance.*
import com.priyanshusharan.campusiq.grading.*
import com.priyanshusharan.campusiq.model.*
import com.priyanshusharan.campusiq.schedule.*
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.Rgb
import com.priyanshusharan.campusiq.theme.colorFor
import com.priyanshusharan.campusiq.theme.ensureReadable
import com.priyanshusharan.campusiq.theme.lightColors
import com.priyanshusharan.campusiq.theme.mix
import com.priyanshusharan.campusiq.theme.readableOn
import com.priyanshusharan.campusiq.today.UpcomingDay
import com.priyanshusharan.campusiq.today.headline
import com.priyanshusharan.campusiq.today.skyMode
import com.priyanshusharan.campusiq.today.sunPosition
import kotlin.test.Test
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.*

class ParityTest : Parity() {
    @Test
    fun `attendance counts, words and number formats`() = compare("numbers") { case ->
        val (present, total) = case.int("present") to case.int("total")
        val target = case.double("target")
        val value = case.double("value")
        val verdict = skipVerdict(present, total, target)
        val outlook = AttendanceOutlook(total, verdict.percentage, target, verdict.canMiss, verdict.needToAttend)
        case.expect("kind", verdict.kind)
        case.expect("canMiss", verdict.canMiss)
        case.expect("needToAttend", verdict.needToAttend)
        case.expect("percentage", verdict.percentage)
        case.expect("ifSkipped", verdict.ifSkipped)
        case.expect("weather", outlook.weather)
        case.expect(
            "texts",
            answerSkip(outlook, verdict.ifSkipped).lines + listOf(
                describeOutlook(outlook), describeOutlookBriefly(outlook), formatPercent(verdict.percentage, target), formatPercent(value, target),
                fixedDecimals(value, 1), fixedDecimals(value, 2), formatMarks(value), formatEstimate(value), plainNumber(target),
            ),
        )
    }

    private fun JsonObject.hours(field: String) = getValue(field).jsonObject.let { Hours(it.text("startTime"), it.text("endTime")) }

    @Test
    fun `times of day`() = compare("times") { case ->
        val time = case.text("time")
        val slot = case.hours("slot")
        val hours = case.hours("hours")
        case.expect("minutes", timeToMinutes(time))
        case.expect("text", formatTime(time))
        case.expect("short", formatShortTime(time))
        case.expect("range", toMinuteRange(slot, hours).let { listOf(it.start, it.end) })
        case.expect("within", isWithinHours(slot, hours))
        case.expect("moved", moveStart(slot, case.text("next")).let { listOf(it.startTime, it.endTime) })
        val now = LocalDateTime.parse(case.text("now"))
        case.expect("texts", listOf(formatTimeRange(slot), formatShortTimeRange(slot), collegeDate(now, hours).toString()))
    }

    private fun numbersOf(item: SubjectAttendance) =
        listOf(item.present, item.absent, item.cancelled, item.holiday, item.assumed, item.percentage, item.target, item.canMiss, item.needToAttend)

    @Test
    fun `whole semesters of classes and marks`() = compare("semesters") { case ->
        val input = case.getValue("input").jsonObject
        val now = LocalDateTime.parse(input.text("now"))
        val entries = input.read<List<TimetableEntry>>("entries")
        val events = input.read<Map<String, DayEvent>>("events")
        val bounds = SemesterBounds(input.textOrNull("start"), input.textOrNull("end"))
        val subjects = input.read<List<Subject>>("subjects")
        val target = input.double("target")
        val sources = AttendanceSources(now, entries, input.read("records"), events, bounds)

        val attendance = subjects.map { summarizeSubject(it, target, sources) }
        val overall = summarizeOverall(attendance, target)
        case.expect("attendance", attendance.map(::numbersOf))
        case.expect("overall", listOf(overall.present, overall.absent, null, null, overall.assumed, overall.percentage, overall.target, overall.canMiss, overall.needToAttend))
        case.expect("overallAnswer", describeOverall(overall).lines)
        case.expect("order", sortByUrgency(attendance).map { it.subjectId })
        case.expect("trend", monthlyTrend(subjects, target, sources).map { listOf(it.label, it.value) })

        fun classesOn(date: String) = withSubjects(classesOnDate(entries, date, bounds, events), subjects)
        val today = now.date
        val classes = classesOn(today.toString())
        val status = dayStatus(classes, now.minuteOfDay)
        val upcoming = (1..7).map { today.plusDays(it) }.map { UpcomingDay(it, classesOn(it.toString())) }.find { it.classes.isNotEmpty() }
        case.expect("today", classes.map { it.id })
        case.expect("day", listOf(status.current?.id, status.next?.id, status.minutesToNext, status.minutesLeft, status.remaining, status.done))
        case.expect("headline", headline(status, classes.size, today, upcoming, events[today.toString()]).lines)
        case.expect("sky", skyMode(now))
        case.expect("sun", sunPosition(classes, now)?.let { listOf(it.sun) + it.stops })

        val pages = subjects.zip(attendance).map { (subject, counted) ->
            val history = pastClasses(subject.id, sources)
            val recovery = forecastRecovery(counted, sources)
            val whatIf = describeWhatIf(counted, WhatIfPlan.valueOf(input.text("plan").uppercase()), input.int("steps"))
            mapOf(
                "past" to history.map { listOf(it.key, it.date, it.status, it.type, it.entryId, it.recordId) },
                "marks" to dayMarks(history),
                "recent" to recentHistory(subject.id, sources, 5).map { listOf(it.date, it.entryId, it.status) },
                "upcoming" to upcomingClasses(subject.id, sources, 4).map { listOf(it.date, it.entry.id) },
                "recovery" to recovery?.let { mapOf("reaches" to it.reachesTarget, "steps" to it.steps.map { step -> listOf(step.date, step.entryId, step.percentage, step.weather) }) },
                "answer" to answerSubject(counted, recovery).lines,
                "whatIf" to listOf(whatIf.weather) + whatIf.answer.lines,
                "split" to splitTheoryAndLab(subject, target, sources)?.let { listOf(numbersOf(it.theory), numbersOf(it.lab)) },
            )
        }
        case.getValue("pages").jsonArray.zip(pages).forEach { (expected, actual) -> actual.forEach { (field, value) -> expected.jsonObject.expect(field, value) } }
    }

    @Test
    fun `grades, plans and scorecards`() = compare("grades") { case ->
        val input = case.getValue("input").jsonObject
        val subjects = input.read<List<Subject>>("subjects")
        val scheme = input.read<GradeScheme>("scheme")
        val settings = if (input.getValue("useSettings").jsonPrimitive.boolean) Settings() else null
        val target = input.double("target")

        val projection = projectSgpa(subjects, scheme, settings)
        case.expect("projection", with(projection) { listOf(value, best, basis, assessedSubjects, includedSubjects, totalSubjects) })
        case.expect("projectionTexts", listOf(formatProjectedSgpa(projection.value, projection.basis), describeProjection(projection)))

        val needs = subjects.map { subjectNeeds(it, scheme, settings) }
        case.expect("needs", needs.map { item ->
            mapOf(
                "expected" to item.expected?.let { listOf(it.percent, it.grade.gradeLetter, it.basis) },
                "numbers" to listOf(item.secured, item.possible, item.open),
                "lastTest" to item.lastTest,
                "options" to item.options.map { listOf(it.grade.gradeLetter, it.needed) },
                "text" to describeExpected(item).text,
            )
        })
        case.expect("scores", subjects.map { subject -> scoreBounds(componentsOf(subject, settings)).let { listOf(it.floor, it.ceiling) } })
        case.expect("plans", PlanStyle.entries.associate { style ->
            val plan = planSemester(needs, target, style)
            style.name to mapOf(
                "sgpa" to plan.sgpa,
                "share" to plan.share,
                "goals" to plan.goals.map { listOf(it.goal.grade.gradeLetter, it.goal.needed, describeGoal(it.needs, it.goal).text) },
            )
        })

        val semester = input.read<Semester>("semester")
        val gradeEntries = input.read<List<GradeEntry>>("gradeEntries")
        case.expect("summary", with(summarizeScorecard(input.read("rows"), 40.0)) { listOf(sgpa, totalCredits, backlogCount, backlogCredits) })
        case.expect("result", semesterResult(semester, gradeEntries)?.let { listOf(it.points, it.credits) })
        case.expect("rows", scorecardRows(semester, gradeEntries, subjects).map { listOf(it.id, it.name, it.code, it.credits, it.totalMarks, it.gradePoint, it.gradeLetter) })
        case.expect("finalSgpa", finalSgpa(semester, subjects))
    }

    @Test
    fun `colours and short names`() = compare("looks") { case ->
        val from = Rgb.parse(case.text("from"))
        val to = Rgb.parse(case.text("to"))
        case.expect("short", shortNameOf(case.text("name")))
        case.expect("color", colorFor(case.text("name")))
        case.expect("mixed", mix(from, to, case.double("amount")).toHex())
        case.expect("readableOn", readableOn(from).toHex())
        case.expect("readable", ensureReadable(from, to, lightColors.textPrimary).toHex())
    }
}
