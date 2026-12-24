import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

const { getBarKey } = createLoader()('src/features/academics/barKey.ts');
const labelsOf = (...needs) => getBarKey(needs).map(({ part, label }) => `${part}: ${label}`);
const unmarked = { expected: null, open: 100, possible: 100 };

test('before the first mark the key explains only the blue', () => {
  assert.deepEqual(labelsOf(unmarked), ['gain: Still to Gain']);
});

test('with marks the key explains the yellow, the circle, the blue and the grey', () => {
  const marked = { expected: { percent: 78 }, open: 50, possible: 89 };
  assert.deepEqual(labelsOf(marked, unmarked), ['expected: Expected Marks', 'marker: Heading For', 'gain: Still to Gain', 'lost: Marks Lost']);
});

test('the grey is explained only when a bar shows it', () => {
  assert.ok(!labelsOf({ expected: { percent: 100 }, open: 50, possible: 100 }).includes('lost: Marks Lost'));
});

test('with every mark in, nothing is left to gain', () => {
  assert.deepEqual(labelsOf({ expected: { percent: 81 }, open: 0, possible: 81 }), ['expected: Your Marks', 'marker: Your Total', 'lost: Marks Lost']);
});
