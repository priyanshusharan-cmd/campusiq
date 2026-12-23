/** What a cell of a timetable says. */
export interface CellClass {
  /** The course as printed, such as "CN" or "Computer Networks". */
  label: string;
  isLab: boolean;
  room: string;
  /** Set when a cell offers different classes to different batches. */
  batch: string;
}

export type CellContent = { kind: 'empty' } | { kind: 'activity'; label: string } | { kind: 'classes'; classes: CellClass[] };

const LAB = /\b(lab|laboratory|practicals?)\b/i;
const NOT_A_CLASS = /^((short|tea|coffee|lunch) )?(break|recess|lunch|interval|free( period)?|nil|x|[-–.]+)$/i;
/** Letters printed one below the other, as in "B R E A K". */
const SPELLED_OUT = /^(?:[A-Z]\s+){2,}[A-Z]$/;
/** What students attend without it being a course. */
const ACTIVITY = /\b(seminar|workshop|proctor|mentor(ing)?|library|sports|placement|counsell?ing|club|assembly|activity|activities|remedial|self study)\b/i;
/** "(B1)", "(Batch 2)" and "B1:" in front of a class. A list such as "(B1-RSH, B2-AG)" is one class for all of them. */
const BATCH = /\(\s*(?:batch\s*[-:]?\s*)?([A-Z]{0,2}\d{1,2})\s*\)|^\s*(?:batch\s*)?([A-Z]?\d)\s*[-:–]\s*(?=[A-Z])/i;

export const isLabText = (text: string) => LAB.test(text);

/** Splits at commas and slashes, but not inside brackets. */
function splitOutsideBrackets(text: string): string[] {
  const parts = [''];
  let depth = 0;
  for (const letter of text) {
    if ('[('.includes(letter)) depth++;
    if ('])'.includes(letter)) depth = Math.max(0, depth - 1);
    if (depth === 0 && '/,;|+&'.includes(letter)) parts.push('');
    else parts[parts.length - 1] += letter;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** One class of a cell: "CN LAB [LAB-SH] (B1-RKM, B2-PN)". */
function readClass(text: string): CellClass {
  const batch = text.match(BATCH);
  const square = text.match(/\[([^\]]*)\]/)?.[1].trim();
  const round = [...text.matchAll(/\(([^)]*)\)/g)].map(([, inside]) => inside.trim());
  let label = text.replace(BATCH, ' ').replace(/\[[^\]]*\]|\([^)]*\)|[<>]/g, ' ');
  // "Room 201" and "LH-3" are places even without brackets.
  const roomInText = label.match(/\b(?:room|rm|hall|lh)\s*[-.:]?\s*\w*\d\w*\b/i)?.[0];
  if (roomInText) label = label.replace(roomInText, ' ');
  label = label
    .replace(new RegExp(LAB, 'gi'), ' ')
    // "DEV-T" and "CN (L)" are the tutorial and the lecture of the same course.
    .replace(/[-–/]\s*[LTP]\s*$/i, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,:.–-]+|[\s,:.–-]+$/g, '');
  const roundRoom = round.find((inside) => /^(?:room|rm|r|hall|lh|lab)?\s*[-.:]?\s*\d{3,4}\w?$/i.test(inside));
  return { label, isLab: isLabText(text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')), room: square ?? roundRoom ?? roomInText ?? '', batch: (batch?.[1] ?? batch?.[2] ?? '').toUpperCase() };
}

export function readCell(printed: string): CellContent {
  const text = printed.replace(/\s+/g, ' ').trim();
  if (!text || NOT_A_CLASS.test(text) || SPELLED_OUT.test(text)) return { kind: 'empty' };
  if (ACTIVITY.test(text)) return { kind: 'activity', label: text };
  // "CN LAB (B1) / AI LAB (B2)" is a choice. "AI/ML" is one name.
  const parts = splitOutsideBrackets(text);
  const isChoice = parts.length > 1 && parts.every((part) => BATCH.test(part));
  const classes = (isChoice ? parts.map(readClass) : [{ ...readClass(text), batch: '' }]).filter(({ label }) => label !== '');
  return classes.length > 0 ? { kind: 'classes', classes } : { kind: 'empty' };
}
