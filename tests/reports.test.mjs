import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const printed = [];
const shared = [];
let canShare = true;
const load = createLoader({
  '@/platform/print': { printToNamedFile: async ({ html, name }) => { printed.push(html); return `file://${name.replace(/\d{4}-\d{2}-\d{2}$/, 'today')}.pdf`; } },
  '@/platform/sharing': { isAvailableAsync: async () => canShare, shareAsync: async (uri, options) => { shared.push({ uri, ...options }); } },
});
const { renderReport, shareReport } = load('src/lib/pdfGenerator.ts');
const { buildPerformanceReport } = load('src/features/academics/performanceReport.ts');
const { buildAnalyticsReport, combineReports } = load('src/features/analytics/analyticsReport.ts');
const { getSubjectNeeds } = load('src/features/academics/subjectNeeds.ts');
const { projectSgpa } = load('src/lib/sgpaProjection.ts');
const scheme = load('src/types/grading.ts').DEFAULT_GRADE_SCHEME;

const settings = {
  cieCount: 3, cieBestOf: 2, cieMaxMarks: 20, aatEnabled: true, aatMaxMarks: 10, maxInternalMarks: 50, maxExternalMarks: 50,
  labCieCount: 3, labCieBestOf: 2, labCieMaxMarks: 10, labAatEnabled: true, labAatMaxMarks: 5, labComponentMarks: 25, labMaxInternalMarks: 50, labMaxExternalMarks: 50,
};
const single = (id, weight, earnedMarks) => ({ id, name: id, type: 'standalone', maxMarks: weight, weight, earnedMarks });
const subjects = [
  { id: 'a', name: 'Signals & <Systems>', code: 'EC"1"', type: 'theory', credits: 4, components: [single('cie', 50, 39.9), single('see', 50)] },
  { id: 'b', name: 'New subject', code: '', type: 'theory', credits: 2 },
];
const performance = (results = null) => ({
  semesterNumber: 4, scheme, passingMarks: 40, results,
  projection: projectSgpa({ subjects, scheme, settings, finalSgpa: results ? 8.5 : undefined }),
  needs: subjects.map((subject) => getSubjectNeeds(subject, scheme, settings)),
});

test('all text from the student is escaped', () => {
  const html = renderReport(buildPerformanceReport(performance()), new Date(2026, 11, 22));
  assert.match(html, /Signals &amp; &lt;Systems&gt;/);
  assert.match(html, /EC&quot;1&quot;/);
  assert.doesNotMatch(html, /<Systems>/);
  assert.match(html, /22 December 2026/);
});

test('the performance report shows marks so far and never rounds a grade up', () => {
  const { figures, note, sections } = buildPerformanceReport(performance());
  // 79.8% is still a B.
  assert.deepEqual(sections[0].rows, [['EC"1"', 'Signals & <Systems>', '4', '39.9 of 100', 'B', '8'], ['–', 'New subject', '2', '0 of 100', '–', '–']]);
  assert.deepEqual(figures, [{ value: '8.0', label: 'Expected SGPA' }, { value: '6', label: 'Credits' }]);
  assert.equal(note, 'Expected SGPA: at your current scores in 1 of 2 subjects, 9.3 at best.');
});

test('a finished semester reports its results instead of estimates', () => {
  const row = (id, totalMarks, gradePoint) => ({ id, name: id, code: '', credits: '3', totalMarks, gradePoint });
  const { figures, note, sections } = buildPerformanceReport(performance([row('Maths', '86', '9'), row('Lab', '', '10')]));
  assert.deepEqual(sections[0].rows, [['–', 'Maths', '3', '86', 'A', '9'], ['–', 'Lab', '3', '–', 'S', '10']]);
  assert.deepEqual(figures[0], { value: '8.50', label: 'SGPA' });
  assert.equal(note, undefined);
});

test('the analytics report pools attendance and leaves missing data out', () => {
  const attendance = [
    { subjectName: 'Maths', target: 75, present: 20, absent: 5, totalClasses: 25, percentage: 80 },
    { subjectName: 'Lab', target: 85, present: 0, absent: 0, totalClasses: 0, percentage: 100 },
  ];
  const semesters = [{ number: 1, isCurrent: false, result: null }, { number: 2, isCurrent: false, result: { sgpa: 8.6, credits: 20 } }];
  const { figures, note, sections } = buildAnalyticsReport({ cgpa: 8.6, overall: { total: 25, percentage: 80, assumed: 2 }, attendance, semesters });
  assert.deepEqual(figures.map(({ value }) => value), ['8.60', '80.0%']);
  assert.match(note, /2 unmarked classes as attended/);
  assert.deepEqual(sections[0].rows, [['Maths', '75%', '20 of 25', '5', '80.0%'], ['Lab', '85%', '0 of 0', '0', '–']]);
  assert.deepEqual(sections[1].rows, [['Semester 2', '20', '8.60']]);
  const empty = renderReport(buildAnalyticsReport({ cgpa: 0, overall: { total: 0, percentage: 100, assumed: 0 }, attendance: [], semesters: [] }), new Date());
  assert.match(empty, /No semester results yet/);
  assert.doesNotMatch(empty, /100\.0%/);
});

test('sharing prints one PDF, and fails loudly where files cannot be shared', async () => {
  const report = buildPerformanceReport(performance());
  await shareReport(report);
  assert.equal(printed.length, 1);
  assert.deepEqual(shared, [{ uri: 'file://CampusIQ_Report_today.pdf', UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'CampusIQ Performance report' }]);
  canShare = false;
  await assert.rejects(shareReport(report), /cannot share/);
});

test('one PDF holds the marks of each subject, attendance and earlier results', () => {
  const analytics = buildAnalyticsReport({ cgpa: 8.6, overall: { total: 25, percentage: 80, assumed: 0 }, attendance: [], semesters: [] });
  const { figures, sections } = combineReports(buildPerformanceReport(performance()), analytics);
  assert.deepEqual(sections.map(({ title }) => title), ['Subjects', 'Attendance by subject', 'SGPA by semester']);
  assert.deepEqual(figures.map(({ label }) => label), ['Expected SGPA', 'Credits', 'CGPA', 'Attendance']);
});
