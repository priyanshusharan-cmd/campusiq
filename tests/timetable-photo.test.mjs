import assert from 'node:assert/strict';
import test from 'node:test';
import { BMSCE_GRID } from './fixtures/bmsce-timetable.mjs';
import { answers } from './support/aiStreams.mjs';
import { createLoader } from './support/loadTs.mjs';

const REQUEST = 'Add the subjects and weekly classes from this timetable.';

/** The whole way of a photo through the app, with a stand-in for the AI's answer. */
function setUp(grid) {
  const requests = [];
  const load = createLoader({
    './storage': { zustandStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } },
    '@/platform/aiDefaults': { aiDefaults: { macOllamaUrl: '' } },
    '@/platform/aiKeys': { getApiKey: async (id) => (id === 'claude' ? 'sk-ant-test' : '') },
    '@/theme': { colorFromString: () => '#2050E0' },
    'expo/fetch': { fetch: async (url, options) => { requests.push(JSON.parse(options.body)); return answers.claude(JSON.stringify(grid)); } },
  });
  const stores = load('src/stores/index.ts');
  stores.useProfileStore.setState({ profile: { name: 'Test', currentSemester: 5, semesterStartDate: '2026-09-28', semesterEndDate: '2026-12-31' } });
  const { actionSnapshot, applyAcademicActions } = load('src/features/ai/services/applyAcademicActions.ts');
  const problems = load('src/features/ai/review/reviewProblems.ts');
  return {
    stores,
    requests,
    prepare: async (query = REQUEST) => (await load('src/features/ai/services/academicActions.ts').prepareAcademicActions(query, { mimeType: 'image/png', data: 'iVBORw0KGgo=' }, [], undefined, () => {})).draft,
    prepareWith: async (query, image, history) => (await load('src/features/ai/services/academicActions.ts').prepareAcademicActions(query, image, history, undefined, () => {})).draft,
    findProblems: (draft, options = {}) => problems.findProblems(draft, actionSnapshot(), { semester: draft.semester, replaceWeekly: false, replaceDated: false, ...options }).map(({ short }) => short),
    getOpenBatches: problems.getOpenBatches,
    save: (draft, replaceWeekly = false) => applyAcademicActions(draft, draft.semester, replaceWeekly),
    keepBatch: load('src/features/ai/timetable/importTimetable.ts').keepBatch,
  };
}

test('a photo of a real timetable is saved without a single correction', async () => {
  const { stores, requests, prepare, findProblems, save } = setUp(BMSCE_GRID);
  const draft = await prepare();
  assert.equal(requests.length, 1, 'one photo costs one request');
  assert.deepEqual([draft.classes.length, draft.subjects.length, draft.semester], [18, 11, 5]);
  assert.deepEqual(findProblems(draft), []);
  save(draft);

  const subjects = stores.useSubjectStore.getState().subjects;
  const { entries } = stores.useTimetableStore.getState();
  const nameOf = (id) => subjects.find((subject) => subject.id === id).name;
  assert.equal(entries.length, 18);
  // The classes that failed when the AI still had to work out their times.
  const find = (day, name) => entries.filter((entry) => entry.dayOfWeek === day && nameOf(entry.subjectId) === name).map(({ startTime, endTime }) => `${startTime}-${endTime}`);
  assert.deepEqual(find(2, 'Object Oriented Modelling'), ['11:15-13:05']);
  assert.deepEqual(find(4, 'Data Exploration and Visualization'), ['12:10-13:05']);
  assert.equal(new Set(subjects.map(({ color }) => color)).size, subjects.length, 'every subject has its own colour');
});

test('the printed day corrects the college hours in Settings, which the student can see and refuse', async () => {
  const { stores, prepare, findProblems, save } = setUp(BMSCE_GRID);
  stores.useSettingsStore.setState({ collegeStartTime: '09:00', collegeEndTime: '17:00' });
  const draft = await prepare();
  assert.deepEqual(draft.changes.map(({ field, value }) => [field, value]), [['collegeStartTime', '08:00'], ['collegeEndTime', '17:40']]);
  assert.deepEqual(findProblems(draft), []);
  assert.deepEqual(findProblems({ ...draft, changes: [] }), ['check AM or PM']);
  assert.deepEqual(save(draft).split('\n'), ['College day starts: 9:00 AM → 8:00 AM', 'College day ends: 5:00 PM → 5:40 PM', '11 new subjects in semester 5', '18 new classes in semester 5']);
  assert.equal(stores.useSettingsStore.getState().collegeStartTime, '08:00');
});

test('reading the same photo again adds nothing twice', async () => {
  const { stores, prepare, findProblems, save } = setUp(BMSCE_GRID);
  save(await prepare());
  const again = await prepare();
  assert.deepEqual(findProblems(again), []);
  save(again);
  assert.equal(stores.useTimetableStore.getState().entries.length, 18);
  assert.equal(stores.useSubjectStore.getState().subjects.length, 11);
});

test('an old timetable with other times can be replaced in one go', async () => {
  const { stores, prepare, findProblems, save } = setUp(BMSCE_GRID);
  const draft = await prepare();
  save({ ...draft, classes: draft.classes.map((entry) => ({ ...entry, start: entry.start.replace(/\d$/, '7') })) });
  assert.ok(findProblems(draft).length > 1);
  assert.deepEqual(findProblems(draft, { replaceWeekly: true }), []);
  save(draft, true);
  assert.equal(stores.useTimetableStore.getState().entries.length, 18);
});

const PARALLEL = { ...BMSCE_GRID, rows: [{ label: 'MON', cells: ['CN LAB (B1) / AI LAB (B2)', '>', '', '', 'OOM', '', '', '', '', '', ''] }] };

test('labs of different batches are one question, and only the chosen one is kept', async () => {
  const { prepare, findProblems, getOpenBatches, keepBatch } = setUp(PARALLEL);
  const draft = await prepare();
  assert.deepEqual(getOpenBatches(draft), ['B1', 'B2']);
  assert.deepEqual(findProblems(draft), []);
  const mine = { ...draft, classes: keepBatch(draft.classes, 'B2') };
  assert.deepEqual(mine.classes.map(({ subject }) => subject), ['Artificial Intelligence', 'Object Oriented Modelling']);
  assert.deepEqual([getOpenBatches(mine), findProblems(mine)], [[], []]);
});

test('a batch in the request is not asked again', async () => {
  const { prepare, getOpenBatches } = setUp(PARALLEL);
  const draft = await prepare("Add my timetable, I'm in batch B1");
  assert.deepEqual(getOpenBatches(draft), []);
  assert.deepEqual(draft.classes.map(({ subject }) => subject), ['Computer Networks', 'Object Oriented Modelling']);
});

test('"read it again" goes back to the photo and starts over', async () => {
  const { requests, prepareWith } = setUp(BMSCE_GRID);
  const image = { mimeType: 'image/png', data: 'iVBORw0KGgo=' };
  const draft = await prepareWith('Some classes are missing, read it again', undefined, [{ role: 'user', content: REQUEST, image }, { role: 'assistant', content: 'I found 3 weekly classes.' }]);
  assert.equal(draft.classes.length, 18);
  assert.ok(JSON.stringify(requests[0]).includes(image.data), 'the photo is sent again');
});

test('asking for the subjects only leaves the classes out', async () => {
  const draft = await setUp(BMSCE_GRID).prepare('Add only the subjects and faculty from this photo');
  assert.deepEqual([draft.subjects.length, draft.classes.length], [11, 0]);
});

test('a photo without times or without days says what to do', async () => {
  await assert.rejects(setUp({ ...BMSCE_GRID, header: BMSCE_GRID.header.map(() => 'Period') }).prepare(), /class times can't be read/);
  await assert.rejects(setUp({ semester: null, header: ['Subject', 'Marks'], rows: [{ label: '1', cells: ['Maths', '90'] }], courses: [] }).prepare(), /doesn't look like a weekly timetable/);
});
