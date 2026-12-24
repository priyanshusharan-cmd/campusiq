/** Forgives small spelling mistakes, so that "attendence tommorow" is understood. */

/** The words questions about college are made of. */
const KNOWN_WORDS: readonly string[] = [
  'attendance', 'attend', 'attended', 'absent', 'present', 'percent', 'percentage', 'cancelled', 'cancel', 'holiday', 'holidays', 'missed', 'missing', 'skipped', 'skipping', 'bunked', 'bunking',
  'timetable', 'schedule', 'class', 'classes', 'lecture', 'lectures', 'morning', 'afternoon', 'evening', 'today', 'tomorrow', 'yesterday', 'week', 'semester', 'finish',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'subject', 'subjects', 'course', 'courses', 'credit', 'credits', 'teacher', 'teaches', 'professor', 'faculty', 'grade', 'grades', 'marks', 'score', 'finals', 'final', 'result', 'results', 'worst', 'lowest', 'highest', 'target',
];
const KNOWN = new Set(KNOWN_WORDS);
const SHORTEST_CHECKED = 5;

/** How many letters have to be added, removed, replaced or swapped with their neighbour. */
export function countMistakes(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_unused, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const replaced = rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, replaced);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** One slip in a short word, two in a long one. */
export const isSameWord = (typed: string, word: string): boolean =>
  typed === word || (typed.length >= SHORTEST_CHECKED && typed[0] === word[0] && countMistakes(typed, word) <= (Math.min(typed.length, word.length) >= 8 ? 2 : 1));

/** Corrects the words of a question. Words of the student's own subjects stay as they are. */
export function correctSpelling(text: string, ownWords: ReadonlySet<string>): string {
  return text.replace(/[a-z]+/g, (word) => (KNOWN.has(word) || ownWords.has(word) ? word : (KNOWN_WORDS.find((known) => isSameWord(word, known)) ?? word)));
}
