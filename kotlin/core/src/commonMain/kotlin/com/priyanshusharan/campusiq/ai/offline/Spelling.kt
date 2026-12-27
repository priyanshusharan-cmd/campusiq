package com.priyanshusharan.campusiq.ai.offline

/** Forgives small spelling mistakes, so that "attendence tommorow" is understood. */

/** The words questions about college are made of. */
private val KNOWN_WORDS = (
    "attendance attend attended absent present percent percentage cancelled cancel holiday holidays missed missing skipped skipping bunked bunking " +
        "timetable schedule class classes lecture lectures morning afternoon evening today tomorrow yesterday week semester finish " +
        "monday tuesday wednesday thursday friday saturday sunday " +
        "subject subjects course courses credit credits teacher teaches professor faculty grade grades marks score finals final result results worst lowest highest target"
    ).split(' ')
private val KNOWN = KNOWN_WORDS.toSet()
private const val SHORTEST_CHECKED = 5
private val WORD = Regex("[a-z]+")

/** How many letters have to be added, removed, replaced or swapped with their neighbour. */
internal fun countMistakes(a: String, b: String): Int {
    val rows = Array(a.length + 1) { i -> IntArray(b.length + 1) { j -> if (i == 0) j else if (j == 0) i else 0 } }
    for (i in 1..a.length) for (j in 1..b.length) {
        val replaced = rows[i - 1][j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1
        rows[i][j] = minOf(rows[i - 1][j] + 1, rows[i][j - 1] + 1, replaced)
        if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) rows[i][j] = minOf(rows[i][j], rows[i - 2][j - 2] + 1)
    }
    return rows[a.length][b.length]
}

/** One slip in a short word, two in a long one. */
internal fun isSameWord(typed: String, word: String): Boolean =
    typed == word || (typed.length >= SHORTEST_CHECKED && typed[0] == word[0] && countMistakes(typed, word) <= if (minOf(typed.length, word.length) >= 8) 2 else 1)

/** Small letters with the slips corrected. Words of the student's own subjects stay as they are. */
internal fun readableQuestion(question: String, college: College): String {
    val own = college.courses.flatMapTo(mutableSetOf()) { course -> WORD.findAll(course.subject.name.lowercase()).map { it.value } }
    return WORD.replace(question.lowercase().replace('’', '\'').replace('‘', '\'')) { match ->
        val word = match.value
        if (word in KNOWN || word in own) word else KNOWN_WORDS.find { isSameWord(word, it) } ?: word
    }
}
