package com.priyanshusharan.campusiq.profile

import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.schedule.isRealDate
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.plusDays
import kotlinx.datetime.LocalDate
import kotlinx.datetime.daysUntil
import kotlinx.datetime.number

/** The first and last day of a semester, "YYYY-MM-DD" or empty. */
data class SemesterDates(val start: String, val end: String)

/** What the student can fill in, during setup and later. */
data class ProfileValues(
    val name: String = "",
    val email: String = "",
    val dob: String = "",
    val enrollmentNumber: String = "",
    val college: String = "",
    val branch: String = "",
    val section: String = "",
    val currentSemester: Int? = null,
    val semesterStartDate: String = "",
    val semesterEndDate: String = "",
) {
    val dates get() = SemesterDates(semesterStartDate, semesterEndDate)

    fun withDates(dates: SemesterDates) = copy(semesterStartDate = dates.start, semesterEndDate = dates.end)
}

enum class ProfileField { EMAIL, DOB, SEMESTER, START, END }

typealias ProfileErrors = Map<ProfileField, String>

const val MAX_SEMESTER = 12
private const val MAX_SEMESTER_DAYS = 366
private val EMAIL = Regex("""^[^\s@]+@[^\s@]+\.[^\s@]+$""")

private fun savedDate(value: String?) = value?.takeIf(::isRealDate).orEmpty()

fun toProfileValues(profile: Profile?) = ProfileValues(
    name = profile?.name.orEmpty(),
    email = profile?.email.orEmpty(),
    dob = savedDate(profile?.dob),
    enrollmentNumber = profile?.enrollmentNumber.orEmpty(),
    college = profile?.college.orEmpty(),
    branch = profile?.branch.orEmpty(),
    section = profile?.section.orEmpty(),
    currentSemester = profile?.currentSemester,
    semesterStartDate = savedDate(profile?.semesterStartDate),
    semesterEndDate = savedDate(profile?.semesterEndDate),
)

/**
 * Usual dates for a semester in India: August to December, or mid January to May.
 * A starting point to correct, so a new student does not have to pick two dates.
 */
fun suggestSemesterDates(today: LocalDate, semester: Int? = null): SemesterDates {
    val month = today.month.number
    val isEven = semester != null && semester % 2 == 0
    if (month in 6..11 || (month == 12 && !isEven)) return SemesterDates("${today.year}-08-01", "${today.year}-12-31")
    val year = if (month == 12) today.year + 1 else today.year
    return SemesterDates("$year-01-15", "$year-05-31")
}

/** Dates for the semester after one that ends on `lastEnd`, which never overlap with it. */
fun suggestNextDates(today: LocalDate, semester: Int, lastEnd: String?): SemesterDates {
    val dayAfter = lastEnd?.takeIf(::isRealDate)?.let(::parseDate)?.plusDays(1) ?: today
    val dates = suggestSemesterDates(maxOf(dayAfter, today), semester)
    return if (dates.start < dayAfter.toString()) dates.copy(start = dayAfter.toString()) else dates
}

fun validateSemesterDates(dates: SemesterDates): ProfileErrors {
    val errors = buildMap {
        if (!isRealDate(dates.start)) put(ProfileField.START, "Choose the first day of the semester.")
        if (!isRealDate(dates.end)) put(ProfileField.END, "Choose the last day of the semester.")
    }
    if (errors.isNotEmpty()) return errors
    val days = checkNotNull(parseDate(dates.start)).daysUntil(checkNotNull(parseDate(dates.end)))
    return when {
        days <= 0 -> mapOf(ProfileField.END to "The last day must be after the first day.")
        days > MAX_SEMESTER_DAYS -> mapOf(ProfileField.END to "That is more than a year. Check both dates.")
        else -> emptyMap()
    }
}

/** Only the semester and its dates are needed to count attendance. Everything else is optional, but must make sense. */
fun validateProfile(values: ProfileValues, today: LocalDate): ProfileErrors = buildMap {
    val email = values.email.trim()
    if (email.isNotEmpty() && !EMAIL.matches(email)) put(ProfileField.EMAIL, "Check the email. It should look like name@college.edu.")
    val dob = values.dob
    if (dob.isNotEmpty() && !(isRealDate(dob) && dob < today.toString() && dob >= "1940-01-01")) put(ProfileField.DOB, "Check this date.")
    if (values.currentSemester == null || values.currentSemester !in 1..MAX_SEMESTER) put(ProfileField.SEMESTER, "Choose your semester.")
    putAll(validateSemesterDates(values.dates))
}

/** The profile with the values, without stray spaces. */
fun ProfileValues.applyTo(profile: Profile) = profile.copy(
    name = name.trim(),
    email = email.trim(),
    dob = dob,
    enrollmentNumber = enrollmentNumber.trim(),
    college = college.trim(),
    branch = branch.trim(),
    section = section.trim(),
    currentSemester = currentSemester ?: 1,
    semesterStartDate = semesterStartDate,
    semesterEndDate = semesterEndDate,
)
