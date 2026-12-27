package com.priyanshusharan.campusiq.data

import com.priyanshusharan.campusiq.model.AiProvider
import com.priyanshusharan.campusiq.model.AiProviderChoice
import com.priyanshusharan.campusiq.model.DEFAULT_AI_PROVIDERS
import com.priyanshusharan.campusiq.model.DEFAULT_GRADE_SCHEME
import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.Profile
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Settings
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.newId
import com.priyanshusharan.campusiq.model.shortNameOf
import com.priyanshusharan.campusiq.text.leadingNumber
import com.priyanshusharan.campusiq.text.leadingWholeNumber
import com.priyanshusharan.campusiq.theme.colorFor
import kotlin.time.Clock
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put

/** The stores, under the names students already have data saved. Renaming one would lose what it holds. */
enum class StoreName(val key: String, val version: Int = 0) {
    SUBJECTS("subject-storage"),

    /** The app's first name was Campora. */
    TIMETABLE("campora-timetable-storage", version = 1),
    ATTENDANCE("attendance-storage"),
    ACADEMIC("academic-storage"),
    PROFILE("profile-storage"),
    SETTINGS("settings-storage", version = 4),
    ASSIGNMENTS("assignment-storage"),
    EXAMS("exam-storage"),
    CHATS("campusiq-chats"),
}

/** What reading the stores gave. A store with a problem keeps its text, so that nothing the student saved is thrown away. */
data class ReadResult(val data: AppData, val problems: Map<StoreName, String>)

internal val savedJson = Json {
    ignoreUnknownKeys = true
    // Earlier versions saved some numbers as text and the other way round.
    isLenient = true
    // Unknown words and nulls become the default, such as the old subject type "elective".
    coerceInputValues = true
    explicitNulls = false
    encodeDefaults = true
}

private class StoreReader(val name: StoreName, text: String?) {
    var hasProblem = false
        private set

    private val state: JsonObject = when (text) {
        null -> JsonObject(emptyMap())
        else -> runCatching { (savedJson.parseToJsonElement(text) as JsonObject)["state"] as JsonObject }.getOrElse {
            hasProblem = true
            JsonObject(emptyMap())
        }
    }

    fun whole() = state

    fun element(field: String): JsonElement? = state[field]?.takeUnless { it is JsonNull }

    /** Reads item by item, so one that is damaged does not take the others with it. */
    inline fun <reified T> list(field: String): List<T> {
        val items = element(field) ?: return emptyList()
        if (items !is JsonArray) return emptyList<T>().also { reportProblem() }
        return items.mapNotNull { decode<T>(it) }
    }

    inline fun <reified T> value(field: String): T? = element(field)?.let { decode<T>(it) }

    inline fun <reified T> decode(element: JsonElement): T? =
        runCatching { savedJson.decodeFromJsonElement<T>(element) }.getOrElse { reportProblem(); null }

    fun reportProblem() {
        hasProblem = true
    }
}

/** Reads the stores of any version of the app. `read` gives the text saved under a key. */
fun readStores(read: (String) -> String?): ReadResult {
    val texts = StoreName.entries.associateWith { read(it.key) }
    val readers = texts.mapValues { (name, text) -> StoreReader(name, text) }
    fun store(name: StoreName) = readers.getValue(name)

    val academic = store(StoreName.ACADEMIC)
    val timetable = store(StoreName.TIMETABLE)
    val data = AppData(
        profile = store(StoreName.PROFILE).value<Profile>("profile"),
        subjects = store(StoreName.SUBJECTS).list("subjects"),
        timetable = timetable.list("entries"),
        events = readHolidays(timetable.element("events")),
        attendance = store(StoreName.ATTENDANCE).list("records"),
        semesters = academic.list("semesters"),
        gradeEntries = academic.list("gradeEntries"),
        gradeScheme = academic.value<GradeScheme>("gradeScheme")?.takeIf { it.boundaries.isNotEmpty() } ?: DEFAULT_GRADE_SCHEME,
        settings = readSettings(store(StoreName.SETTINGS).whole()),
        assignments = store(StoreName.ASSIGNMENTS).list("assignments"),
        exams = store(StoreName.EXAMS).list("exams"),
        chats = store(StoreName.CHATS).list("chats"),
    )
    val problems = readers.filterValues { it.hasProblem }.keys.associateWith { texts.getValue(it).orEmpty() }
    return ReadResult(data.upgraded(), problems)
}

/** Earlier versions also marked exam days. Their classes did not count either, which is what a holiday does. */
internal fun readHolidays(events: JsonElement?): Map<String, DayEvent> =
    (events as? JsonObject)?.keys.orEmpty().associateWith { DayEvent.HOLIDAY }

/** Keeps the preferences this version knows, one by one. Old provider keys and unreadable values are left out. */
internal fun readSettings(saved: JsonObject): Settings {
    val readable = saved.filter { (key, value) ->
        key != "aiProviders" && value !is JsonNull && runCatching { savedJson.decodeFromJsonElement<Settings>(JsonObject(mapOf(key to value))) }.isSuccess
    }
    val settings = savedJson.decodeFromJsonElement<Settings>(JsonObject(readable))
    val help = saved.flag("basicOfflineHelp") ?: saved.flag("useOfflineAIFallback") ?: true
    return settings.copy(aiProviders = readProviders(saved), basicOfflineHelp = help)
}

private fun JsonObject.flag(key: String): Boolean? = (this[key] as? JsonPrimitive)?.takeUnless { it.isString }?.booleanOrNull

/** The saved order with every provider exactly once. Versions before the order had two switches instead. */
internal fun readProviders(saved: JsonObject): List<AiProviderChoice> {
    val list = saved["aiProviders"] as? JsonArray ?: return DEFAULT_AI_PROVIDERS.map {
        val switch = when (it.id) {
            AiProvider.GOOGLE -> saved.flag("cloudAiEnabled")
            AiProvider.COMPUTER -> saved.flag("useOfflineAIFallback")
            else -> null
        }
        it.copy(enabled = switch != false)
    }
    val choices = list.mapNotNull { runCatching { savedJson.decodeFromJsonElement<AiProviderChoice>(it) }.getOrNull() }.distinctBy { it.id }
    return choices + DEFAULT_AI_PROVIDERS.filter { default -> choices.none { it.id == default.id } }
}

/** Swaps a provider with its neighbour. `by` is -1 or 1. */
fun moveProvider(choices: List<AiProviderChoice>, id: AiProvider, by: Int): List<AiProviderChoice> {
    val from = choices.indexOfFirst { it.id == id }
    val to = from + by
    if (from < 0 || to !in choices.indices) return choices
    return choices.toMutableList().apply { this[from] = choices[to]; this[to] = choices[from] }
}

/** Subjects without a semester were made when the app only knew the fourth. */
private const val OLDEST_SEMESTER = "4"

private fun Subject.upgraded(semesters: List<Semester>): Subject {
    val plain = semesterId.removePrefix("sem-").ifBlank { OLDEST_SEMESTER }
    val number = if (leadingWholeNumber(plain) != null) plain else semesters.find { it.id == plain }?.number?.toString() ?: "1"
    // These marks are in `labInternalMarks` already and would count twice.
    val isDouble = (labMarks ?: 0.0) > 0 && !labInternalMarks.isNullOrEmpty()
    return copy(semesterId = number, labMarks = if (isDouble) 0.0 else labMarks)
}

/** Brings the subjects of earlier versions up to date. */
internal fun AppData.upgraded(): AppData {
    val data = copy(subjects = subjects.map { it.upgraded(semesters) })
    if (data.activeSubjects.isNotEmpty()) return data
    // A scorecard can hold this semester's courses before they are subjects.
    val rows = semesters.find { it.number == currentSemester }?.sgpaSubjects.orEmpty().filter { it.name.isNotBlank() }
    return data.copy(
        subjects = data.subjects + rows.map { row ->
            newSubject(row.name, semester = currentSemester, code = row.code, credits = leadingNumber(row.credits))
        },
    )
}

private const val DEFAULT_CREDITS = 3.0

fun newSubject(name: String, semester: Int, code: String = "", credits: Double? = null) = Subject(
    id = newId(),
    name = name,
    code = code,
    shortName = shortNameOf(name),
    description = "",
    color = colorFor(name),
    // 0 is a real value: a non-credit course.
    credits = credits ?: DEFAULT_CREDITS,
    semesterId = semester.toString(),
    createdAt = Clock.System.now().toString(),
)

/** The text to save under each store's key. The TypeScript app can read it too. */
fun AppData.toStores(): Map<StoreName, String> = StoreName.entries.associateWith { name ->
    val state = when (name) {
        StoreName.SUBJECTS -> buildJsonObject { put("subjects", savedJson.encodeToJsonElement(subjects)) }
        StoreName.TIMETABLE -> buildJsonObject {
            put("entries", savedJson.encodeToJsonElement(timetable))
            put("events", savedJson.encodeToJsonElement(events))
        }
        StoreName.ATTENDANCE -> buildJsonObject { put("records", savedJson.encodeToJsonElement(attendance)) }
        StoreName.ACADEMIC -> buildJsonObject {
            put("semesters", savedJson.encodeToJsonElement(semesters))
            put("gradeEntries", savedJson.encodeToJsonElement(gradeEntries))
            put("gradeScheme", savedJson.encodeToJsonElement(gradeScheme))
        }
        StoreName.PROFILE -> buildJsonObject { put("profile", profile?.let { savedJson.encodeToJsonElement(it) } ?: JsonNull) }
        StoreName.SETTINGS -> savedJson.encodeToJsonElement(settings)
        StoreName.ASSIGNMENTS -> buildJsonObject { put("assignments", JsonArray(assignments)) }
        StoreName.EXAMS -> buildJsonObject { put("exams", JsonArray(exams)) }
        StoreName.CHATS -> buildJsonObject { put("chats", JsonArray(chats)) }
    }
    buildJsonObject {
        put("state", state)
        put("version", name.version)
    }.toString()
}
