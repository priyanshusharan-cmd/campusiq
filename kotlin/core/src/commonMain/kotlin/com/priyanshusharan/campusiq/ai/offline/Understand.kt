package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.schedule.plusDays
import kotlinx.datetime.LocalDate

/** What a question is about. `OPEN` needs an AI. */
enum class Topic {
    GREETING, THANKS, ABILITIES, TEACHER, ROOM, CREDITS, TARGET, HOLIDAYS, SEMESTER, TARGET_CGPA, TARGET_SGPA, GRADE_NEEDS, FREE, WHAT_IF, PERCENT_NEEDS,
    RECORD, SKIP_DAY, NEXT_CLASS, LAST_CLASS, RANKING, ATTENDANCE, GRADES, SCHEDULE, OVERVIEW, SUBJECTS, OPEN,
}

enum class Edge { FIRST, LAST }

data class Asked(
    val topic: Topic? = null,
    val courses: List<CollegeSubject> = emptyList(),
    val date: LocalDate? = null,
    val week: Week? = null,
    val days: Int? = null,
    val part: PartOfDay? = null,
    val minute: Int? = null,
    /** How many classes. */
    val count: Int? = null,
    /** A target such as 80, or an SGPA or CGPA such as 8.5. */
    val percent: Double? = null,
    val gpa: Double? = null,
    /** "A", or "pass" for whatever is enough to pass. */
    val grade: String? = null,
    /** Only labs or only lectures. */
    val type: ClassType? = null,
    /** The first or last class of a day, or when it starts and ends. */
    val edge: Edge? = null,
    /** Asks what happens after attending, not after missing. */
    val attends: Boolean = false,
    /** Asks for the best subject, not the worst. */
    val best: Boolean = false,
    /** Asks for marks, not attendance. */
    val isAboutMarks: Boolean = false,
    /** Says "it" or "that class", which stands for the subject before. */
    val pointsBack: Boolean = false,
) {
    val hasDay get() = date != null || week != null || days != null
}

const val PASS = "pass"
private val NUMBER_WORDS = listOf("one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten")
private val NUMBER_WORD = Regex("""\b(${NUMBER_WORDS.joinToString("|")})\b""")

private val SKIP = Regex("""\b(skip|miss|bunk|leave)(s|es|ed|ped|ing|ping)?\b|\b(be|am|is|stay) absent\b|\b(don'?t|do not|not|never) (go|attend|come)\b""")

/** "Should I go tomorrow?" is the same question the other way round. */
private val SHOULD_GO = Regex("""\b(should|must|do) i (really )?(have to |need to )?(go|attend|come)\b""")
private val ATTENDANCE = Regex("""\b(attendance|attended|attend|percentage|percent|shortage|safe)\b|%""")
private val GRADES = Regex("""\b(grade|grades|marks?|result|results|performance|score|scores|[sc]?gpa|cie|see|internals?|externals?|finals?|final exam|exam|exams)\b""")
private val CLASSES = Regex("""\b(class|classes|lectures?|labs?|timetable|schedule|time ?table|college)\b""")
private val NEEDS = Regex("""\b(need|needed|require|required|get|score|reach|secure|for|pass)\b""")

/** Looks at classes that are over, so "Friday" is the last one. */
private val LOOKS_BACK = Regex("""\b(did|was|were|have|had|has) (i|we|my)\b|\b(i|we) (missed|attended|skipped|bunked|was|were)\b""")

/** Asks for something new to be written or explained, which saved data can't answer. */
private val OPEN_QUESTION = Regex("""\b(write|essay|explain|solve|summari[sz]e|define|derive|translate|poem|story|joke|program|study plan|plan for|difference between|formula|notes on|teach me)\b""")

private val GREETING = Regex("""^\s*(hi|hello|hey|yo|good (morning|afternoon|evening))\b""")
private val THANKS = Regex("""^\s*(ok(ay)?,? |great,? |cool,? )?(thanks|thank (you|u)|thx|ok|okay|cool|nice|great)\b""")
private val ABILITIES = Regex("""\bwhat can you (do|answer)\b|^(can|could|will) (you|u) help\b|^help\b|\bhow do you work\b""")
private val TEACHER = Regex("""\b(teach|teaches|teacher|teachers|professors?|prof|faculty|sir|madam|maam)\b|\bwho (takes|handles)\b""")
private val TARGET = Regex("""\btargets?\b""")
private val CREDITS = Regex("""\bcredits?\b""")
private val HOLIDAYS = Regex("""\bholidays?\b""")
private val SEMESTER = Regex("""\bsemester\b.*\b(end|ends|over|start|starts|begin|begins|finish|left|long)\b|\b(end|start|last day) of (the |this |my )?semester\b|\b(when|how (many|long)).*\bsemester\b""")
private val FREE = Regex("""\b(free|gaps?|breaks?)\b""")
private val RANKING = Regex("""\b(below|under|less than|worst|lowest|weakest|low|danger|risk|risky|short|careful|focus|study)\b|\b(best|highest|strongest|safest|top)\b""")
private val GPA = Regex("""\b(cgpa|sgpa|gpa)\b""")
private val CGPA = Regex("""\bcgpa\b""")
private val GO_TO = Regex("""\battend(ing)?\b|\bgo to\b""")
private val PAST_MARKS = Regex("""\b(attended|attend|absent|present|marked)\b""")
private val ROOM = Regex("""\b(where|room|which hall)\b""")
private val LAST_CLASS = Regex("""\b(last|previous)\b.*\b(class|lecture|lab)\b""")
private val NEXT_CLASS = Regex("""\bnext (class|lecture|lab|one)\b|\bwhat'?s next\b|\bwhat is next\b|\bnext\b.*\bclass\b""")
private val WHEN_OR_NEXT = Regex("""\b(when|next)\b""")
private val SUBJECTS = Regex("""\b(subjects?|courses?)\b""")
private val PLANS = Regex("""\b(have|do|what|whats|plan|when|on)\b""")

private val SPACES = Regex("""\s+""")

private fun countWords(text: String) = text.trim().split(SPACES).size

private val PASSING = Regex("""\bpass(ing)?\b""", RegexOption.IGNORE_CASE)
private val GRADE_IN_CAPITALS = Regex("""\b(?:an?|grade|get|for|score)\s+([A-Z][A-Z+]?\+?)(?![A-Za-z0-9])""")
private val GRADE_AFTER_AN = Regex("""\b(?:an|grade)\s+([a-z]\+?)(?![a-z0-9])""", RegexOption.IGNORE_CASE)
private val GRADE_AFTER_A = Regex("""\ba\s+([b-dop]\+?)(?=\s+(?:in|grade|for)\b|\s*\?|\s*$)""", RegexOption.IGNORE_CASE)

/** "an A", "grade B+" or "for S". A letter in small print counts only after "an" or "grade", so "a class" is not a grade. */
private fun findGrade(original: String, college: College): String? {
    if (PASSING.containsMatchIn(original)) return PASS
    val named = GRADE_IN_CAPITALS.find(original)?.groupValues?.get(1)
        ?: GRADE_AFTER_AN.find(original)?.groupValues?.get(1)?.uppercase()
        ?: GRADE_AFTER_A.find(original)?.groupValues?.get(1)?.uppercase()
    return college.data.gradeScheme.boundaries.map { it.gradeLetter }.find { it.uppercase() == named }
}

private fun findTopic(text: String, asked: Asked): Topic? = with(asked) {
    val skips = SKIP in text
    val isAboutGrades = GRADES in text
    val shouldGo = SHOULD_GO in text
    val length = countWords(text)
    when {
        OPEN_QUESTION in text -> Topic.OPEN
        length <= 3 && GREETING in text -> Topic.GREETING
        length <= 6 && THANKS in text && courses.isEmpty() && !hasDay -> Topic.THANKS
        ABILITIES in text -> Topic.ABILITIES
        TEACHER in text -> Topic.TEACHER
        TARGET in text && gpa == null -> Topic.TARGET
        CREDITS in text -> Topic.CREDITS
        HOLIDAYS in text -> Topic.HOLIDAYS
        SEMESTER in text && !isAboutGrades -> Topic.SEMESTER
        gpa != null -> if (CGPA in text) Topic.TARGET_CGPA else Topic.TARGET_SGPA
        FREE in text -> Topic.FREE
        RANKING in text -> Topic.RANKING
        percent != null && !isAboutGrades -> Topic.PERCENT_NEEDS
        grade != null || (isAboutGrades && NEEDS in text && !skips && ATTENDANCE !in text && GPA !in text) -> Topic.GRADE_NEEDS
        count != null && (skips || GO_TO in text) -> Topic.WHAT_IF
        LOOKS_BACK in text && (skips || PAST_MARKS in text) -> Topic.RECORD
        ROOM in text -> Topic.ROOM
        (skips || shouldGo) && hasDay -> Topic.SKIP_DAY
        shouldGo || skips || ATTENDANCE in text -> Topic.ATTENDANCE
        LAST_CLASS in text && !hasDay -> Topic.LAST_CLASS
        NEXT_CLASS in text || (WHEN_OR_NEXT in text && courses.isNotEmpty() && !hasDay) -> Topic.NEXT_CLASS
        isAboutGrades -> Topic.GRADES
        SUBJECTS in text && !hasDay -> Topic.SUBJECTS
        CLASSES in text || week != null || (hasDay && PLANS in text) || part != null || minute != null -> Topic.SCHEDULE
        else -> null
    }
}

private val LAB_WORD = Regex("""\blabs?\b""")
private val LECTURE_WORD = Regex("""\blectures?\b""")
private val LAB_IN_NAME = Regex("""\blab\b""", RegexOption.IGNORE_CASE)
private val PERCENT = Regex("""(\d{1,3}(?:\.\d+)?)\s*(?:%|percent)""")
private val GPA_NUMBER = Regex("""(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:[cs]?gpa)|[cs]?gpa\s*(?:of|to|above|over|as|at|is|=)?\s*(\d{1,2}(?:\.\d+)?)""")
private val COUNT = Regex("""(?:^|[^\d.])(\d{1,2})(?![\d.%]|\s*(?:percent|[cs]?gpa|marks))""")
private val CODE = Regex("""[a-z]+\d+\w*""")
private val ONE_MORE = Regex("""\bthe next (class|one)\b|\b(another|a) class\b""")
private val AT_START = Regex("""\b(first|starts?|begins?)\b""")
private val AT_END = Regex("""\b(last|ends?|finish|over|until|till)\b""")
private val ATTENDS = Regex("""\b(attend|attending|go to|go)\b""")
private val BEST = Regex("""\b(best|highest|strongest|safest|top)\b""")
private val STUDY = Regex("""\bstudy\b""")
private val POINTS_BACK = Regex("""\b(it|that|this) ?(class|one|subject|course)?\b""")
private val THIS_WEEK = Regex("""\b(this|next) (week|semester)\b""")

private fun MatchResult?.firstNumber(): Double? = this?.groupValues?.drop(1)?.firstOrNull { it.isNotEmpty() }?.toDouble()

/** Reads one question on its own. */
internal fun understand(question: String, college: College): Asked {
    val text = NUMBER_WORD.replace(readableQuestion(question, college)) { (NUMBER_WORDS.indexOf(it.value) + 1).toString() }
    val found = findDate(text, college.now, LOOKS_BACK in text)
    val rest = found.rest
    val courses = findCourses(question, college.courses)
    val percent = PERCENT.find(rest).firstNumber()
    val gpa = GPA_NUMBER.find(rest).firstNumber()
    val count = COUNT.find(rest.replace(CODE, " ")).firstNumber()?.toInt() ?: if (ONE_MORE in rest) 1 else null
    val asked = Asked(
        courses = courses,
        date = found.date,
        week = found.week,
        days = found.days,
        part = found.part,
        minute = found.minute,
        // "Database Lab" is a subject of its own, so "lab" does not narrow it down.
        type = if (courses.any { LAB_IN_NAME in it.subject.name }) null else if (LAB_WORD in rest) ClassType.LAB else if (LECTURE_WORD in rest) ClassType.LECTURE else null,
        edge = if (AT_START in rest) Edge.FIRST else if (AT_END in rest) Edge.LAST else null,
        count = if (percent == null && gpa == null) count else null,
        percent = percent,
        gpa = gpa?.takeIf { it <= 10 },
        grade = findGrade(question, college),
        attends = ATTENDS in rest && SKIP !in rest,
        best = BEST in rest,
        isAboutMarks = (GRADES in text && ATTENDANCE !in text) || STUDY in text,
        pointsBack = POINTS_BACK in rest.replace(THIS_WEEK, " "),
    )
    return asked.copy(topic = findTopic(text, asked))
}

private val CONTINUES = Regex("""^\s*(and|also|then|so|ok|okay|what about|how about|what if)\b""", RegexOption.IGNORE_CASE)
private val DAY_AFTER = Regex("""\b(day after|next day)\b""")
private const val SHORT_QUESTION = 4

/** "And tomorrow?" keeps the topic of the question before, and "Can I skip it?" its subject. */
private fun continueFrom(previous: Asked, next: Asked, question: String, today: LocalDate): Asked {
    val hasNews = next.courses.isNotEmpty() || next.hasDay || next.count != null || next.percent != null || next.gpa != null || next.grade != null || next.part != null || next.minute != null
    val isShort = countWords(question) <= SHORT_QUESTION
    val continues = CONTINUES in question
    if (previous.topic != null && DAY_AFTER in question.lowercase() && next.date == null) return previous.copy(date = (previous.date ?: today).plusDays(1), week = null, days = null)
    if (next.topic == null || (continues && (next.topic == previous.topic || (next.topic == Topic.SCHEDULE && isShort)))) {
        if (!hasNews || previous.topic == null || !(continues || isShort)) return next
        val hasDay = next.hasDay
        return previous.copy(
            courses = next.courses.ifEmpty { previous.courses },
            date = if (hasDay) next.date else previous.date,
            week = if (hasDay) next.week else previous.week,
            days = if (hasDay) next.days else previous.days,
            part = next.part ?: if (hasDay) null else previous.part,
            minute = next.minute ?: if (hasDay) null else previous.minute,
            count = next.count ?: previous.count,
            percent = next.percent ?: previous.percent,
            gpa = next.gpa ?: previous.gpa,
            grade = next.grade ?: previous.grade,
        )
    }
    return if (next.pointsBack && next.courses.isEmpty()) next.copy(courses = previous.courses) else next
}

private val ASKS_ABOUT = Regex("""^\s*(how (is|are|am)|how'?s|tell me about|show( me)?|about|what about)\b""", RegexOption.IGNORE_CASE)
private val ASKS_WHAT = Regex("""^\s*(what|who|why|how)\b""", RegexOption.IGNORE_CASE)

/** "CN" or "tell me about CN", but not "what is an operating system". */
private fun asksForOverview(question: String, asked: Asked): Boolean {
    if (asked.courses.isEmpty()) return false
    return ASKS_ABOUT in question || (countWords(question) <= asked.courses.size + SHORT_QUESTION - 1 && ASKS_WHAT !in question)
}

/** Reads the last question in the light of the ones before it. */
internal fun understandChat(questions: List<String>, college: College): Asked {
    val asked = questions.drop(1).fold(understand(questions.first(), college)) { previous, question -> continueFrom(previous, understand(question, college), question, college.today) }
    // A question without a topic of its own can still name a subject or a day.
    return when {
        asked.topic != null -> asked
        asked.date != null || asked.week != null -> asked.copy(topic = Topic.SCHEDULE)
        asksForOverview(questions.last(), asked) -> asked.copy(topic = Topic.OVERVIEW)
        else -> asked
    }
}
