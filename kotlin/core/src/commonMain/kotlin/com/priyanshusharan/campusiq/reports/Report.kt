package com.priyanshusharan.campusiq.reports

import com.priyanshusharan.campusiq.attendance.OverallAttendance
import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.attendance.sortByUrgency
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.subjectAttendance
import com.priyanshusharan.campusiq.grading.SemesterSummary
import com.priyanshusharan.campusiq.grading.SgpaProjection
import com.priyanshusharan.campusiq.grading.SubjectNeeds
import com.priyanshusharan.campusiq.grading.describeProjection
import com.priyanshusharan.campusiq.grading.finalSgpa
import com.priyanshusharan.campusiq.grading.formatMarks
import com.priyanshusharan.campusiq.grading.formatProjectedSgpa
import com.priyanshusharan.campusiq.grading.listSemesters
import com.priyanshusharan.campusiq.grading.projectSgpa
import com.priyanshusharan.campusiq.grading.resultGrade
import com.priyanshusharan.campusiq.grading.scorecardRows
import com.priyanshusharan.campusiq.grading.sortByExpected
import com.priyanshusharan.campusiq.grading.subjectNeeds
import com.priyanshusharan.campusiq.attendance.summarizeOverall
import com.priyanshusharan.campusiq.model.GradeScheme
import com.priyanshusharan.campusiq.model.ScorecardRow
import com.priyanshusharan.campusiq.model.Semester
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.text.fixedDecimals
import com.priyanshusharan.campusiq.text.wholeTextNumber
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.theme.lightColors
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

/** Printable reports: one document style for every PDF the app makes. */

/** `isNumber` lines the column up on the right. */
data class ReportColumn(val label: String, val isNumber: Boolean = false)

data class ReportSection(
    val title: String,
    val columns: List<ReportColumn>,
    val rows: List<List<String>>,
    /** Shown instead of the table when there are no rows. */
    val empty: String,
)

data class Report(
    val title: String,
    val subtitle: String,
    /** Value and label. The first figure is the headline number. */
    val figures: List<Pair<String, String>>,
    /** What the figures assume. */
    val note: String? = null,
    val sections: List<ReportSection>,
)

private const val NONE = "–"

/** Where this semester is heading and what each subject still needs. */
class SemesterOutlook(
    val number: Int,
    val semester: Semester?,
    val subjects: List<Subject>,
    val projection: SgpaProjection,
    /** Highest expected marks first. */
    val needs: List<SubjectNeeds>,
    /** Every course has its result. */
    val isFinished: Boolean,
)

fun AppData.semesterOutlook(): SemesterOutlook {
    val subjects = activeSubjects
    val semester = semesters.find { it.number == currentSemester }
    val final = finalSgpa(semester, subjects)
    return SemesterOutlook(
        number = currentSemester,
        semester = semester,
        subjects = subjects,
        projection = projectSgpa(subjects, gradeScheme, settings, final),
        needs = sortByExpected(subjects.map { subjectNeeds(it, gradeScheme, settings) }),
        isFinished = final != null,
    )
}

/** Everything the charts show. */
class Analytics(
    val cgpa: Double,
    /** All classes together, the same number as on Home and Attendance. */
    val overall: OverallAttendance,
    /** The subject that needs attention most comes first. */
    val attendance: List<SubjectAttendance>,
    val semesters: List<SemesterSummary>,
    val outlook: SemesterOutlook,
)

fun AppData.analytics(now: LocalDateTime): Analytics {
    val attendance = subjectAttendance(now)
    return Analytics(cgpa, summarizeOverall(attendance, settings.attendanceTarget), sortByUrgency(attendance), listSemesters(semesters, gradeEntries, currentSemester), semesterOutlook())
}

private val COURSE_COLUMNS = listOf(ReportColumn("Code"), ReportColumn("Subject"), ReportColumn("Credits", true))

private fun resultsSection(results: List<ScorecardRow>, scheme: GradeScheme, passingMarks: Double) = ReportSection(
    title = "Results",
    empty = "Only the total was saved for this semester.",
    columns = COURSE_COLUMNS + listOf("Marks", "Grade", "Points").map { ReportColumn(it, true) },
    rows = results.map { row ->
        val grade = resultGrade(row, scheme, passingMarks)
        listOf(row.code.ifEmpty { NONE }, row.name, row.credits, row.totalMarks.ifEmpty { NONE }, grade?.letter ?: NONE, grade?.points?.let(::plainNumber) ?: NONE)
    },
)

private fun subjectsSection(needs: List<SubjectNeeds>) = ReportSection(
    title = "Subjects",
    empty = "No subjects in this semester yet.",
    columns = COURSE_COLUMNS + listOf("Marks So Far", "Expected Grade", "Points").map { ReportColumn(it, true) },
    rows = needs.map { need ->
        val grade = need.expected?.grade
        listOf(
            need.subject.code.ifEmpty { NONE },
            need.subject.name,
            plainNumber(need.subject.credits),
            "${formatMarks(need.secured)} of 100",
            grade?.gradeLetter ?: NONE,
            grade?.gradePoints?.let(::plainNumber) ?: NONE,
        )
    },
)

/** This semester on paper: every subject with its marks and grade, and what an estimate assumes. */
fun AppData.performanceReport(): Report {
    val outlook = semesterOutlook()
    val projection = outlook.projection
    val results = if (outlook.isFinished) scorecardRows(outlook.semester, gradeEntries, outlook.subjects) else null
    val credits = results?.sumOf { wholeTextNumber(it.credits) ?: 0.0 } ?: outlook.needs.sumOf { it.subject.credits }
    val label = if (results != null) "SGPA" else "Expected SGPA"
    return Report(
        title = "Performance Report",
        subtitle = "Semester ${outlook.number}. Grade scale: ${gradeScheme.name}.",
        figures = listOf(formatProjectedSgpa(projection.value, projection.basis) to label, plainNumber(credits) to "Credits"),
        note = if (results != null) null else "$label: ${describeProjection(projection)}.",
        sections = listOf(if (results != null) resultsSection(results, gradeScheme, settings.passingMarks) else subjectsSection(outlook.needs)),
    )
}

private fun percent(value: Double) = "${fixedDecimals(value, 1)}%"

/** CGPA, attendance and SGPA history on paper. */
fun analyticsReport(analytics: Analytics): Report = with(analytics) {
    Report(
        title = "Analytics Report",
        subtitle = "Attendance this semester and results so far.",
        figures = listOf(
            (if (cgpa > 0) fixedDecimals(cgpa, 2) else NONE) to "CGPA",
            (if (overall.totalClasses > 0) percent(overall.percentage) else NONE) to "Attendance",
        ),
        note = if (overall.assumed > 0) "Attendance counts ${overall.assumed} unmarked ${if (overall.assumed == 1) "class" else "classes"} as attended." else null,
        sections = listOf(
            ReportSection(
                title = "Attendance by Subject",
                empty = "No subjects in this semester yet.",
                columns = listOf(ReportColumn("Subject")) + listOf("Target", "Attended", "Missed", "Attendance").map { ReportColumn(it, true) },
                rows = attendance.map {
                    listOf(it.subjectName, "${plainNumber(it.target)}%", "${it.present} of ${it.totalClasses}", "${it.absent}", if (it.totalClasses > 0) percent(it.percentage) else NONE)
                },
            ),
            ReportSection(
                title = "SGPA by Semester",
                empty = "No semester results yet.",
                columns = listOf(ReportColumn("Semester"), ReportColumn("Credits", true), ReportColumn("SGPA", true)),
                rows = semesters.mapNotNull { item -> item.result?.let { listOf("Semester ${item.number}", plainNumber(it.credits), fixedDecimals(it.points, 2)) } },
            ),
        ),
    )
}

/** One PDF for everything: this semester's marks and grades first, then attendance and earlier results. */
fun AppData.fullReport(now: LocalDateTime): Report {
    val performance = performanceReport()
    val analytics = analyticsReport(analytics(now))
    return analytics.copy(
        subtitle = performance.subtitle,
        figures = performance.figures + analytics.figures,
        note = listOfNotNull(performance.note, analytics.note).joinToString(" ").ifEmpty { null },
        sections = performance.sections + analytics.sections,
    )
}

private fun escapeHtml(text: String) =
    text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;")

private val STYLES = with(lightColors) {
    """
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; margin: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    body { font: 400 14px/1.45 Figtree, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${textPrimary.toHex().uppercase()}; background: ${surface.toHex().uppercase()}; }
    .brand { font-size: 13px; font-weight: 700; color: ${primary.toHex().uppercase()}; }
    h1 { margin-top: 18px; font-size: 28px; line-height: 1.2; font-weight: 800; letter-spacing: -0.5px; }
    .muted { color: ${textSecondary.toHex().uppercase()}; }
    .figures { display: flex; gap: 32px; align-items: flex-end; margin-top: 24px; padding: 18px 20px; border-radius: 16px; background: ${bg.toHex().uppercase()}; }
    .value { font-size: 24px; line-height: 1.15; font-weight: 800; letter-spacing: -0.3px; }
    .figures div:first-child .value { font-size: 46px; line-height: 1; letter-spacing: -1.5px; }
    .note { margin-top: 10px; font-size: 13px; }
    h2 { margin: 28px 0 6px; font-size: 18px; line-height: 1.3; font-weight: 700; break-after: avoid; }
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th { font-size: 12px; font-weight: 600; text-align: left; color: ${textSecondary.toHex().uppercase()}; }
    th, td { padding: 9px 12px 9px 0; border-bottom: 1px solid ${divider.toHex().uppercase()}; vertical-align: top; }
    th:last-child, td:last-child { padding-right: 0; }
    tr { break-inside: avoid; }
    .right { text-align: right; white-space: nowrap; }
    footer { margin-top: 32px; font-size: 12px; }
    """
}

private fun alignClass(column: ReportColumn) = if (column.isNumber) " class=\"right\"" else ""

private fun renderSection(section: ReportSection): String {
    val heading = "<h2>${escapeHtml(section.title)}</h2>"
    if (section.rows.isEmpty()) return "$heading<p class=\"muted\">${escapeHtml(section.empty)}</p>"
    val head = section.columns.joinToString("") { "<th${alignClass(it)}>${escapeHtml(it.label)}</th>" }
    val body = section.rows.joinToString("") { row -> "<tr>" + row.mapIndexed { index, cell -> "<td${alignClass(section.columns[index])}>${escapeHtml(cell)}</td>" }.joinToString("") + "</tr>" }
    return "$heading<table><thead><tr>$head</tr></thead><tbody>$body</tbody></table>"
}

/** The report as a web page ready to print. All text is escaped here, so callers pass it as it is. */
fun renderReport(report: Report, createdOn: LocalDate): String {
    val figures = report.figures.joinToString("") { (value, label) -> "<div><p class=\"value\">${escapeHtml(value)}</p><p class=\"muted\">${escapeHtml(label)}</p></div>" }
    return """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CampusIQ ${escapeHtml(report.title)}</title>
<style>$STYLES</style>
</head>
<body>
<p class="brand">CampusIQ</p>
<h1>${escapeHtml(report.title)}</h1>
<p class="muted">${escapeHtml(report.subtitle)}</p>
<div class="figures">$figures</div>
${report.note?.let { "<p class=\"muted note\">${escapeHtml(it)}</p>" }.orEmpty()}
${report.sections.joinToString("\n", transform = ::renderSection)}
<footer class="muted">Made with CampusIQ on ${createdOn.day} ${createdOn.monthName} ${createdOn.year} from the marks and records you entered. Not an official document.</footer>
</body>
</html>"""
}
