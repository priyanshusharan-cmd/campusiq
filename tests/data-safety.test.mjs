import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

const { createSafeStorage, getRescueKey } = createLoader()('src/stores/safeStorage.ts');

function setUp(files = {}) {
  const saved = new Map(Object.entries(files));
  const failing = new Set();
  const reports = [];
  const { storage, setListener } = createSafeStorage({
    getItem: async (name) => { if (failing.has(name)) throw new Error('disk'); return saved.get(name) ?? null; },
    setItem: async (name, value) => void saved.set(name, value),
    removeItem: async (name) => void saved.delete(name),
  });
  setListener((operation, name) => reports.push(`${operation} ${name}`));
  return { storage, saved, failing, reports };
}

test('data that could not be read is never overwritten', async () => {
  const { storage, saved, failing, reports } = setUp({ subjects: '{"state":"Physics"}' });
  failing.add('subjects');
  assert.equal(await storage.getItem('subjects'), null, 'the app still opens');
  await storage.setItem('subjects', '{"state":"New"}');
  assert.equal(saved.get('subjects'), '{"state":"Physics"}');
  assert.deepEqual(reports, ['get subjects', 'set subjects']);

  failing.clear();
  assert.equal(await storage.getItem('subjects'), '{"state":"Physics"}');
  await storage.setItem('subjects', '{"state":"New"}');
  assert.equal(saved.get('subjects'), '{"state":"New"}', 'saving works again once it has been read');
});

test('a damaged file is kept aside and no longer locks the app', async () => {
  const { storage, saved, reports } = setUp({ exams: '{"state":' });
  assert.equal(await storage.getItem('exams'), null);
  await storage.setItem('exams', '{"state":[]}');
  assert.equal(saved.get('exams'), '{"state":[]}');
  assert.equal(saved.get(getRescueKey('exams')), '{"state":', 'nothing the student saved is thrown away');
  assert.deepEqual(reports, ['get exams']);
  await storage.removeItem('exams');
  assert.equal(saved.size, 0, 'deleting everything also deletes the copy');
});

test('Home always shows the next exam, however many assignments come first', () => {
  const { pickNearest } = createLoader()('src/features/today/comingUp.ts');
  const assignments = ['24', '25', '26', '27', '28'].map((day) => ({ id: `a${day}`, dueDate: `2026-12-${day}` }));
  const { items, hiddenIn } = pickNearest(assignments, [{ id: 'exam', date: '2026-12-30' }]);
  assert.deepEqual(items.map(({ value }) => value.id), ['a24', 'a25', 'a26', 'exam']);
  assert.equal(hiddenIn, 'assignments');
  assert.equal(pickNearest(assignments.slice(0, 2), []).hiddenIn, undefined);
});

test('the next semester never overlaps the one before it', () => {
  const { suggestNextDates } = createLoader()('src/features/profile/profileForm.ts');
  for (const [today, semester, lastEnd] of [['2026-12-22', 5, '2027-03-07'], ['2026-12-22', 5, '2026-12-31'], ['2026-06-10', 5, '2026-05-31'], ['2026-12-22', 4, undefined]]) {
    const { semesterStartDate: start, semesterEndDate: end } = suggestNextDates(today, semester, lastEnd);
    assert.ok(!lastEnd || start > lastEnd, `${start} is after ${lastEnd}`);
    assert.ok(end > start, `${start} to ${end}`);
  }
});
