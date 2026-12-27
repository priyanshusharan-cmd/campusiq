package com.priyanshusharan.campusiq.ai.photo

/** Anything a printed label can stand for: a printed course or a saved subject. */
interface NamedCourse {
    val name: String
    val code: String
    val shortName: String
}

data class SavedCourse(override val name: String, override val code: String, override val shortName: String) : NamedCourse

data class Course(
    override val name: String,
    override val code: String,
    val credits: Double?,
    val faculty: String,
    /** Hours or credits for practicals are printed for it. */
    val hasLab: Boolean,
    /** The abbreviation, when the list has one. */
    override val shortName: String,
) : NamedCourse

data class PrintedCourse(val text: String, val faculty: String)

/** Lectures, tutorials and practicals, as in "3-0-1". */
internal val LTP = Regex("""\b(\d)\s*[-–:]\s*(\d)\s*[-–:]\s*(\d)\b""")

/** Letters and digits together, or a code that still has its number to come, such as "23CS5PEXXX". */
private val CODE = Regex("""^(?=.*[A-Z])(?=.*\d)[A-Z0-9/ -]{4,}$""", RegexOption.IGNORE_CASE)

/** A column with nothing but the credits. */
private val CREDITS = Regex("""^\d{1,2}(?:\.\d)?$""")
private val CREDITS_AT_END = Regex("""\s(\d(?:\.\d)?)$""")
private val ABBREVIATION = Regex("""^[A-Z][A-Z0-9&/.-]{1,7}$""")
private val SMALL_WORDS = setOf("and", "of", "the", "for", "to", "in", "on", "with", "a", "an", "&")

/** Kinds of courses that colleges only print as letters. */
private val KNOWN_KINDS = mapOf("PE" to "Professional Elective", "OE" to "Open Elective", "AE" to "Ability Enhancement Course", "NCMC" to "Non-Credit Mandatory Course")
private val CAPITALS = Regex("""\b[A-Z]{3,}\b""")
private val OUTER_MARKS = Regex("""^[\s:,.–-]+|[\s:,.–-]+$""")
private val COORDINATOR = Regex("""co-?ordinator|\bB\d\s*-""", RegexOption.IGNORE_CASE)
private val ONLY_MARKS = Regex("""^[-–.\s]+$""")
private val IN_BRACKETS = Regex("""\[([^\]]*)\]|\(([^)]*)\)""")
private val NAME_WORDS = Regex("[A-Za-z0-9&]+")
private val LETTER_WORDS = Regex("[A-Za-z]+")
private val NOT_KEY = Regex("[^a-z0-9]")

/** Two practical hours make one credit. A single one can only be a credit itself. */
private fun creditsOf(hours: List<Int>): Double = hours[0] + hours[1] + if (hours[2] > 1) hours[2] / 2.0 else hours[2].toDouble()

/** "Prof. RAMYA K M" in the usual spelling. Initials stay capital. */
private fun calmCapitals(name: String) = CAPITALS.replace(name) { it.value.take(1) + it.value.drop(1).lowercase() }

private fun withoutBrackets(text: String) = text.replace(BRACKETS, " ").replace(SPACES, " ").trim()

private fun trimMarks(text: String) = text.replace(OUTER_MARKS, "").replace(SPACES, " ")

/** The teacher of a course. A coordinator or a list of batches next to it belongs to the class, not to the course. */
private fun teacherOf(printed: String) = if (COORDINATOR.containsMatchIn(printed)) "" else calmCapitals(withoutBrackets(printed)).replace(ONLY_MARKS, "")

private class NameParts(val name: String, val code: String, val credits: Double?, val shortName: String = "")

/** "CN | Computer Networks | 23CS5PCCON | 4", in any order. */
private fun readColumns(columns: List<String>): NameParts {
    val code = columns.find(CODE::matches).orEmpty()
    val words = columns.filter { it != code && !CREDITS.matches(it) }
    val name = words.maxByOrNull { it.length }.orEmpty()
    return NameParts(name, code, columns.findLast(CREDITS::matches)?.toDouble(), words.find { it != name && ABBREVIATION.matches(it) }.orEmpty())
}

/** "Computer Networks [23CS5PCCON]" and "23CS5PCCON Computer Networks 4". */
private fun readText(text: String, inBrackets: List<String>, hasCreditsAtEnd: Boolean): NameParts {
    var name = text
    var code = inBrackets.find(CODE::matches).orEmpty()
    val credits = if (hasCreditsAtEnd) CREDITS_AT_END.find(name)?.groupValues?.get(1) else null
    if (credits != null) name = name.replace(CREDITS_AT_END, "")
    if (code.isEmpty()) {
        code = name.split(' ').find { word -> word.any { it in '0'..'9' } && CODE.matches(word) }.orEmpty()
        if (code.isNotEmpty()) name = name.replaceFirst(code, " ")
    }
    return NameParts(name, code, credits?.toDouble())
}

private fun readCourse(printed: PrintedCourse, hasCreditsAtEnd: Boolean): Course? {
    val inBrackets = IN_BRACKETS.findAll(printed.text).map { match -> (match.groups[1] ?: match.groups[2])?.value.orEmpty().trim() }.toList()
    val hours = LTP.find(printed.text)?.groupValues?.drop(1)?.map { it.toInt() }
    val plain = LTP.replaceFirst(withoutBrackets(printed.text), " ").replace(SPACES, " ").trim()
    val columns = plain.split('|').map(::trimMarks).filter { it.isNotEmpty() }
    val parts = if (columns.size > 1) readColumns(columns) else readText(plain, inBrackets, hasCreditsAtEnd)
    val name = trimMarks(parts.name).ifEmpty { return null }
    return Course(
        name = KNOWN_KINDS[name.uppercase()] ?: name,
        code = parts.code.ifEmpty { inBrackets.find(CODE::matches).orEmpty() }.replace(SPACES, ""),
        credits = hours?.let(::creditsOf) ?: parts.credits,
        faculty = teacherOf(printed.faculty),
        hasLab = (hours?.get(2) ?: 0) > 0,
        shortName = parts.shortName,
    )
}

/** The list of courses. A number after nearly every one is its credits. After only a few it belongs to the name, as in "Mathematics 3". */
fun readCourses(printed: List<PrintedCourse>): List<Course> {
    val withNumber = printed.count { CREDITS_AT_END.containsMatchIn(withoutBrackets(it.text)) }
    return printed.mapNotNull { readCourse(it, hasCreditsAtEnd = printed.size > 1 && withNumber > printed.size * 0.7) }
}

internal fun courseKey(text: String) = text.lowercase().replace(NOT_KEY, "")

/** The ways a course can be shortened in a cell: its initials with and without small words, and its printed kind. */
fun abbreviationsOf(course: NamedCourse): List<String> {
    val words = NAME_WORDS.findAll(course.name).map { it.value }.toList()
    fun initials(list: List<String>) = list.joinToString("") { it.take(1) }
    val kind = KNOWN_KINDS.entries.find { it.value == course.name }?.key.orEmpty()
    return listOf(course.name, course.code, course.shortName, kind, initials(words), initials(words.filter { it.lowercase() !in SMALL_WORDS })).map(::courseKey).filter { it.isNotEmpty() }
}

/** The course a label such as "CN" stands for. Null when none fits, or more than one. */
fun <T : NamedCourse> findCourse(label: String, courses: Collection<T>): T? {
    val wanted = courseKey(label)
    if (wanted.length < 2) return null
    fun only(matches: (T) -> Boolean): T? = courses.filter(matches).singleOrNull()
    return only { wanted in abbreviationsOf(it) }
        // Many codes end with the abbreviation, such as "23CV5HSEVS" for "EVS".
        ?: only { wanted.length > 2 && courseKey(it.code).endsWith(wanted) }
        // "RM" for "Research Methodology and IPR", and "Project Work" for "Project Work 1".
        ?: only { course -> abbreviationsOf(course).any { it.startsWith(wanted) } }
        // "Maths" for "Engineering Mathematics".
        ?: only { course -> wanted.length > 3 && LETTER_WORDS.findAll(course.name).any { courseKey(it.value).startsWith(wanted.removeSuffix("s")) } }
}
