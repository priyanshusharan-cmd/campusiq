package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.ai.changes.ActionAttendance
import com.priyanshusharan.campusiq.ai.changes.ActionChange
import com.priyanshusharan.campusiq.ai.changes.ActionDraft
import com.priyanshusharan.campusiq.ai.changes.AttendanceRange
import com.priyanshusharan.campusiq.ai.changes.ChangeTarget
import com.priyanshusharan.campusiq.classes.countClasses
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.markLabel
import com.priyanshusharan.campusiq.schedule.formatDateShort
import kotlinx.datetime.LocalDateTime

/** `isUnderstood` is false when the question needs an AI. */
data class OfflineReply(val reply: String, val isUnderstood: Boolean)

/** Questions to ask next, about one of the student's own subjects. */
private fun suggestQuestions(college: College): String {
    val example = (college.courses.find { it.attendance.totalClasses > 0 } ?: college.courses.firstOrNull())?.label ?: "Maths"
    return listOf("When is my next $example class?", "If I miss 2 $example classes, what happens?", "Can I skip tomorrow?", "What do I need for an A in $example?", "Am I free on Friday afternoon?").joinToString("\n") { "- $it" }
}

/** Older questions rarely matter for a follow-up. */
private const val REMEMBERED = 6

/** Answers from the saved data alone, for when no AI is set up or reachable. `earlier` are the questions before, oldest first. */
fun askOffline(question: String, data: AppData, now: LocalDateTime, earlier: List<String> = emptyList()): OfflineReply {
    val college = College(data, now)
    val asked = understandChat(earlier.takeLast(REMEMBERED) + question, college)
    if (asked.topic == null || asked.topic == Topic.OPEN) {
        val reason = if (asked.topic != null) "That needs an AI. From your saved data" else "I didn't understand that one."
        return OfflineReply("$reason I can answer questions like:\n\n${suggestQuestions(college)}", isUnderstood = false)
    }
    if (college.courses.isEmpty() && asked.topic != Topic.GREETING && asked.topic != Topic.ABILITIES) return OfflineReply("Add your subjects and classes first. Then I can answer questions about them.", isUnderstood = true)
    val reply = when (asked.topic) {
        Topic.GREETING -> "Hi! Ask me about your classes, attendance or grades. For example:\n\n${suggestQuestions(college)}"
        Topic.ABILITIES -> "I answer from your saved data, without internet. For example:\n\n${suggestQuestions(college)}\n\nI can also mark attendance and holidays, such as \"I missed my classes today\". You check it before it is saved."
        Topic.THANKS -> "You're welcome!"
        Topic.TEACHER -> answerTeacher(asked, college)
        Topic.ROOM -> answerRoom(asked, college)
        Topic.CREDITS -> answerCredits(asked, college)
        Topic.TARGET -> answerTarget(asked, college)
        Topic.HOLIDAYS -> answerHolidays(asked, college)
        Topic.SEMESTER -> answerSemester(college)
        Topic.TARGET_CGPA -> answerTargetCgpa(asked, college)
        Topic.TARGET_SGPA -> answerTargetSgpa(asked, college)
        Topic.GRADE_NEEDS -> answerGradeNeeds(asked, college)
        Topic.FREE -> answerFree(asked, college)
        Topic.WHAT_IF -> answerWhatIf(asked, college)
        Topic.PERCENT_NEEDS -> answerPercentNeeds(asked, college)
        Topic.RECORD -> answerRecord(asked, college)
        Topic.SKIP_DAY -> answerSkipDay(asked, college)
        Topic.NEXT_CLASS -> answerNextClass(asked, college)
        Topic.LAST_CLASS -> answerLastClass(asked, college)
        Topic.RANKING -> if (asked.isAboutMarks) answerMarksRanking(asked, college) else answerRanking(asked, college)
        Topic.ATTENDANCE -> answerAttendance(asked, college)
        Topic.GRADES -> answerGrades(asked, college)
        Topic.SCHEDULE -> answerSchedule(asked, college)
        Topic.OVERVIEW -> answerOverview(asked, college)
        Topic.SUBJECTS -> answerSubjects(college)
        Topic.OPEN -> error("answered above")
    }
    return OfflineReply(reply, isUnderstood = true)
}

private val CLEARS = Regex("""\b(remove|delete|clear|undo|unmark|not a holiday|no longer)\b""")
private val HOLIDAY = Regex("""\b(holiday|day off|college is (off|closed)|no college)\b""")
private val STATUSES = listOf(
    AttendanceStatus.CANCELLED to Regex("""\b(cancel|cancelled|canceled|called off|did ?n[o']?t (happen|take place)|was off)\b"""),
    AttendanceStatus.ABSENT to Regex("""\b(absent|miss|missed|missing|skip|skipped|skipping|bunk|bunked|bunking|did ?n[o']?t (go|attend))\b"""),
    AttendanceStatus.PRESENT to Regex("""\b(present|attend|attended|went|going)\b"""),
)
private val ABOUT_MARKS = Regex("""\b(mark|marks|attendance|absent|present|missed|attended)\b""")

/** What is still to come. Without it, "Friday" is the last one. */
private val LOOKS_AHEAD = Regex("""\b(will|i'll|going to|next|coming|tomorrow|cancel)\b""")
private const val HELP = "Without AI I can mark attendance and holidays. Try \"I missed CN today\", \"Mark all classes on Monday as attended\" or \"Friday is a holiday\"."

private fun prepareHoliday(text: String, college: College): ActionDraft {
    val date = findDate(text, college.now).date ?: return ActionDraft("Which day is the holiday? Write it like \"Friday is a holiday\" or \"25 Dec is a holiday\".")
    val isHoliday = college.isHoliday(date)
    val day = formatDateShort(date.toString())
    fun change(isDelete: Boolean) = listOf(ActionChange(ChangeTarget.CALENDAR, date.toString(), isDelete, "type", if (isDelete) "" else "holiday"))
    if (CLEARS.containsMatchIn(text)) return if (isHoliday) ActionDraft("$day becomes a normal day again.", changes = change(isDelete = true)) else ActionDraft("$day is not saved as a holiday, so there is nothing to change.")
    return if (isHoliday) ActionDraft("$day is already a holiday.") else ActionDraft("$day becomes a holiday. Its classes won't count.", changes = change(isDelete = false))
}

/** A null `status` clears the marks. */
private fun prepareMarks(question: String, text: String, status: AttendanceStatus?, college: College): ActionDraft {
    val date = findDate(text, college.now, looksBack = !LOOKS_AHEAD.containsMatchIn(text)).date ?: college.today
    val day = formatDateShort(date.toString())
    val courses = findCourses(question, college.courses)
    val all = college.classesOn(date)
    if (all.isEmpty()) return ActionDraft(describeEmptyDay(date, college))
    val classes = all.filter { courses.isEmpty() || it.course in courses }
    if (classes.isEmpty()) return ActionDraft("${courses.joinToString(" and ") { it.subject.name }} has no class on $day.")
    if (status == AttendanceStatus.PRESENT && date > college.today) return ActionDraft("$day is still to come. You can mark a class as attended once it has taken place.")
    val start = "${countClasses(classes.size)} on $day will be"
    if (status == null) return ActionDraft("$start Not Marked again.", attendanceRanges = classes.map { AttendanceRange(it.course.subject.name, date.toString(), date.toString(), it.entry.startTime, null, "unmarked") })
    return ActionDraft("$start marked as ${markLabel(status, date > college.today)}.", attendance = classes.map { ActionAttendance(it.course.subject.name, date.toString(), it.entry.startTime, "", status.name.lowercase()) })
}

/** Turns "I missed CN today" or "Friday is a holiday" into changes to check. Nothing is saved here. */
fun prepareOffline(question: String, data: AppData, now: LocalDateTime): ActionDraft {
    val college = College(data, now)
    val text = readableQuestion(question, college)
    if (HOLIDAY.containsMatchIn(text)) return prepareHoliday(text, college)
    val status = STATUSES.find { it.second.containsMatchIn(text) }?.first
    if (CLEARS.containsMatchIn(text) && ABOUT_MARKS.containsMatchIn(text)) return prepareMarks(question, text, null, college)
    return if (status == null) ActionDraft(HELP) else prepareMarks(question, text, status, college)
}
