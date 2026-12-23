import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const memoryStorage = { zustandStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } };
const createApp = () => createLoader({ './storage': memoryStorage, '@/theme': { colorFromString: () => '#2050E0' } });

const form = createApp()('src/features/profile/profileForm.ts');
const TODAY = '2026-12-22';
const valid = { ...form.toProfileValues(null), name: 'Asha Rao', college: 'BMSCE', branch: 'Computer Science', currentSemester: 5, semesterStartDate: '2026-08-10', semesterEndDate: '2026-12-30' };
const errorsFor = (changes) => ({ ...form.validateProfile({ ...valid, ...changes }, TODAY) });

test('a profile needs a semester and its dates; the rest is optional', () => {
  assert.deepEqual(errorsFor({}), {});
  assert.deepEqual(errorsFor({ name: '', college: '', branch: '' }), {});
  assert.deepEqual(Object.keys(form.validateProfile(form.toProfileValues(null), TODAY)).sort(), ['currentSemester', 'semesterEndDate', 'semesterStartDate']);
});

test('usual semester dates are suggested for the term a student is in or about to start', () => {
  const suggest = (today, semester) => Object.values(form.suggestSemesterDates(today, semester));
  assert.deepEqual(suggest('2026-09-10', 5), ['2026-08-01', '2026-12-31']);
  assert.deepEqual(suggest('2026-06-20', 3), ['2026-08-01', '2026-12-31']);
  assert.deepEqual(suggest('2027-02-10', 4), ['2027-01-15', '2027-05-31']);
  assert.deepEqual(suggest('2026-12-22', 5), ['2026-08-01', '2026-12-31']);
  assert.deepEqual(suggest('2026-12-22', 6), ['2027-01-15', '2027-05-31']);
  for (const today of ['2026-03-01', '2026-12-31', '2026-07-01']) assert.deepEqual({ ...form.validateSemesterDates(form.suggestSemesterDates(today)) }, {});
});

test('wrong values are refused instead of being changed silently', () => {
  assert.deepEqual(Object.keys(errorsFor({ currentSemester: 0 })), ['currentSemester']);
  assert.deepEqual(Object.keys(errorsFor({ currentSemester: 45 })), ['currentSemester']);
  assert.deepEqual(Object.keys(errorsFor({ email: 'asha@college' })), ['email']);
  assert.deepEqual(Object.keys(errorsFor({ dob: '2027-01-01' })), ['dob']);
  assert.deepEqual(Object.keys(errorsFor({ semesterEndDate: '2026-08-01' })), ['semesterEndDate']);
  assert.deepEqual(Object.keys(errorsFor({ semesterStartDate: '99/99/2006' })), ['semesterStartDate']);
  assert.match(errorsFor({ semesterEndDate: '2062-12-30' }).semesterEndDate, /more than a year/);
});

test('saving a new semester keeps the old dates and rebuilds subjects from its scorecard', () => {
  const load = createApp();
  const { saveProfile, startSemester, findSemesterDates } = load('src/features/profile/semesters.ts');
  const { useAcademicStore } = load('src/stores/useAcademicStore.ts');
  const { useProfileStore } = load('src/stores/useProfileStore.ts');
  const { useSubjectStore } = load('src/stores/useSubjectStore.ts');
  saveProfile(valid);
  assert.equal(useProfileStore.getState().profile.currentSemester, 5);
  assert.equal(useAcademicStore.getState().getCurrentSemester().number, 5);

  useAcademicStore.getState().addSemester({ name: 'Semester 6', number: 6, sgpaSubjects: [{ id: 'a', name: 'Yoga', code: 'YO', credits: '0', totalMarks: '', gradePoint: '' }] });
  startSemester(6, { semesterStartDate: '2027-01-10', semesterEndDate: '2027-05-30' });
  const { semesters } = useAcademicStore.getState();
  assert.deepEqual({ ...findSemesterDates(semesters, 5) }, { semesterStartDate: '2026-08-10', semesterEndDate: '2026-12-30' });
  assert.deepEqual(semesters.filter(({ isCurrent }) => isCurrent).map(({ number }) => number), [6]);
  assert.equal(useProfileStore.getState().profile.semesterEndDate, '2027-05-30');
  const [yoga] = useSubjectStore.getState().subjects;
  assert.equal(yoga.semesterId, '6');
  assert.equal(yoga.credits, 0);

  startSemester(6, { semesterStartDate: '2027-01-10', semesterEndDate: '2027-05-30' });
  assert.equal(useSubjectStore.getState().subjects.length, 1);
});

test('the dates of a semester from before this version survive switching away and back', () => {
  const load = createApp();
  const { startSemester, findSemesterDates } = load('src/features/profile/semesters.ts');
  const { useAcademicStore } = load('src/stores/useAcademicStore.ts');
  load('src/stores/useProfileStore.ts').useProfileStore.getState().setProfile({ currentSemester: 4, semesterStartDate: '2026-08-10', semesterEndDate: '2026-12-20' });
  useAcademicStore.getState().addSemester({ name: 'Semester 4', number: 4, isCurrent: true });
  startSemester(5, { semesterStartDate: '2027-01-15', semesterEndDate: '2027-05-31' });
  assert.deepEqual({ ...findSemesterDates(useAcademicStore.getState().semesters, 4) }, { semesterStartDate: '2026-08-10', semesterEndDate: '2026-12-20' });
});

test('a semester can be finished once every course with credits has a result', () => {
  const { describeMissingResults } = createApp()('src/features/profile/semesters.ts');
  const row = (name, credits, gradePoint) => ({ id: name, name, code: '', credits, totalMarks: '', gradePoint });
  assert.match(describeMissingResults(undefined, []), /Add your results/);
  assert.match(describeMissingResults({ sgpa: 8, sgpaSubjects: [row('Networks', '4', '')] }, []), /Networks/);
  assert.match(describeMissingResults({ sgpa: 8, sgpaSubjects: [row('Networks', '4', '9')] }, [{ id: 'x', name: 'Physics', code: '', credits: 3 }]), /Physics/);
  assert.equal(describeMissingResults({ sgpa: 8, sgpaSubjects: [row('Networks', '4', '9'), row('Yoga', '0', '')] }, []), null);
  assert.equal(describeMissingResults({ sgpa: 8.2, totalCredits: 20 }, [{ id: 'x', name: 'Physics', code: '', credits: 3 }]), null);
});

test('credits count only semesters with a result', () => {
  const { summarizeCredits } = createApp()('src/features/profile/semesters.ts');
  const total = summarizeCredits([{ sgpa: 8, totalCredits: 20, backlogCount: 1, backlogCredits: 4 }, { totalCredits: 22 }]);
  assert.deepEqual({ ...total }, { completed: 16, registered: 20, backlogs: 1 });
});
