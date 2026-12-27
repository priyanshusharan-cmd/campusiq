package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.grading.*
import com.priyanshusharan.campusiq.model.DEFAULT_GRADE_SCHEME
import com.priyanshusharan.campusiq.model.ScorecardRow
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.roundHalfUp
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class GradingTest {
    private val scheme = DEFAULT_GRADE_SCHEME
    private fun project(vararg subjects: Subject, finalSgpa: Double? = null) = projectSgpa(subjects.toList(), scheme, finalSgpa = finalSgpa)
    private fun withInternal(id: String, internal: Double, credits: Double = 3.0) = course(id, listOf(single("internal", 50.0, internal), single("exam", 50.0)), credits)
    private fun needs(subject: Subject) = subjectNeeds(subject, scheme)
    private fun SemesterPlan.letters() = goals.joinToString("") { it.goal.grade.gradeLetter }
    private fun near(expected: Double, actual: Double) = assertEquals(expected, actual, 1e-9)

    @Test
    fun roundingAndDecimalsFollowJavaScript() {
        assertEquals(listOf(3.0, 0.0, -2.0), listOf(2.5, 0.49999999999999994, -2.5).map(::roundHalfUp))
        assertEquals(listOf("1.4", "1.6", "10.0", "8.0"), listOf(1.45, 1.55, 9.96, 8.0).map { fixedDecimals(it, 1) })
        assertEquals(listOf("1.00", "8.35", "0.13"), listOf(1.005, 8.345, 0.125).map { fixedDecimals(it, 2) })
    }

    @Test
    fun averagesWeighCredits() {
        assertEquals(9.0, calcSgpa(listOf(CreditResult(9.0, 4.0), CreditResult(8.0, 3.0), CreditResult(10.0, 3.0))))
        assertEquals(8.33, calcCgpa(listOf(CreditResult(8.0, 20.0), CreditResult(9.0, 10.0))))
        assertEquals(TargetSgpa(9.7, true, 8.56), calcTargetSgpa(8.2, 8.5, 80.0, 20.0))
        assertEquals(TargetSgpa(15.5, false, 8.4), calcTargetSgpa(8.0, 9.5, 80.0, 20.0))
        assertEquals(0.0, calcTargetSgpa(9.0, 7.0, 120.0, 20.0).required)
    }

    @Test
    fun pendingExamsFollowThePaceNotFullMarks() {
        assertEquals(SgpaProjection(8.0, 9.0, ScoreBasis.PACE, 1, 1, 1), project(course("a", listOf(single("cie", 50.0, 38.0), single("see", 50.0)))))
        assertEquals(SgpaProjection(null, 10.0, null, 0, 0, 1), project(course("a", listOf(single("cie", 50.0), single("see", 50.0)))))
        assertEquals(SgpaProjection(null, null, null, 0, 0, 0), project())
    }

    @Test
    fun targetsReplaceThePaceAndStayWithinFullMarks() {
        val components = listOf(single("cie", 50.0, 38.0), single("lab", 25.0), single("see", 25.0))
        near(38 + 0.76 * 25 + 20, projectScore(components, mapOf("see" to 20.0))!!.score)
        near(100.0, projectScore(listOf(single("cie", 50.0, 50.0), single("see", 50.0)), mapOf("see" to 500.0))!!.score)
        assertEquals(ScoreBasis.PACE, projectScore(components, mapOf("cie" to 50.0))!!.basis)
    }

    @Test
    fun bestOfGroupsDropTheLowestTest() {
        near(32 + 0.7 * 60, projectScore(listOf(bestOf(2, listOf(18.0, 10.0, null)), single("see", 60.0)))!!.score)
        near(34 + 0.85 * 60, projectScore(listOf(bestOf(2, listOf(18.0, 10.0, 16.0)), single("see", 60.0)))!!.score)
        near(80.0, componentScore(bestOf(4, listOf(20.0, 20.0, 20.0, 20.0, 0.0), 80.0)))
    }

    @Test
    fun aGradeIsNotReachedByRoundingUp() {
        assertEquals(9.0, project(course("a", listOf(single("all", 100.0, 89.6)))).value)
        assertEquals("B", gradeBoundary(scheme, 69.99999999999999).gradeLetter)
        assertEquals("C", gradeBoundary(scheme, 69.99).gradeLetter)
        assertEquals(41.0, needs(withInternal("a", 49.4)).options.last().needed)
    }

    @Test
    fun aResultIsFinalOnlyWhenNothingIsLeftToAssume() {
        val marked = course("a", listOf(single("cie", 50.0, 40.0), single("see", 50.0, 30.0)))
        assertEquals(ScoreBasis.FINAL, project(marked).basis)
        assertEquals(ScoreBasis.PACE, project(marked, course("b", listOf(single("see", 100.0)))).basis)
        assertEquals(SgpaProjection(8.4, 8.4, ScoreBasis.FINAL, 1, 1, 1), project(marked, finalSgpa = 8.4))
    }

    @Test
    fun olderSubjectsUseTheirSavedMarks() {
        val old = Subject(id = "a", credits = 4.0, cieMarks = listOf(18.0, null, null))
        assertEquals(ScoreBasis.PACE to 10.0, project(old).let { it.basis to it.value })
        assertNull(project(old.copy(cieMarks = null)).basis)
        assertEquals(10.0, project(old.copy(components = emptyList())).value)
    }

    @Test
    fun plansReachTheTarget() {
        val two = listOf(needs(withInternal("a", 45.0)), needs(withInternal("b", 35.0)))
        val even = planSemester(two, 9.0, PlanStyle.EVEN)
        assertEquals(Triple("SA", 0.9, 9.5), Triple(even.letters(), even.share, even.sgpa))
        val fewest = planSemester(two, 9.0, PlanStyle.FEWEST)
        assertEquals(9.0 to 80.0, fewest.sgpa to fewest.goals.sumOf { it.goal.needed })
        assertEquals("SE", planSemester(listOf(needs(withInternal("a", 50.0, 4.0)), needs(withInternal("b", 10.0, 1.0))), 8.8, PlanStyle.FEWEST).letters())
        val hopeless = listOf(needs(withInternal("a", 20.0)), needs(withInternal("b", 40.0)))
        for (style in PlanStyle.entries) assertEquals("BS", planSemester(hopeless, 10.0, style).letters())
    }

    @Test
    fun theCgpaPlanSaysWhatThisSemesterHasToBring() {
        val results = listOf(CreditResult(8.0, 20.0), CreditResult(9.0, 20.0))
        assertEquals(CgpaPlan(9.1, 8.83, CgpaPlan.Status.REACHABLE), planCgpa(results, 20.0, 8.7, 9.5))
        assertEquals(CgpaPlan.Status.OUT_OF_REACH, planCgpa(results, 20.0, 8.9, 9.5).status)
        assertEquals(CgpaPlan.Status.SAFE, planCgpa(results, 1.0, 5.0, 9.5).status)
        assertEquals(listOf(8.7, 10.0), listOf(8.6, 10.0).map(::suggestCgpaTarget))
    }

    @Test
    fun aScorecardIsCompleteOnceEveryCourseWithCreditsHasAResult() {
        fun row(id: String, credits: String, marks: String, points: String) = ScorecardRow(id, id, "", credits, marks, points)
        assertTrue(isScorecardComplete(listOf(row("a", "4", "80", "9"), row("b", "0", "", ""))))
        val rows = listOf(row("a", "4", "80", "9"), row("b", "3", "", ""), row("c", "2", "30", "0"))
        assertEquals(ScorecardSummary(6.0, 9.0, 1, 2.0), summarizeScorecard(rows, 40.0))
    }
}
