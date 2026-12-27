# Moving CampusIQ to Kotlin

CampusIQ moves from TypeScript (React Native, Expo) to Kotlin Multiplatform with Compose Multiplatform, in this repository. Android and iPhone get one shared Kotlin app. No feature and no saved data may be lost.

The Kotlin app lives in [`kotlin/`](../kotlin) and is the released phone app since version 2.0.0, build 4. It took the place of the TypeScript app that had the same version, build 3. The web app stays in TypeScript, in [`src/`](../src).

## Status

Phases 0 to 7 and the release are done. Open:

- [ ] A week of daily use on a real Android phone and a real iPhone. Everything so far ran on an emulator and simulators
- [ ] TalkBack, VoiceOver and 1.5× text size on every screen
- [ ] The new "can I skip the next class?" widget
- [ ] Phase 8, the web, and removing the TypeScript phone code

Tested on an emulator and a simulator: installing over the released TypeScript 2.0.0 kept every mark (153), class (18), subject (5), result, setting, chat and the AI key, with the same numbers on Home.

## Known differences

- Pasting a photo into a chat is an entry in its + menu, not a paste from the keyboard.
- The profile photo is cropped in the app's own sheet.
- There is no crash screen. After a crash the phone closes the app, and it opens again with the last saved data.
- Text that only starts like *italic* or `code` keeps its first and last letter. The TypeScript app cuts them off.
- A proposed change to a field that can't be changed no longer shows an internal ID.

The boxes below are the plan as it was written.

## Rules for the move

1. **The current app is the specification.** When the two differ, the Kotlin app is wrong, unless the difference is written down here.
2. **Saved data is only ever copied, never moved or deleted.** Going back to the old app must stay possible.
3. **Tests move with the code.** A file counts as ported when its tests pass in Kotlin.
4. **Both apps run on the same input and must agree.** See [Tests](#tests).
5. **No feature work in the TypeScript app during the move**, apart from fixes. Each fix is made in both.
6. [DESIGN.md](../DESIGN.md) stays in force: the words, the look and the accessibility rules carry over as they are.

## Tools

| Tool | Version | Why this one |
| --- | --- | --- |
| Kotlin | 2.5.0 | Current stable |
| Compose Multiplatform | 1.13.0 | Current stable |
| Android Gradle Plugin | 9.4.1 | The newest that Kotlin 2.5.0 supports, although 9.5 exists |
| Gradle | 9.8.1 | The newest that Kotlin 2.5.0 supports, although 9.9 exists |
| Android SDK | compile 37.1, target 36, minimum 24 | Compose 1.13 needs 37.1 to compile |
| iOS | minimum 16.4 | As in the current app |

Raise Kotlin, the Android plugin and Gradle together, and check the [compatibility guide](https://kotlinlang.org/docs/multiplatform/multiplatform-compatibility-guide.html) first.

## Structure

```
kotlin/
  core/         Rules, calculations and saved data. No screens, no Compose.
    commonMain    Shared by every platform
    androidMain   Reading the old app's data, secure storage, reminders
    iosMain       The same for iPhone
  app/          Screens in Compose, shared by Android and iPhone
  androidApp/   The Android package, later also the widget
  iosApp/       The Xcode project, later also the widget
```

`core` is separate so that its tests run in seconds without a phone, and so that widgets can use it without loading any screen.

| Today | In Kotlin |
| --- | --- |
| `src/types`, `src/lib`, logic files in `src/features` | `core` packages `model`, `schedule`, `attendance`, `grading`, `today` |
| Zustand stores | One `AppData` value, changed by plain functions, held in a `StateFlow` |
| AsyncStorage | A file per store with the same names and shapes |
| `date-fns` | `kotlinx-datetime` |
| `src/theme`, `src/components` | `app` packages `theme`, `ui`, `sky` |
| `expo-router` | Navigation Compose, with the same `campusiq://` links |
| `react-native-reanimated`, gesture handler | Compose animation and gestures |
| `react-native-svg` | Compose `Canvas` and vector images |
| `fetch`, streaming answers | Ktor client |
| `expo-secure-store` | Android Keystore, iOS Keychain |
| `expo-notifications` | `AlarmManager` and `NotificationManager`; `UNUserNotificationCenter` |
| `expo-local-authentication` | `BiometricPrompt`; `LAContext` |
| `expo-image-picker`, `expo-document-picker`, `expo-sharing`, `expo-print` | Each platform's own picker, share sheet and print dialog |
| `expo-haptics` | Compose haptics |

## Saved data

This is the part that can hurt students, so it was checked in the source of the installed libraries, not from memory.

### Updating in place works

An update keeps a student's data only when the new app has the same identity and the same signature.

- **App ID:** `com.priyanshusharan.campusiq` on both platforms. Unchanged.
- **Android signature:** releases are signed with the `debug.keystore` from Expo's project template (SHA-256 `FA:C6:17:45:…:3B:9C`). The Kotlin release must use the same file, or Android refuses the update and students would have to uninstall, which deletes their data.
- **Version code:** 4 or higher. The current one is 3.
- **iPhone:** students sign the app themselves with AltStore or Sideloadly. The same bundle ID and the same Apple ID keep the data.

> **Known weakness, not new:** that keystore is public, because it ships with Expo. Anyone can sign an app that Android accepts as an update of CampusIQ. Changing it means every student has to export, reinstall and restore. Decide this separately from the move.

- **iPhone window:** iOS remembers across updates how an app opens its window. The scene is therefore declared in `Info.plist`, under the name the old app uses, `Default Configuration`. Without that an update opened a black screen.

### Where the old app keeps things

| Data | Android | iPhone |
| --- | --- | --- |
| All stores | SQLite file `databases/RKStorage`, table `catalystLocalStorage`, columns `key` and `value` | `Library/Application Support/com.priyanshusharan.campusiq/RCTAsyncLocalStorage_V1/manifest.json`. Values over 1024 characters are `null` there and sit in a file beside it, named with the MD5 of the key |
| AI keys | Preferences `SecureStore`, entry `key_v1-<name>`: JSON with `ct`, `iv`, `tlen`. AES-GCM with the Keystore key `AES/GCM/NoPadding:key_v1:keystoreUnauthenticated` | Keychain, generic password, service `app:no-auth`, account `<name>` |
| Daily backups | `files/Backups/CampusIQ-YYYY-MM-DD.json` | `Documents/Backups/`, visible in the Files app |
| Profile photo | `files/avatar-<time>.jpg` | `Documents/avatar-<time>.jpg`. The saved path is out of date after an update, so look it up by file name |

Key names: `campusiq.google-api-key`, `campusiq.claude-api-key`, `campusiq.openai-api-key`.

### Stores

Every value is `{"state": …, "version": n}`.

| Name | Holds | Upgrade on reading |
| --- | --- | --- |
| `subject-storage` | Subjects | Semester IDs become plain numbers, "elective" becomes theory, double-counted lab marks are cleared |
| `campora-timetable-storage` | Classes, holidays | Version 0 also marked exam days; they become holidays |
| `attendance-storage` | Attendance marks | – |
| `academic-storage` | Semesters, results, grade scale | – |
| `profile-storage` | Profile | – |
| `settings-storage` | Settings, version 4 | Unknown fields and old AI keys are dropped; two AI switches become an ordered list |
| `assignment-storage`, `exam-storage` | Lists from old versions | Kept, although no screen shows them |
| `campusiq-chats` | Past chats | – |

### First start of the Kotlin app

1. Look for Kotlin data. If there is some, use it and stop.
2. Read the old stores. Never write to them.
3. Upgrade and check them in memory.
4. Write the Kotlin files, read them back and compare the counts.
5. If a store can't be read, keep its text in a rescue file and say so. Never start with an empty app and no message.
6. Copy the AI keys, the photo and the scheduled reminders. Cancel the old reminders, or each class would remind twice.

The old files stay for at least two releases.

## Features

A feature is done when it works on both phones, in light and dark, at 1.5× text size, and with TalkBack and VoiceOver.

### Phase 1: rules and calculations

- [x] Times, dates and which classes happen on a day (`schedule`, `classTime`, `dateUtils`)
- [x] Attendance: percentage, misses left, recovery, unmarked classes (`attendanceUtils`, `subjectAttendance`)
- [x] Forecast words and weather (`forecast`, `percent`)
- [x] Grading: components, best-of tests, projections, SGPA and CGPA (`gradingEngine`, `gradeUtils`, `sgpaProjection`)
- [x] Scorecards and semester results (`scorecardRows`, `semesterResults`)
- [x] Subject pages: history, trend, recovery, what if (`features/attendance`)
- [x] Finals and CGPA planner (`semesterPlan`, `cgpaPlan`, `subjectNeeds`, `gradeWords`)
- [ ] The rest of `features/academics`: `sgpaEffect`, `resultGrade`, `barKey`, drafts
- [x] Home headline and sun position (`dayHeadline`)
- [ ] Timetable layout, free time, day changes (`features/timetable`)
- [ ] Class, subject, profile, marks and grading forms
- [ ] Reminder planning (`reminderPlan`)
- [ ] Reports (`pdfGenerator`, `performanceReport`, `analyticsReport`)
- [ ] BMSCE subject lists (`presets/bmsce`)

### Phase 2: saved data

- [x] Shapes of every store, and their upgrades
- [x] Marking classes, whole days and holidays; removing subjects with everything that belongs to them
- [x] Reading `RKStorage` on Android and the manifest on iPhone
- [x] Saving, with the rescue copy for unreadable files
- [ ] Telling the student when a store could not be read or a change is not saved
- [ ] The profile photo and the reminders of the old app
- [ ] AI keys in the Keystore and Keychain
- [ ] Backup: export, restore with undo, a copy a day for a week
- [ ] Share and import subjects or a timetable (`features/transfer`)
- [ ] Delete all data

### Phase 3: theme and building blocks

- [x] Colours, contrast, subject colours
- [x] Figtree in five weights, text styles, spacing, custom accent colour, the 70 line icons
- [x] Sky scene on Home by day, evening and night, weather icons, tower clock
- [ ] Sky scene in cloud and rain, and on wide screens; the subject icons from Ionicons
- [ ] The 35 components in `src/components/ui` and 17 in `src/components/form`
- [ ] Tab bar, side navigation for wide screens, menu drawer, swipe back
- [ ] Toast with undo, confirmation dialogs, leaving a form with changes

### Phase 4: main screens

- [ ] **Home:** next class, can I skip it, mark it, the rest of the day, tomorrow, totals
- [ ] **Timetable:** day, week and month, free time, holidays, moving and cancelling classes
- [ ] **Attendance:** overall answer, subjects by urgency, a day's marks
- [ ] **Subject:** answer, forecast strip, calendar, what if, trend, past classes, own target, theory and lab apart
- [ ] **Grades:** this semester, finals planner, all semesters, CGPA planner, scorecard editor

### Phase 5: forms, setup, settings

- [ ] First start: semester, subjects, restore a backup
- [ ] Add and edit classes, labs, extra classes and subjects, with conflict warnings
- [ ] Import subjects from a preset or a file
- [ ] Profile, photo, semester dates, finishing a semester
- [ ] Marking rules, grade scale, pass mark, attendance goals, college timings
- [ ] Appearance, accent colour, week start, haptics, app lock, reminders
- [ ] Analytics, reports, about, privacy

### Phase 6: assistant

- [ ] Google, Claude, OpenAI and Ollama, asked in the student's order, with streaming, stopping and retries
- [ ] Answers without AI (`offline`)
- [ ] Reading a timetable or marksheet photo
- [ ] Proposals, the review screen, problems, saving
- [ ] Past chats, photo paste

### Phase 7: phone features

- [ ] Class reminders
- [ ] Face ID, Touch ID and fingerprint lock
- [ ] PDF report, share sheet, file and photo pickers
- [ ] App icons (light, dark, tinted; adaptive on Android), splash screen, `campusiq://` links
- [ ] *New:* a "can I skip the next class?" widget, in Glance on Android and SwiftUI on iPhone

### Phase 8: web

The web app stays in TypeScript until the phones are released. Compose for the web draws the page on a canvas, so before deciding, build Home with it and compare the download size, first load on a phone, screen readers, text selection and `/?demo=1`.

- Good enough: port the 32 `.web` files and read the same `localStorage` names on the same address.
- Not good enough: keep the TypeScript web app and share the rules with it from `core`, compiled to JavaScript.

### Phase 9: release

- [ ] Kotlin tests on every push
- [ ] `release.yml` builds the APK and the unsigned IPA from `kotlin/`
- [ ] README, manual, privacy policy and licences brought up to date
- [ ] Remove the TypeScript phone code in a commit of its own

## Tests

The TypeScript app has 414 tests in 38 files. Each ends up in one of three places:

- **Rules and data** are ported to `core/src/commonTest`.
- **Browser behaviour** (`web-*`, `gemma-image-drop`) follows the decision in phase 8.
- **Checks of the JavaScript project itself** (`dependency-security`, `compiled-hooks`) end with it.

Ported tests only cover the cases somebody thought of. So [`kotlin/parity/generate.mjs`](../kotlin/parity/generate.mjs) also runs the real TypeScript on thousands of generated timetables, marks and grades and saves the answers. `ParityTest` then expects the same answers from Kotlin.

```bash
node kotlin/parity/generate.mjs
```

```bash
cd kotlin && ./gradlew :core:jvmTest
```

Checked so far with the semester saved on a simulator by version 2.0.0 (153 marks, 18 classes, 5 subjects): both phones import it into identical files, no field is lost or changed, and the TypeScript app reads those files with the same numbers. That was a copy in the development app. Updating a real installation is still to be tested.

## Risks

| Risk | What prevents it |
| --- | --- |
| Students lose data in the update | Copy only, compare counts, rescue files, old files kept. Tested by updating a real old install on both phones |
| Numbers differ slightly | Rounding and number text follow JavaScript (`Numbers.kt`); parity tests |
| Dates shift by a day | Dates are kept as `YYYY-MM-DD` without a time zone, as today |
| The app feels foreign on iPhone | Swipe back, sheets, scrolling, text fields and VoiceOver are checked on a real iPhone at the end of phase 3, before most screens exist |
| The assistant changes data in new ways | Same proposal format and checks; all 58 tests in `gemma-actions` ported first |
| The move stalls halfway | The current app stays releasable the whole time |

## Switching over

All of these, on a real Android phone and a real iPhone:

- [ ] Every box above is ticked, or its removal is agreed and written down
- [ ] Rule, data and parity tests pass
- [ ] Installing over version 2.0.0 with a full semester keeps every subject, class, mark, result, setting, chat, photo, reminder and AI key
- [ ] A backup from the old app restores in the new one, and the other way round
- [ ] Starting the app and scrolling Home are no slower than today, measured on the same phone
- [ ] A week of daily use without a wrong number
