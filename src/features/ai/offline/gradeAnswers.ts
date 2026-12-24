import { planCgpa } from '@/features/academics/cgpaPlan';
import { describeExpected, describeGoal, describeProjection, withArticle } from '@/features/academics/gradeWords';
import { planSemester } from '@/features/academics/semesterPlan';
import { sortByExpected, type SubjectNeeds } from '@/features/academics/subjectNeeds';
import { formatMarks } from '@/lib/assessments';
import { formatEstimate } from '@/lib/sgpaProjection';
import { countOf } from '@/lib/subjectData';
import type { College } from './college';
import type { Asked } from './understand';

const NO_CREDITS = 'Add the credits of your subjects first. Then I can work out what you need.';

const chosen = ({ courses }: Asked, college: College) => (courses.length > 0 ? courses : college.courses).map(({ needs }) => needs);
const bold = ({ subject }: SubjectNeeds) => `**${subject.name}:**`;
/** "the final exam", or the marks of several tests. */
const whereFrom = ({ lastTest }: SubjectNeeds) => (lastTest ? ` in the ${lastTest.toLowerCase()}` : ' in the tests still to come');

const getPassing = ({ options }: SubjectNeeds) => options.filter(({ grade }) => grade.gradePoints > 0);

/** What one grade takes, or why it is not a question any more. */
function describeOption(needs: SubjectNeeds, letter: string, { scheme }: College): string {
  const { options, open } = needs;
  const [lowest, best] = [options[0].grade, options[options.length - 1].grade];
  if (open === 0) return `all marks are in, and it is ${withArticle(best.gradeLetter)}`;
  const wanted = letter === 'pass' ? getPassing(needs)[0] : options.find(({ grade }) => grade.gradeLetter === letter);
  if (wanted) return wanted.needed === 0 ? 'Already Safe' : `${formatMarks(wanted.needed)} of ${formatMarks(open)}${whereFrom(needs)}`;
  const points = scheme.boundaries.find(({ gradeLetter }) => gradeLetter === letter)?.gradePoints ?? Infinity;
  return points < lowest.gradePoints ? `already better, with ${withArticle(lowest.gradeLetter)}` : `out of reach. The most you can still get is ${withArticle(best.gradeLetter)}`;
}

export function answerGradeNeeds(asked: Asked, college: College): string {
  const subjects = chosen(asked, college);
  const { grade } = asked;
  if (grade) {
    const goal = grade === 'pass' ? 'To pass' : `For ${withArticle(grade)}`;
    if (subjects.length === 1) return `${goal} in **${subjects[0].subject.name}**: ${describeOption(subjects[0], grade, college)}.`;
    return `${goal} you need:\n\n${sortByExpected(subjects).map((needs) => `- ${bold(needs)} ${describeOption(needs, grade, college)}`).join('\n')}`;
  }
  if (subjects.length === 1) {
    const [needs] = subjects;
    if (needs.open === 0) return `All marks of **${needs.subject.name}** are in: ${describeExpected(needs).text}, ${describeExpected(needs).letter}.`;
    const lines = [...getPassing(needs)].reverse().map((option) => `- **${option.grade.gradeLetter}:** ${option.needed === 0 ? 'Already Safe' : `${formatMarks(option.needed)} of ${formatMarks(needs.open)}`}`);
    return `What each grade needs in **${needs.subject.name}**${whereFrom(needs)}:\n\n${lines.join('\n')}`;
  }
  return `To pass you need:\n\n${sortByExpected(subjects).map((needs) => `- ${bold(needs)} ${describeOption(needs, 'pass', college)}`).join('\n')}\n\nName a grade or a subject to see more, such as "What do I need for an A?"`;
}

export function answerTargetSgpa({ gpa = 8 }: Asked, { courses, projection }: College): string {
  if (projection.best === null) return NO_CREDITS;
  if (projection.basis === 'final') return `This semester is finished, with an SGPA of ${projection.value?.toFixed(2)}.`;
  if (gpa > projection.best) return `An SGPA of ${gpa} is out of reach now. The most you can still get is ${formatEstimate(projection.best)}.`;
  const plan = planSemester(courses.map(({ needs }) => needs), gpa, 'even');
  const lines = plan.goals.map(({ needs, goal }) => {
    const { text, letter } = describeGoal(needs, goal);
    return `- ${bold(needs)} ${text} ${letter}`;
  });
  return `For an SGPA of ${gpa}, score at least:\n\n${lines.join('\n')}\n\nThis spreads the work evenly. Grades also shows the easiest way.`;
}

export function answerTargetCgpa({ gpa = 8 }: Asked, { courses, projection, earlierResults: results, cgpa }: College): string {
  const credits = courses.reduce((sum, { subject }) => sum + subject.credits, 0);
  if (credits === 0 || projection.best === null) return NO_CREDITS;
  const start = cgpa > 0 ? `Your CGPA is ${cgpa.toFixed(2)}. ` : '';
  const { status, requiredSgpa, highestCgpa } = planCgpa({ results, credits, target: gpa, bestSgpa: projection.best });
  if (status === 'outOfReach') return `${start}A CGPA of ${gpa} is out of reach this semester. The most you can get is ${highestCgpa.toFixed(2)}.`;
  if (status === 'safe') return `${start}You keep a CGPA of ${gpa} whatever you score this semester.`;
  return `${start}For a CGPA of ${gpa} you need an SGPA of ${requiredSgpa.toFixed(2)} this semester. Ask "What do I need for ${requiredSgpa.toFixed(1)} SGPA?" to see the marks.`;
}

export function answerGrades(asked: Asked, college: College): string {
  if (asked.courses.length === 1) {
    const [{ needs }] = asked.courses;
    const { text, letter } = describeExpected(needs);
    const standing = needs.open === 0 || !needs.expected ? '' : ` ${formatMarks(needs.secured)} of 100 are safe, and ${formatMarks(needs.possible)} are still possible.`;
    return `**${needs.subject.name}**: ${text}${needs.expected ? `, ${letter}` : ''}.${standing}`;
  }
  const { cgpa, projection, earlierResults } = college;
  const totals = [
    cgpa > 0 ? `Your CGPA is ${cgpa.toFixed(2)}${earlierResults.length > 0 ? ` after ${countOf(earlierResults.length, 'semester')}` : ''}.` : 'No semester results are saved yet, so there is no CGPA.',
    projection.value === null ? '' : `${projection.basis === 'final' ? 'Your SGPA' : 'Your expected SGPA'} is ${projection.basis === 'final' ? projection.value.toFixed(2) : formatEstimate(projection.value)}, ${describeProjection(projection)}.`,
  ].filter(Boolean);
  const lines = sortByExpected(chosen(asked, college)).map((needs) => {
    const { text, letter } = describeExpected(needs);
    return `- ${bold(needs)} ${text}${needs.expected ? `, ${letter}` : ''}`;
  });
  return [totals.join(' '), lines.join('\n')].filter(Boolean).join('\n\n');
}

/** The subject with the best or worst marks. */
export function answerMarksRanking({ best }: Asked, college: College): string {
  const marked = sortByExpected(college.courses.map(({ needs }) => needs)).filter(({ expected }) => expected !== null);
  if (marked.length === 0) return 'No marks are saved yet. Add them in Grades by tapping a subject.';
  const needs = best ? marked[0] : marked[marked.length - 1];
  const { text, letter } = describeExpected(needs);
  return `Your ${best ? 'best' : 'lowest'} marks are in **${needs.subject.name}**: ${text}, ${letter}.`;
}
