package com.priyanshusharan.campusiq.model

import kotlinx.serialization.Serializable

@Serializable
data class GradeEntry(
    val id: String,
    val semesterId: String,
    val subjectId: String,
    val grade: String = "",
    val gradePoint: Double,
    val credits: Double = 0.0,
)

/** One course of a scorecard. Numbers are the text the student typed; empty means no result yet. */
@Serializable
data class ScorecardRow(
    val id: String,
    val name: String = "",
    val code: String = "",
    val credits: String = "",
    val totalMarks: String = "",
    val gradePoint: String = "",
    /** The grade printed on an imported marksheet. */
    val gradeLetter: String? = null,
)

@Serializable
data class Semester(
    val id: String,
    val name: String = "",
    val number: Int,
    val startDate: String? = null,
    val endDate: String? = null,
    val sgpa: Double? = null,
    val totalCredits: Double? = null,
    val backlogCount: Int? = null,
    val backlogCredits: Double? = null,
    val isCurrent: Boolean = false,
    val sgpaSubjects: List<ScorecardRow>? = null,
    /** Courses the student took off the scorecard. */
    val hiddenSgpaSubjects: List<String>? = null,
)
