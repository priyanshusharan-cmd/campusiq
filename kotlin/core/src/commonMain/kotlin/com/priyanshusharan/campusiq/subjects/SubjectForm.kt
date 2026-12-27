package com.priyanshusharan.campusiq.subjects

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.grading.componentsOf
import com.priyanshusharan.campusiq.grading.projectScore
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.model.shortNameOf
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.joinWithAnd
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.subjectColors
import kotlin.time.Clock
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

data class SubjectDraft(
    val name: String = "",
    val code: String = "",
    val credits: Double = DEFAULT_CREDITS,
    val type: SubjectType = SubjectType.THEORY,
    val faculty: String = "",
    val description: String = "",
    val color: String,
    /** Empty means "use the artwork that fits the name". */
    val icon: String = "",
)

const val DEFAULT_CREDITS = 3.0
const val MAX_SUBJECT_CREDITS = 10
const val MAX_SEMESTER_CREDITS = 30.0

/** A colour no other subject has yet, or the least used one. */
fun pickColor(used: List<String>): String = subjectColors.minBy { color -> used.count { it.equals(color, ignoreCase = true) } }

fun Subject.toDraft() = SubjectDraft(name, code, credits, type, faculty, description.orEmpty(), color, icon.orEmpty())

/** A subject with what the draft says. The short name follows the name. */
fun SubjectDraft.applyTo(subject: Subject): Subject {
    val name = name.trim()
    return subject.copy(
        name = name,
        shortName = shortNameOf(name),
        code = code.trim(),
        credits = credits,
        type = type,
        faculty = faculty.trim(),
        description = description.trim(),
        color = color,
        icon = icon.ifEmpty { null },
    )
}

fun SubjectDraft.toSubject(semester: Int): Subject =
    applyTo(Subject(id = newId(), semesterId = semester.toString(), createdAt = Clock.System.now().toString()))

data class SubjectProblems(val name: String? = null, val credits: String? = null) {
    val isEmpty get() = name == null && credits == null
}

/** `others` are the credits of the semester's other subjects, `before` those this one had when the form opened. */
fun validateSubject(draft: SubjectDraft, others: Double, before: Double): SubjectProblems {
    val total = others + draft.credits
    // Imported semesters may already be over the limit. Only adding to it is refused.
    val exceedsLimit = total > MAX_SEMESTER_CREDITS && draft.credits > before
    return SubjectProblems(
        name = if (draft.name.isBlank()) "Enter the name of the subject." else null,
        credits = if (exceedsLimit) "This semester would have ${plainNumber(total)} credits. The most it can have is ${plainNumber(MAX_SEMESTER_CREDITS)}." else null,
    )
}

/** For example "CS401, 3 credits, theory". */
fun describeSubject(subject: Subject): String =
    listOf(subject.code, countOf(subject.credits, "credit"), if (subject.type == SubjectType.LAB) "with lab" else "theory").filter { it.isNotEmpty() }.joinToString(", ")

/** Whether a subject has marks, target marks or a result in a scorecard. */
private fun AppData.hasMarks(subject: Subject): Boolean = projectScore(componentsOf(subject), subject.targetMarks.orEmpty()) != null ||
    gradeEntries.any { it.subjectId == subject.id } ||
    semesters.any { semester -> semester.sgpaSubjects.orEmpty().any { it.id == subject.id && (it.totalMarks.isNotEmpty() || it.gradePoint.isNotEmpty()) } }

/** What is deleted together with some subjects, such as "3 classes, 12 attendance records and marks". Empty when there is nothing. */
fun AppData.describeSubjectData(subjects: List<Subject>): String {
    val ids = subjects.mapTo(mutableSetOf()) { it.id }
    fun count(owners: List<String?>, one: String, many: String = "${one}s") = owners.count { it in ids }.takeIf { it > 0 }?.let { countOf(it, one, many) }
    return joinWithAnd(
        listOfNotNull(
            count(timetable.map { it.subjectId }, "class", "classes"),
            count(attendance.map { it.subjectId }, "attendance record"),
            count(assignments.map { it.text("subjectId") }, "assignment"),
            count(exams.map { it.text("subjectId") }, "exam"),
            "marks".takeIf { subjects.any { hasMarks(it) } },
        ),
    )
}

private fun JsonObject.text(key: String) = (this[key] as? JsonPrimitive)?.content
