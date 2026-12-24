import type { ClassType } from '@/types';
import { shiftDate, type College, type CollegeSubject } from './college';
import { findCourses } from './findCourses';
import { findDate, type PartOfDay, type Week } from './findDate';
import { correctSpelling } from './spelling';

/** What a question is about. */
export type Topic =
  | 'greeting'
  | 'thanks'
  | 'abilities'
  | 'teacher'
  | 'room'
  | 'credits'
  | 'target'
  | 'holidays'
  | 'semester'
  | 'target-cgpa'
  | 'target-sgpa'
  | 'grade-needs'
  | 'free'
  | 'what-if'
  | 'percent-needs'
  | 'record'
  | 'skip-day'
  | 'next-class'
  | 'last-class'
  | 'ranking'
  | 'attendance'
  | 'grades'
  | 'schedule'
  | 'overview'
  | 'subjects'
  /** Needs an AI. */
  | 'open';

export interface Asked {
  topic?: Topic;
  courses: CollegeSubject[];
  date?: string;
  week?: Week;
  days?: number;
  part?: PartOfDay;
  minute?: number;
  /** How many classes. */
  count?: number;
  /** A target such as 80, or an SGPA or CGPA such as 8.5. */
  percent?: number;
  gpa?: number;
  /** "A", or "pass" for whatever is enough to pass. */
  grade?: string;
  /** Only labs or only lectures. */
  type?: ClassType;
  /** The first or last class of a day, or when it starts and ends. */
  edge?: 'first' | 'last';
  /** Asks what happens after attending, not after missing. */
  attends: boolean;
  /** Asks for the best subject, not the worst. */
  best: boolean;
  /** Asks for marks, not attendance. */
  isAboutMarks: boolean;
  /** Says "it" or "that class", which stands for the subject before. */
  pointsBack: boolean;
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

const SKIP = /\b(skip|miss|bunk|leave)(s|es|ed|ped|ing|ping)?\b|\b(be|am|is|stay) absent\b|\b(don'?t|do not|not|never) (go|attend|come)\b/;
/** "Should I go tomorrow?" is the same question the other way round. */
const SHOULD_GO = /\b(should|must|do) i (really )?(have to |need to )?(go|attend|come)\b/;
const ATTENDANCE = /\b(attendance|attended|attend|percentage|percent|shortage|safe)\b|%/;
const GRADES = /\b(grade|grades|marks?|result|results|performance|score|scores|[sc]?gpa|cie|see|internals?|externals?|finals?|final exam|exam|exams)\b/;
const CLASSES = /\b(class|classes|lectures?|labs?|timetable|schedule|time ?table|college)\b/;
const NEEDS = /\b(need|needed|require|required|get|score|reach|secure|for|pass)\b/;
/** Looks at classes that are over, so "Friday" is the last one. */
const LOOKS_BACK = /\b(did|was|were|have|had|has) (i|we|my)\b|\b(i|we) (missed|attended|skipped|bunked|was|were)\b/;

/** Asks for something new to be written or explained, which saved data can't answer. */
const OPEN_QUESTION = /\b(write|essay|explain|solve|summari[sz]e|define|derive|translate|poem|story|joke|program|study plan|plan for|difference between|formula|notes on|teach me)\b/;

const countWords = (text: string): number => text.trim().split(/\s+/).length;
const readNumbers = (text: string): string => text.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (word) => String(NUMBER_WORDS[word]));
const toNumber = (match: RegExpExecArray | null): number | undefined => {
  const value = match?.slice(1).find((group) => group !== undefined);
  return value === undefined ? undefined : Number(value);
};

/** "an A", "grade B+" or "for S". A letter in small print counts only after "an" or "grade", so "a class" is not a grade. */
function findGrade(original: string, { scheme }: College): string | undefined {
  if (/\bpass(ing)?\b/i.test(original)) return 'pass';
  const letters = scheme.boundaries.map(({ gradeLetter }) => gradeLetter);
  const named = /\b(?:an?|grade|get|for|score)\s+([A-Z][A-Z+]?\+?)(?![A-Za-z0-9])/.exec(original)?.[1] ?? /\b(?:an|grade)\s+([a-z]\+?)(?![a-z0-9])/i.exec(original)?.[1]?.toUpperCase() ?? /\ba\s+([b-dop]\+?)(?=\s+(?:in|grade|for)\b|\s*\?|\s*$)/i.exec(original)?.[1]?.toUpperCase();
  return letters.find((letter) => letter.toUpperCase() === named);
}

function findTopic(text: string, asked: Asked): Topic | undefined {
  const { courses, date, week, days, part, minute, count, percent, gpa, grade } = asked;
  const hasDay = date !== undefined || week !== undefined || days !== undefined;
  const skips = SKIP.test(text);
  if (OPEN_QUESTION.test(text)) return 'open';
  const length = countWords(text);
  if (length <= 3 && /^\s*(hi|hello|hey|yo|good (morning|afternoon|evening))\b/.test(text)) return 'greeting';
  if (length <= 6 && /^\s*(ok(ay)?,? |great,? |cool,? )?(thanks|thank (you|u)|thx|ok|okay|cool|nice|great)\b/.test(text) && courses.length === 0 && !hasDay) return 'thanks';
  if (/\bwhat can you (do|answer)\b|^(can|could|will) (you|u) help\b|^help\b|\bhow do you work\b/.test(text)) return 'abilities';
  if (/\b(teach|teaches|teacher|teachers|professors?|prof|faculty|sir|madam|maam)\b|\bwho (takes|handles)\b/.test(text)) return 'teacher';
  if (/\btargets?\b/.test(text) && gpa === undefined) return 'target';
  if (/\bcredits?\b/.test(text)) return 'credits';
  if (/\bholidays?\b/.test(text)) return 'holidays';
  if (/\bsemester\b.*\b(end|ends|over|start|starts|begin|begins|finish|left|long)\b|\b(end|start|last day) of (the |this |my )?semester\b|\b(when|how (many|long)).*\bsemester\b/.test(text) && !GRADES.test(text)) return 'semester';
  if (gpa !== undefined) return /\bcgpa\b/.test(text) ? 'target-cgpa' : 'target-sgpa';
  if (/\b(free|gaps?|breaks?)\b/.test(text)) return 'free';
  if (/\b(below|under|less than|worst|lowest|weakest|low|danger|risk|risky|short|careful|focus|study)\b|\b(best|highest|strongest|safest|top)\b/.test(text)) return 'ranking';
  if (percent !== undefined && !GRADES.test(text)) return 'percent-needs';
  if (grade !== undefined || (GRADES.test(text) && NEEDS.test(text) && !skips && !ATTENDANCE.test(text) && !/\b(cgpa|sgpa|gpa)\b/.test(text))) return 'grade-needs';
  if (count !== undefined && (skips || /\battend(ing)?\b|\bgo to\b/.test(text))) return 'what-if';
  if (LOOKS_BACK.test(text) && (skips || /\b(attended|attend|absent|present|marked)\b/.test(text))) return 'record';
  if (/\b(where|room|which hall)\b/.test(text)) return 'room';
  if ((skips || SHOULD_GO.test(text)) && hasDay) return 'skip-day';
  if (SHOULD_GO.test(text)) return 'attendance';
  if (skips || ATTENDANCE.test(text)) return 'attendance';
  if (/\b(last|previous)\b.*\b(class|lecture|lab)\b/.test(text) && !hasDay) return 'last-class';
  if (/\bnext (class|lecture|lab|one)\b|\bwhat'?s next\b|\bwhat is next\b|\bnext\b.*\bclass\b/.test(text) || (/\b(when|next)\b/.test(text) && courses.length > 0 && !hasDay)) return 'next-class';
  if (GRADES.test(text)) return 'grades';
  if (/\b(subjects?|courses?)\b/.test(text) && !hasDay) return 'subjects';
  if (CLASSES.test(text) || week !== undefined || (hasDay && /\b(have|do|what|whats|plan|when|on)\b/.test(text)) || part !== undefined || minute !== undefined) return 'schedule';
  return undefined;
}

/** Reads one question on its own. */
export function understand(question: string, college: College): Asked {
  const ownWords = new Set(college.courses.flatMap(({ subject }) => subject.name.toLowerCase().match(/[a-z]+/g) ?? []));
  const text = readNumbers(correctSpelling(question.toLowerCase().replace(/[’‘]/g, "'"), ownWords));
  const { rest, ...when } = findDate(text, college.now, LOOKS_BACK.test(text));
  const courses = findCourses(question, college.courses);
  // "Database Lab" is a subject of its own, so "lab" does not narrow it down.
  const type = /\blabs?\b/.test(rest) ? 'lab' : /\blectures?\b/.test(rest) ? 'lecture' : undefined;
  const grade = findGrade(question, college);
  const percent = toNumber(/(\d{1,3}(?:\.\d+)?)\s*(?:%|percent)/.exec(rest));
  const gpa = toNumber(/(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:[cs]?gpa)|[cs]?gpa\s*(?:of|to|above|over|as|at|is|=)?\s*(\d{1,2}(?:\.\d+)?)/.exec(rest));
  const count = toNumber(/(?:^|[^\d.])(\d{1,2})(?![\d.%]|\s*(?:percent|[cs]?gpa|marks))/.exec(rest.replace(/[a-z]+\d+\w*/g, ' '))) ?? (/\bthe next (class|one)\b|\b(another|a) class\b/.test(rest) ? 1 : undefined);

  const asked: Asked = {
    ...when,
    courses,
    type: courses.some(({ subject }) => /\blab\b/i.test(subject.name)) ? undefined : type,
    edge: /\b(first|starts?|begins?)\b/.test(rest) ? 'first' : /\b(last|ends?|finish|over|until|till)\b/.test(rest) ? 'last' : undefined,
    count: percent === undefined && gpa === undefined ? count : undefined,
    percent,
    gpa: gpa !== undefined && gpa <= 10 ? gpa : undefined,
    grade,
    attends: /\b(attend|attending|go to|go)\b/.test(rest) && !SKIP.test(rest),
    best: /\b(best|highest|strongest|safest|top)\b/.test(rest),
    isAboutMarks: (GRADES.test(text) && !ATTENDANCE.test(text)) || /\bstudy\b/.test(text),
    pointsBack: /\b(it|that|this) ?(class|one|subject|course)?\b/.test(rest.replace(/\b(this|next) (week|semester)\b/g, ' ')),
  };
  return { ...asked, topic: findTopic(text, asked) };
}

const CONTINUES = /^\s*(and|also|then|so|ok|okay|what about|how about|what if)\b/i;
const SHORT_QUESTION = 4;

/** "And tomorrow?" keeps the topic of the question before, and "Can I skip it?" its subject. */
function continueFrom(previous: Asked, next: Asked, question: string, today: string): Asked {
  const hasNews = next.courses.length > 0 || next.date !== undefined || next.week !== undefined || next.days !== undefined || next.count !== undefined || next.percent !== undefined || next.gpa !== undefined || next.grade !== undefined || next.part !== undefined || next.minute !== undefined;
  const isShort = countWords(question) <= SHORT_QUESTION;
  const continues = CONTINUES.test(question);
  if (previous.topic && /\b(day after|next day)\b/.test(question.toLowerCase()) && next.date === undefined) return { ...previous, date: shiftDate(previous.date ?? today, 1), week: undefined, days: undefined };
  if (next.topic === undefined || (continues && (next.topic === previous.topic || (next.topic === 'schedule' && isShort)))) {
    if (!hasNews || !previous.topic || !(continues || isShort)) return next;
    const hasDay = next.date !== undefined || next.week !== undefined || next.days !== undefined;
    return {
      ...previous,
      courses: next.courses.length > 0 ? next.courses : previous.courses,
      date: hasDay ? next.date : previous.date,
      week: hasDay ? next.week : previous.week,
      days: hasDay ? next.days : previous.days,
      part: next.part ?? (hasDay ? undefined : previous.part),
      minute: next.minute ?? (hasDay ? undefined : previous.minute),
      count: next.count ?? previous.count,
      percent: next.percent ?? previous.percent,
      gpa: next.gpa ?? previous.gpa,
      grade: next.grade ?? previous.grade,
    };
  }
  return next.pointsBack && next.courses.length === 0 ? { ...next, courses: previous.courses } : next;
}

/** "CN" or "tell me about CN", but not "what is an operating system". */
function asksForOverview(question: string, { courses }: Asked): boolean {
  if (courses.length === 0) return false;
  if (/^\s*(how (is|are|am)|how'?s|tell me about|show( me)?|about|what about)\b/i.test(question)) return true;
  return countWords(question) <= courses.length + SHORT_QUESTION - 1 && !/^\s*(what|who|why|how)\b/i.test(question);
}

/** A question without a topic of its own can still name a subject or a day. */
function completeTopic(asked: Asked, question: string): Asked {
  if (asked.topic) return asked;
  if (asked.date !== undefined || asked.week !== undefined) return { ...asked, topic: 'schedule' };
  return asksForOverview(question, asked) ? { ...asked, topic: 'overview' } : asked;
}

/** Reads the last question in the light of the ones before it. */
export function understandChat(questions: readonly string[], college: College): Asked {
  const [first, ...later] = questions;
  const last = later.reduce((previous, question) => continueFrom(previous, understand(question, college), question, college.today), understand(first, college));
  return completeTopic(last, questions[questions.length - 1]);
}
