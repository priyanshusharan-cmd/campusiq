package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.model.GradeBoundary
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.roundToHundredths

/** One grade of the scale as a form. Numbers are null while a field is empty. */
data class ScaleRow(val id: String, val letter: String = "", val points: Double? = null, val minMarks: Double? = null)

const val MAX_POINTS = 10

/** A pass and a fail. */
const val FEWEST_GRADES = 2
private const val TOP_MARKS = 100

/** Saved scales write the end of a range as 79.99, just under the next one. */
private const val RANGE_GAP = 0.01

fun toScaleRows(scheme: GradeScheme): List<ScaleRow> =
    scheme.boundaries.sortedByDescending { it.minMarks }.map { ScaleRow(it.id, it.gradeLetter, it.gradePoints, it.minMarks) }

fun newScaleRow() = ScaleRow(newId())

/** What is wrong with a row on its own or next to the one above it. */
private fun findRowProblem(row: ScaleRow, above: ScaleRow?, letters: List<String>): String? {
    val letter = row.letter.trim()
    return when {
        letter.isEmpty() -> "Enter the grade."
        letters.count { it == letter.uppercase() } > 1 -> "$letter is in the list twice."
        row.points == null || row.points > MAX_POINTS -> "Points go from 0 to $MAX_POINTS."
        row.minMarks == null || row.minMarks > TOP_MARKS -> "Marks go from 0 to $TOP_MARKS."
        above?.minMarks != null && row.minMarks >= above.minMarks -> "Has to start below ${plainNumber(above.minMarks)} marks, where ${above.letter} starts."
        above?.points != null && row.points >= above.points -> "Has to be worth less than ${above.letter}."
        else -> null
    }
}

/** Problems by row id. The lowest grade has to start at 0, so that every mark has a grade. */
fun findScaleProblems(rows: List<ScaleRow>): Map<String, String> {
    val letters = rows.map { it.letter.trim().uppercase() }
    return rows.mapIndexedNotNull { index, row ->
        val problem = findRowProblem(row, rows.getOrNull(index - 1), letters)
            ?: "The lowest grade has to start at 0 marks.".takeIf { index == rows.lastIndex && row.minMarks != 0.0 }
        problem?.let { row.id to it }
    }.toMap()
}

/** Only call with rows that have no problems. Each range ends just below the next grade. */
fun toGradeScheme(rows: List<ScaleRow>, scheme: GradeScheme): GradeScheme = scheme.copy(
    boundaries = rows.mapIndexed { index, row ->
        val above = rows.getOrNull(index - 1)?.minMarks
        GradeBoundary(row.id, row.minMarks ?: 0.0, if (above == null) TOP_MARKS.toDouble() else roundToHundredths(above - RANGE_GAP), row.letter.trim(), row.points ?: 0.0)
    },
)

/** The lowest grade that still passes. */
fun lowestPass(rows: List<ScaleRow>): ScaleRow? = rows.lastOrNull { (it.points ?: 0.0) > 0 }
