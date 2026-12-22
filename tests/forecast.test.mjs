import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();

const { answerSkip, describeOutlook, getWeather } = load('src/lib/forecast.ts');
const { getHeadline, getSkyMode, getSunPosition, describeDay, formatMinutes } = load('src/features/today/dayHeadline.ts');
const { getDayStatus } = load('src/lib/schedule.ts');
const { contrastRatio, ensureReadable, readableOn } = load('src/theme/colorMath.ts');
const { darkColors, lightColors, subjectColors } = load('src/theme/colors.ts');

const outlook = (changes) => ({ totalClasses: 26, percentage: 84.6, target: 75, canMiss: 3, needToAttend: 0, ...changes });

test('weather follows what the student can still miss', () => {
  assert.equal(getWeather(outlook()), 'clear');
  assert.equal(getWeather(outlook({ canMiss: 2 })), 'cloudy');
  assert.equal(getWeather(outlook({ canMiss: 0 })), 'cloudy');
  assert.equal(getWeather(outlook({ percentage: 74.9, canMiss: 0, needToAttend: 1 })), 'rain');
  assert.equal(getWeather(outlook({ totalClasses: 0 })), 'unknown');
  assert.equal(getWeather(outlook({ target: 0, canMiss: Infinity })), 'clear');
});

test('row status reads as a plain sentence in every case', () => {
  assert.equal(describeOutlook(outlook()), 'Can miss 3 more');
  assert.equal(describeOutlook(outlook({ canMiss: 0 })), "Can't miss the next one");
  assert.equal(describeOutlook(outlook({ canMiss: Infinity, target: 0 })), 'No limit on misses');
  assert.equal(describeOutlook(outlook({ percentage: 70, needToAttend: 1 })), 'Attend the next class');
  assert.equal(describeOutlook(outlook({ percentage: 70, needToAttend: 4 })), 'Attend the next 4 classes');
  assert.equal(describeOutlook(outlook({ percentage: 98, target: 100, needToAttend: Infinity })), "Can't get back to 100%");
  assert.equal(describeOutlook(outlook({ totalClasses: 0 })), 'No classes yet');
});

test('the skip answer never says yes when skipping breaks the target', () => {
  assert.equal(answerSkip(outlook(), 81.5).title, 'You can skip this one');
  assert.match(answerSkip(outlook(), 81.5).detail, /from 85% to 82%\. You would have 2 misses left\./);
  assert.match(answerSkip(outlook({ canMiss: 2 }), 80).detail, /1 miss left\./);
  assert.match(answerSkip(outlook({ canMiss: 1 }), 76).detail, /your last miss\./);
  assert.equal(answerSkip(outlook({ canMiss: 0 }), 74).title, "Don't miss this one");
  assert.equal(answerSkip(outlook({ percentage: 70, needToAttend: 4 }), 68).title, "Don't miss this one");
  assert.doesNotMatch(answerSkip(outlook({ canMiss: Infinity, target: 0 }), 80).detail, /Infinity/);
  assert.doesNotMatch(answerSkip(outlook({ percentage: 98, target: 100, needToAttend: Infinity }), 95).detail, /Infinity/);
});

const at = (time) => new Date(`2026-12-22T${time}:00`);
const lesson = (startTime, endTime, subjectName, room = 'Room 201') => ({ startTime, endTime, subjectName, room });
const classes = [lesson('09:00', '10:00', 'Data Structures'), lesson('11:00', '12:00', 'Computer Networks', '')];
const upcoming = { date: '2026-12-23', classes: [lesson('09:00', '10:00', 'Maths')] };
const plain = (text) => text.replaceAll('\u00a0', ' ');
const headline = (time, changes = {}) => {
  const today = changes.classes ?? classes;
  const result = getHeadline({ now: at(time), status: getDayStatus(today, time), totalToday: today.length, upcoming, ...changes });
  return [plain(result.title), plain(result.detail)];
};

test('the headline follows the day', () => {
  assert.deepEqual(headline('08:42'), ['Data Structures in 18 minutes', '9:00 AM, Room 201']);
  assert.deepEqual(headline('06:30'), ['Data Structures at 9:00 AM', 'In 2 h 30 min, Room 201']);
  assert.deepEqual(headline('09:59'), ['Data Structures now', 'Ends in 1 minute, Room 201']);
  assert.deepEqual(headline('10:30'), ['Computer Networks in 30 minutes', '11:00 AM']);
  assert.deepEqual(headline('12:00'), ['Done for today', 'Tomorrow starts at 9:00 AM']);
  assert.deepEqual(headline('12:00', { classes: [] }), ['No classes today', 'Tomorrow starts at 9:00 AM']);
  assert.deepEqual(headline('12:00', { classes: [], upcoming: null }), ['No classes today', 'No more classes this week']);
  assert.equal(headline('09:00', { event: 'holiday' })[0], "It's a holiday");
  assert.equal(headline('09:00', { event: 'exam' })[0], 'Exam day');
});

test('days are named the way people say them', () => {
  assert.equal(describeDay('2026-12-23', at('23:59')), 'Tomorrow');
  assert.equal(describeDay('2026-12-25', at('09:00')), 'Friday');
  assert.equal(describeDay('2027-01-04', at('09:00')), 'Mon 4 Jan');
  assert.equal(plain(formatMinutes(120)), '2 h');
});

test('the sun stays on its path and passes every class start', () => {
  assert.equal(getSunPosition([], at('10:00')), null);
  assert.equal(getSunPosition(classes, at('05:00')).sun, 0);
  assert.equal(getSunPosition(classes, at('23:00')).sun, 1);
  const { sun, stops } = getSunPosition(classes, at('10:00'));
  assert.ok(stops[0] < sun && sun < stops[1]);
  assert.deepEqual([at('05:59'), at('06:00'), at('17:00'), at('19:00')].map(getSkyMode), ['night', 'day', 'evening', 'night']);
});

test('text colours meet AA contrast on the surfaces they are used on', () => {
  for (const [name, c] of Object.entries({ light: lightColors, dark: darkColors })) {
    const pairs = [
      ...['bg', 'surface', 'surfaceMuted'].flatMap((ground) => ['textPrimary', 'textSecondary'].map((text) => [text, ground])),
      ...['textTertiary', 'primary', 'danger', 'success', 'warning'].map((text) => [text, 'surface']),
      ['onPrimary', 'primary'], ['onPrimarySoft', 'primarySoft'], ['danger', 'dangerSoft'], ['success', 'successSoft'], ['warning', 'warningSoft'],
    ];
    for (const [text, ground] of pairs) {
      const ratio = contrastRatio(c[text], c[ground]);
      assert.ok(ratio >= 4.5, `${name}: ${text} on ${ground} is ${ratio.toFixed(2)}`);
    }
  }
});

test('any accent or subject colour ends up with readable text', () => {
  for (const color of [...subjectColors, '#FFFFFF', '#000000', '#FFFF00', '#10B981', '#7C5CFC']) {
    assert.ok(contrastRatio(readableOn(color), color) >= 4.5, `text on ${color}`);
    assert.ok(contrastRatio(ensureReadable(color, lightColors.surface, lightColors.textPrimary), lightColors.surface) >= 4.5);
    assert.ok(contrastRatio(ensureReadable(color, darkColors.surface, darkColors.textPrimary), darkColors.surface) >= 4.5);
  }
});
