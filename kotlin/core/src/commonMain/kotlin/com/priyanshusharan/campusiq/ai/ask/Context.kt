package com.priyanshusharan.campusiq.ai.ask

import com.priyanshusharan.campusiq.ai.changes.ActionProblem
import com.priyanshusharan.campusiq.ai.changes.PROFILE_FIELDS
import com.priyanshusharan.campusiq.ai.changes.SETTINGS_FIELDS
import com.priyanshusharan.campusiq.attendance.summarizeSubject
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.attendanceSources
import com.priyanshusharan.campusiq.data.savedJson
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.model.UNLIMITED
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.dayNameOf
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toTimeText
import com.priyanshusharan.campusiq.schedule.weeklyClasses
import com.priyanshusharan.campusiq.text.roundHalfUp
import com.priyanshusharan.campusiq.text.wholeTextNumber
import com.priyanshusharan.campusiq.transfer.numberJson
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject

private const val HOLIDAYS_AHEAD = 10

private fun Double?.toJson(): JsonElement = this?.let(::numberJson) ?: JsonNull
private fun texts(list: List<String>) = JsonArray(list.map(::JsonPrimitive))

/** Scorecards store numbers as typed text. Empty means "not entered". */
private fun String?.typedNumber() = this?.ifEmpty { null }?.let(::wholeTextNumber)

/** The student's saved facts, with the same numbers the app shows. Everything that needs counting is already counted. */
internal fun academicContext(data: AppData, now: LocalDateTime): JsonObject {
    val number = data.currentSemester
    val current = data.semesters.find { it.number == number }
    val names = data.activeSubjects.associate { it.id to it.name }
    val sources = data.attendanceSources(now)

    /** "11:15-12:10 Computer Networks, room 405" */
    fun describe(entries: List<TimetableEntry>) = texts(
        entries.sortedBy { it.startTime }.mapNotNull { entry ->
            names[entry.subjectId]?.let { "${entry.startTime}-${entry.endTime} $it${if (entry.type == ClassType.LAB) " lab" else ""}${if (entry.room.isEmpty()) "" else ", room ${entry.room}"}" }
        },
    )

    fun classesOn(date: LocalDate) = classesOnDate(data.timetable, date.toString(), data.profile?.bounds, data.events)

    fun describeDay(date: LocalDate) = buildJsonObject {
        put("date", date.toString())
        put("day", date.dayName)
        put("event", data.events[date.toString()]?.name?.lowercase())
        put("classes", describe(classesOn(date)))
    }

    return buildJsonObject {
        put("now", "${now.date.dayName} ${now.date} ${toTimeText(now.minuteOfDay)}")
        put("currentSemester", current?.name ?: "Semester $number")
        put("semesterDates", if (data.profile?.semesterStartDate.isNullOrEmpty()) JsonNull else buildJsonObject { put("from", data.profile.semesterStartDate); put("to", data.profile.semesterEndDate) })
        put("sgpa", current?.sgpa.toJson())
        put("cgpa", data.cgpa.toJson())
        put("targetCGPA", data.settings.targetCGPA.takeIf { it != 0.0 }.toJson())
        putJsonArray("semesters") { data.semesters.forEach { addJsonObject { put("number", it.number); put("name", it.name); put("sgpa", it.sgpa.toJson()); put("totalCredits", it.totalCredits.toJson()) } } }
        putJsonArray("subjects") {
            for (subject in data.subjects) addJsonObject {
                val semester = data.semesters.find { it.number.toString() == subject.semesterId }
                val grade = data.gradeEntries.find { it.subjectId == subject.id && it.semesterId == semester?.id }
                val row = semester?.sgpaSubjects?.find { it.id == subject.id }
                put("name", subject.name)
                put("code", subject.code)
                put("teacher", subject.faculty.ifEmpty { null })
                put("credits", subject.credits.toJson())
                put("semester", subject.semesterId)
                // The timetable and semester dates belong to the current semester, so older subjects have no attendance to count.
                if (subject.semesterId != number.toString()) put("attendance", JsonNull)
                else putJsonObject("attendance") {
                    val attendance = summarizeSubject(subject, data.settings.attendanceTarget, sources)
                    put("present", attendance.present)
                    put("absent", attendance.absent)
                    put("totalClasses", attendance.totalClasses)
                    put("percentage", roundHalfUp(attendance.percentage).toInt())
                    put("target", attendance.target.toJson())
                    put("canStillSkip", attendance.canMiss.takeIf { it != UNLIMITED })
                    put("mustAttendInARow", attendance.needToAttend.takeIf { it != UNLIMITED })
                }
                put("grade", grade?.grade)
                put("gradePoint", (grade?.gradePoint ?: row?.gradePoint.typedNumber()).toJson())
                put("marksPercent", row?.totalMarks.typedNumber().toJson())
            }
        }
        // The week, today and tomorrow, so that the AI never has to work out a date.
        putJsonObject("timetable") {
            putJsonObject("week") { (0..6).forEach { day -> describe(weeklyClasses(data.timetable, day)).takeIf { it.isNotEmpty() }?.let { put(dayNameOf(day), it) } } }
            put("today", JsonObject(describeDay(now.date) + ("stillToCome" to describe(classesOn(now.date).filter { timeToMinutes(it.startTime) > now.minuteOfDay }))))
            put("tomorrow", describeDay(now.date.plusDays(1)))
            putJsonArray("comingHolidays") {
                data.events.filterKeys { it >= now.date.toString() }.toList().sortedBy { it.first }.take(HOLIDAYS_AHEAD).forEach { (date, type) -> addJsonObject { put("date", date); put("type", type.name.lowercase()) } }
            }
        }
    }
}

private const val MAX_SAVED_STATE = 48_000

private fun JsonObject.withoutNulls() = JsonObject(filterValues { it !is JsonNull })

/** What the AI needs to know to change saved items: their IDs and the fields it may edit. */
internal fun describeSavedState(data: AppData): String {
    val state = buildJsonObject {
        putJsonArray("subjects") {
            data.subjects.forEach {
                addJsonObject {
                    put("id", it.id); put("name", it.name); put("code", it.code); put("faculty", it.faculty)
                    it.description?.let { text -> put("description", text) }
                    put("room", it.room); put("shortName", it.shortName); put("type", it.type.name.lowercase()); put("color", it.color)
                    it.icon?.let { icon -> put("icon", icon) }
                    put("semester", it.semesterId); put("credits", it.credits.toJson())
                }
            }
        }
        put("entries", JsonArray(data.timetable.map { (savedJson.encodeToJsonElement(it) as JsonObject).withoutNulls() }))
        put("assignments", JsonArray(data.assignments))
        put("exams", JsonArray(data.exams))
        putJsonObject("events") { data.events.forEach { (date, type) -> put(date, type.name.lowercase()) } }
        val profile = data.profile
        put("profile", if (profile == null) JsonNull else buildJsonObject { PROFILE_FIELDS.forEach { (name, field) -> field.get(profile)?.let { put(name, it) } } })
        putJsonObject("preferences") { SETTINGS_FIELDS.forEach { (name, field) -> put(name, field.get(data.settings)) } }
    }.toString()
    if (state.length > MAX_SAVED_STATE) throw ActionProblem("You have too much saved data for one request. Make this change on its own screen.")
    return state
}
