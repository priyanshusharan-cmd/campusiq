import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

const { clockHandsPath, getHandTurns } = createLoader()('src/components/sky/clockHands.ts');
const at = (hours, minutes) => new Date(2026, 11, 24, hours, minutes);
const degrees = (time) => {
  const { hour, minute } = getHandTurns(time);
  return [hour * 360, minute * 360].map((angle) => Math.round(angle * 100) / 100);
};

test('the tower clock hands point at the local time', () => {
  assert.deepEqual(degrees(at(0, 0)), [0, 0]);
  assert.deepEqual(degrees(at(3, 0)), [90, 0]);
  assert.deepEqual(degrees(at(6, 15)), [187.5, 90]);
  assert.deepEqual(degrees(at(11, 59)), [359.5, 354]);
});

test('the hour hand moves between the hours and repeats after noon', () => {
  assert.deepEqual(degrees(at(4, 30)), [135, 180]);
  assert.deepEqual(degrees(at(16, 30)), degrees(at(4, 30)));
  assert.deepEqual(degrees(at(12, 0)), [0, 0]);
});

test('the hands are drawn from the centre, clockwise from twelve', () => {
  assert.equal(clockHandsPath(at(3, 0), 95, 11, 2, 4), 'M95.00 7.00L95 11L97.00 11.00');
  assert.equal(clockHandsPath(at(9, 30), 95, 11, 2, 4), 'M95.00 15.00L95 11L93.07 10.48');
});
