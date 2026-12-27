package com.priyanshusharan.campusiq.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class GradeBoundary(
    val id: String = "",
    val minMarks: Double,
    val maxMarks: Double = 100.0,
    val gradeLetter: String,
    val gradePoints: Double,
)

@Serializable
data class GradeScheme(val id: String = "", val name: String = "", val boundaries: List<GradeBoundary>)

@Serializable
enum class ComponentType {
    @SerialName("standalone") STANDALONE,
    @SerialName("grouped") GROUPED,
}

/** A test, or a group of tests of which the best few count. */
@Serializable
data class AssessmentComponent(
    val id: String,
    val name: String = "",
    val type: ComponentType = ComponentType.STANDALONE,
    val maxMarks: Double,
    /** What it adds to the course total. */
    val weight: Double,
    /** Null until the test is marked. */
    val earnedMarks: Double? = null,
    /** "all" or "best_2", for groups. */
    val selectionRule: String? = null,
    val children: List<AssessmentComponent>? = null,
) {
    val tests: List<AssessmentComponent> get() = children.orEmpty()
}

val DEFAULT_GRADE_SCHEME = GradeScheme(
    id = "default-absolute",
    name = "Standard 10-Point Absolute",
    boundaries = listOf(
        GradeBoundary("b1", 90.0, 100.0, "S", 10.0),
        GradeBoundary("b2", 80.0, 89.99, "A", 9.0),
        GradeBoundary("b3", 70.0, 79.99, "B", 8.0),
        GradeBoundary("b4", 60.0, 69.99, "C", 7.0),
        GradeBoundary("b5", 50.0, 59.99, "D", 6.0),
        GradeBoundary("b6", 40.0, 49.99, "E", 4.0),
        GradeBoundary("b7", 0.0, 39.99, "F", 0.0),
    ),
)

/** How a college builds its marks. Counts are whole, marks may not be. */
interface GradingSettings {
    val cieCount: Int
    val cieBestOf: Int
    val cieMaxMarks: Double
    val aatEnabled: Boolean
    val aatMaxMarks: Double
    val maxInternalMarks: Double
    val maxExternalMarks: Double
    val labCieCount: Int
    val labCieBestOf: Int
    val labCieMaxMarks: Double
    val labAatEnabled: Boolean
    val labAatMaxMarks: Double
    val labComponentMarks: Double
    val labMaxInternalMarks: Double
    val labMaxExternalMarks: Double
}
