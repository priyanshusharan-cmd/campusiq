package com.priyanshusharan.campusiq.ai.photo

/** One class in a cell of a timetable. */
data class CellClass(
    /** The course as printed, such as "CN" or "Computer Networks". */
    val label: String,
    val isLab: Boolean,
    val room: String,
    /** Set when a cell offers different classes to different batches. */
    val batch: String,
)

/** What a cell of a timetable says. */
sealed interface CellContent {
    data object Empty : CellContent
    data class Activity(val label: String) : CellContent
    data class Classes(val classes: List<CellClass>) : CellContent
}

private val I = RegexOption.IGNORE_CASE
private val LAB = Regex("""\b(lab|laboratory|practicals?)\b""", I)
private val NOT_A_CLASS = Regex("""^((short|tea|coffee|lunch) )?(break|recess|lunch|interval|free( period)?|nil|x|[-–.]+)$""", I)

/** Letters printed one below the other, as in "B R E A K". */
private val SPELLED_OUT = Regex("""^(?:[A-Z]\s+){2,}[A-Z]$""")

/** What students attend without it being a course. */
private val ACTIVITY = Regex("""\b(seminar|workshop|proctor|mentor(ing)?|library|sports|placement|counsell?ing|club|assembly|activity|activities|remedial|self study)\b""", I)

/** "(B1)", "(Batch 2)" and "B1:" in front of a class. A list such as "(B1-RSH, B2-AG)" is one class for all of them. */
private val BATCH = Regex("""\(\s*(?:batch\s*[-:]?\s*)?([A-Z]{0,2}\d{1,2})\s*\)|^\s*(?:batch\s*)?([A-Z]?\d)\s*[-:–]\s*(?=[A-Z])""", I)
internal val BRACKETS = Regex("""\[[^\]]*\]|\([^)]*\)""")
internal val SPACES = Regex("""\s+""")
private val SQUARE = Regex("""\[([^\]]*)\]""")
private val ROUND = Regex("""\(([^)]*)\)""")
private val ROOM_IN_TEXT = Regex("""\b(?:room|rm|hall|lh)\s*[-.:]?\s*\w*\d\w*\b""", I)
private val ROOM_IN_BRACKETS = Regex("""^(?:room|rm|r|hall|lh|lab)?\s*[-.:]?\s*\d{3,4}\w?$""", I)

/** "DEV-T" and "CN (L)" are the tutorial and the lecture of the same course. */
private val KIND_AT_END = Regex("""[-–/]\s*[LTP]\s*$""", I)
private val MARKS_AT_ENDS = Regex("""^[\s,:.–-]+|[\s,:.–-]+$""")

internal fun isLabText(text: String) = LAB.containsMatchIn(text)

/** Splits at commas and slashes, but not inside brackets. */
private fun splitOutsideBrackets(text: String): List<String> {
    val parts = mutableListOf(StringBuilder())
    var depth = 0
    for (letter in text) {
        if (letter in "[(") depth++
        if (letter in "])") depth = maxOf(0, depth - 1)
        if (depth == 0 && letter in "/,;|+&") parts += StringBuilder() else parts.last().append(letter)
    }
    return parts.map { it.toString().trim() }.filter { it.isNotEmpty() }
}

/** One class of a cell: "CN LAB [LAB-SH] (B1-RKM, B2-PN)". */
private fun readClass(text: String): CellClass {
    val batch = BATCH.find(text)?.groupValues?.drop(1)?.firstOrNull { it.isNotEmpty() }.orEmpty()
    val square = SQUARE.find(text)?.groupValues?.get(1)?.trim()
    val round = ROUND.findAll(text).map { it.groupValues[1].trim() }.toList()
    var label = BATCH.replaceFirst(text, " ").replace(BRACKETS, " ").replace('<', ' ').replace('>', ' ')
    // "Room 201" and "LH-3" are places even without brackets.
    val roomInText = ROOM_IN_TEXT.find(label)?.value
    if (roomInText != null) label = label.replaceFirst(roomInText, " ")
    label = label.replace(LAB, " ").replace(KIND_AT_END, " ").replace(SPACES, " ").replace(MARKS_AT_ENDS, "")
    return CellClass(label, isLabText(text.replace(BRACKETS, " ")), square ?: round.find(ROOM_IN_BRACKETS::containsMatchIn) ?: roomInText.orEmpty(), batch.uppercase())
}

fun readCell(printed: String): CellContent {
    val text = printed.replace(SPACES, " ").trim()
    if (text.isEmpty() || NOT_A_CLASS.matches(text) || SPELLED_OUT.matches(text)) return CellContent.Empty
    if (ACTIVITY.containsMatchIn(text)) return CellContent.Activity(text)
    // "CN LAB (B1) / AI LAB (B2)" is a choice. "AI/ML" is one name.
    val parts = splitOutsideBrackets(text)
    val isChoice = parts.size > 1 && parts.all(BATCH::containsMatchIn)
    val classes = (if (isChoice) parts.map(::readClass) else listOf(readClass(text).copy(batch = ""))).filter { it.label.isNotEmpty() }
    return if (classes.isEmpty()) CellContent.Empty else CellContent.Classes(classes)
}
