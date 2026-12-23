import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const timetableFile = overrides => JSON.stringify({
  type: 'campusiq_timetable',
  version: '1.0',
  semester: 4,
  subjects: [{ id: 'p', name: 'Physics', code: 'PH1', credits: 4, type: 'theory' }, { id: 'l', name: 'Physics Lab', credits: 1 }],
  entries: [{ subjectId: 'l', dayOfWeek: 2, startTime: '14:00', endTime: '16:00', type: 'lab' }],
  ...overrides,
});

/** Real stores and import code. Only the phone's own parts are replaced: the file, the dialog and the disk. */
function setUp({ text, agrees = true }) {
  const questions = [];
  const load = createLoader({
    './storage': { zustandStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } },
    '@/platform/aiDefaults': { aiDefaults: {} },
    '@/theme': { colorFromString: () => '#2050E0' },
    './afterMenuCloses': { afterMenuCloses: async () => {} },
    'expo-document-picker': { getDocumentAsync: async () => (text === null ? { canceled: true, assets: null } : { assets: [{ uri: 'file' }] }) },
    '@/platform/fileSystem': {
      EncodingType: { UTF8: 'utf8' },
      readAsStringAsync: async () => {
        if (text === undefined) throw new Error('unreadable');
        return text;
      },
    },
    '@/utils/confirm': { confirmAction: async question => { questions.push(question); return agrees; } },
  });
  const stores = load('src/stores/index.ts');
  const { importFromFile } = load('src/features/transfer/importFiles.ts');

  stores.useProfileStore.getState().setProfile({ name: 'Asha', currentSemester: 4 });
  const subject = (id, semesterId) => ({ id, name: id, code: '', shortName: id, faculty: '', room: '', color: '#2050E0', type: 'theory', credits: 3, semesterId, createdAt: new Date(0) });
  stores.useSubjectStore.getState().loadSubjects([subject('maths', '4'), subject('past', '3')]);
  const entry = (id, subjectId) => ({ id, subjectId, dayOfWeek: 0, startTime: '09:00', endTime: '10:00', room: '', type: 'lecture' });
  stores.useTimetableStore.getState().loadEntries([entry('e1', 'maths'), entry('e2', 'past')]);
  stores.useAttendanceStore.getState().loadRecords(['maths', 'past'].map(subjectId => ({ id: subjectId, subjectId, date: '2026-12-21', status: 'present', markedAt: new Date(0) })));
  const snapshot = () => ({
    subjects: stores.useSubjectStore.getState().subjects.map(({ name, semesterId }) => `${semesterId} ${name}`),
    entries: stores.useTimetableStore.getState().entries,
    records: stores.useAttendanceStore.getState().records.map(({ subjectId }) => subjectId),
  });
  return { run: options => importFromFile({ semester: 4, ...options }), snapshot, questions, stores };
}

test('importing a timetable replaces only that semester, after listing what goes', async () => {
  const { run, snapshot, questions, stores } = setUp({ text: timetableFile() });
  assert.deepEqual(await run({ expected: 'timetable' }), { status: 'done', message: 'Timetable imported' });
  assert.match(questions[0].message, /adds 2 subjects and 1 class\./);
  assert.match(questions[0].message, /1 subject, along with 1 class and 1 attendance record\. You cannot undo this/);

  const after = snapshot();
  assert.deepEqual(after.subjects, ['3 past', '4 Physics', '4 Physics Lab']);
  assert.deepEqual(after.records, ['past']);
  const lab = stores.useSubjectStore.getState().subjects.find(({ name }) => name === 'Physics Lab');
  assert.deepEqual(after.entries.map(({ subjectId, dayOfWeek, type }) => [subjectId, dayOfWeek, type]), [['past', 0, 'lecture'], [lab.id, 2, 'lab']]);
});

test('nothing changes when the file is wrong, unreadable, for another semester or refused', async () => {
  const cases = [
    [{ text: undefined }, {}, 'failed', /could not be opened/],
    [{ text: 'not json' }, {}, 'failed', /not exported from CampusIQ/],
    [{ text: timetableFile({ subjects: [{ id: 'p', name: 'Physics' }, { id: 'x' }] }) }, {}, 'failed', /Subject 2 has no name\. Nothing was changed/],
    [{ text: timetableFile({ entries: [{ subjectId: 'p', dayOfWeek: 0, startTime: '9', endTime: '10:00' }] }) }, {}, 'failed', /Class 1/],
    [{ text: timetableFile({ semester: 5 }) }, {}, 'failed', /semester 5, but you are importing into semester 4/],
    [{ text: timetableFile() }, { expected: 'subjects' }, 'failed', /Timetable screen/],
    [{ text: timetableFile({ type: 'campusiq_subjects' }) }, { expected: 'timetable' }, 'failed', /Subjects screen/],
    [{ text: null }, {}, 'cancelled'],
    [{ text: timetableFile(), agrees: false }, {}, 'cancelled'],
  ];
  for (const [setup, options, status, message] of cases) {
    const { run, snapshot } = setUp(setup);
    const before = snapshot();
    const result = await run(options);
    assert.equal(result.status, status);
    if (message) assert.match(result.message, message);
    assert.deepEqual(snapshot(), before);
  }
});
