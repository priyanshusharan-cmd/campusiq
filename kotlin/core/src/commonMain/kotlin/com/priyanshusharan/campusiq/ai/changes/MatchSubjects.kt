package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.subjects.pickColor
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.wholeTextNumber

private fun words(pattern: String) = Regex(pattern, RegexOption.IGNORE_CASE)

private val SPACES = Regex("""\s+""")
private val NOT_KEY = Regex("[^a-z0-9]")
private val WORD = words("[a-z0-9]+")
internal val LAB_WORD = words("""\b(lab|laboratory|practical)\b""")
private val LAB_WORDS = words("""\b(lab|laboratory|practicals?)\b""")
private val ROUND_BRACKETS = Regex("""\([^)]*\)""")
private val BATCH = words("""\bbatch\s*-?\s*\w+""")
private val NOT_A_COURSE = words("""^(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|lunch( break)?|break|day|time)$""")

/** For comparing names: small letters, single spaces. */
internal fun keyOf(text: String) = text.trim().lowercase().replace(SPACES, " ")

/** Only letters and digits, so "CS-101" is "CS 101". */
internal fun aliasOf(text: String) = keyOf(text).replace(NOT_KEY, "")

/** "CN LAB (B1)" and "CN Practical, Batch 1" are both about "CN". */
private fun withoutLab(label: String) = label.replace(ROUND_BRACKETS, " ").replace(BATCH, " ").replace(LAB_WORDS, " ")

internal fun isTimetableHeading(text: String) = NOT_A_COURSE.matches(text.trim())

/** "CN" for "Computer Networks". Null for a single word. */
private fun initialsOf(name: String): String? = WORD.findAll(name).map { it.value }.toList().takeIf { it.size > 1 }?.joinToString("") { it.take(1) }?.let(::aliasOf)

/** Everything a course is called, whether it is saved or only proposed. */
internal class CourseNames(val name: String, val code: String, val shortName: String) {
    val all = listOf(name, code, shortName).filter { it.isNotEmpty() }
    val aliases by lazy { all.mapTo(mutableSetOf(), ::aliasOf) + all.mapNotNull(::initialsOf) }

    /** One course can be both saved and proposed. */
    val identity get() = aliasOf(code.ifEmpty { name })

    fun matches(reference: String) = reference.isNotEmpty() && !isTimetableHeading(reference) && aliasOf(reference) in aliases
}

internal val Subject.names get() = CourseNames(name, code, shortName)
internal val ActionSubject.names get() = CourseNames(name, code, shortName)

/** One detail of a proposed subject, read and written as text. */
private class Detail(val field: String, val get: (ActionSubject) -> String, val set: ActionSubject.(String) -> ActionSubject)

private val DETAILS = listOf(
    Detail("typeEvidence", { it.typeEvidence }) { copy(typeEvidence = it) },
    Detail("name", { it.name }) { copy(name = it) },
    Detail("code", { it.code }) { copy(code = it) },
    Detail("faculty", { it.faculty }) { copy(faculty = it) },
    Detail("description", { it.description }) { copy(description = it) },
    Detail("room", { it.room }) { copy(room = it) },
    Detail("shortName", { it.shortName }) { copy(shortName = it) },
    Detail("type", { it.type }) { copy(type = it) },
    Detail("color", { it.color }) { copy(color = it) },
    Detail("icon", { it.icon }) { copy(icon = it) },
    Detail("credits", { subject -> subject.credits?.let(::plainNumber).orEmpty() }) { copy(credits = wholeTextNumber(it)) },
)
private val AND = Regex("&")
private val NOT_TITLE = Regex("[^a-z0-9]+")
private fun titleOf(name: String) = keyOf(name).replace(AND, " and ").replace(NOT_TITLE, " ").trim()

/** Collects what is said about each subject into one row. Refuses to choose between two different answers. */
private class SubjectRows {
    val rows = mutableListOf<ActionSubject>()

    fun merge(row: ActionSubject, existing: Subject?) {
        val index = rows.indexOfFirst { item ->
            if (existing != null) item.id == existing.id else item.id.isEmpty() && ((row.code.isNotEmpty() && keyOf(item.code) == keyOf(row.code)) || keyOf(item.name) == keyOf(row.name))
        }
        if (index < 0) {
            rows += row.copy(id = existing?.id ?: row.id)
            return
        }
        rows[index] = DETAILS.fold(rows[index]) { target, detail ->
            val value = detail.get(row)
            val previous = detail.get(target)
            if (value.isEmpty()) return@fold target
            if (detail.field == "name") {
                // The ID or course code already matched, so the fuller title is kept.
                val (before, after) = titleOf(previous) to titleOf(value)
                if (before == after || before.startsWith("$after ")) return@fold target
                if (after.startsWith("$before ")) return@fold detail.set(target, value)
            }
            need(previous.isEmpty() || previous == value) { "Conflicting ${detail.field} values for ${existing?.name ?: row.name}. Keep one reviewed value." }
            detail.set(target, value)
        }
    }
}

/** Applies the same limits as to an answer of the AI. */
internal fun ActionDraft.checked() = parseActionDraft(toJson().toString())

/** Which course each class belongs to. A lab that was matched stays a question until the student confirms it. */
private fun matchClass(entry: ActionClass, courses: List<CourseNames>): ActionClass {
    if (entry.mappingConfirmed) return entry
    val source = listOf(entry.sourceLabel, entry.mappedFrom, entry.subject).firstOrNull { it.isNotEmpty() }.orEmpty()
    if (!LAB_WORD.containsMatchIn(source)) {
        val references = listOf(entry.subject, entry.sourceLabel).filter { it.isNotEmpty() && !isTimetableHeading(it) }
        val matches = courses.filter { course -> references.any { reference -> course.all.any { aliasOf(it) == aliasOf(reference) } } }
            .ifEmpty { courses.filter { course -> references.any(course::matches) } }
        return if (matches.distinctBy { it.identity }.size == 1) entry.copy(subject = matches.first().name) else entry
    }
    val label = aliasOf(withoutLab(source))
    val matches = courses.filter { label in it.aliases }
    val course = matches.firstOrNull()?.takeIf { matches.distinctBy { it.identity }.size == 1 }
    // The printed abbreviation and the model name the same course, so there is nothing to ask. Once it was asked, only the student answers.
    val isAgreed = course != null && entry.mappedFrom.isEmpty() && entry.sourceLabel.isNotEmpty() && course.matches(entry.subject)
    return entry.copy(
        subject = course?.name ?: entry.subject,
        mappedFrom = if (course != null && aliasOf(source) != aliasOf(course.name)) source else entry.mappedFrom,
        mappingConfirmed = isAgreed,
        type = "lab",
    )
}

/** One row for each subject, linked to the saved one where that is clear, and every class linked to its subject. */
fun matchSubjects(draft: ActionDraft, data: AppData, semester: Int): ActionDraft {
    val saved = data.subjectsOf(semester)
    fun resolve(reference: String): Subject? {
        if (reference.isEmpty()) return null
        saved.find { it.id == reference }?.let { return it }
        val matches = saved.filter { subject -> subject.names.all.any { keyOf(it) == keyOf(reference) } }.ifEmpty { saved.filter { it.names.matches(reference) } }
        need(matches.size <= 1) { "More than one saved subject matches “$reference”. Choose a unique subject code." }
        return matches.firstOrNull()
    }

    val subjects = SubjectRows()
    for (row in draft.subjects) {
        // An ID must be a real one, not one the model made up.
        val existing = if (row.id.isNotEmpty()) saved.find { it.id == row.id } else resolve(row.code) ?: resolve(row.name)
        need(row.id.isEmpty() || existing != null) { "No saved subject matches “${row.name.ifEmpty { row.id }}” in semester $semester. Prepare the request again." }
        subjects.merge(row, existing)
    }
    val remaining = mutableListOf<ActionChange>()
    for (change in draft.changes) {
        val existing = if (change.target == ChangeTarget.SUBJECT) resolve(change.id) else null
        val detail = DETAILS.find { it.field == change.field && it.field != "typeEvidence" }
        if (existing == null || change.isDelete || detail == null || change.value.isEmpty()) {
            remaining += if (existing != null) change.copy(id = existing.id) else change
            continue
        }
        val isName = change.field == "name"
        if ((isName && change.value != existing.name) || (change.field == "code" && change.value != existing.code)) {
            val isRepeated = subjects.rows.any { it.id == existing.id && detail.get(it) == change.value }
            val shortens = if (isName) keyOf(existing.name).startsWith("${keyOf(change.value)} ") else existing.code.startsWith(change.value) && change.value.length < existing.code.length
            if (!isRepeated || shortens) {
                remaining += change.copy(id = existing.id)
                continue
            }
        }
        if (change.field == "credits") checkFieldValue(ChangeTarget.SUBJECT, "credits", change.value)
        subjects.merge(detail.set(ActionSubject(id = existing.id), change.value), existing)
    }

    val usedColors = (saved.map { it.color } + subjects.rows.filter { it.id.isEmpty() && it.color.isNotEmpty() }.map { it.color }).toMutableList()
    val rows = subjects.rows.map { row ->
        val existing = if (row.id.isEmpty()) null else saved.find { it.id == row.id }
        val aliases = row.names.aliases + existing?.names?.aliases.orEmpty()
        // Only the exact course says that it has a lab. A room called Lab does not.
        val hasLab = draft.classes.any { entry -> (entry.type == "lab" || LAB_WORD.containsMatchIn(entry.subject)) && aliasOf(entry.subject.replace(LAB_WORD, "")) in aliases }
        val type = row.type.ifEmpty { if (hasLab) "lab" else "" }
        if (existing == null) return@map row.copy(type = type, color = row.color.ifEmpty { pickColor(usedColors).also { usedColors += it } })
        row.copy(
            type = type.ifEmpty { existing.type.name.lowercase() },
            name = row.name.ifEmpty { existing.name },
            code = row.code.ifEmpty { existing.code },
            faculty = row.faculty.ifEmpty { existing.faculty },
            credits = row.credits ?: existing.credits,
            room = row.room.ifEmpty { existing.room },
            description = row.description.ifEmpty { existing.description.orEmpty() },
            shortName = row.shortName.ifEmpty { existing.shortName },
            color = row.color.ifEmpty { existing.color },
            icon = row.icon.ifEmpty { existing.icon.orEmpty() },
        )
    }
    val courses = rows.map { it.names } + saved.map { it.names }
    return draft.copy(subjects = rows, classes = draft.classes.map { matchClass(it, courses) }, changes = remaining).checked()
}

/** Prepares an answer of the AI for the review. Even a proposal that contradicts itself can be shown and corrected there. */
fun forReview(draft: ActionDraft, data: AppData, semester: Int): ActionDraft {
    val labs = draft.classes.filter { it.type == "lab" || LAB_WORD.containsMatchIn(it.subject) }.map { it.subject }
    val proposal = draft.copy(
        subjects = draft.subjects.map { row ->
            val evidence = row.typeEvidence
            val hasLab = (labs + evidence).any { (it != evidence || LAB_WORD.containsMatchIn(it)) && aliasOf(withoutLab(it)) in row.names.aliases }
            // Only before the review, so that it never overrides what the student picks there.
            row.copy(type = if (hasLab) "lab" else if (evidence.isNotEmpty()) row.type else "")
        },
    )
    return try {
        matchSubjects(proposal, data, semester).let { matched ->
            // A new subject without a printed lab is a theory subject. The review shows it, and it can be changed there.
            matched.copy(subjects = matched.subjects.map { row -> if (row.type.isEmpty() && row.id.isEmpty()) row.copy(type = "theory") else row })
        }
    } catch (_: ActionProblem) {
        proposal
    }
}

private val ONLY_SUBJECTS = words("""\b(?:add|import|extract|update|save|create)\s+(?:(?:only|the|my|these|those|all|just)\s+)*(?:subjects?|courses?)\b""")
private val MORE_THAN_SUBJECTS = words("""\b(?:and|also)\s+(?:(?:the|my|their)\s+)*(?:timetable|classes|schedule|results|grades|attendance)\b|\b(?:classes|sgpa|cgpa|marksheet|attendance)\b""")

/** A request for subjects only can't bring classes, attendance or results along. */
fun keepRequested(request: String, draft: ActionDraft): ActionDraft {
    if (!ONLY_SUBJECTS.containsMatchIn(request) || MORE_THAN_SUBJECTS.containsMatchIn(request)) return draft
    return draft.copy(
        classes = emptyList(), changes = draft.changes.filter { it.target == ChangeTarget.SUBJECT }, results = emptyList(), reportedSgpa = null, reportedCredits = null,
        attendance = emptyList(), attendanceRanges = emptyList(),
    )
}
