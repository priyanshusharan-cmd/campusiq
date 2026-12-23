import { toDateString } from '@/lib/schedule';
import { useProfileStore } from '@/stores/useProfileStore';
import { useSubjectStore } from '@/stores/useSubjectStore';
import { parseGrid, TIMETABLE_PROMPT, timetableGridSchema } from '../timetable/grid';
import { draftFromTimetable } from '../timetable/importTimetable';
import { isTimetablePhoto, wantsEarlierTimetable } from '../timetable/isTimetablePhoto';
import { academicActionSchema, actionCount, cleanTimetableProposal, collegeHoursOf, constrainSubjectImport, editableFields, marksheetActionSchema, parseActionDraft, subjectActionsForReview, type AcademicActionDraft, type ActionSnapshot } from './actionDraft';
import { askCampusIQAI, type AIImage, type AIProgress, type AIReply, type AIRequestOptions } from './aiService';
import { actionSnapshot } from './applyAcademicActions';
import { getChangePrompt } from './changePrompt';
import type { AIConversationTurn } from './conversation';
import { getMarksheetPrompt } from './marksheetPrompt';

interface ChangeRequest {
  query: string;
  image?: AIImage;
  history: AIConversationTurn[];
  signal?: AbortSignal;
  onProgress?: (progress: AIProgress) => void;
  /** Changes the student is still checking. */
  pendingDraft?: AcademicActionDraft;
  snapshot: ActionSnapshot;
  semester: number;
}

type PreparedReply = AIReply & { draft: AcademicActionDraft };

const MAX_SAVED_STATE = 48_000;
/** "I'm preparing your timetable" without any rows is a promise, not a change. */
const PROMISE = /(?:prepar(?:ing|e)|will (?:add|update|import|present)|i['’]ll (?:add|update|import|present)|review (?:step|in the next)|for your review)/i;
const CORRECTION = /\b(time|times|am|pm|fix|correct|change|update|revise|check)\b/i;

const isOnlyPromise = (draft: AcademicActionDraft) => actionCount(draft) === 0 && PROMISE.test(draft.message);
const parseReply = ({ reply }: AIReply) => cleanTimetableProposal(parseActionDraft(reply));

/** What the AI needs to know to change saved records: their ids and the fields it may edit. */
function describeSavedState(snapshot: ActionSnapshot): string {
  const subjects = useSubjectStore.getState().subjects.map(({ id, name, code, faculty, description, room, shortName, type, color, icon, semesterId, credits }) => ({ id, name, code, faculty, description, room, shortName, type, color, icon, semester: semesterId, credits }));
  const { entries, assignments, exams, events, preferences } = snapshot;
  const profile = snapshot.profile ? Object.fromEntries(editableFields.profile.map((field) => [field, snapshot.profile?.[field]])) : null;
  const state = JSON.stringify({ subjects, entries, assignments, exams, events, profile, preferences });
  if (state.length > MAX_SAVED_STATE) throw new Error('You have too much saved data for one request. Make this change on its own screen.');
  return state;
}

/** The AI copies the table, and the app works out subjects, days and times from the copy. */
async function importTimetable({ query, image, signal, onProgress, snapshot, semester }: ChangeRequest): Promise<PreparedReply> {
  const reply = await askCampusIQAI(query, image, onProgress, { structuredInstruction: TIMETABLE_PROMPT, structuredSchema: timetableGridSchema, isExtraction: true, signal });
  const grid = parseGrid(reply.reply);
  const target = String(grid.semester ?? semester);
  const saved = snapshot.subjects.filter(({ semesterId }) => semesterId === target);
  return { ...reply, draft: draftFromTimetable(grid, { request: query, semester, saved, collegeHours: collegeHoursOf(snapshot) }) };
}

async function importMarksheet({ query, image, history, signal, onProgress, pendingDraft, snapshot }: ChangeRequest, wantsRows: boolean): Promise<PreparedReply> {
  const instruction = getMarksheetPrompt({
    semesters: snapshot.semesters.map(({ number, sgpaSubjects }) => ({ number, courses: sgpaSubjects })),
    pendingResults: pendingDraft?.results ?? [],
    schema: marksheetActionSchema,
  });
  const options: AIRequestOptions = { structuredInstruction: instruction, structuredSchema: marksheetActionSchema, isExtraction: true, history, signal };
  const reply = await askCampusIQAI(query, image, onProgress, options);
  const draft = parseReply(reply);
  if (!isOnlyPromise(draft) && (!wantsRows || draft.results.length > 0)) return { ...reply, draft };

  const missing = 'Your last answer left out the rows of the courses. Return every readable course in "results" now, also those that are not saved yet. A semester total does not replace them.';
  const second = await askAgain(() => askCampusIQAI(query, image, onProgress, { ...options, structuredInstruction: `${instruction}\n${missing}` }), draft, signal);
  if (!wantsRows || second.results.length > 0) return { ...reply, draft: second };
  return { ...reply, draft: { ...second, reportedSgpa: null, reportedCredits: null, message: 'I could only read the semester total, not the courses, so nothing was changed. Choose a photo that shows the whole table, straight and sharp.' } };
}

async function prepareChanges({ query, image, history, signal, onProgress, pendingDraft, snapshot, semester }: ChangeRequest): Promise<PreparedReply> {
  const now = new Date();
  const instruction = getChangePrompt({ today: toDateString(now), weekday: (now.getDay() + 6) % 7, semester, savedState: describeSavedState(snapshot), pendingDraft });
  const options: AIRequestOptions = { structuredInstruction: instruction, structuredSchema: academicActionSchema, history, signal };
  const reply = await askCampusIQAI(query, image, onProgress, options);
  const draft = parseReply(reply);
  if (isOnlyPromise(draft)) {
    const missing = `Your last answer only announced the changes: "${draft.message}" Put them in the lists now. If a fact is really missing, ask only for that fact.`;
    return { ...reply, draft: await askAgain(() => askCampusIQAI(query, image, onProgress, { ...options, structuredInstruction: `${instruction}\n${missing}` }), draft, signal) };
  }
  if (actionCount(draft) === 0 && pendingDraft && CORRECTION.test(query)) {
    return { ...reply, draft: { ...pendingDraft, message: "I couldn't make that correction, so your changes are as they were. Tap the row to change it yourself." } };
  }
  return { ...reply, draft };
}

/** One more try for an answer without changes. The first answer is kept when that fails too. */
async function askAgain(ask: () => Promise<AIReply>, first: AcademicActionDraft, signal?: AbortSignal): Promise<AcademicActionDraft> {
  let draft = first;
  try {
    draft = parseReply(await ask());
  } catch (error) {
    if (signal?.aborted) throw error;
  }
  return isOnlyPromise(draft) ? { ...draft, message: "The AI described the changes but didn't prepare them, so nothing was changed. Try again, or ask for a smaller part." } : draft;
}

/** Only the student can confirm which course a lab belongs to, never the AI. */
function keepConfirmedLabs(draft: AcademicActionDraft, pendingDraft?: AcademicActionDraft): AcademicActionDraft {
  const classes = draft.classes.map((entry) => {
    const confirmed = pendingDraft?.classes.find((previous) => previous.mappingConfirmed && previous.subject === entry.subject && (!entry.sourceLabel || entry.sourceLabel === previous.sourceLabel || entry.sourceLabel === previous.mappedFrom));
    return { ...entry, mappedFrom: confirmed?.mappedFrom ?? '', mappingConfirmed: confirmed !== undefined };
  });
  return { ...draft, classes };
}

/** The photo to read a timetable from: the one just sent, or the one before when the message is about it. */
function findTimetablePhoto({ query, image, history, pendingDraft }: ChangeRequest): AIImage | undefined {
  if (image) return !pendingDraft && isTimetablePhoto(query) ? image : undefined;
  const earlier = history.findLast((turn) => turn.role === 'user' && turn.image);
  return earlier?.image && wantsEarlierTimetable(query, earlier.content) ? earlier.image : undefined;
}

const WANTS_CHANGE = /\b(add|import|save|update|put|do|yes|yeah|apply)\b/i;
const NAMES_MARKSHEET = /marks?\s*(card|sheet)|marksheet|grade\s*card/i;
const ONLY_TOTAL = /\b(only|just)\s+(?:the\s+)?(?:total|sgpa|cgpa)\b|\b(?:set|save|update)\s+(?:the\s+)?sgpa\s+(?:to\s+)?\d/i;

/** Asks the AI for changes and brings them into the shape the review works with. Nothing is saved. */
export async function prepareAcademicActions(query: string, image?: AIImage, history: AIConversationTurn[] = [], signal?: AbortSignal, onProgress?: (progress: AIProgress) => void, pendingDraft?: AcademicActionDraft): Promise<PreparedReply> {
  const semester = useProfileStore.getState().profile?.currentSemester ?? 1;
  const snapshot = actionSnapshot();
  const request: ChangeRequest = { query, image, history, signal, onProgress, pendingDraft, snapshot, semester };
  const forReview = (draft: AcademicActionDraft) => constrainSubjectImport(query, subjectActionsForReview(draft, snapshot, draft.semester ?? semester));

  const timetablePhoto = findTimetablePhoto(request);
  if (timetablePhoto) {
    const prepared = await importTimetable({ ...request, image: timetablePhoto });
    return { ...prepared, draft: forReview(prepared.draft) };
  }

  const recent = [query, ...history.slice(-8).map(({ content }) => content)].join(' ');
  const isAboutClasses = /\b(timetable|schedule|classes)\b/i.test(query);
  const isMarksheet = !isAboutClasses && (NAMES_MARKSHEET.test(recent) || /\b(sgpa|cgpa|results?)\b/i.test(recent) || (pendingDraft?.results.length ?? 0) > 0);
  const wantsRows = NAMES_MARKSHEET.test(recent) && WANTS_CHANGE.test(query) && !ONLY_TOTAL.test(query);
  const prepared = isMarksheet ? await importMarksheet(request, wantsRows) : await prepareChanges(request);
  return { ...prepared, draft: forReview(keepConfirmedLabs(prepared.draft, pendingDraft)) };
}
