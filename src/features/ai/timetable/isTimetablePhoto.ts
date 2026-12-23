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
