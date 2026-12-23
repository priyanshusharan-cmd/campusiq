const SOMETHING_ELSE = /\b(exams?|tests?|quiz(zes)?|vivas?|assignments?|homework|deadlines?|holidays?|calendar|events?|attendance)\b/i;
const TIMETABLE = /\b(time\s?table|schedule|class(es)?|subjects?|courses?|faculty|teachers?|labs?)\b/i;
const RESULTS = /\b(marks?|marksheet|grades?|sgpa|cgpa|results?)\b/i;
/** "Add this" says nothing about the photo. A timetable is what students photograph most. */
const JUST_ADD = /\b(add|import|save|put|read|scan|fill|upload)\b/i;

/** Whether a photo shows a weekly timetable, going by the request that came with it. */
export function isTimetablePhoto(request: string): boolean {
  if (SOMETHING_ELSE.test(request)) return false;
  return TIMETABLE.test(request) || (JUST_ADD.test(request) && !RESULTS.test(request));
}

/** "Read it again", "some classes are missing" and "try once more". */
const READ_AGAIN = /\b(again|once more|re-?(read|scan|do|try|import)|missing|missed|left out|not all|incomplete)\b/i;
/** "Now add these classes" and "put that timetable in my app", after a question about the photo. */
const ADD_FROM_PHOTO = /\b(add|import|save|put)\b.*\b(it|them|these|those|this|that|all|everything|time\s?table|photo|image|picture)\b/i;
/** A time, a day or a date is about one class, not about the whole photo. */
const ONE_CLASS = /\d|\b(mon|tues?|wednes|thurs?|fri|satur|sun)(day)?\b|\btomorrow\b/i;

/** Whether a message without a photo wants the timetable read from the one sent before. */
export function wantsEarlierTimetable(message: string, earlierRequest: string): boolean {
  if (SOMETHING_ELSE.test(message) || RESULTS.test(message) || ONE_CLASS.test(message)) return false;
  return READ_AGAIN.test(message) ? isTimetablePhoto(earlierRequest) : ADD_FROM_PHOTO.test(message) && TIMETABLE.test(`${message} ${earlierRequest}`) && !SOMETHING_ELSE.test(earlierRequest);
}
