package com.priyanshusharan.campusiq.model

import kotlinx.serialization.Serializable

@Serializable
data class Profile(
    val id: String = "",
    val name: String = "",
    val enrollmentNumber: String = "",
    val college: String = "",
    val branch: String = "",
    val currentSemester: Int = 1,
    val avatarUri: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val dob: String? = null,
    val address: String? = null,
    val section: String? = null,
    val academicYear: String? = null,
    val semesterStartDate: String? = null,
    val semesterEndDate: String? = null,
    val totalSemesters: Int? = null,
    val totalCredits: Double? = null,
) {
    val bounds get() = SemesterBounds(semesterStartDate, semesterEndDate)
}
