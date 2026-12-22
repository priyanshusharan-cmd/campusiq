import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader({ '@/constants': { DEFAULTS: { attendanceTarget: 75 } } });
const pureAttendance = load('src/lib/pureAttendanceUtils.ts');
const attendance = load('src/lib/attendanceUtils.ts');
const grades = load('src/lib/gradeUtils.ts');

test('calcAttendancePercentage handles zero classes and precision', () => {
  assert.equal(attendance.calcAttendancePercentage(0, 0), 100);
  assert.equal(attendance.calcAttendancePercentage(18, 20), 90);
  assert.equal(attendance.calcAttendancePercentage(1, 3), 33.33);
});

test('calcCanMiss calculates maximum classes that can be missed safely', () => {
  // 18 present out of 20 with 75% target: floor((18*100 - 75*20) / 75) = floor((1800 - 1500)/75) = 4
  assert.equal(pureAttendance.calcCanMiss(18, 20, 75), 4);
  // Exactly at 75%: 15 present out of 20
  assert.equal(pureAttendance.calcCanMiss(15, 20, 75), 0);
  // Below threshold: 14 present out of 20
  assert.equal(pureAttendance.calcCanMiss(14, 20, 75), 0);
  // Zero classes conducted
  assert.equal(pureAttendance.calcCanMiss(0, 0, 75), 0);
});

test('calcNeedToAttend calculates minimum consecutive classes to recover', () => {
  // 14 present out of 20 with 75% target: ceil((75*20 - 14*100) / (100 - 75)) = ceil((1500 - 1400)/25) = 4
  assert.equal(attendance.calcNeedToAttend(14, 20, 75), 4);
  // Already safe (18/20)
  assert.equal(attendance.calcNeedToAttend(18, 20, 75), 0);
  // Target 100% when below is impossible / Infinity
  assert.equal(attendance.calcNeedToAttend(18, 20, 100), Infinity);
  // Zero classes conducted
  assert.equal(attendance.calcNeedToAttend(0, 0, 75), 0);
});

test('calcSGPA and calcCGPA calculate credit-weighted averages', () => {
  const entries = [
    { credits: 4, gradePoint: 9 }, // 36
    { credits: 3, gradePoint: 8 }, // 24
    { credits: 3, gradePoint: 10 }, // 30
  ];
  // Total points = 90, total credits = 10 -> SGPA = 9.0
  assert.equal(grades.calcSGPA(entries), 9.0);

  // Unequal semester credits CGPA
  const semesters = [
    { sgpa: 8.0, credits: 20 }, // 160
    { sgpa: 9.0, credits: 10 }, // 90 -> total = 250 / 30 = 8.33
  ];
  assert.equal(grades.calcCGPA(semesters), 8.33);
});

test('calcTargetSGPA determines required SGPA and achievability', () => {
  // Current CGPA: 8.2, Target: 8.5, Completed: 80, Current Sem: 20
  // Formula: (8.5 * 100 - 8.2 * 80) / 20 = (850 - 656) / 20 = 194 / 20 = 9.7
  const result = grades.calcTargetSGPA(8.2, 8.5, 80, 20);
  assert.equal(result.requiredSGPA, 9.7);
  assert.equal(result.isAchievable, true);
  assert.equal(result.maxPossibleCGPA, 8.56);

  // Impossible goal: target 9.5 from 8.0 with 80 credits and 20 current
  // (9.5 * 100 - 8.0 * 80) / 20 = (950 - 640) / 20 = 310 / 20 = 15.5 (> 10)
  const impossible = grades.calcTargetSGPA(8.0, 9.5, 80, 20);
  assert.equal(impossible.requiredSGPA, 15.5);
  assert.equal(impossible.isAchievable, false);
});

test('calcTargetSGPA treats an already secured target as achievable', () => {
  // (7 * 140 - 9 * 120) / 20 is below zero: any result this semester keeps the CGPA above 7.
  const secured = grades.calcTargetSGPA(9, 7, 120, 20);
  assert.equal(secured.requiredSGPA, 0);
  assert.equal(secured.isAchievable, true);
});

test('calculateRequiredExternals counts the full gain of each grade step', () => {
  const settings = { maxInternalMarks: 50, maxExternalMarks: 50, labMaxInternalMarks: 50, labMaxExternalMarks: 50 };
  const scheme = load('src/types/grading.ts').DEFAULT_GRADE_SCHEME;
  const subject = (internalMarks, credits = 4) => ({ id: `${internalMarks}`, type: 'theory', internalMarks, labMarks: 0, credits });
  const required = (subjects, target) => grades.calculateRequiredExternals(subjects, target, settings, scheme).map(t => t.requiredExternal);

  // Grade points go 4, 6, 7, 8, 9, 10, so a perfect SGPA is reachable with full internals.
  assert.deepEqual(required([subject(50)], 10), [40]);
  assert.deepEqual(required([subject(50)], 6), [0]);
  // Two subjects at grade point 8, or one at 10 and one at 6: either way 70 exam marks in total.
  assert.equal(required([subject(40), subject(30)], 8).reduce((sum, marks) => sum + marks), 70);
  assert.deepEqual(required([subject(30)], 10), [Infinity]);
  assert.deepEqual(required([subject(40, 0)], 9), [0]); // a course without credits needs nothing
});

test('a grade needing 55% asks for 55 marks, not 56', () => {
  const settings = { maxInternalMarks: 50, maxExternalMarks: 50 };
  const scheme = { boundaries: [{ minMarks: 55, gradePoints: 6 }, { minMarks: 40, gradePoints: 4 }, { minMarks: 0, gradePoints: 0 }] };
  const [target] = grades.calculateRequiredExternals([{ id: 'a', type: 'theory', internalMarks: 30, labMarks: 0, credits: 4 }], 6, settings, scheme);
  assert.equal(target.requiredExternal, 25);
});
