package com.priyanshusharan.campusiq.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class SubjectType {
    @SerialName("theory") THEORY,
    @SerialName("lab") LAB,
}

/** Field names are the ones students already have saved. Only `id` is certain to be there. */
@Serializable
data class Subject(
    val id: String,
    val name: String = "",
    val code: String = "",
    val shortName: String = "",
    val faculty: String = "",
    val description: String? = null,
    val room: String = "",
    /** Six-digit hex. */
    val color: String = "",
    val icon: String? = null,
    val type: SubjectType = SubjectType.THEORY,
    val credits: Double = 0.0,
    /** The number of the semester, as text. */
    val semesterId: String = "",
    /** The subject's own target. Without one, the target from the settings counts. */
    val attendanceTarget: Double? = null,
    val components: List<AssessmentComponent>? = null,
    /** Marks the student aims for, by test. */
    val targetMarks: Map<String, Double?>? = null,
    val createdAt: String? = null,
    // Marks from versions before `components`.
    val internalMarks: Double? = null,
    val cieMarks: List<Double?>? = null,
    val aatMarks: Double? = null,
    val labMarks: Double? = null,
    val labInternalMarks: List<Double?>? = null,
)

private val SMALL_WORDS = setOf("of", "and", "the", "in", "for", "to", "a", "an", "&")

/** "OS" for "Operating Systems", "PHY" for "Physics". */
fun shortNameOf(name: String): String {
    val words = name.split(Regex("""\s+""")).filter { it.isNotEmpty() }
    if (words.size == 1) return words[0].take(3).uppercase()
    val significant = words.filter { it.lowercase() !in SMALL_WORDS }
    if (significant.isEmpty()) return words.joinToString("") { it.take(1) }.uppercase()
    return significant.joinToString("") { it.take(1) }.uppercase().take(4)
}
