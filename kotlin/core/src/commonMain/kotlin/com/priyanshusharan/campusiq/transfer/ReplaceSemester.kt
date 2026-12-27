package com.priyanshusharan.campusiq.transfer

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.removeSubject
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.model.shortNameOf
import com.priyanshusharan.campusiq.subjects.describeSubjectData
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.colorFor
import kotlin.time.Clock

/** `classes` is null when only subjects are imported. */
class SemesterContent(val semester: Int, val subjects: List<ImportedSubject>, val classes: List<ImportedClass>? = null)

/** What to ask before something is changed for good. */
data class Question(val title: String, val message: String, val confirm: String, val isDestructive: Boolean = false)

/** Why a file does not fit the screen it is imported on, or null. */
fun findMismatch(file: TransferFile, expected: TransferKind?, semester: Int): String? = when {
    expected != null && file.kind != expected -> when (file.kind) {
        TransferKind.SUBJECTS -> "This file has subjects but no timetable. Import it from the Subjects screen instead."
        TransferKind.TIMETABLE -> "This file has a whole timetable. Import it from the Timetable screen instead."
    }
    file.semester != null && file.semester != semester.toDouble() ->
        "This file is for semester ${plainNumber(file.semester)}, but you are importing into semester $semester."
    else -> null
}

/** Shows what is added and everything that goes. */
fun AppData.replacementQuestion(content: SemesterContent): Question {
    val existing = subjectsOf(content.semester)
    val added = listOfNotNull(countOf(content.subjects.size, "subject"), content.classes?.let { countOf(it.size, "class", "classes") }).joinToString(" and ")
    if (existing.isEmpty()) return Question("Import Into Semester ${content.semester}?", "This adds $added.", "Import")
    val linked = describeSubjectData(existing)
    val removed = countOf(existing.size, "subject") + if (linked.isEmpty()) "" else ", along with $linked"
    return Question(
        "Replace Semester ${content.semester}?",
        "This adds $added. It first deletes what you have in semester ${content.semester}: $removed. You cannot undo this.",
        "Replace",
        isDestructive = true,
    )
}

fun ImportedSubject.toSubject(semester: Int) = Subject(
    id = newId(),
    name = name,
    code = code,
    shortName = shortNameOf(name),
    faculty = faculty,
    description = "",
    color = color ?: colorFor(name),
    icon = icon,
    type = type,
    credits = credits,
    semesterId = semester.toString(),
    createdAt = Clock.System.now().toString(),
)

/** Swaps a semester's subjects, and everything that belongs to them, for data that has already been checked. */
fun AppData.replaceSemester(content: SemesterContent): AppData {
    val cleared = subjectsOf(content.semester).fold(this) { data, subject -> data.removeSubject(subject.id) }
    val added = content.subjects.map { it.toSubject(content.semester) }
    val classes = content.classes.orEmpty().map {
        TimetableEntry(
            id = newId(),
            subjectId = added[it.subjectIndex].id,
            dayOfWeek = it.dayOfWeek,
            date = it.date,
            startTime = it.startTime,
            endTime = it.endTime,
            room = it.room,
            type = it.type,
            color = it.color,
        )
    }
    return cleared.copy(subjects = cleared.subjects + added, timetable = cleared.timetable + classes)
}
