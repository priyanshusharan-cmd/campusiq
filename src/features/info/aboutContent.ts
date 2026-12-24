import type { InfoSection } from './components/InfoSections';

export const REPOSITORY = 'https://github.com/priyanshusharan-cmd/campusiq';

export const ABOUT_SECTIONS: readonly InfoSection[] = [
  {
    title: 'Why CampusIQ Exists',
    paragraphs: [
      'College information often lives in separate screenshots, notebooks and spreadsheets. CampusIQ brings schedules, attendance and academic progress into one place so you can see what is happening and make better day-to-day decisions.',
      'The goal is practical clarity: know which class is next, understand attendance against your own target, organise subjects and keep reviewed results together. Your institution remains the authority on official attendance, credits and results.',
    ],
  },
  {
    title: 'Home, Timetable and Subjects',
    paragraphs: [
      "Home shows the next class and whether you can skip it, then the rest of the day, your attendance and your grades. Everything else is in the menu behind your profile picture.",
      'The timetable supports Monday through Sunday, recurring weekly classes and one-off extra classes. Rooms and class types belong to individual classes, so a lecture and a lab can meet in different places. Subjects keep their name, code, credits, teacher, type, colour and icon.',
    ],
  },
  {
    title: 'Attendance with Context',
    paragraphs: [
      'Mark classes as attended, missed, cancelled or on holiday. Classes you never mark count as attended. Each subject shows how many classes you can miss, or must attend, to stay at your target.',
      'Changes for a whole day or a range of dates apply to every class in it. Check the dates before you confirm a month-wide change, especially if your institution applies a different attendance policy.',
    ],
  },
  {
    title: 'SGPA, CGPA and Estimates',
    paragraphs: [
      'Semester results keep each course with its credits, marks and grade points. SGPA is weighted by credits, and CGPA is worked out from your saved semesters using your grading setup.',
      'Grades also estimates what each subject needs for a target SGPA. Estimates are based on the data you entered. They are not a promise of a future result.',
    ],
  },
  {
    title: 'AI Is Optional',
    paragraphs: [
      'Ask questions in ordinary language, or turn on “Change my data” and attach a timetable or marksheet. Every change arrives as an editable proposal, and nothing is saved until you confirm.',
      'Use your own key for Gemma, Claude or ChatGPT, or run Gemma on your own computer through Ollama. You decide who is asked first and who takes over. Any of them can fail, reach a limit or misread an image, so always check the changes.',
    ],
  },
  {
    title: 'No Backend, by Design',
    paragraphs: [
      'CampusIQ has no server, sign-up or database of its own. Records live in app or browser storage on your device, and every calculation runs there. The web version is a static site on GitHub Pages; the Android and iOS apps are self-contained.',
      'The only network traffic is what you choose: AI requests go directly to the provider you selected, and exports go where you send them. The privacy policy explains the full data flow.',
    ],
  },
  {
    title: 'People and Technology',
    paragraphs: [
      'Created by Priyanshu Sharan, a computer science student at BMS College of Engineering, Bangalore. CampusIQ placed 3rd at Hacktoberfest 2026.',
      'Built with Expo, React Native, TypeScript and Zustand. References to Google, Gemma, Anthropic, Claude, OpenAI, ChatGPT and Ollama identify the tools involved; they do not imply endorsement by those organizations or by your college.',
    ],
  },
  {
    title: 'Feedback and Bug Reports',
    paragraphs: [
      'Useful feedback names the screen, the result you expected and a small example of the mismatch. For an import issue, describe the section or batch and the specific cell that was read incorrectly.',
      'Open an issue on GitHub. Remove student identifiers, private grades, signatures and API keys from any example you share.',
    ],
  },
];
