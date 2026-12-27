package com.priyanshusharan.campusiq.subjects

import com.priyanshusharan.campusiq.transfer.ImportedSubject
import com.priyanshusharan.campusiq.transfer.guessSubjectType
import com.priyanshusharan.campusiq.theme.subjectColors

/** Ready-made subject lists that colleges publish. */
data class PresetCourse(val code: String, val name: String, val credits: Int)

class PresetList(
    val name: String,
    /** Semester numbers this list is for. First-year cycles fit two. */
    val semesters: List<Int>,
    val courses: List<PresetCourse>,
)

class PresetBranch(
    val name: String,
    /** Short forms students write in their profile. */
    val aliases: List<String>,
    val lists: List<PresetList>,
)

class PresetCollege(val name: String, val branches: List<PresetBranch>)

val presetColleges = listOf(bmsce)

private val NOT_A_WORD = Regex("[^a-z0-9]+")

/** Lower-case words with single spaces around each, so "ce" is not found inside "science". */
private fun toWords(text: String) = " " + text.lowercase().replace("&", " and ").replace(NOT_A_WORD, " ").trim() + " "

/** Finds the branch a student typed in their profile. The longest matching name wins, because short ones overlap. */
fun findOwnBranch(text: String, branches: List<PresetBranch>): PresetBranch? {
    val words = toWords(text)
    fun matchLength(branch: PresetBranch) = (branch.aliases + branch.name).map(::toWords).filter { it in words }.maxOfOrNull { it.length } ?: 0
    return branches.maxByOrNull(::matchLength)?.takeIf { matchLength(it) > 0 }
}

/** Courses without credits are optional activities or electives still to be named, so they start unticked. */
val PresetCourse.isUsuallyTaken get() = credits > 0

/** Colours follow the order of the list, so subjects of one semester look different. */
fun toImportedSubjects(courses: List<PresetCourse>): List<ImportedSubject> = courses.mapIndexed { index, course ->
    ImportedSubject(course.name, course.code, course.credits.toDouble(), guessSubjectType(course.name), color = subjectColors[index % subjectColors.size])
}
