package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.attendance.AttendanceSources
import com.priyanshusharan.campusiq.attendance.sortByUrgency
import com.priyanshusharan.campusiq.attendance.summarizeOverall
import com.priyanshusharan.campusiq.attendance.summarizeSubject
import com.priyanshusharan.campusiq.classes.*
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.parseBackup
import com.priyanshusharan.campusiq.grading.*
import com.priyanshusharan.campusiq.model.*
import com.priyanshusharan.campusiq.profile.*
import com.priyanshusharan.campusiq.reminders.planReminders
import com.priyanshusharan.campusiq.reports.Analytics
import com.priyanshusharan.campusiq.reports.analyticsReport
import com.priyanshusharan.campusiq.reports.performanceReport
import com.priyanshusharan.campusiq.reports.renderReport
import com.priyanshusharan.campusiq.reports.semesterOutlook
import com.priyanshusharan.campusiq.subjects.*
import com.priyanshusharan.campusiq.timetable.*
import com.priyanshusharan.campusiq.transfer.FileProblem
import com.priyanshusharan.campusiq.transfer.TransferKind
import com.priyanshusharan.campusiq.transfer.parseTransferFile
import com.priyanshusharan.campusiq.transfer.transferFileName
import kotlin.test.Test
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.*

class FormParityTest : Parity() {
    private fun JsonObject.hours(field: String) = getValue(field).jsonObject.let { Hours(it.text("startTime"), it.text("endTime")) }
    private fun JsonObject.number(field: String) = get(field)?.jsonPrimitive?.doubleOrNull
    private val semesterInputs by lazy { answers.getValue("semesters").jsonArray.map { it.jsonObject.getValue("input").jsonObject } }

    /** The generated semester as the app would hold it. */
    private fun appData(input: JsonObject, hours: Hours = Hours("08:00", "18:00"), minutesBefore: Int = 10) = AppData(
        profile = Profile(currentSemester = 3, semesterStartDate = input.textOrNull("start"), semesterEndDate = input.textOrNull("end")),
        subjects = input.read("subjects"),
        timetable = input.read("entries"),
        events = input.read("events"),
        attendance = input.read("records"),
        settings = Settings(
            attendanceTarget = input.double("target"), collegeStartTime = hours.startTime, collegeEndTime = hours.endTime,
            classReminders = true, reminderMinutesBefore = minutesBefore,
        ),
    )

    private fun squash(html: String) = html.replace(Regex("\\s+"), " ")
    private var index = 0

    @Test
    fun `days in the timetable`() {
        index = 0
        compare("days") { case ->
            val input = semesterInputs[index++]
            val hours = case.hours("collegeHours")
            val data = appData(input, hours, case.int("minutesBefore"))
            val now = LocalDateTime.parse(input.text("now"))
            case.expect("marks", data.monthMarks(now))
            case.expect("labels", shortLabels(data.subjects.mapIndexed { at, subject -> subject.copy(shortName = if (at < 2) "DS" else "CN", code = "C$at") }))
            case.expect("reminders", data.planReminders(now).map { listOf(it.entryId, it.at.toString().take(16), it.title, it.body) })
            case.read<List<String>>("dates").zip(case.getValue("days").jsonArray).forEach { (text, expected) ->
                val date = LocalDate.parse(text)
                val day = expected.jsonObject
                val summary = data.summarizeDay(date.toString())
                day.expect("text", listOf(summary.describe(date < now.date), summary.status) + summary.choices(date, now.date))
                val plan = data.schedule(date, now)
                day.expect("plan", listOf(plan.isToday, plan.isInSemester, plan.event) + plan.classes.map { listOf(it.item.id, it.moment, it.status, it.describeState(plan.isToday), it.note) })
                val slots = plan.classes.map { it.item }
                val span = timelineSpan(slots, hours, now.takeIf { day.getValue("usesNow").jsonPrimitive.boolean })
                val placed = placeClasses(slots, hours) { it }
                val ranges = placed.map { it.range }
                val gaps = freeGaps(ranges, span.window)
                day.expect("window", listOf(span.window.start, span.window.end))
                day.expect("line", span.now)
                day.expect("placed", placed.map { listOf(it.item.id, it.range.start, it.range.end, it.lane, it.lanes) })
                day.expect("height", hourHeight(ranges))
                day.expect("hours", hourMarks(span.window))
                day.expect("gaps", gaps.map { listOf(it.start, it.end) })
                day.expect("slots", gaps.flatMap(::splitIntoSlots).map { listOf(it.start, it.end) })
                day.expect("light", listOf(0, 7, 13, 26, 40).map { daylight(it * 61) })
            }
        }
    }

    private val formSubjects = listOf("maths" to "Mathematics", "physics" to "Physics", "labs" to "Chemistry").mapIndexed { index, (id, name) ->
        Subject(id, name, code = listOf("", "PH1", "CH2")[index], faculty = listOf("", "Dr Rao", "")[index], color = "#112233", semesterId = "3")
    }

    private fun fieldsOf(entry: TimetableEntry) = with(entry) { listOf(subjectId, dayOfWeek, date, startsOn, endsOn, startTime, endTime, room, type, color) }

    @Test
    fun `the class form`() = compare("classForms") { case ->
        val input = case.getValue("input").jsonObject
        val now = LocalDateTime.parse(input.text("now"))
        val entries = input.read<List<TimetableEntry>>("entries")
        val hours = input.hours("collegeHours")
        val data = AppData(
            profile = Profile(currentSemester = 3, semesterStartDate = input.textOrNull("start"), semesterEndDate = input.textOrNull("end")),
            subjects = formSubjects, timetable = entries, events = input.read("events"), attendance = input.read("records"),
            settings = Settings(collegeStartTime = hours.startTime, collegeEndTime = hours.endTime),
        )
        val editing = entries.find { it.id == input.textOrNull("editing") }
        val typed = input.getValue("draft").jsonObject
        val draft = ClassDraft(
            repeat = if (typed.text("repeat") == "once") Repeat.ONCE else Repeat.WEEKLY,
            subjectId = typed.text("subjectId"), day = typed["day"]?.jsonPrimitive?.intOrNull, date = typed.text("date"),
            countsFrom = if (typed.text("countsFrom") == "today") CountsFrom.TODAY else CountsFrom.SEMESTER_START,
            startTime = typed.text("startTime"), endTime = typed.text("endTime"), type = typed.read("type"), room = typed.text("room"), color = typed.text("color"),
        )
        val today = now.date.toString()
        val context = data.classFormContext(today, editing)
        val errors = validateClass(draft, context)
        case.expect("errors", errors.mapKeys { it.key.name })
        case.expect("outside", isOutsideCollegeHours(draft, hours))
        case.expect("clash", findWeeklyClash(draft, context)?.id)
        case.expect("asks", changesPastWeeks(draft.day, editing, data.profile?.bounds, today))
        case.expect("suggested", suggestDetails(draft, input.text("other"), entries).let { listOf(it.room, it.type) })
        val entry = if (errors.isEmpty()) toEntry(draft, "#112233") else null
        case.expect("saved", entry?.let { planClassChange(it, draft.countsFrom, editing, now).map(::fieldsOf) })
        case.expect("added", entry?.let(::describeAdded))
        case.expect("groups", groupClassesBySubject(formSubjects, entries).map { group -> listOf(describeSubjectClasses(group)) + group.classes.map { listOf(it.id, describeClassDay(it), describeClass(it)) } })
    }

    @Test
    fun `the profile form`() = compare("profiles") { case ->
        val input = case.getValue("input").jsonObject
        val today = LocalDate.parse(input.text("today"))
        val semester = input["semester"]?.jsonPrimitive?.intOrNull
        val values = ProfileValues(email = input.text("email"), dob = input.text("dob"), currentSemester = semester, semesterStartDate = input.text("start"), semesterEndDate = input.text("end"))
        case.expect("errors", validateProfile(values, today).mapKeys { it.key.name })
        case.expect("suggested", suggestSemesterDates(today, semester).let { listOf(it.start, it.end) })
        case.expect("next", suggestNextDates(today, semester ?: 3, input.textOrNull("lastEnd")).let { listOf(it.start, it.end) })
    }

    private fun testsOf(marks: SubjectMarks) = listTests(marks.components).map { listOf(it.id, it.earnedMarks, it.maxMarks) } + listOf(marks.targets)

    @Test
    fun `grading rules and what they do to marks`() = compare("rules") { case ->
        val input = case.getValue("input").jsonObject
        val isLab = input.getValue("isLab").jsonPrimitive.boolean
        val rules = input.getValue("typed").jsonObject.let {
            MarkingRules(it.number("tests"), it.number("bestOf"), it.number("testMarks"), it.getValue("hasAssignment").jsonPrimitive.boolean, it.number("assignmentMarks"), it.number("labMarks"), it.number("examMarks"))
        }
        val rows = input.getValue("rows").jsonArray.map { it.jsonObject }.map { ScaleRow(it.text("id"), it.text("letter"), it.number("points"), it.number("minMarks")) }
        val change = planRulesChange(input.read("subjects"), input.read<Settings>("before"), input.read<Settings>("after"))
        case.expect("problems", findRuleProblems(rules, isLab).mapKeys { it.key.name })
        case.expect("total", listOf(rules.internal, rules.total, describeTotalProblem(rules.total)))
        case.expect("canSave", canSaveRules(rules, isLab))
        case.expect("scale", findScaleProblems(rows))
        case.expect("pass", lowestPass(rows)?.id)
        case.expect("saved", toGradeScheme(rows, DEFAULT_GRADE_SCHEME).boundaries.map { listOf(it.id, it.minMarks, it.maxMarks, it.gradeLetter, it.gradePoints) })
        case.expect("updates", change.updates.mapValues { listOf(0) + testsOf(it.value) })
        case.expect("losses", change.losses.map { (name, lost) -> listOf(name) + lost.map(::describeLostMark) })
        case.expect("untouched", change.untouched)
    }

    @Test
    fun `scorecards, marks and the performance report`() {
        index = 0
        val inputs = answers.getValue("grades").jsonArray.map { it.jsonObject.getValue("input").jsonObject }
        compare("cards") { case ->
            val input = inputs[index++]
            val scheme = input.read<GradeScheme>("scheme")
            val subjects = input.read<List<Subject>>("subjects")
            val rows = input.read<List<ScorecardRow>>("rows")
            val own = case.getValue("input").jsonObject
            val reported = own.getValue("reported").jsonObject.let { ReportedTotal(it.number("sgpa"), it.number("credits")) }
            val settings = Settings()
            val needs = subjects.map { subjectNeeds(it, scheme, settings) }
            case.expect("problems", findScorecardProblems(rows, reported).let { listOf(it.rows, it.sgpa, it.credits) })
            case.expect("filled", fillFromMarks(rows, needs, scheme).mapValues { (_, row) -> listOf(row.totalMarks, row.gradePoint, row.gradeLetter) })
            val data = AppData(profile = Profile(currentSemester = 3), subjects = subjects, gradeScheme = scheme)
            // Hidden subjects are only kept while they belong to the semester, so "s0" needs one.
            val withHidden = data.copy(subjects = subjects + Subject("s0", semesterId = "3"))
            val update = withHidden.saveScorecard(3, ScorecardDraft(rows, reported, listOf("s0"))).semesters.single()
            case.expect("update", listOf(update.sgpa, update.totalCredits, update.backlogCount, update.backlogCredits, update.sgpaSubjects?.size, update.hiddenSgpaSubjects))
            case.expect("results", rows.map { row ->
                val text = describeResult(row, scheme, 40.0)
                listOf(text.text, text.letter, text.isProblem, resultGrade(row, scheme, 40.0)?.let { listOf(it.letter, it.points, it.isBacklog) }, describeCourse(row))
            })
            val components = subjects.firstOrNull()?.let { componentsOf(it, settings) }
            val draft = own["draft"]?.jsonObject?.mapValues { (_, test) -> TestDraft(test.jsonObject.getValue("isDone").jsonPrimitive.boolean, test.jsonObject.number("marks")) }.orEmpty()
            case.expect("markProblems", components?.let { findMarkProblems(it, draft) }.orEmpty())
            case.expect("applied", components?.let { testsOf(applyDraft(it, draft)) })
            val effect = needs.firstOrNull()?.expected?.let { sgpaEffect(needs.first().subject.credits, subjects.sumOf { subject -> subject.credits }, it.grade, scheme) }
            case.expect("effect", effect?.let { listOf(it.adds, it.most, it.oneGradeLower) })
            case.expect("key", barKey(needs).map { (part, label) -> listOf(part, label) })
            case.expect("names", subjects.map(::describeSubject) + data.copy(gradeEntries = input.read("gradeEntries")).describeSubjectData(subjects))
            if (case.textOrNull("performance") != null) case.expect("performance", squash(renderReport(data.performanceReport(), LocalDate(2026, 12, 27))))
        }
    }

    @Test
    fun `the attendance report`() {
        index = 0
        compare("reports") { case ->
            val data = appData(semesterInputs[index])
            val now = LocalDateTime.parse(semesterInputs[index++].text("now"))
            val sources = AttendanceSources(now, data.timetable, data.attendance, data.events, data.profile?.bounds)
            val attendance = data.subjects.map { summarizeSubject(it, data.settings.attendanceTarget, sources) }
            val semesters = listOf(SemesterSummary(1, null, false, CreditResult(8.255, 20.0)), SemesterSummary(2, null, true, null))
            val analytics = Analytics(8.255, summarizeOverall(attendance, data.settings.attendanceTarget), sortByUrgency(attendance), semesters, data.semesterOutlook())
            case.expect("html", squash(renderReport(analyticsReport(analytics), LocalDate(2026, 1, 5))))
        }
    }

    private fun <T> problemIn(read: () -> T): Pair<T?, String?> = try { read() to null } catch (problem: FileProblem) { null to problem.message }

    @Test
    fun `shared files, whole and broken`() = compare("files") { case ->
        val (file, problem) = problemIn { parseTransferFile(case.text("text")) }
        case.expect("problem", problem)
        case.expect(
            "file",
            file?.let {
                mapOf(
                    "kind" to it.kind,
                    "semester" to it.semester,
                    "subjects" to it.subjects.map { item -> listOf(item.name, item.code, item.credits, item.type, item.faculty, item.color, item.icon) },
                    "classes" to it.classes.map { item -> listOf(item.subjectIndex, item.dayOfWeek, item.date, item.startTime, item.endTime, item.room, item.type, item.color) },
                )
            },
        )
    }

    @Test
    fun `backups, whole and broken`() = compare("backups") { case ->
        val (backup, problem) = problemIn { parseBackup(case.text("text")) }
        case.expect("problem", problem)
        case.expect(
            "counts",
            backup?.data?.let {
                listOf(
                    it.subjects.size, it.timetable.size, it.events.keys.sorted(), it.attendance.size, it.assignments.size, it.exams.size,
                    it.semesters.size, it.gradeEntries.size, it.chats.size, backup.exportedOn,
                )
            },
        )
    }

    @Test
    fun `subject icons, colours, limits and presets`() = compare("subjects") { case ->
        case.expect("icon", suggestIcon(case.text("name"), case.text("code")))
        val branches = presetColleges.single().branches
        case.expect("own", findOwnBranch(case.text("branch"), branches)?.name)
        case.expect("color", pickColor(case.read("colors")))
        case.expect("creditProblem", validateSubject(SubjectDraft(name = "x", credits = case.double("credits"), color = ""), case.double("others"), case.double("before")).credits)
        val codes = case.read<List<String>>("codes")
        val courses = branches.flatMap { it.lists }.first { list -> list.courses.map { it.code } == codes }.courses
        case.expect("imported", toImportedSubjects(courses).map { listOf(it.name, it.code, it.credits, it.type, it.color) })
    }

    @Test
    fun `names of shared files`() = compare("fileNames") { case ->
        val owner = case.read<Profile?>("owner")
        case.expect("names", listOf(transferFileName(TransferKind.SUBJECTS, owner), transferFileName(TransferKind.TIMETABLE, owner)))
    }
}
