# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

College students in India, mostly engineering, checking their phone between classes. Their college enforces an attendance minimum (75% and 85% are typical) and grades on a 10-point SGPA/CGPA scale built from internal assessments (CIE, AAT, lab) and a semester end exam (SEE). They want an answer in a few seconds: is there a class next, can I skip it, what do I need in the exam.

Secondary: the same student on a laptop, setting up a timetable, importing a marksheet or planning a semester.

## Product Purpose

CampusIQ connects timetable, attendance and marks so a student can see what comes next and what it costs. It succeeds when a student opens it before a class and knows within seconds whether they can afford to miss it.

## Positioning

The answers are computed on the device from the student's own timetable, records and grading scheme: how many classes can still be missed per subject, how many must be attended to recover, what an exam needs to score for a target grade. No account, no backend. AI (Gemma, by the student's own Google key or their own Mac through Ollama) only proposes changes; the student reviews every row before anything is saved.

## Operating Context

- Opened many times a day for a few seconds each, one-handed, in corridors and classrooms, in daylight and at night.
- Timetables arrive as photos in group chats; results arrive as marksheets.
- Theory and lab attendance are separate concerns. Extra classes, holidays and cancelled days change the count.
- Runs on iOS, Android and the web (GitHub Pages, under the `/campusiq` base path). `/?demo=1` loads sample data.

## Capabilities and Constraints

- Phones: Kotlin 2.5 and Compose Multiplatform 1.13, in `kotlin/`. Web: Expo 57, React Native Web, React 19.2, Zustand. Persisted store names and shapes must stay readable: students already have data saved.
- Home, Timetable, Attendance and GPA are the four main destinations today. Structure may change; no feature may be lost.
- Home answers "what's next, and can I skip it?" first. Grades sit below. (Confirmed 22 Dec 2026.)
- On laptops the web app has a real desktop layout, and the phone-width view stays available as a choice. (Confirmed 22 Dec 2026.)
- Classes that were scheduled but never marked are counted as attended. The interface must say so.
- Credentials, security controls, sharing and app-wide resets stay outside chat control.
- Light and dark appearance, system-following, and a user-chosen accent colour are existing features.

## Brand Commitments

The product is called CampusIQ. Its logo is the campus in the morning, and at night in dark mode. The layered original for Apple's Icon Composer is `assets/images/AppIcon.icon`. Everything else about the look and structure is open. (Confirmed 22 Dec 2026.)

## Evidence on Hand

- 3rd place at Hacktoberfest 2026 (stated in the README).
- Sample data in `src/platform/demoData.web.ts`; screenshots of the old interface in `hacktoberfest-screenshots/`.
- No testimonials, user counts or benchmarks exist. Do not invent any.

## Product Principles

1. Answer first, then the numbers behind it.
2. Never show a number the student could misread as a promise. Say what it assumes.
3. A subject looks the same everywhere it appears.
4. Nothing is saved, deleted or sent without the student seeing exactly what.
5. Fast enough to use while walking.

## Accessibility & Inclusion

WCAG 2.2 AA contrast, 44pt touch targets, screen-reader labels on every control, status never carried by colour alone, reduced motion respected, layouts that survive larger text sizes.
