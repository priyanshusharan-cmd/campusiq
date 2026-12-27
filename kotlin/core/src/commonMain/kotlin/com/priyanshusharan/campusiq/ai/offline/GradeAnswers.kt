package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.attendance.describeOutlook
import com.priyanshusharan.campusiq.grading.CgpaPlan
import com.priyanshusharan.campusiq.grading.PlanStyle
import com.priyanshusharan.campusiq.grading.ScoreBasis
import com.priyanshusharan.campusiq.grading.SubjectNeeds
import com.priyanshusharan.campusiq.grading.describeExpected
import com.priyanshusharan.campusiq.grading.describeGoal
import com.priyanshusharan.campusiq.grading.describeProjection
import com.priyanshusharan.campusiq.grading.formatEstimate
import com.priyanshusharan.campusiq.grading.formatMarks
import com.priyanshusharan.campusiq.grading.planCgpa
import com.priyanshusharan.campusiq.grading.planSemester
import com.priyanshusharan.campusiq.grading.sortByExpected
import com.priyanshusharan.campusiq.grading.withArticle
import com.priyanshusharan.campusiq.schedule.formatDateShort
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber
import kotlinx.datetime.daysUntil

private const val NO_CREDITS = "Add the credits of your subjects first. Then I can work out what you need."
private const val DEFAULT_GOAL = 8.0

private fun two(value: Double) = fixedDecimals(value, 2)
private fun needsOf(asked: Asked, college: College) = asked.chosen(college).map { it.needs }
private val SubjectNeeds.line get() = "- **${subject.name}:**"

/** "the final exam", or the marks of several tests. */
private val SubjectNeeds.source get() = if (lastTest != null) " in the ${lastTest.lowercase()}" else " in the tests still to come"
private val SubjectNeeds.passing get() = options.filter { it.grade.gradePoints > 0 }

/** What one grade takes, or why it is not a question any more. */
private fun describeOption(needs: SubjectNeeds, letter: String, college: College): String {
    val lowest = needs.options.first().grade
    val best = needs.options.last().grade
    if (needs.open == 0.0) return "all marks are in, and it is ${withArticle(best.gradeLetter)}"
    val wanted = if (letter == PASS) needs.passing.firstOrNull() else needs.options.find { it.grade.gradeLetter == letter }
    if (wanted != null) return if (wanted.needed == 0.0) "Already Safe" else "${formatMarks(wanted.needed)} of ${formatMarks(needs.open)}${needs.source}"
    val points = college.data.gradeScheme.boundaries.find { it.gradeLetter == letter }?.gradePoints ?: Double.POSITIVE_INFINITY
    return if (points < lowest.gradePoints) "already better, with ${withArticle(lowest.gradeLetter)}" else "out of reach. The most you can still get is ${withArticle(best.gradeLetter)}"
}

internal fun answerGradeNeeds(asked: Asked, college: College): String {
    val subjects = needsOf(asked, college)
    val single = subjects.singleOrNull()
    if (asked.grade != null) {
        val goal = if (asked.grade == PASS) "To pass" else "For ${withArticle(asked.grade)}"
        if (single != null) return "$goal in **${single.subject.name}**: ${describeOption(single, asked.grade, college)}."
        return "$goal you need:\n\n${sortByExpected(subjects).joinToString("\n") { "${it.line} ${describeOption(it, asked.grade, college)}" }}"
    }
    if (single != null) {
        if (single.open == 0.0) return describeExpected(single).let { "All marks of **${single.subject.name}** are in: ${it.text}, ${it.letter}." }
        val lines = single.passing.reversed().map { "- **${it.grade.gradeLetter}:** ${if (it.needed == 0.0) "Already Safe" else "${formatMarks(it.needed)} of ${formatMarks(single.open)}"}" }
        return "What each grade needs in **${single.subject.name}**${single.source}:\n\n${lines.joinToString("\n")}"
    }
    return "To pass you need:\n\n${sortByExpected(subjects).joinToString("\n") { "${it.line} ${describeOption(it, PASS, college)}" }}\n\nName a grade or a subject to see more, such as \"What do I need for an A?\""
}

internal fun answerTargetSgpa(asked: Asked, college: College): String {
    val gpa = asked.gpa ?: DEFAULT_GOAL
    val projection = college.projection
    val best = projection.best ?: return NO_CREDITS
    if (projection.basis == ScoreBasis.FINAL) return "This semester is finished, with an SGPA of ${projection.value?.let(::two)}."
    if (gpa > best) return "An SGPA of ${plainNumber(gpa)} is out of reach now. The most you can still get is ${formatEstimate(best)}."
    val plan = planSemester(college.courses.map { it.needs }, gpa, PlanStyle.EVEN)
    val lines = plan.goals.map { goal -> describeGoal(goal.needs, goal.goal).let { "${goal.needs.line} ${it.text} ${it.letter}" } }
    return "For an SGPA of ${plainNumber(gpa)}, score at least:\n\n${lines.joinToString("\n")}\n\nThis spreads the work evenly. Grades also shows the easiest way."
}

internal fun answerTargetCgpa(asked: Asked, college: College): String {
    val gpa = asked.gpa ?: DEFAULT_GOAL
    val goal = plainNumber(gpa)
    val credits = college.courses.sumOf { it.subject.credits }
    val best = college.projection.best
    if (credits == 0.0 || best == null) return NO_CREDITS
    val cgpa = college.data.cgpa
    val start = if (cgpa > 0) "Your CGPA is ${two(cgpa)}. " else ""
    val plan = planCgpa(college.earlierResults, credits, gpa, best)
    return start + when (plan.status) {
        CgpaPlan.Status.OUT_OF_REACH -> "A CGPA of $goal is out of reach this semester. The most you can get is ${two(plan.highestCgpa)}."
        CgpaPlan.Status.SAFE -> "You keep a CGPA of $goal whatever you score this semester."
        CgpaPlan.Status.REACHABLE -> "For a CGPA of $goal you need an SGPA of ${two(plan.requiredSgpa)} this semester. Ask \"What do I need for ${fixedDecimals(plan.requiredSgpa, 1)} SGPA?\" to see the marks."
    }
}

internal fun answerGrades(asked: Asked, college: College): String {
    asked.courses.singleOrNull()?.let { course ->
        val needs = course.needs
        val grade = describeExpected(needs)
        val standing = if (needs.open == 0.0 || needs.expected == null) "" else " ${formatMarks(needs.secured)} of 100 are safe, and ${formatMarks(needs.possible)} are still possible."
        return "**${needs.subject.name}**: ${grade.text}${if (needs.expected != null) ", ${grade.letter}" else ""}.$standing"
    }
    val cgpa = college.data.cgpa
    val projection = college.projection
    val earlier = college.earlierResults.size
    val isFinal = projection.basis == ScoreBasis.FINAL
    val totals = listOfNotNull(
        if (cgpa > 0) "Your CGPA is ${two(cgpa)}${if (earlier > 0) " after ${countOf(earlier, "semester")}" else ""}." else "No semester results are saved yet, so there is no CGPA.",
        projection.value?.let { "${if (isFinal) "Your SGPA" else "Your expected SGPA"} is ${if (isFinal) two(it) else formatEstimate(it)}, ${describeProjection(projection)}." },
    ).joinToString(" ")
    val lines = sortByExpected(needsOf(asked, college)).joinToString("\n") { needs -> describeExpected(needs).let { "${needs.line} ${it.text}${if (needs.expected != null) ", ${it.letter}" else ""}" } }
    return listOf(totals, lines).filter { it.isNotEmpty() }.joinToString("\n\n")
}

/** The subject with the best or worst marks. */
internal fun answerMarksRanking(asked: Asked, college: College): String {
    val marked = sortByExpected(college.courses.map { it.needs }).filter { it.expected != null }
    if (marked.isEmpty()) return "No marks are saved yet. Add them in Grades by tapping a subject."
    val needs = if (asked.best) marked.first() else marked.last()
    return describeExpected(needs).let { "Your ${if (asked.best) "best" else "lowest"} marks are in **${needs.subject.name}**: ${it.text}, ${it.letter}." }
}

internal fun answerTeacher(asked: Asked, college: College): String {
    val courses = asked.chosen(college)
    courses.singleOrNull()?.let {
        return if (it.subject.faculty.isNotEmpty()) "${it.bold} is taught by ${it.subject.faculty}." else "No teacher is saved for ${it.bold}. You can add one under Subjects."
    }
    return courses.joinToString("\n") { "${it.line} ${it.subject.faculty.ifEmpty { "No Teacher Saved" }}" }
}

internal fun answerTarget(asked: Asked, college: College): String {
    val courses = asked.chosen(college)
    val shared = courses.map { it.attendance.target }.distinct().singleOrNull()
    if (shared != null) return "Your attendance target${if (courses.size == 1) " in ${courses.single().bold}" else ""} is ${plainNumber(shared)}%."
    return "Your attendance targets:\n\n${courses.joinToString("\n") { "${it.line} ${plainNumber(it.attendance.target)}%" }}"
}

internal fun answerCredits(asked: Asked, college: College): String {
    asked.courses.singleOrNull()?.let { return "${it.bold} has ${countOf(it.subject.credits, "credit")}." }
    val total = college.courses.sumOf { it.subject.credits }
    return "You have ${countOf(total, "credit")} in semester ${college.semesterNumber}:\n\n${college.courses.joinToString("\n") { "${it.line} ${plainNumber(it.subject.credits)}" }}"
}

internal fun answerSubjects(college: College): String {
    val lines = college.courses.joinToString("\n") { "- ${it.subject.name}${if (it.subject.code.isEmpty()) "" else ", ${it.subject.code}"}" }
    return "You have ${countOf(college.courses.size, "subject")} in semester ${college.semesterNumber}:\n\n$lines"
}

internal fun answerSemester(college: College): String {
    val start = college.semester?.start?.ifEmpty { null }?.let(::parseDate)
    val end = college.semester?.end?.ifEmpty { null }?.let(::parseDate)
    if (start == null || end == null) return "Your semester dates are not saved yet. Add them in your profile."
    val name = "Semester ${college.semesterNumber}"
    val last = formatDateShort(end.toString())
    if (college.today < start) return "$name starts on ${formatDateShort(start.toString())} and ends on $last."
    if (college.today > end) return "$name ended on $last."
    val days = college.today.daysUntil(end)
    return "$name ends on $last, ${if (days == 0) "which is today" else "in ${countOf(days, "day")}"}."
}

/** For a question that only names a subject: how it stands, and when it is next. */
internal fun answerOverview(asked: Asked, college: College): String = asked.courses.joinToString("\n\n") { course ->
    val attendance = course.attendance
    val only = asked.copy(courses = listOf(course))
    val standing = if (attendance.totalClasses > 0) "${course.bold} is at ${formatPercent(attendance.percentage, attendance.target)}: ${describeOutlook(attendance)}." else "${course.bold} has no counted classes yet."
    listOfNotNull(standing, answerNextClass(only, college), if (course.needs.expected != null) answerGrades(only, college) else null).joinToString(" ")
}
