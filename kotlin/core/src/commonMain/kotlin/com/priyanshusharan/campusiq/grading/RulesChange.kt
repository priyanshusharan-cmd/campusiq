package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.updateSubject
import com.priyanshusharan.campusiq.model.AssessmentComponent
import com.priyanshusharan.campusiq.model.ComponentType
import com.priyanshusharan.campusiq.model.GradingSettings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectType
import com.priyanshusharan.campusiq.text.plainNumber

/** Moves a subject's marks from one set of grading rules to another without losing any silently. */

data class LostMark(
    val test: String,
    val marks: Double,
    /** The new maximum, when the mark is above it. Null when the new rules have no such test. */
    val newMaximum: Double?,
)

/** "CIE 3: 17 marks" with the reason it cannot stay. */
fun describeLostMark(lost: LostMark): String =
    "${lost.test}: ${plainNumber(lost.marks)} marks" + if (lost.newMaximum == null) "" else ", above the new maximum of ${plainNumber(lost.newMaximum)}"

/** The tests of a subject with the marks it has and the marks it aims for. */
data class SubjectMarks(val components: List<AssessmentComponent>, val targets: Map<String, Double>)

class MigratedMarks(val marks: SubjectMarks, val lost: List<LostMark>)

/** The empty tests a subject gets from the college's rules. */
fun buildScheme(rules: GradingSettings, isLab: Boolean): List<AssessmentComponent> =
    componentsOf(Subject(id = "", type = if (isLab) SubjectType.LAB else SubjectType.THEORY), rules)

private fun AssessmentComponent.withoutMarks(): AssessmentComponent = copy(earnedMarks = null, children = children?.map { it.withoutMarks() })

private fun isSameScheme(a: List<AssessmentComponent>, b: List<AssessmentComponent>) = a.map { it.withoutMarks() } == b.map { it.withoutMarks() }

/** Whether a subject already follows the college's rules. */
fun followsRules(components: List<AssessmentComponent>, rules: GradingSettings, isLab: Boolean) = isSameScheme(components, buildScheme(rules, isLab))

/** Rebuilds the tests from the rules and carries over every mark that still fits. */
fun migrateMarks(current: SubjectMarks, rules: GradingSettings, isLab: Boolean): MigratedMarks {
    val scheme = buildScheme(rules, isLab)
    val newTests = listTests(scheme).associateBy { it.id }
    val kept = mutableMapOf<String, Double>()
    val lost = mutableListOf<LostMark>()
    for (test in listTests(current.components)) {
        val marks = test.earnedMarks ?: continue
        val newTest = newTests[test.id]
        if (newTest != null && marks <= newTest.maxMarks) kept[test.id] = marks else lost += LostMark(test.name, marks, newTest?.maxMarks)
    }

    fun carryOver(component: AssessmentComponent): AssessmentComponent =
        if (component.type == ComponentType.GROUPED) component.copy(children = component.children?.map(::carryOver)) else component.copy(earnedMarks = kept[component.id])
    // A target is only a wish, so one that is now too high becomes full marks.
    val targets = current.targets.mapNotNull { (id, marks) -> newTests[id]?.let { id to minOf(marks, it.maxMarks) } }.toMap()
    return MigratedMarks(SubjectMarks(scheme.map(::carryOver), targets), lost)
}

private val RULE_TEST = Regex("""^legacy-(cie-\d+|aat|lab|see)$""")

/** Subjects can have tests that never came from the college's rules, for example from a shared file. */
private fun hasOwnSetup(components: List<AssessmentComponent>) = listTests(components).any { !RULE_TEST.matches(it.id) }

val Subject.targets: Map<String, Double> get() = targetMarks.orEmpty().mapNotNull { (id, marks) -> marks?.let { id to it } }.toMap()

class RulesChange(
    val updates: Map<String, SubjectMarks>,
    /** Marks that do not fit the new rules, by subject name. */
    val losses: List<Pair<String, List<LostMark>>>,
    /** Subjects with their own setup, which stay as they are. */
    val untouched: List<String>,
)

/** Everything that saving new rules would do to the marks of `subjects`. Earlier semesters keep the rules they were marked with. */
fun planRulesChange(subjects: List<Subject>, before: GradingSettings, after: GradingSettings): RulesChange {
    val updates = mutableMapOf<String, SubjectMarks>()
    val losses = mutableListOf<Pair<String, List<LostMark>>>()
    val untouched = mutableListOf<String>()
    for (subject in subjects) {
        val isLab = subject.type == SubjectType.LAB
        if (isSameScheme(buildScheme(before, isLab), buildScheme(after, isLab))) continue
        val components = componentsOf(subject, before)
        if (hasOwnSetup(components)) {
            untouched += subject.name
            continue
        }
        val migrated = migrateMarks(SubjectMarks(components, subject.targets), after, isLab)
        updates[subject.id] = migrated.marks
        if (migrated.lost.isNotEmpty()) losses += subject.name to migrated.lost
    }
    return RulesChange(updates, losses, untouched)
}

fun AppData.saveMarks(subjectId: String, marks: SubjectMarks): AppData = updateSubject(subjectId) { it.copy(components = marks.components, targetMarks = marks.targets) }

/** All grading rules while they are edited. */
data class GradingDraft(
    val theory: MarkingRules,
    val lab: MarkingRules,
    val scale: List<ScaleRow>,
    /** Null while the field is empty. */
    val passMark: Double?,
)

enum class GradingSection { THEORY, LAB, SCALE, PASS }

fun AppData.gradingDraft() = GradingDraft(theoryRules(settings), labRules(settings), toScaleRows(gradeScheme), settings.passingMarks)

/** The first section that cannot be saved yet. */
val GradingDraft.problemSection: GradingSection?
    get() = when {
        !canSaveRules(theory, false) -> GradingSection.THEORY
        !canSaveRules(lab, true) -> GradingSection.LAB
        findScaleProblems(scale).isNotEmpty() -> GradingSection.SCALE
        passMark == null || passMark > 100 -> GradingSection.PASS
        else -> null
    }

/** What saving would do to the marks already entered. Null while the rules do not add up. */
fun AppData.planGrading(draft: GradingDraft): RulesChange? {
    if (!canSaveRules(draft.theory, false) || !canSaveRules(draft.lab, true)) return null
    return planRulesChange(activeSubjects, settings, settings.withRules(draft.theory, draft.lab))
}

/** Call only while there is no problem. */
fun AppData.saveGrading(draft: GradingDraft): AppData {
    val passMark = draft.passMark ?: settings.passingMarks
    val change = planGrading(draft)
    val saved = copy(
        settings = settings.withRules(draft.theory, draft.lab).copy(passingMarks = passMark),
        gradeScheme = toGradeScheme(draft.scale, gradeScheme),
        // A changed pass mark also changes which saved courses count as backlogs.
        semesters = semesters.map { semester ->
            val rows = semester.sgpaSubjects?.ifEmpty { null } ?: return@map semester
            val summary = summarizeScorecard(rows, passMark)
            semester.copy(backlogCount = summary.backlogCount, backlogCredits = summary.backlogCredits)
        },
    )
    return change?.updates.orEmpty().entries.fold(saved) { data, (id, marks) -> data.saveMarks(id, marks) }
}
