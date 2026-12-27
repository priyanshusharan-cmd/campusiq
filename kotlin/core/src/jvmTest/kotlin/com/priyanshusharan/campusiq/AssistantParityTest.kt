package com.priyanshusharan.campusiq

import com.priyanshusharan.campusiq.ai.ask.*
import com.priyanshusharan.campusiq.ai.changes.*
import com.priyanshusharan.campusiq.ai.chat.*
import com.priyanshusharan.campusiq.ai.offline.askOffline
import com.priyanshusharan.campusiq.ai.offline.prepareOffline
import com.priyanshusharan.campusiq.ai.photo.*
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.Settings
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.json.*

class AssistantParityTest : Parity() {
    private class College(val data: AppData, val now: LocalDateTime)

    private val colleges by lazy {
        answers.getValue("colleges").jsonArray.map { item ->
            val saved = item.jsonObject.getValue("college").jsonObject
            val settings = saved.getValue("settings").jsonObject
            College(
                AppData(
                    profile = saved.read("profile"), subjects = saved.read("subjects"), timetable = saved.read("timetable"), events = saved.read("events"), attendance = saved.read("attendance"),
                    semesters = saved.read("semesters"), gradeEntries = saved.read("gradeEntries"),
                    settings = Settings(
                        attendanceTarget = settings.double("attendanceTarget"), collegeStartTime = settings.text("collegeStartTime"), collegeEndTime = settings.text("collegeEndTime"),
                        targetCGPA = settings.double("targetCGPA"), passingMarks = settings.double("passingMarks"),
                    ),
                ),
                LocalDateTime.parse(item.jsonObject.text("now")),
            )
        }
    }

    /** Compares JSON as values, so that 4 equals 4.0. */
    private fun values(element: JsonElement): Any? = when (element) {
        is JsonNull -> null
        is JsonObject -> element.mapValues { values(it.value) }
        is JsonArray -> element.map(::values)
        is JsonPrimitive -> if (element.isString) element.content else element.booleanOrNull ?: element.double
    }

    private fun String?.orNull() = this?.ifEmpty { null }

    @Test
    fun `offline answers and requests`() {
        var index = 0
        compare("colleges") { case ->
            val college = colleges[index++]
            case.getValue("chats").jsonArray.map { it.jsonObject }.forEach { chat ->
                val answer = askOffline(chat.text("question"), college.data, college.now, chat.read("earlier"))
                chat.expect("answer", listOf(answer.reply, answer.isUnderstood))
            }
            case.getValue("requests").jsonArray.map { it.jsonObject }.forEach { request ->
                val draft = prepareOffline(request.text("request"), college.data, college.now)
                request.expect(
                    "draft",
                    listOf(draft.message, draft.attendance.size) + draft.attendance.map { listOf(it.subject, it.date, it.start, it.status) } + draft.attendanceRanges.map { listOf(it.subject, it.from, it.to, it.start, it.status) } +
                        draft.changes.map { listOf(it.target.word, it.id, if (it.isDelete) "delete" else "update", it.field, it.value) },
                )
            }
            case.expect("context", values(academicContext(college.data, college.now)))
        }
    }

    /** New items get random IDs, so only their place is compared: n1, n2 and so on. */
    private class Ids(known: Set<String>) {
        private val names = known.associateWithTo(mutableMapOf()) { it }
        fun of(id: String?) = id?.let { names.getOrPut(it) { "new" } }
    }

    private fun tuples(data: AppData, before: AppData): Map<String, Any?> {
        val ids = Ids((before.subjects.map { it.id } + before.timetable.map { it.id } + before.attendance.map { it.id } + before.semesters.map { it.id }).toSet())
        return mapOf(
            "subjects" to data.subjects.map {
                listOf(ids.of(it.id), it.name, it.code, it.shortName, it.credits, it.type, it.faculty, it.description.orNull(), it.room.orNull(), it.color, it.icon.orNull(), it.semesterId, it.attendanceTarget)
            },
            "timetable" to data.timetable.map { listOf(ids.of(it.id), ids.of(it.subjectId), it.dayOfWeek, it.date.orNull(), it.startsOn.orNull(), it.endsOn.orNull(), it.startTime, it.endTime, it.room, it.type, it.color.orNull()) },
            "attendance" to data.attendance.map { listOf(ids.of(it.id), ids.of(it.subjectId), it.date, it.status, ids.of(it.timetableEntryId.orNull()), it.note.orNull()) },
            "semesters" to data.semesters.map { semester ->
                listOf(
                    ids.of(semester.id), semester.number, semester.name, semester.isCurrent, semester.startDate.orNull(), semester.endDate.orNull(), semester.sgpa, semester.totalCredits, semester.backlogCount,
                    semester.sgpaSubjects.orEmpty().map { listOf(ids.of(it.id), it.name, it.code, it.credits, it.totalMarks, it.gradePoint, it.gradeLetter.orNull()) },
                )
            },
            "grades" to data.gradeEntries.map { it.id },
            "events" to data.events.keys.sorted(),
            "profile" to data.profile?.let { listOf(it.name, it.currentSemester, it.semesterStartDate.orNull(), it.semesterEndDate.orNull(), it.totalCredits) },
            "settings" to with(data.settings) { listOf(theme, attendanceTarget, collegeStartTime, collegeEndTime, hapticFeedback, targetCGPA, weekStartsOn) },
        )
    }

    /** Gives every ID the TypeScript app made up the same name. */
    private fun hideNewIds(value: JsonElement, known: Set<String>): JsonElement {
        val lists = value as? JsonObject ?: return value
        fun hide(row: JsonElement, columns: List<Int>) = JsonArray(row.jsonArray.mapIndexed { column, item -> if (column in columns && item is JsonPrimitive && item.isString && item.content !in known) JsonPrimitive("new") else item })
        return JsonObject(
            lists.mapValues { (name, rows) ->
                when (name) {
                    "subjects" -> JsonArray(rows.jsonArray.map { hide(it, listOf(0)) })
                    "timetable" -> JsonArray(rows.jsonArray.map { hide(it, listOf(0, 1)) })
                    "attendance" -> JsonArray(rows.jsonArray.map { hide(it, listOf(0, 1, 4)) })
                    "semesters" -> JsonArray(rows.jsonArray.map { row ->
                        JsonArray(hide(row, listOf(0)).mapIndexed { column, item -> if (column == 9) JsonArray(item.jsonArray.map { hide(it, listOf(0)) }) else item })
                    })
                    else -> rows
                }
            },
        )
    }

    @Test
    fun `proposed changes`() = compare("drafts") { case ->
        val college = colleges[case.int("college")]
        val data = college.data
        val semester = case.int("semester")
        val replaceWeekly = case.read<Boolean>("replaceWeekly")
        val replaceDated = case.read<Boolean>("replaceDated")
        val review = keepRequested(case.text("request"), forReview(cleanTimes(parseActionDraft(case.text("raw"))), data, semester))
        val json = review.toJson()
        case.expect("review", mapOf("subjects" to values(json.getValue("subjects")), "classes" to values(json.getValue("classes")), "changes" to values(json.getValue("changes"))))
        val problems = findProblems(review, data, ReviewOptions(semester, replaceWeekly, replaceDated), college.now)
        case.expect("problems", problems.map { listOf(it.section, it.index, it.message, it.short, describeProblem(review, it)) })
        val batches = openBatches(review)
        case.expect("texts", listOf(describeContents(review), describeSaved(review, semester), dependsOnSemester(review)) + batches)
        case.expect("labs", openLabMatches(review).map { listOf(it.label, it.subject, it.count) })
        case.expect("rows", groupRows(review).flatMap { group -> group.rows.map { index -> describeRow(review, group.section, index, data).let { listOf(group.title, group.section, index, it.title, it.note) } } })
        val confirmed = openLabMatches(review).fold(review, ::confirmLabMatch)
        val final = if (batches.isEmpty()) confirmed else chooseBatch(confirmed, batches.first())
        val saved = try { data.applyChanges(final, semester, college.now, replaceWeekly, replaceDated, data) } catch (problem: ActionProblem) { ChangePlan(data, listOf("! ${problem.message}")) }
        case.expect("summary", saved.summary.joinToString("\n"))
        val known = (data.subjects.map { it.id } + data.timetable.map { it.id } + data.attendance.map { it.id } + data.semesters.map { it.id }).toSet()
        if (saved.summary.first().startsWith("! ")) return@compare
        JsonObject(case + ("data" to hideNewIds(case.getValue("data"), known))).expect("data", tuples(saved.data, data))
    }

    @Test
    fun `photos of timetables`() = compare("grids") { case ->
        val data = colleges[case.int("college")].data
        val saved = data.activeSubjects.map { SavedCourse(it.name, it.code, it.shortName) }
        val (draft, text) = try {
            draftFromTimetable(parseGrid(case.text("raw")), case.text("request"), data.currentSemester, saved, data.settings.collegeHours).let { it to listOf(it.message, it.semester) + it.notes }
        } catch (problem: ActionProblem) {
            ActionDraft() to listOf(problem.message)
        }
        case.expect("text", text)
        case.expect("subjects", draft.subjects.map { listOf(it.name, it.code, it.faculty, it.credits, it.shortName, it.type, it.typeEvidence) })
        case.expect("classes", draft.classes.map { listOf(it.subject, it.day, it.start, it.end, it.room, it.batch, it.type, it.sourceLabel, it.mappingConfirmed) })
        case.expect("changes", draft.changes.map { listOf(it.field, it.value) })
    }

    @Test
    fun `texts of a chat`() = compare("texts") { case ->
        val (first, second) = case.text("first") to case.text("second")
        case.expect("intents", listOf(isActionRequest(first), isTimetablePhoto(first), wantsEarlierTimetable(first, second)))
        case.expect("repeats", isRepetitive(case.text("loop")))
        case.expect("read", readActionMessage(case.text("message")))
        case.expect("title", chatTitle(listOf(ChatMessage("1", true, "$first $second"))))
        case.expect("blocks", parseAnswer(case.text("answer")).map { block ->
            when (block) {
                is AnswerBlock.Paragraph -> listOf("paragraph", null, block.text, null, null)
                is AnswerBlock.Heading -> listOf("heading", null, block.text, null, null)
                is AnswerBlock.Quote -> listOf("quote", null, block.text, null, null)
                is AnswerBlock.Code -> listOf("code", null, block.text, null, null)
                is AnswerBlock.Item -> listOf("list", block.marker, block.text, null, null)
                is AnswerBlock.Table -> listOf("table", null, null, block.headers, block.rows)
            }
        })
        case.expect("inline", inlineParts(case.text("line")).map { listOf(it.text, it.look) })
        fun image(field: String?) = field?.let { AiImage(it, "image/png") }
        val history = case.getValue("history").jsonArray.map { it.jsonObject }.map { Turn(it.read("isUser"), it.text("content"), image(it.textOrNull("image")), !it.read<Boolean>("failed")) }
        case.expect("turns", buildConversation(history, first, image(case.textOrNull("photo"))).map { listOf(it.isUser, it.content, it.image?.data) })
    }

    @Test
    fun `instructions for the AI`() {
        val expected = answers.getValue("prompts").jsonArray.single().jsonObject
        assertEquals(expected.text("timetable"), TIMETABLE_PROMPT)
        assertEquals(expected.text("question"), questionPrompt("Q", "{}", hasImage = false))
        assertEquals(expected.text("photo"), questionPrompt("Q", "{}", hasImage = true))
        assertEquals(expected.text("change"), changeRequestPrompt("Q", "{}", "DO"))
        assertEquals(expected.text("extraction"), extractionPrompt("Q", "DO"))
        assertEquals(expected.text("edits"), changePrompt(LocalDate(2026, 12, 24), 5, "{}", null))
        assertEquals(expected.text("marksheet").replace("\"SCHEMA\"", marksheetSchema.toString()), marksheetPrompt("[]", "[]"))
        assertEquals(expected.getValue("schema"), actionSchema)
        assertEquals(expected.getValue("marksheetSchema"), marksheetSchema)
    }
}
