import { addDays } from 'date-fns';
import { buildAcademicContext } from './contextBuilder';
import { calcCanMiss } from '@/lib/pureAttendanceUtils';
import { calcTargetSGPA } from '@/lib/gradeUtils';
import { formatDateShort, formatTime } from '@/lib/dateUtils';
import { getClassesOnDate, toDateString } from '@/lib/schedule';
import { useProfileStore } from '@/stores/useProfileStore';
import { useTimetableStore } from '@/stores/useTimetableStore';
import { getActiveSubjects } from '@/stores/useSubjectStore';
import { useAssignmentStore } from '@/stores/useAssignmentStore';

// Deterministic calculations used only when no model is reachable.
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
    reply = subjects.length ? subjects.map(s => {
      const { percentage, present, totalClasses, target } = s.attendance;
      if (totalClasses === 0) return `${s.name}: No classes recorded yet. Add a timetable or mark attendance to get an estimate.`;
      const canMiss = calcCanMiss(present, totalClasses, target);
      return `${s.name}: ${percentage}% (${present}/${totalClasses} classes), target ${target}%. ${canMiss > 0 ? `You can miss ${canMiss} more ${canMiss === 1 ? 'class' : 'classes'} while meeting your target.` : 'Attend your upcoming classes to meet or maintain your target.'}`;
    }).join('\n\n') + '\n\nUnmarked past classes count as present, matching the attendance tracker.' : 'Add a subject and record attendance to see your attendance analysis.';
  } else if (/assignment|deadline|due|task/.test(q)) {
    const assignments = useAssignmentStore.getState().assignments.filter(a => a.status !== 'completed');
    reply = assignments.length
      ? `Upcoming assignments:\n\n` + assignments.map(a => `• ${a.title}${a.dueDate ? ` (Due: ${a.dueDate})` : ''} · Priority: ${a.priority}`).join('\n')
      : 'You have no pending assignments.';
  } else if (/target.*cgpa|reach.*cgpa|need.*sgpa|goal/.test(q)) {
    const targetMatch = q.match(/([0-9]+(?:\.[0-9]+)?)/);
    const targetVal = targetMatch ? parseFloat(targetMatch[1]) : 9.0;
    const currentCGPA = context.cgpa || 0;
    const completedCredits = context.semesters.reduce((sum, s) => sum + (s.sgpa != null ? s.totalCredits ?? 0 : 0), 0);
    const currentSemesterCredits = currentSubjects.reduce((sum, s) => sum + s.credits, 0) || 20;
    const res = calcTargetSGPA(currentCGPA, targetVal, completedCredits, currentSemesterCredits);
    reply = `Target CGPA: ${targetVal}\nCurrent CGPA: ${currentCGPA.toFixed(2)}\nCompleted Credits: ${completedCredits}\nCurrent Semester Credits: ${currentSemesterCredits}\n\nRequired SGPA: ${res.requiredSGPA.toFixed(2)}\nAchievable: ${res.isAchievable ? 'Yes' : 'No (exceeds max 10.0 grade point)'}\nMax achievable CGPA this semester: ${res.maxPossibleCGPA.toFixed(2)}`;
  } else if (/grade|sgpa|cgpa|performance|summary/.test(q)) {
    reply = `Semester: ${context.currentSemester}\nCGPA: ${context.cgpa > 0 ? context.cgpa.toFixed(2) : 'Not entered yet'}\nSGPA: ${context.sgpa != null ? context.sgpa.toFixed(2) : 'Not entered yet'}\n\n` + currentSubjects.map(s => `${s.name} · ${s.credits} credits${s.grade ? ` · Grade ${s.grade}` : ''}`).join('\n') + '\n\nOpen Grades to see what you need for a target SGPA.';
  } else {
    reply = 'I can calculate attendance insights, show your schedule, check assignments, and calculate your target CGPA. Try “How many classes can I skip?”, “What classes do I have tomorrow?”, “Can I reach 9 CGPA this semester?”, or “Show my academic summary”. For other questions, configure Gemma API or your Mac in Settings.';
  }
  return { reply, isFallback: true };
}
