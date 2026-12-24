import { answerAttendance, answerPercentNeeds, answerRanking, answerRecord, answerSkipDay, answerWhatIf } from './attendanceAnswers';
import { answerFree, answerHolidays, answerLastClass, answerNextClass, answerRoom, answerSchedule } from './classAnswers';
import { readCollege, type College } from './college';
import { answerCredits, answerOverview, answerSemester, answerSubjects, answerTarget, answerTeacher, suggestQuestions } from './detailAnswers';
import { answerGradeNeeds, answerGrades, answerMarksRanking, answerTargetCgpa, answerTargetSgpa } from './gradeAnswers';
import { understandChat, type Asked, type Topic } from './understand';

export interface OfflineReply {
  reply: string;
  /** False when the question needs an AI. */
  isUnderstood: boolean;
}

const ANSWERS: Record<Exclude<Topic, 'open'>, (asked: Asked, college: College) => string> = {
  greeting: (_asked, college) => `Hi! Ask me about your classes, attendance or grades. For example:\n\n${suggestQuestions(college)}`,
  abilities: (_asked, college) => `I answer from your saved data, without internet. For example:\n\n${suggestQuestions(college)}\n\nI can also mark attendance and holidays, such as "I missed my classes today". You check it before it is saved.`,
  thanks: () => "You're welcome!",
  teacher: answerTeacher,
  room: answerRoom,
  credits: answerCredits,
  target: answerTarget,
  holidays: answerHolidays,
  semester: answerSemester,
  'target-cgpa': answerTargetCgpa,
  'target-sgpa': answerTargetSgpa,
  'grade-needs': answerGradeNeeds,
  free: answerFree,
  'what-if': answerWhatIf,
  'percent-needs': answerPercentNeeds,
  record: answerRecord,
  'skip-day': answerSkipDay,
  'next-class': answerNextClass,
  'last-class': answerLastClass,
  ranking: (asked, college) => (asked.isAboutMarks ? answerMarksRanking(asked, college) : answerRanking(asked, college)),
  attendance: answerAttendance,
  grades: answerGrades,
  schedule: answerSchedule,
  overview: answerOverview,
  subjects: answerSubjects,
};

/** Older questions rarely matter for a follow-up. */
const REMEMBERED = 6;

/** Answers from the saved data alone, for when no AI is set up or reachable. `earlier` are the questions before, oldest first. */
export function askOffline(question: string, earlier: readonly string[] = [], now = new Date()): OfflineReply {
  const college = readCollege(now);
  const asked = understandChat([...earlier.slice(-REMEMBERED), question], college);
  if (!asked.topic || asked.topic === 'open') return { reply: `${asked.topic ? 'That needs an AI. From your saved data' : "I didn't understand that one."} I can answer questions like:\n\n${suggestQuestions(college)}`, isUnderstood: false };
  if (college.courses.length === 0 && asked.topic !== 'greeting' && asked.topic !== 'abilities') return { reply: 'Add your subjects and classes first. Then I can answer questions about them.', isUnderstood: true };
  return { reply: ANSWERS[asked.topic](asked, college), isUnderstood: true };
}
