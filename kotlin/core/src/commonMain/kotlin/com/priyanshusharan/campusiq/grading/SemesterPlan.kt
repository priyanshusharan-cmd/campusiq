package com.priyanshusharan.campusiq.grading

import com.priyanshusharan.campusiq.text.roundToHundredths
import kotlin.math.floor

/** Which grade to aim for in each subject so that the semester reaches a target SGPA. */
enum class PlanStyle {
    /** The same share of the open marks in every subject. */
    EVEN,

    /** The smallest number of extra marks in total, however unevenly spread. */
    FEWEST,
}

data class SubjectGoal(val needs: SubjectNeeds, val goal: GradeOption)

data class SemesterPlan(
    /** The SGPA these goals add up to. It can be a little above the target, because grades come in steps. */
    val sgpa: Double,
    /** For `EVEN`: the share of open marks to score in every subject, from 0 to 1. Subjects that need more to pass get more. */
    val share: Double?,
    val goals: List<SubjectGoal>,
)

private fun sgpaOf(goals: List<SubjectGoal>) = calcSgpa(goals.map { CreditResult(it.goal.grade.gradePoints, it.needs.subject.credits) })

/** The share of the open marks a grade takes, from 0 to 1. */
fun shareOf(option: GradeOption, needs: SubjectNeeds): Double = if (option.needed == 0.0) 0.0 else option.needed / needs.open

/** Every subject should at least be passed, whatever the rest of the plan looks like. */
private fun passingOptions(needs: SubjectNeeds): List<GradeOption> =
    needs.options.filter { it.grade.gradePoints > 0 }.ifEmpty { listOf(needs.options.last()) }

private fun planEvenly(subjects: List<SubjectNeeds>, target: Double): SemesterPlan {
    fun planAt(share: Double): SemesterPlan {
        val goals = subjects.map { needs ->
            val options = passingOptions(needs)
            SubjectGoal(needs, options.findLast { shareOf(it, needs) <= share } ?: options.first())
        }
        return SemesterPlan(sgpaOf(goals), share, goals)
    }
    // The SGPA only rises where some subject reaches its next grade, so only those shares need checking.
    val shares = subjects.flatMap { needs -> needs.options.map { shareOf(it, needs) } }.distinct().sorted()
    val plans = shares.map(::planAt)
    return plans.find { it.sgpa >= target } ?: plans.last()
}

private class Route(
    /** Grade points times credits so far. */
    val points: Double,
    /** Share of the course to be won, summed over the subjects so far. */
    val effort: Double,
    val goals: List<SubjectGoal>,
)

/** Keeps the cheapest way to every possible number of points, one subject at a time. */
private fun findRoutes(subjects: List<SubjectNeeds>): List<Route> = subjects.fold(listOf(Route(0.0, 0.0, emptyList()))) { routes, needs ->
    val cheapest = linkedMapOf<Double, Route>()
    for (route in routes) {
        for (option in passingOptions(needs)) {
            val points = roundToHundredths(route.points + option.grade.gradePoints * needs.subject.credits)
            val effort = route.effort + shareOf(option, needs) * (needs.possible - needs.secured)
            val known = cheapest[points]
            if (known == null || effort < known.effort) cheapest[points] = Route(points, effort, route.goals + SubjectGoal(needs, option))
        }
    }
    cheapest.values.toList()
}

private fun planFewestMarks(subjects: List<SubjectNeeds>, target: Double): SemesterPlan {
    val routes = findRoutes(subjects)
    val chosen = routes.filter { sgpaOf(it.goals) >= target }.minWithOrNull(compareBy<Route> { it.effort }.thenByDescending { it.points })
        ?: routes.maxBy { it.points }
    return SemesterPlan(sgpaOf(chosen.goals), share = null, goals = chosen.goals)
}

/** Falls back to the best grades still possible when the target is out of reach. */
fun planSemester(subjects: List<SubjectNeeds>, target: Double, style: PlanStyle): SemesterPlan = when {
    subjects.isEmpty() -> SemesterPlan(0.0, share = null, goals = emptyList())
    style == PlanStyle.EVEN -> planEvenly(subjects, target)
    else -> planFewestMarks(subjects, target)
}

const val TARGET_STEP = 0.1

/** Below this there is nothing to plan: a pass in every subject is already more. */
const val LOWEST_TARGET = 4.0
private const val TARGET_WITHOUT_MARKS = 8.0

/** The highest target an SGPA covers: rounded down to a step. */
fun targetLimit(sgpa: Double): Double = floor(sgpa * 10 + FLOAT_NOISE) / 10

/** The first target is where the student is heading anyway, so the plan starts from realistic marks. */
fun suggestTarget(expected: Double?, best: Double): Double = minOf(targetLimit(expected ?: TARGET_WITHOUT_MARKS), targetLimit(best))

/** What this semester has to bring for a target CGPA. */
data class CgpaPlan(
    val requiredSgpa: Double,
    /** The CGPA with the best SGPA still possible. */
    val highestCgpa: Double,
    val status: Status,
) {
    enum class Status {
        /** Any result this semester keeps the CGPA at the target. */
        SAFE,

        /** The marks so far still allow the SGPA it needs. */
        REACHABLE,

        /** Not this semester. */
        OUT_OF_REACH,
    }
}

/** `results` are those of every other semester, `bestSgpa` the highest this semester's marks still allow. */
fun planCgpa(results: List<CreditResult>, credits: Double, target: Double, bestSgpa: Double): CgpaPlan {
    val required = calcTargetSgpa(calcCgpa(results), target, results.sumOf { it.credits }, credits).required
    val status = when {
        required == 0.0 -> CgpaPlan.Status.SAFE
        required <= bestSgpa -> CgpaPlan.Status.REACHABLE
        else -> CgpaPlan.Status.OUT_OF_REACH
    }
    return CgpaPlan(required, calcCgpa(results + CreditResult(bestSgpa, credits)), status)
}

/** A first target one step above today's CGPA. */
fun suggestCgpaTarget(cgpa: Double): Double = minOf(10.0, (floor(cgpa * 10 + FLOAT_NOISE) + 1) / 10)
