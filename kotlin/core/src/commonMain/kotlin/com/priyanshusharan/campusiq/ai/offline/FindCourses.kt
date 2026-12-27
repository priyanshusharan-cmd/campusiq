package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.ai.photo.SavedCourse
import com.priyanshusharan.campusiq.ai.photo.abbreviationsOf
import com.priyanshusharan.campusiq.ai.photo.courseKey

/** Short words that are also initials of courses, such as "is" for Information Systems. In small letters they are just words. */
private val EVERYDAY = (
    "all am an and any app are as ask at bad big but be by can day did do for end get go had has her he hi his how i if in is it its last lab last leave may me my new no not now of old one off on or our out per put " +
        "say see set so sgpa tell ten than that the this to too top two up us was we what when who why will with yes you"
    ).split(' ').toSet()

/** Words of a question that also appear in names, such as "class" or "final". */
private val QUESTION_WORDS = (
    "attendance attend first class classes course courses credit credits final finals free from grade grades have holiday lecture lectures marks miss morning much need next schedule score semester skip subject subjects " +
        "teacher teaches test time timetable today tomorrow week what when where which will with yesterday"
    ).split(' ').toSet()
private const val LONGEST_NAME = 8
private val WORD = Regex("[a-z0-9&]+", RegexOption.IGNORE_CASE)

private fun toWords(text: String) = WORD.findAll(text).map { it.value }.toList()

private fun keysOf(course: CollegeSubject): Set<String> = with(course.subject) { abbreviationsOf(SavedCourse(name, code, shortName)) }.toSet() + courseKey(course.label)

/** Names and initials written out in full: "Computer Networks", "CN" or "23CS5PCCON". The longest match wins. Takes the words out. */
private fun takeNames(words: MutableList<String>, courses: List<CollegeSubject>): List<CollegeSubject> {
    val known = courses.map { it to keysOf(it) }
    val found = mutableListOf<CollegeSubject>()
    for (length in minOf(LONGEST_NAME, words.size) downTo 1) {
        var start = 0
        while (start + length <= words.size) {
            val part = words.subList(start, start + length).toList()
            val key = courseKey(part.joinToString(""))
            val matches = if (key.length < 2 || (length == 1 && part[0] in EVERYDAY)) emptyList() else known.filter { key in it.second }
            if (matches.isNotEmpty()) {
                found += matches.map { it.first }
                repeat(length) { words.removeAt(start) }
                words.add(start, "")
            }
            start++
        }
    }
    return found
}

/** "networks", "maths" or "databse": part of a name, also with a small slip. */
private fun matchesWord(typed: String, word: String): Boolean {
    if (typed.length < 3 || typed in EVERYDAY) return false
    if (typed.length == 3) return word.startsWith(typed)
    val stem = typed.removeSuffix("s")
    return isSameWord(typed, word) || (stem.length >= 4 && word.startsWith(stem))
}

/** Courses named by some of their words. "Database lab" is one of them, "database" alone can be two. */
private fun takeParts(words: List<String>, courses: List<CollegeSubject>): List<CollegeSubject> {
    val found = mutableListOf<CollegeSubject>()
    var left = words.map { it.lowercase() }.filter { it == "lab" || it !in QUESTION_WORDS }
    while (true) {
        val matches = courses.filter { it !in found }.map { course ->
            val name = toWords(course.subject.name).map { it.lowercase() }
            val used = left.filter { typed -> name.any { matchesWord(typed, it) } }
            Triple(course, used, used.size + if (used.isNotEmpty() && "lab" in left && "lab" in name) 1 else 0)
        }
        val best = matches.maxOfOrNull { it.third } ?: 0
        if (best == 0) return found
        val chosen = matches.filter { it.third == best }
        found += chosen.map { it.first }
        val used = chosen.flatMapTo(mutableSetOf()) { it.second }
        left = left.filter { it !in used }
    }
}

/** The courses a question is about, in the order of the subject list. */
fun findCourses(question: String, courses: List<CollegeSubject>): List<CollegeSubject> {
    val words = toWords(question).toMutableList()
    val found = takeNames(words, courses).toMutableSet()
    found += takeParts(words.filter { it.isNotEmpty() }, courses.filter { it !in found })
    return courses.filter { it in found }
}
