import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

/** The app with a file picker and a question that answer by themselves. */
function createApp({ file = null, answer = true } = {}) {
  const state = { file, asked: [], folder: new Map() };
  const load = createLoader({
    './storage': { zustandStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } },
    '@/theme': { colorFromString: () => '#2050E0' },
    '@/platform/backupFolder': {
      HAS_BACKUP_FOLDER: true,
      listFiles: async () => [...state.folder.keys()],
      readFile: async (name) => state.folder.get(name),
      removeFile: async (name) => void state.folder.delete(name),
      writeFile: async (name, text) => void state.folder.set(name, text),
    },
    '@/platform/pickTextFile': { pickTextFile: async () => state.file },
    '@/utils/confirm': { confirmAction: async (question) => { state.asked.push(question); return answer; } },
    '@/features/profile/avatar/avatar': { restoreAvatar: async () => {} },
  });
  return { state, stores: load('src/stores/index.ts'), chats: load('src/features/ai/chats/chatStore.ts').useChatStore, getSavedData: load('src/features/settings/data/savedData.ts').getSavedData, restore: load('src/features/settings/data/restoreBackup.ts').restoreFile, restoreBackup: load('src/features/settings/data/restoreBackup.ts').restoreBackup, copies: load('src/features/settings/data/automaticBackup.ts') };
}

function fill({ useProfileStore, useSubjectStore, useTimetableStore, useAttendanceStore, useAssignmentStore, useExamStore, useSettingsStore }) {
  useProfileStore.getState().setProfile({ name: 'Asha', currentSemester: 5 });
  const subject = useSubjectStore.getState().addSubject({ name: 'Networks', semesterId: '5', credits: 4 });
  useTimetableStore.getState().addEntry({ subjectId: subject.id, dayOfWeek: 0, startTime: '09:00', endTime: '10:00', room: '', type: 'lecture' });
  useTimetableStore.getState().setEvent('2026-10-02', 'holiday');
  useAttendanceStore.setState({ records: [{ id: 'r', subjectId: subject.id, date: '2026-10-05', status: 'absent', markedAt: new Date() }] });
  useAssignmentStore.setState({ assignments: [{ id: 'a', title: 'Essay', subjectId: subject.id, dueDate: '2026-10-09', priority: 'high', status: 'pending', createdAt: new Date() }] });
  useExamStore.setState({ exams: [{ id: 'e', subjectId: subject.id, date: '2026-11-01', type: 'midsem' }] });
  useSettingsStore.setState({ attendanceTarget: 75, theme: 'dark', appLockEnabled: true, classReminders: true });
}
const toFile = (data) => JSON.stringify({ exportedAt: '2026-12-01T08:00:00.000Z', ...data });

test('a backup brings everything back on an empty device', async () => {
  const old = createApp();
  fill(old.stores);
  const file = toFile(old.getSavedData());
  const fresh = createApp({ file });
  assert.equal((await fresh.restore()).status, 'done');

  const records = ({ settings, ...rest }) => JSON.parse(JSON.stringify(rest));
  assert.deepEqual(records(fresh.getSavedData()), records(old.getSavedData()));
  const settings = fresh.stores.useSettingsStore.getState();
  assert.deepEqual([settings.attendanceTarget, settings.theme, settings.onboardingCompleted], [75, 'dark', true]);
  assert.deepEqual([settings.appLockEnabled, settings.classReminders], [false, false], 'what needs a permission is asked for on this device');
  assert.match(fresh.state.asked[0].message, /1 subject, 1 class and 1 attendance mark/);
  assert.equal(fresh.state.asked[0].destructive, false);
});

test('replacing existing data is asked first and can be undone', async () => {
  const app = createApp({ file: toFile({ subjects: [], timetable: [] }) });
  fill(app.stores);
  const before = JSON.stringify(app.getSavedData());
  const result = await app.restore();
  assert.equal(app.state.asked[0].destructive, true);
  assert.equal(app.stores.useSubjectStore.getState().subjects.length, 0);
  result.undo();
  assert.equal(JSON.stringify(app.getSavedData()), before);

  const careful = createApp({ file: toFile({ subjects: [], timetable: [] }), answer: false });
  fill(careful.stores);
  assert.equal((await careful.restore()).status, 'cancelled');
  assert.equal(careful.stores.useSubjectStore.getState().subjects.length, 1);
});

test('a backup of the app before the redesign works too', async () => {
  const { restore, stores } = createApp({ file: JSON.stringify({ profile: { name: 'Asha', currentSemester: 3 }, subjects: [{ id: 's', name: 'Physics', semesterId: '3', credits: 4 }], timetable: [], attendance: [], assignments: [], exams: [], academic: { semesters: [{ id: 'x', number: 2, sgpa: 9 }], gradeEntries: [] }, settings: { attendanceTarget: 80, gemmaApiKey: 'old' } }) });
  assert.equal((await restore()).status, 'done');
  assert.equal(stores.useAcademicStore.getState().semesters[0].sgpa, 9);
  assert.ok(stores.useAcademicStore.getState().gradeScheme.boundaries.length > 0);
  assert.equal(stores.useSettingsStore.getState().attendanceTarget, 80);
  assert.equal('gemmaApiKey' in stores.useSettingsStore.getState(), false);
});

test('any other file changes nothing and says why', async () => {
  const cases = [
    ['not json', /isn't a CampusIQ backup, or it is damaged/],
    ['{"hello":1}', /isn't a CampusIQ backup/],
    [JSON.stringify({ type: 'campusiq_timetable', subjects: [], entries: [] }), /shared timetable/],
    [toFile({ subjects: [{ id: 's', name: 'Physics' }], timetable: [] }), /Subject 1 is incomplete/],
    [toFile({ subjects: [], timetable: [], attendance: [{ id: 'r', subjectId: 's', date: 'yesterday', status: 'absent' }] }), /Attendance mark 1 is incomplete/],
  ];
  for (const [file, message] of cases) {
    const app = createApp({ file });
    fill(app.stores);
    const result = await app.restore();
    assert.equal(result.status, 'failed');
    assert.match(result.message, message);
    assert.match(result.message, /Nothing was changed/);
    assert.equal(app.stores.useSubjectStore.getState().subjects.length, 1);
  }
});

test('a phone keeps one quiet backup a day for a week, and each can be restored', async () => {
  const app = createApp();
  const { saveAutomaticCopy, listCopies, readCopies, removeCopies } = app.copies;
  await saveAutomaticCopy(new Date(2026, 11, 1, 9));
  assert.deepEqual(await listCopies(), [], 'an empty app is not worth a copy');

  fill(app.stores);
  for (let day = 1; day <= 9; day++) await saveAutomaticCopy(new Date(2026, 11, day, 9));
  await saveAutomaticCopy(new Date(2026, 11, 9, 18));
  assert.deepEqual((await listCopies()).map(({ date }) => date), ['09', '08', '07', '06', '05', '04', '03'].map((day) => `2026-12-${day}`));

  app.stores.useSubjectStore.setState({ subjects: [] });
  app.stores.useTimetableStore.setState({ entries: [] });
  const [latest] = await readCopies();
  assert.equal((await app.restoreBackup(latest.backup)).status, 'done');
  assert.equal(app.stores.useSubjectStore.getState().subjects[0].name, 'Networks');

  await removeCopies();
  assert.equal(app.state.folder.size, 0);
});

test('an app that lost its data does not replace the good copies with an empty one', async () => {
  const app = createApp();
  fill(app.stores);
  await app.copies.saveAutomaticCopy(new Date(2026, 11, 8, 9));
  app.stores.useSubjectStore.setState({ subjects: [] });
  app.stores.useTimetableStore.setState({ entries: [], events: {} });
  app.stores.useAttendanceStore.setState({ records: [] });
  await app.copies.saveAutomaticCopy(new Date(2026, 11, 8, 12));
  assert.equal((await app.copies.readCopies())[0].backup.subjects.length, 1);
});

test('files that are not backups, or are damaged, are left out of the list', async () => {
  const app = createApp();
  app.state.folder.set('notes.txt', 'hello').set('CampusIQ-2026-12-02.json', '{ damaged');
  assert.deepEqual(await app.copies.readCopies(), []);
});

test('exam days and lists from earlier versions are kept, and those days stay without classes', async () => {
  const exams = [{ id: 'e', subjectId: 'net', date: '2026-11-01', type: 'midsem' }];
  const app = createApp({ file: toFile({ subjects: [], timetable: [], events: { '2026-11-01': 'exam', '2026-10-02': 'holiday' }, exams }) });
  assert.equal((await app.restore()).status, 'done');
  assert.deepEqual({ ...app.stores.useTimetableStore.getState().events }, { '2026-11-01': 'holiday', '2026-10-02': 'holiday' });
  assert.deepEqual(app.getSavedData().exams, exams);

  const { migrate } = app.stores.useTimetableStore.persist.getOptions();
  assert.deepEqual({ ...migrate({ entries: [], events: { '2026-11-01': 'exam' } }, 0).events }, { '2026-11-01': 'holiday' });
});
