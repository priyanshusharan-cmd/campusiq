package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.data.*
import com.priyanshusharan.campusiq.model.*
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class SavedStoresTest {
    private fun state(json: String, version: Int = 0) = """{"state":$json,"version":$version}"""
    private fun read(vararg stores: Pair<StoreName, String>): ReadResult {
        val texts = stores.associate { (name, text) -> name.key to text }
        return readStores(texts::get)
    }

    private val profile = StoreName.PROFILE to state("""{"profile":{"id":"p","name":"Asha","currentSemester":3,"semesterStartDate":"2026-12-01","semesterEndDate":"2026-12-31"}}""")

    @Test
    fun aNewPhoneStartsEmptyAndWithoutProblems() {
        assertEquals(ReadResult(AppData(), emptyMap()), read())
    }

    @Test
    fun everythingSavedIsReadBackTheSame() {
        val data = AppData(
            profile = Profile(id = "p", name = "Asha", currentSemester = 3, semesterStartDate = "2026-12-01"),
            subjects = listOf(maths.copy(components = listOf(bestOf(2, listOf(18.0, null))), targetMarks = mapOf("see" to 40.0))),
            timetable = listOf(weekly("w", 0), extra("x", MONDAY)),
            events = mapOf(MONDAY to DayEvent.HOLIDAY),
            attendance = listOf(mark(MONDAY, AttendanceStatus.ABSENT, "w")),
            semesters = listOf(Semester("s", "Semester 2", 2, sgpa = 8.5, totalCredits = 20.0, sgpaSubjects = listOf(ScorecardRow("a", "A", credits = "4", gradePoint = "9")))),
            settings = Settings(theme = ThemeMode.DARK, attendanceTarget = 75.0, aiProviders = DEFAULT_AI_PROVIDERS.reversed(), aiModels = mapOf("claude" to "x")),
        )
        val texts = data.toStores().mapKeys { it.key.key }
        assertEquals(ReadResult(data, emptyMap()), readStores(texts::get))
    }

    @Test
    fun oneDamagedItemDoesNotTakeTheOthersWithIt() {
        val text = state("""{"records":[{"id":"r1","subjectId":"m","date":"2026-12-07","status":"absent"},{"id":"r2"}]}""")
        val (data, problems) = read(profile, StoreName.ATTENDANCE to text)
        assertEquals(listOf("r1"), data.attendance.map { it.id })
        assertEquals(mapOf(StoreName.ATTENDANCE to text), problems, "the text is kept for a rescue copy")
    }

    @Test
    fun aDamagedStoreLeavesTheOthersReadable() {
        val (data, problems) = read(profile, StoreName.EXAMS to """{"state":""")
        assertEquals("Asha", data.profile?.name)
        assertEquals(setOf(StoreName.EXAMS), problems.keys)
    }

    @Test
    fun subjectsOfEarlierVersionsGetAPlainSemester() {
        val (data) = read(
            profile,
            StoreName.ACADEMIC to state("""{"semesters":[{"id":"uuid","number":2,"name":"Semester 2","isCurrent":false}],"gradeEntries":[]}"""),
            StoreName.SUBJECTS to state("""{"subjects":[{"id":"a","name":"A","semesterId":"sem-3","type":"elective","credits":3},{"id":"b","name":"B","semesterId":"","credits":"4"},{"id":"c","name":"C","semesterId":"uuid","credits":3,"labMarks":20,"labInternalMarks":[20]},{"id":"d","name":"D","semesterId":"gone","credits":3}]}"""),
        )
        assertEquals(listOf("3", "4", "2", "1"), data.subjects.map { it.semesterId })
        assertEquals(SubjectType.THEORY, data.subjects[0].type)
        assertEquals(4.0, data.subjects[1].credits)
        assertEquals(0.0, data.subjects[2].labMarks)
    }

    @Test
    fun coursesOfTheCurrentScorecardBecomeSubjectsWhenThereAreNone() {
        val rows = """{"id":"x","name":"Networks","code":"CS5","credits":"0","totalMarks":"","gradePoint":""},{"id":"y","name":" ","code":"","credits":"","totalMarks":"","gradePoint":""}"""
        val (data) = read(profile, StoreName.ACADEMIC to state("""{"semesters":[{"id":"s","number":3,"sgpaSubjects":[$rows]}],"gradeEntries":[]}"""))
        assertEquals(listOf(Triple("Networks", 0.0, "3")), data.subjects.map { Triple(it.name, it.credits, it.semesterId) })
    }

    @Test
    fun examDaysOfEarlierVersionsStayWithoutClasses() {
        val (data) = read(StoreName.TIMETABLE to state("""{"entries":[],"events":{"2026-11-01":"exam","2026-10-02":"holiday"}}"""))
        assertEquals(mapOf("2026-11-01" to DayEvent.HOLIDAY, "2026-10-02" to DayEvent.HOLIDAY), data.events)
    }

    @Test
    fun settingsKeepWhatThisVersionKnowsAndDropOldKeys() {
        val (data, problems) = read(StoreName.SETTINGS to state("""{"attendanceTarget":80,"theme":"dark","weekStartsOn":"many","gemmaApiKey":"secret","cloudAiEnabled":false,"useOfflineAIFallback":false}""", 2))
        assertEquals(80.0 to ThemeMode.DARK, data.settings.attendanceTarget to data.settings.theme)
        assertEquals(0, data.settings.weekStartsOn, "one unreadable value does not reset the rest")
        assertEquals(listOf(false, true, true, false), data.settings.aiProviders.map { it.enabled })
        assertFalse(data.settings.basicOfflineHelp)
        assertTrue(problems.isEmpty())
        assertFalse("secret" in data.toStores().values.joinToString())
    }

    @Test
    fun theAiOrderHoldsEveryProviderOnce() {
        val (data) = read(StoreName.SETTINGS to state("""{"aiProviders":[{"id":"claude","enabled":false},{"id":"claude","enabled":true},{"id":"other","enabled":true}]}""", 4))
        assertEquals(listOf(AiProvider.CLAUDE, AiProvider.GOOGLE, AiProvider.OPENAI, AiProvider.COMPUTER), data.settings.aiProviders.map { it.id })
        assertEquals(AiProvider.GOOGLE, moveProvider(data.settings.aiProviders, AiProvider.GOOGLE, -1).first().id)
    }

    private val semester = AppData(profile = Profile(currentSemester = 3, semesterStartDate = "2026-12-01", semesterEndDate = "2026-12-31"))

    @Test
    fun markingAWholeDayCoversOnlyThisSemestersClassesOnThatDate() {
        val data = semester.copy(
            subjects = listOf(maths, maths.copy(id = "old", semesterId = "2")),
            timetable = listOf(weekly("monday", 0), extra("other", "2026-12-28"), extra("extra", MONDAY, "12:00", "13:00"), weekly("last", 0, subjectId = "old")),
        )
        fun AppData.marks() = attendance.map { it.timetableEntryId to it.status }
        val marked = data.markWholeDay(MONDAY, AttendanceStatus.PRESENT)
        assertEquals(listOf("monday" to AttendanceStatus.PRESENT, "extra" to AttendanceStatus.PRESENT), marked.marks())
        val holiday = marked.markHoliday(MONDAY)
        assertEquals(listOf("monday" to AttendanceStatus.HOLIDAY, "extra" to AttendanceStatus.HOLIDAY), holiday.marks())
        assertEquals(DayEvent.HOLIDAY, holiday.events[MONDAY])
        assertEquals(2, holiday.markWholeDay("2027-01-04", AttendanceStatus.PRESENT).attendance.size, "after the semester")
    }

    @Test
    fun markingAClassUpdatesItsOldRecord() {
        val data = semester.copy(timetable = listOf(weekly("new-id", 0)), attendance = listOf(mark(MONDAY, AttendanceStatus.PRESENT, "old-id", "saved")))
        val record = data.markAttendance("maths", MONDAY, AttendanceStatus.ABSENT, "new-id").attendance.single()
        assertEquals(Triple("saved", AttendanceStatus.ABSENT, "new-id"), Triple(record.id, record.status, record.timetableEntryId))
        assertTrue(data.clearClassMark("maths", MONDAY, "new-id").attendance.isEmpty())
    }

    @Test
    fun removingASubjectRemovesWhatBelongsToItAndAddsTheScorecardUpAgain() {
        fun row(id: String, marks: String, points: String) = ScorecardRow(id, id, "", "4", marks, points)
        val card = Semester("s", "Semester 3", 3, sgpa = 7.0, totalCredits = 8.0, sgpaSubjects = listOf(row("maths", "80", "9"), row("b", "45", "4")))
        val data = semester.copy(subjects = listOf(maths), timetable = listOf(weekly("w", 0)), attendance = listOf(mark(MONDAY, AttendanceStatus.ABSENT, "w")), semesters = listOf(card), settings = Settings(passingMarks = 50.0))
        val after = data.removeSubject("maths")
        assertEquals(0, after.subjects.size + after.timetable.size + after.attendance.size)
        assertEquals(listOf<Any?>(4.0, 4.0, 1, 4.0), with(after.semesters.single()) { listOf(sgpa, totalCredits, backlogCount, backlogCredits) })
        val blank = data.copy(semesters = listOf(card.copy(sgpaSubjects = listOf(row("maths", "80", "9"), row("b", "", ""))))).removeSubject("maths")
        assertNull(blank.semesters.single().sgpa)
        assertEquals(0.0, blank.cgpa)
    }
}
