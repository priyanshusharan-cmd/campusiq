import assert from 'node:assert/strict';
import test from 'node:test';
import { BATCHES_GRID } from './fixtures/batches-timetable.mjs';
import { BMSCE_GRID, HEADER } from './fixtures/bmsce-timetable.mjs';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { parseGrid } = load('src/features/ai/timetable/grid.ts');
const { readTimetable } = load('src/features/ai/timetable/readTimetable.ts');
const { readPeriods, formatPeriod } = load('src/features/ai/timetable/times.ts');
const { readCell } = load('src/features/ai/timetable/cells.ts');
const { isTimetablePhoto, wantsEarlierTimetable } = load('src/features/ai/timetable/isTimetablePhoto.ts');

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const describe = ({ classes }) => classes.map(({ day, start, end, subject, isLab, room }) => `${DAYS[day]} ${start}-${end} ${subject}${isLab ? ' lab' : ''} ${room}`.trim());
const times = (header) => readPeriods(header).map((period) => (period ? Object.values(formatPeriod(period)).join('-') : null));
const grid = (header, rows, courses = []) => ({ semester: null, header, rows: rows.map(([label, ...cells]) => ({ label, cells })), courses });

test('a real timetable becomes its 18 classes with the right times', () => {
  assert.deepEqual(describe(readTimetable(parseGrid(JSON.stringify(BMSCE_GRID)))), [
    'Mon 12:10-13:05 Artificial Intelligence 403',
    'Mon 13:05-14:00 Professional Elective',
    'Mon 14:55-16:45 CC lab LAB-SH',
    'Tue 11:15-12:10 Professional Elective',
    'Tue 12:10-14:00 Data Exploration and Visualization 405',
    'Tue 14:55-15:50 Computer Networks 405',
    'Wed 11:15-13:05 Object Oriented Modelling 403',
    'Wed 13:05-14:00 Artificial Intelligence 403',
    'Wed 14:55-16:45 Artificial Intelligence lab BSN-PG-LAB',
    'Thu 11:15-12:10 Professional Elective',
    'Thu 12:10-13:05 Computer Networks 403',
    'Thu 13:05-14:00 Artificial Intelligence 403',
    'Thu 14:55-16:45 Object Oriented Modelling lab LAB-SH',
    'Fri 11:15-12:10 Computer Networks 405',
    'Fri 12:10-13:05 Data Exploration and Visualization 405',
    'Fri 14:55-16:45 Computer Networks lab LAB-SH',
    'Sat 08:55-10:45 Bio Inspired Systems lab LAB1-2',
    'Sat 11:15-12:10 Data Exploration and Visualization 403',
  ]);
});

test('its list of courses gives names, codes, credits and teachers', () => {
  const { subjects, semester, notes } = readTimetable(BMSCE_GRID);
  assert.equal(semester, 5);
  const find = (name) => subjects.find((subject) => subject.name === name);
  assert.deepEqual({ ...find('Computer Networks') }, { name: 'Computer Networks', code: '23CS5PCCON', credits: 4, faculty: 'Prof. Ramya K M', hasLab: true, shortName: 'CN' });
  assert.deepEqual([find('Data Exploration and Visualization').credits, find('Data Exploration and Visualization').hasLab], [3, false]);
  assert.equal(find('Object Oriented Modelling').faculty, 'Deepika S');
  assert.equal(find('Mini Project').faculty, '', 'the coordinator of the class does not teach it');
  assert.equal(find('Environmental Studies').code, '23CV5HSEVS');
  assert.equal(subjects.length, 11);
  assert.match(notes.join(' '), /CC Lab isn't in the list of courses/);
  assert.match(notes.join(' '), /Seminar \/ Workshop \/ Proctor Meet on Friday/);
});

test('another college: credits in their own column, breaks between classes and two batches', () => {
  const read = readTimetable(BATCHES_GRID);
  assert.equal(read.classes.length, 28);
  assert.deepEqual(read.subjects.map(({ name, shortName, credits }) => [name, shortName, credits]), [
    ['Computer Networks', 'CN', 4], ['Artificial Intelligence', 'AI', 4], ['Theoretical Foundations of Computations', 'TFC', 4], ['Software Engineering and Project Management', 'SEP', 3],
    ['Research Methodology and IPR', 'RM', 2], ['Environmental Studies', 'EVS', 1], ['Project Work 1', '', 2],
  ]);
  assert.deepEqual(read.classes.filter(({ batch }) => batch).map(({ day, start, end, subject, batch }) => [DAYS[day], start, end, subject, batch]), [
    ['Mon', '13:45', '15:35', 'Computer Networks', 'B1'], ['Mon', '13:45', '15:35', 'Artificial Intelligence', 'B2'],
    ['Wed', '09:00', '10:50', 'Artificial Intelligence', 'B1'], ['Wed', '09:00', '10:50', 'Computer Networks', 'B2'],
  ]);
  assert.ok(describe(read).includes('Thu 13:45-16:30 Project Work 1'));
  assert.deepEqual(read.notes, []);
});

test('lists of courses in columns, in any order', () => {
  const read = (...texts) => readTimetable({ ...BMSCE_GRID, rows: [], courses: texts.map((text) => ({ text, faculty: '' })) }).subjects.map(({ name, code, credits, shortName }) => [name, code, credits, shortName]);
  assert.deepEqual(read('CN | Computer Networks | 23CS5PCCON | 4'), [['Computer Networks', '23CS5PCCON', 4, 'CN']]);
  assert.deepEqual(read('1 | CS301 | Database Systems | 3-0-2'), [['Database Systems', 'CS301', 4, '']]);
  assert.deepEqual(read('CS301 Database Systems', 'CS302 Operating Systems'), [['Database Systems', 'CS301', null, ''], ['Operating Systems', 'CS302', null, '']]);
  assert.deepEqual(read('Mathematics 3 [MA301]', 'Physics [PH101]'), [['Mathematics 3', 'MA301', null, ''], ['Physics', 'PH101', null, '']], 'a number that belongs to the name stays');
});

test('subjects that are saved already keep their names', () => {
  const saved = [{ name: 'Computer Networks and Security', code: '23CS5PCCON', shortName: 'CNS' }, { name: 'Cloud Computing', code: 'CS599', shortName: 'CC' }];
  const { classes } = readTimetable(BMSCE_GRID, saved);
  assert.ok(classes.some(({ subject }) => subject === 'Computer Networks and Security'));
  assert.ok(classes.some(({ subject, isLab }) => subject === 'Cloud Computing' && isLab));
});

test('times without AM or PM move forward through the day', () => {
  assert.deepEqual(times(HEADER), ['08:00-08:55', '08:55-09:50', '09:50-10:45', '10:45-11:15', '11:15-12:10', '12:10-13:05', '13:05-14:00', '14:00-14:55', '14:55-15:50', '15:50-16:45', '16:45-17:40']);
  assert.deepEqual(times(['9-10', '10-11', '11-12', '12-1', '1-2', '2-3']), ['09:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00', '13:00-14:00', '14:00-15:00']);
  assert.deepEqual(times(['09:00 AM - 09:50 AM', '01:00 PM to 01:50 PM', '1400-1450', '15.00 – 15.50']), ['09:00-09:50', '13:00-13:50', '14:00-14:50', '15:00-15:50']);
  assert.deepEqual(times(['6:00 PM - 7:00 PM', '7:00 - 8:00', '8:00 - 9:00']), ['18:00-19:00', '19:00-20:00', '20:00-21:00'], 'evening college');
});

test('numbers of periods are not times, and gaps are filled from their neighbours', () => {
  assert.deepEqual(times(['1 9:00-9:55', 'II 9:55-10:50']), ['09:00-09:55', '09:55-10:50']);
  assert.deepEqual(times(['1', '2', '3']), [null, null, null]);
  assert.deepEqual(times(['9:00-9:55', 'BREAK', '10:15-11:10']), ['09:00-09:55', '09:55-10:15', '10:15-11:10']);
  assert.deepEqual(times(['9:00', '10:00', '11:00-12:00']), ['09:00-10:00', '10:00-11:00', '11:00-12:00']);
  assert.deepEqual(times(['9:00-9:55', '9:55-1O:5O', '10:50-11:45', '11:45-12:40']), ['09:00-09:55', '09:55-10:50', '10:50-11:45', '11:45-12:40'], 'one misread end');
  assert.equal(times(['9:00-9:55', '55:10-99', '10:50-11:45'])[2], '10:50-11:45', 'a misread column does not move the ones after it');
});

test('other layouts: days along the top, a second line with the times, a corner cell and a second row for a day', () => {
  const across = grid(['Monday', 'Tuesday'], [['9:00-10:00', 'DBMS', 'OS LAB'], ['10:00-11:00', 'OS', '^']]);
  assert.deepEqual(describe(readTimetable(across)), ['Mon 09:00-10:00 DBMS', 'Mon 10:00-11:00 OS', 'Tue 09:00-11:00 OS lab']);

  const twoLines = grid(['1', '2', '3'], [['Time', '9:00-10:00', '10:00-11:00', '11:00-12:00'], ['MON', 'DBMS', '', 'OS']]);
  assert.deepEqual(describe(readTimetable(twoLines)), ['Mon 09:00-10:00 DBMS', 'Mon 11:00-12:00 OS']);

  const corner = grid(['Day', '9:00-10:00', '10:00-11:00'], [['MON', 'DBMS', 'OS'], ['TUE', '', 'OS']]);
  assert.deepEqual(describe(readTimetable(corner)), ['Mon 09:00-10:00 DBMS', 'Mon 10:00-11:00 OS', 'Tue 10:00-11:00 OS']);

  const twoRows = grid(['9:00-10:00', '10:00-11:00'], [['MON', 'DBMS', 'OS'], ['^', 'AI', ''], ['TUE', 'OS', '']]);
  assert.deepEqual(describe(readTimetable(twoRows)), ['Mon 09:00-10:00 DBMS', 'Mon 10:00-11:00 OS', 'Mon 09:00-10:00 AI', 'Tue 09:00-10:00 OS']);
});

test('a lab copied into each of its columns is one class, two lectures in a row are two', () => {
  const read = readTimetable(grid(['9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-1:00'], [['MON', 'CN LAB', 'CN LAB', 'OS', 'OS']]));
  assert.deepEqual(describe(read), ['Mon 09:00-11:00 CN lab', 'Mon 11:00-12:00 OS', 'Mon 12:00-13:00 OS']);
});

test('a day with too many or too few cells is pointed out', () => {
  const { notes } = readTimetable(grid(['9:00-10:00', '10:00-11:00'], [['MON', 'OS'], ['TUE', 'OS', 'CN']]));
  assert.match(notes[0], /Compare the times on Monday/);
});

test('cells: rooms, batches, tutorials and what is not a class', () => {
  const read = (text) => readCell(text).classes?.map(({ label, isLab, room, batch }) => [label, isLab, room, batch]);
  assert.deepEqual(read('AI LAB [BSN-PG-LAB] (B1-RSH,B2-AG, B3-GAN)'), [['AI', true, 'BSN-PG-LAB', '']]);
  assert.deepEqual(read('CN LAB (B1) / AI LAB (B2)'), [['CN', true, '', 'B1'], ['AI', true, '', 'B2']]);
  assert.deepEqual(read('B1-CN LAB, B2-AI LAB'), [['CN', true, '', 'B1'], ['AI', true, '', 'B2']]);
  assert.deepEqual(read('DEV-T [405]'), [['DEV', false, '405', '']]);
  assert.deepEqual(read('AI/ML (204)'), [['AI/ML', false, '204', '']]);
  assert.deepEqual(read('<PE>'), [['PE', false, '', '']]);
  assert.deepEqual(read('Maths Room 201'), [['Maths', false, 'Room 201', '']]);
  for (const text of ['', '-', 'LUNCH', 'Tea Break', 'L U N C H B R E A K']) assert.equal(readCell(text).kind, 'empty', text);
  assert.equal(readCell('Library').kind, 'activity');
});

test('answers around the table, or without one, are handled', () => {
  assert.equal(parseGrid(`Here it is:\n\`\`\`json\n${JSON.stringify(BMSCE_GRID)}\n\`\`\``).rows.length, 6);
  assert.throws(() => parseGrid('{"header":["9:00-10:00"],"rows":[{"label":"MO'), /cut short/);
  assert.throws(() => parseGrid('{"header":[],"rows":[]}'), /no timetable to read/);
});

test('which messages go back to the timetable photo sent before', () => {
  const sent = 'Add the subjects and weekly classes from this timetable.';
  for (const message of ['read it again', 'some classes are missing', 'Try again please', 'the labs are missing']) assert.equal(wantsEarlierTimetable(message, sent), true, message);
  for (const message of ['now add these classes to my app', 'yes add it', 'put this timetable in my app']) assert.equal(wantsEarlierTimetable(message, 'What is in this timetable?'), true, message);
  for (const message of ['move the CN class to Monday', 'add a DBMS class at 10', 'mark me absent again', 'rename that subject', 'add my exams too', 'thanks']) assert.equal(wantsEarlierTimetable(message, sent), false, message);
  assert.equal(wantsEarlierTimetable('read it again', 'Import the results from this marksheet.'), false);
});

test('which photos are read as a timetable', () => {
  for (const request of ['Add the subjects and weekly classes from this timetable.', 'add subs and classes from this', 'add this', 'put this in my app']) assert.equal(isTimetablePhoto(request), true, request);
  for (const request of ['add my exam timetable', 'Import the results from this marksheet.', 'add my marks', 'what is in this picture?', 'mark attendance from this']) assert.equal(isTimetablePhoto(request), false, request);
});
