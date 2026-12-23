import { addDays } from 'date-fns';
import { buildAcademicContext } from './contextBuilder';
import { calcCanMiss, calcNeedToAttend } from '@/lib/pureAttendanceUtils';
import { describeOutlook } from '@/lib/forecast';
import { formatPercent } from '@/lib/percent';
import { calcTargetSGPA } from '@/lib/gradeUtils';
import { formatDateShort, formatTime } from '@/lib/dateUtils';
import { getClassesOnDate, toDateString } from '@/lib/schedule';
import { useProfileStore } from '@/stores/useProfileStore';
import { useTimetableStore } from '@/stores/useTimetableStore';
import { getActiveSubjects } from '@/stores/useSubjectStore';
import { useAssignmentStore } from '@/stores/useAssignmentStore';

type AssistantSubject = { name: string; attendance: { percentage: number; present: number; totalClasses: number; target: number } };

/** One line per subject, the one that needs attention first, in the words the rest of the app uses. */
function describeAttendance(subjects: readonly AssistantSubject[]): string {
  const outlooks = subjects
    .map(({ name, attendance: { percentage, present, totalClasses, target } }) => ({
      name,
      margin: percentage - target,
      outlook: { percentage, totalClasses, target, canMiss: calcCanMiss(present, totalClasses, target), needToAttend: calcNeedToAttend(present, totalClasses, target) },
    }))
    .sort((a, b) => a.margin - b.margin);
  const safe = outlooks.filter(({ outlook }) => outlook.totalClasses > 0 && outlook.canMiss > 0).length;
  const lines = outlooks.map(({ name, outlook }) => `- **${name}:** ${outlook.totalClasses > 0 ? `${formatPercent(outlook.percentage, outlook.target)}, ` : ''}${describeOutlook(outlook).toLowerCase()}`);
  const answer = outlooks.length === 1 ? '' : safe === 0 ? "You can't skip a class in any subject right now.\n\n" : `You can skip a class in ${safe} of ${outlooks.length} subjects.\n\n`;
  return `${answer}${lines.join('\n')}\n\nClasses you didn't mark count as attended.`;
}

/** What it takes to reach a CGPA after this semester. */
function describeTarget(target: number, current: number, { requiredSGPA, isAchievable, maxPossibleCGPA }: ReturnType<typeof calcTargetSGPA>): string {
  const start = current > 0 ? `Your CGPA is ${current.toFixed(2)}. ` : '';
  if (!isAchievable) return `${start}A ${target} CGPA is out of reach this semester. The most you can get is ${maxPossibleCGPA.toFixed(2)}.`;
  return requiredSGPA <= 0 ? `${start}You keep a ${target} CGPA whatever you score this semester.` : `${start}For a ${target} CGPA you need an SGPA of ${requiredSGPA.toFixed(2)} this semester.\n\nGrades shows the marks each subject needs for it.`;
}

/** Answers from the saved data alone, for when no model is set up or reachable. */
export async function askLocalAssistant(query: string, _isAlreadyOffline = false): Promise<{ reply: string; isFallback: boolean }> {
  const context = buildAcademicContext();
  // Only this semester's subjects have attendance.
  const currentSubjects = context.subjects.flatMap(({ attendance, ...subject }) => (attendance ? [{ ...subject, attendance }] : []));
  const q = query.toLowerCase();
  let reply: string;
  if (/schedule|timetable|tomorrow|today|class.*next/.test(q)) {
    const date = toDateString(addDays(new Date(), q.includes('tomorrow') ? 1 : 0));
    const { entries, events } = useTimetableStore.getState();
    const semester = useProfileStore.getState().profile;
    const lines = getClassesOnDate(entries, date, { semester, events }).flatMap(({ subjectId, startTime, endTime, room }) => {
      const subject = getActiveSubjects().find(({ id }) => id === subjectId);
      return subject ? [`- ${formatTime(startTime)} to ${formatTime(endTime)}: ${subject.name}${room ? `, ${room}` : ''}`] : [];
    });
    reply = lines.length ? `Your classes on ${formatDateShort(date)}:\n\n${lines.join('\n')}` : `No classes are scheduled for ${formatDateShort(date)}.`;
  } else if (/attendance|miss|skip|bunk/.test(q)) {
    const mentioned = currentSubjects.filter(s => q.includes(s.name.toLowerCase()));
    const subjects = mentioned.length ? mentioned : currentSubjects;
    reply = subjects.length ? describeAttendance(subjects) : 'Add your subjects and classes first. Then I can tell you how many you can miss.';
  } else if (/assignment|deadline|due|task/.test(q)) {
    const assignments = useAssignmentStore.getState().assignments.filter(a => a.status !== 'completed');
    reply = assignments.length
      ? `Upcoming assignments:\n\n` + assignments.map(a => `- ${a.title}${a.dueDate ? `, due ${formatDateShort(a.dueDate)}` : ''}`).join('\n')
      : 'You have no pending assignments.';
  } else if (/target.*cgpa|reach.*cgpa|need.*sgpa|goal/.test(q)) {
    const targetMatch = q.match(/([0-9]+(?:\.[0-9]+)?)/);
    const targetVal = targetMatch ? parseFloat(targetMatch[1]) : 9.0;
    const currentCGPA = context.cgpa || 0;
    const completedCredits = context.semesters.reduce((sum, s) => sum + (s.sgpa != null ? s.totalCredits ?? 0 : 0), 0);
    const currentSemesterCredits = currentSubjects.reduce((sum, s) => sum + s.credits, 0) || 20;
    const res = calcTargetSGPA(currentCGPA, targetVal, completedCredits, currentSemesterCredits);
    reply = describeTarget(targetVal, currentCGPA, res);
  } else if (/grade|sgpa|cgpa|performance|summary/.test(q)) {
    reply = `Semester: ${context.currentSemester}\nCGPA: ${context.cgpa > 0 ? context.cgpa.toFixed(2) : 'Not entered yet'}\nSGPA: ${context.sgpa != null ? context.sgpa.toFixed(2) : 'Not entered yet'}\n\n` + currentSubjects.map(s => `${s.name} · ${s.credits} credits${s.grade ? ` · Grade ${s.grade}` : ''}`).join('\n') + '\n\nOpen Grades to see what you need for a target SGPA.';
  } else {
    reply = 'I can answer this kind of question from your saved data:\n\n- How many classes can I skip?\n- What classes do I have tomorrow?\n- Which assignments are due?\n- Can I reach a 9 CGPA?\n\nOpen questions need AI. Add a key in Settings.';
  }
  return { reply, isFallback: true };
}
