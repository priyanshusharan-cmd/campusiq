<a id="readme-top"></a>

<div align="center">

<img src="assets/readme/hero.svg" alt="CampusIQ. What's next, and can I skip it?" width="100%" />


<br />

**A college companion that turns scattered timetables, attendance records and marksheets into one clear picture of student life — with an assistant that uses your own AI key, or a model on your own computer.**

<br />

![Kotlin](https://img.shields.io/badge/Kotlin_Multiplatform-2.5-7F52FF?style=for-the-badge&logo=kotlin&logoColor=white)
![Compose](https://img.shields.io/badge/Compose_Multiplatform-1.13-4285F4?style=for-the-badge&logo=jetpackcompose&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![AI](https://img.shields.io/badge/AI-Gemma_·_Claude_·_ChatGPT-1C66CC?style=for-the-badge)
![Ollama](https://img.shields.io/badge/Local_AI-Ollama-111111?style=for-the-badge&logo=ollama&logoColor=white)
![License](https://img.shields.io/badge/License-View_only-10B981?style=for-the-badge)

![Platforms](https://img.shields.io/badge/platforms-iOS_·_Android_·_Web-7C5CFC?style=flat-square)
![Tests](https://img.shields.io/badge/tests-mocked_AI_·_no_quota-34D399?style=flat-square)
![Deploy](https://img.shields.io/github/actions/workflow/status/priyanshusharan-cmd/campusiq/pages.yml?style=flat-square&label=web%20deploy&logo=github)
![Stars](https://img.shields.io/github/stars/priyanshusharan-cmd/campusiq?style=flat-square&color=FCD34D)

<br />

[**Download**](#-download) · [**Why**](#-why-campusiq) · [**Screenshots**](#-screenshots) · [**Features**](#-built-around-your-semester) · [**User Manual**](docs/USER_MANUAL.md) · [**Privacy**](docs/PRIVACY_POLICY.md) · [**Terms**](docs/TERMS_AND_CONDITIONS.md)

<br />

<img src="assets/readme/award.svg" alt="3rd place at Hacktoberfest 2026" width="100%" />

</div>

<br />

## 📥 Download

<div align="center">

[![Android APK](https://img.shields.io/badge/Android-Download_APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/priyanshusharan-cmd/campusiq/releases/latest)
[![iOS IPA](https://img.shields.io/badge/iOS-Download_IPA-000000?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/priyanshusharan-cmd/campusiq/releases/latest)
[![Web App](https://img.shields.io/badge/Web-Open_App-7C5CFC?style=for-the-badge&logo=googlechrome&logoColor=white)](https://priyanshusharan-cmd.github.io/campusiq)
[![Latest release](https://img.shields.io/github/v/release/priyanshusharan-cmd/campusiq?style=for-the-badge&color=F59E0B&label=latest)](https://github.com/priyanshusharan-cmd/campusiq/releases/latest)

</div>

| Platform | How to install |
| :--- | :--- |
| 🤖 **Android** | Download the `.apk` from the [latest release](https://github.com/priyanshusharan-cmd/campusiq/releases/latest), open it and allow *install unknown apps*. Updates install over the top and keep your data. |
| 🍎 **iPhone / iPad** | Download the unsigned `.ipa` and install it with [AltStore](https://altstore.io) or [Sideloadly](https://sideloadly.io) using your Apple ID. |
| 🌐 **Web** | Open **[priyanshusharan-cmd.github.io/campusiq](https://priyanshusharan-cmd.github.io/campusiq)**, no install needed. You can also run the `web.zip` from a release on your own computer. |

> [!NOTE]
> **No backend, no account, no bundled AI key.** Every build is self-contained: your data stays on your device, and AI only runs when you add your own key or connect your own computer. New to the app? Read the **[user manual →](docs/USER_MANUAL.md)**

Every release is built automatically on GitHub's runners by the [Release workflow](.github/workflows/release.yml), straight from the source in this repository.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 💡 Why CampusIQ

Every semester starts the same way: a timetable as a blurry photo in a group chat, attendance tracked in your head, and an SGPA you only find out about when results drop. College apps are usually built for the institution, not the student.

CampusIQ is built the other way round. It connects the practical parts of college life — **the class you need to attend, the attendance target you want to hold, and the grades you are working toward** — and answers the questions students actually ask:

> *“Can I skip tomorrow's lab?”* · *“How many classes do I need to get back to 75%?”* · *“What do I need in the externals to hit an 8.5?”* · *“Can you just read my timetable screenshot and set everything up?”*

Add information by hand, or let AI prepare an import from a photo — then **review every row before anything is saved**.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 📱 Screenshots

<p align="center"><strong>Your college day as a forecast: sun means you can skip, rain means don't miss it.</strong></p>

<table>
  <tr><th>What's next, and can I skip it?</th><th>Your day</th><th>Every subject's forecast</th></tr>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" alt="Home at 10:42 AM: the next class, whether it can be skipped, and the rest of the day under a morning sky" width="230" /></td>
    <td align="center"><img src="docs/screenshots/timetable.png" alt="Timetable day view with classes on a timeline and the time now" width="230" /></td>
    <td align="center"><img src="docs/screenshots/attendance.png" alt="Attendance with one overall figure and each subject as sun, cloud or rain" width="230" /></td>
  </tr>
</table>

<details>
<summary><strong>🌧️ Recover a subject · plan the finals · see the trend</strong></summary>
<br />

<table>
  <tr><th>How each class brings you back</th><th>What the finals need</th><th>All semesters</th></tr>
  <tr>
    <td align="center"><img src="docs/screenshots/subject.png" alt="A subject below its target, with the percentage after each class attended" width="230" /></td>
    <td align="center"><img src="docs/screenshots/grades.png" alt="Expected SGPA with each subject and what it needs in the finals" width="230" /></td>
    <td align="center"><img src="docs/screenshots/semesters.png" alt="CGPA after three semesters with a trend and a CGPA planner" width="230" /></td>
  </tr>
</table>

</details>

<details>
<summary><strong>🌙 Dark mode, night and laptop</strong></summary>
<br />

<table>
  <tr><th>Evening</th><th>Attendance, dark</th><th>Grades, dark</th></tr>
  <tr>
    <td align="center"><img src="docs/screenshots/home-night.png" alt="Home at night, looking ahead to tomorrow" width="230" /></td>
    <td align="center"><img src="docs/screenshots/attendance-dark.png" alt="Attendance in dark mode" width="230" /></td>
    <td align="center"><img src="docs/screenshots/grades-dark.png" alt="Grades in dark mode" width="230" /></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/laptop.png" alt="Home on a laptop with side navigation, today's plan and what is coming up" width="720" /></p>

</details>

<sub>Screenshots show sample data. <a href="hacktoberfest-screenshots">Screens of the Hacktoberfest version →</a></sub>

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🧭 Built around your semester

| Area | What you can do |
| :--- | :--- |
| 🏠 **Home** | See the next class, whether you can skip it, the rest of today and what is coming up. |
| 🗓️ **Timetable** | Plan by day, week or month, with lectures, labs, rooms and one-off extra classes. Share it as a file. |
| 📚 **Subjects & classes** | Keep course details together and see every class under its subject. |
| ✅ **Attendance** | Know how many classes you can miss, how to recover, and what happens if you skip. Theory and lab are counted separately. |
| 📊 **SGPA & CGPA** | See your expected SGPA, keep every semester's results and follow your CGPA. |
| 🎯 **Finals planner** | Pick the SGPA you want and see the marks each subject needs, spread evenly or the easiest way. |
| ✨ **Ask** | Ask about your semester, or let AI read a timetable or marksheet photo for you to check. Past chats stay on your device. |
| 📤 **Reports & exports** | Save a PDF report, share your subjects or timetable, or export everything. |
| 🎨 **Personalization** | Light or dark, accent colour, subject colours and icons, college timings, targets and grading rules. |

Setup asks only for your semester. Grading setup matches your college's tests, exam marks and grade boundaries. On a laptop, the web app has a real desktop layout, and the phone view stays available in Settings.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## ✨ From a screenshot to a reviewable proposal

<img src="assets/readme/ai-pipeline.svg" alt="From a photo to your timetable: add a photo, ask, AI reads it, you check it, saved" width="100%" />

1. **Attach the source.** Choose a photo, use supported image paste, or paste/drop an image in the browser. JPEG, PNG and WebP images are supported up to 3 MB.
2. **Say what you need.** For example: *“Add the subjects and faculty from this timetable,”* *“Update my weekly classes,”* or *“Import this marksheet into Semester 3.”* No special command syntax is required.
3. **Turn on ⚡ Change my data** for app changes. The two photo starters do this for you, and ordinary questions don't need it.
4. **Review the proposal.** Check the semester, extracted fields, lecture/lab slots, suggested mappings and any unresolved conflicts. Date/time pickers make manual corrections explicit.
5. **Confirm and save.** The assistant prepares changes; the app validates and applies the reviewed proposal.

### 🛡️ Helpful automation, with the final say in your hands

| Behavior | Why it matters |
| :--- | :--- |
| **Reuses saved courses** through names, codes and unique abbreviations | No duplicate subjects after every import. |
| **Keeps lecture and lab sessions distinct**, with confirmation for suggested lab-to-course mappings | Theory and lab attendance stay separate and accurate. |
| **Checks ordered time headers** to resolve an unambiguous noon rollover when AM/PM is missing | `12, 1, 2` becomes afternoon only when the order proves it; ambiguous periods stay reviewable. |
| **Cleans exact duplicates and explicit time formats** without shifting a class to hide a real conflict | Real clashes are shown, never silently “fixed”. |
| **Puts the rows that need a look first** | You start with what matters instead of hunting for it. |
| **Replaces the selected semester's schedule** with weekly-only or weekly-plus-dated scope | You choose exactly how much gets overwritten. |
| **Imports marksheet course rows independently** of the current Subjects list, including printed zero-credit courses | Zero-credit courses are recorded but don't affect GPA weighting. |
| **Uses recent chat context and the latest shared image** for follow-ups | *“Now do the lab batches too”* just works, and past chats can be continued. |

Supported proposals also include class edits, attendance ranges, semester results, calendar exceptions and allowlisted profile/preference changes. **Credentials, security controls, sharing, app-wide resets and custom grading configuration stay outside chat control.**

> [!WARNING]
> **AI can make mistakes.** A section, batch, merged cell, faculty name or grading rule can be misread. CampusIQ leaves genuine ambiguities for review rather than claiming every document is understood perfectly. A chat explanation is not proof that data was saved.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🧮 The math behind the numbers

CampusIQ's academic engine lives in [`src/lib`](src/lib) as small, pure, testable functions. No AI is involved in these calculations: they run locally and give the same answer every time.

<details open>
<summary><strong>✅ Attendance</strong> — <code>src/lib/attendanceUtils.ts</code></summary>
<br />

| Question | Calculation |
| :--- | :--- |
| Current percentage | `present / total × 100`, shown as “–” until a class has been counted |
| Classes needed to reach target `T` | `⌈ (T × total − 100 × present) / (100 − T) ⌉` |
| Classes you can still miss | The largest number of extra absences that keeps you at or above `T` |
| *What if I miss / attend n?* | `simulateAttendance()` and `simulateAttending()` project the new percentage before you decide |

**Example:** 21 present out of 30 (70%) with a 75% target → `⌈(75×30 − 100×21) / 25⌉ = 6` classes in a row to get back on track.

</details>

<details>
<summary><strong>📊 SGPA, CGPA and targets</strong> — <code>src/lib/gradeUtils.ts</code></summary>
<br />

| Metric | Calculation |
| :--- | :--- |
| **SGPA** | `Σ(grade point × credits) / Σ credits` for the semester |
| **CGPA** | `Σ(SGPA × semester credits) / Σ credits` across completed semesters |
| **Required SGPA for a target CGPA** | `(target × credits after sem − current CGPA × completed credits) / this semester's credits`, flagged as unachievable above 10 |
| **CGPA → percentage** | `(CGPA − 0.75) × 10` (approximate, a common conversion) |

</details>

<details>
<summary><strong>🎯 What the finals need</strong> — <code>src/features/academics/semesterPlan.ts</code></summary>
<br />

Every subject starts at the lowest grade it can still get. **Easiest Way** then raises one grade at a time, always where a grade point costs the fewest marks, until the credit-weighted average reaches the SGPA you want. **Spread Evenly** finds the smallest share of the remaining marks that, scored in every subject, gets there. Marks you already have are never asked for again, and a target that is out of reach is said plainly.

</details>

GPA calculations use the configured grading scheme and reviewed data. **Projections are estimates, not official college results.**

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🤖 Bring your own AI

<img src="assets/readme/ai-providers.svg" alt="Who answers: Gemma, Claude, ChatGPT or your computer, in your order. If one is busy, the next one is asked" width="100%" />

Add any of these under **Settings → AI Settings** and put them in the order you like. If the first one is busy or can't answer, the next one is asked.

| Answers | What you need | What it costs |
| :--- | :--- | :--- |
| ☁️ **Gemma** | A Google AI Studio key | Free, with a daily limit |
| ☁️ **Claude** | An Anthropic API key with credit | Paid by the answer, you pick the model |
| ☁️ **ChatGPT** | An OpenAI API key with credit | Paid by the answer, you pick the model |
| 💻 **Your Computer** | Ollama with `gemma4:e4b-it-qat`, on the same Wi-Fi | Free |
| 📴 **Without AI** | Nothing | Free. It answers from your saved data and marks attendance, but can't read photos |

Requests go straight from your device to the provider that answers, and every answer says who gave it. A model on your computer is **not** a model on your phone. Usage charges can still apply after you stop an answer.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🚀 Run CampusIQ

CampusIQ is two apps that follow the same rules: the **phone apps** in Kotlin, in [`kotlin/`](kotlin), and the **web app** in TypeScript, in [`src/`](src).

### Prerequisites

| Tool | Notes |
| :--- | :--- |
| **JDK 21** | For the phone apps. Gradle comes with the project. |
| **Android Studio** | Android SDK 37.1. |
| **Xcode 27** | Only for the iPhone app, on a Mac. |
| **Node.js 22** | For the web app, and for the tests that compare both. |
| **Ollama** *(optional)* | Only to run Gemma on your own computer. |

### 1 · Install

```bash
git clone https://github.com/priyanshusharan-cmd/campusiq.git
cd campusiq
npm ci
```

### 2 · Start development

Android, on a connected phone or emulator:

```bash
cd kotlin && ./gradlew :androidApp:installDebug
```

The development app installs beside the released one, with data of its own.

For iPhone, open `kotlin/iosApp/CampusIQ.xcodeproj` in Xcode and press Run. It builds the Kotlin part by itself.

### 3 · Configure optional AI

Open **Settings → AI Settings**, choose a provider, add your key and tap **Save and Test**.

For Gemma on your own computer:

```bash
ollama pull gemma4:e4b-it-qat
OLLAMA_HOST=0.0.0.0:11434 ollama serve
```

Then enter the computer's address on your network, such as `192.168.1.52`, and keep it awake.

> [!CAUTION]
> Never make an Ollama server reachable from the internet. It has no password.

See [Setting up the assistant](docs/AI_SETUP.md) for the full guide.

### 4 · Browser preview

```bash
npm run build:web
npm run preview:web
```

A user-entered browser API key stays in page memory and clears on reload. The phone apps keep keys in the Android Keystore or the iOS Keychain. An HTTPS-hosted browser may block an HTTP connection to your local Mac; use a compatible local setup or the native app for that route.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🌐 Live on GitHub Pages

The web app is deployed automatically to **[GitHub Pages](https://priyanshusharan-cmd.github.io/campusiq/)** by the [Deploy web app](.github/workflows/pages.yml) workflow on every push to `main`. You can see the latest deploy under **Deployments → CampusIQ** in the sidebar.

| Step | What happens |
| :--- | :--- |
| 1 | `npm ci` and `npm run build:web` with the base path `/campusiq` |
| 2 | `index.html` is copied to `404.html` so in-app links survive a refresh |
| 3 | `dist/` is deployed to the **CampusIQ** environment |

It's static files only: no server, no database and no API key in the build. Want to host it yourself? Grab `web.zip` from any [release](https://github.com/priyanshusharan-cmd/campusiq/releases/latest). See the [deployment guide](docs/DEPLOYMENT.md).

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🔒 Privacy, plainly

| Stays on your device | Leaves your device (only when you use AI) |
| :--- | :--- |
| Timetable, subjects, attendance, grades, goals | Your message and recent chat context |
| All attendance and GPA calculations | Relevant saved academic information |
| Settings and preferences | Attached source images |
| Past chats and API keys | — sent **only** to the providers you set up, in your order |
| No bundled key: CampusIQ is bring-your-own-key only | |

Core academic records live in app/browser storage, and ordinary calculations run locally. AI requests go to the provider that answers: Google, Anthropic, OpenAI or your own computer. Each key is only sent to the company it belongs to.

Review what you attach, use a trusted endpoint, and keep credentials out of screenshots and commits. Provider policies govern provider-side processing and retention. Exports and backups create independent copies. The full [Privacy Policy](docs/PRIVACY_POLICY.md) (also in the app under *Menu → Privacy*) documents current storage, permissions, AI routing, key handling and deletion behavior.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🏗️ Architecture

One shared application serves iOS, Android and the browser. Academic calculations and saved records stay local; optional AI requests travel directly to the chosen provider. GitHub Pages serves the browser build without running a model or an application backend.

<img src="assets/readme/architecture.svg" alt="How CampusIQ works: data and calculations on your device, optional AI with your own key, and you check every change" width="100%" />

### How an import becomes saved data

| Stage | Responsibility |
| :--- | :--- |
| **1 · Source & context** | Send the selected image, request, relevant records and recent conversation to the chosen provider. |
| **2 · Extraction** | Request structured subject, class or result fields rather than relying on a prose promise. |
| **3 · Normalization** | Reuse matching subjects, clean exact duplicates and resolve uniquely ordered time headers. |
| **4 · Validation** | Identify missing fields, overlaps, ambiguous mappings and replacement scope before saving. |
| **5 · Review** | Let the student correct rows, approve suggested lab mappings and confirm the destination semester. |
| **6 · Apply** | Update the relevant stores after confirmation; saving uses a coordinated plan with rollback on failure. |

### Deployment and data boundaries

<img src="assets/readme/deployment.svg" alt="From code to your phone: GitHub builds the website and apps, and every browser and phone keeps its own data" width="100%" />

There is no shared hosted database or bundled public AI key. Each visitor has separate browser records and supplies their own key for cloud AI. A shared-key experience would need an additional backend with private credentials and usage controls. HTTPS browser access to local Ollama depends on browser security and endpoint configuration.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🧰 Tech stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=kotlin,androidstudio,gradle,swift,ts,react,nodejs,github&theme=dark" alt="Kotlin, Android Studio, Gradle, Swift, TypeScript, React, Node.js, GitHub" />
</p>

### Phone apps

| Layer | Technology | Role in CampusIQ |
| :--- | :--- | :--- |
| **Language** | Kotlin 2.5, Multiplatform | One code base for Android and iPhone, down to the rules and the screens. |
| **Screens** | Compose Multiplatform 1.13 | Every screen, sheet, chart and animation. |
| **State** | StateFlow · Coroutines | One immutable value holds all data, so undo is keeping the old one. |
| **Saved data** | Kotlinx Serialization · files on the phone | A file for each kind of data, with a rescue copy of anything unreadable. |
| **AI** | Ktor with streaming | Gemma, Claude, ChatGPT, or Gemma through Ollama, with the student's own key. |
| **Design** | Figtree · Canvas | The sky, the weather, the charts and the icons are drawn in code. See [DESIGN.md](DESIGN.md). |
| **Phone features** | Keystore · BiometricPrompt · AlarmManager on Android. Keychain · Face ID · UserNotifications on iPhone | Keys, app lock and class reminders, each through the phone's own system. |
| **Checks** | Kotlin Test, and a comparison with the TypeScript rules | Thousands of generated timetables, marks, photos and questions must give the same answers in both. |

### Web app

| Layer | Technology | Role in CampusIQ |
| :--- | :--- | :--- |
| **Runtime** | React 19 · React Native Web · Expo 57 | A static browser build. |
| **Language** | TypeScript 6 | The rules the Kotlin app is compared with. |
| **State** | Zustand · browser localStorage | Local records in the browser. |
| **Hosting** | GitHub Pages | Deployed by GitHub Actions. |

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🗂️ Repository map

```text
campusiq/
├── kotlin/                   The Android and iPhone apps
│   ├── core/                 Rules, saved data and AI. No screens, so its tests run in seconds
│   ├── app/                  Every screen, shared by both phones
│   ├── androidApp/ iosApp/   The Android package and the Xcode project
│   └── parity/               Asks the TypeScript rules for their answers, to compare
├── src/                      The web app
│   ├── app/                  Routes only: tabs, setup and screens that open over them
│   ├── features/
│   │   ├── today/            Home: the next class and whether you can skip it
│   │   ├── timetable/        Day, week and month views
│   │   ├── classes/ subjects/ create/   Lists and forms
│   │   ├── attendance/       Subject forecasts, calendars, what-if
│   │   ├── academics/ grading/ analytics/   SGPA, CGPA, finals planner, reports
│   │   ├── ai/               Chat, photo reading, review and saving
│   │   └── onboarding/ profile/ settings/ more/ info/ transfer/ security/
│   ├── components/           Shared UI: ui, form, sky, navigation, subject
│   ├── theme/                Colours, type, spacing and motion
│   ├── lib/                  Pure rules: schedule, attendance, grades, forecasts, PDF
│   ├── stores/               Saved state
│   ├── platform/             Differences between native and the browser
│   └── hooks/ utils/ types/ constants/
├── tests/                    Node test-runner suites
├── docs/                     User manual, privacy, deployment, Gemma, screenshots
├── scripts/                  Web build and preview
├── assets/                   App icons and README graphics
├── DESIGN.md · PRODUCT.md    How it looks and behaves, and who it is for
└── hacktoberfest-screenshots/  The Hacktoberfest version
```

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🧪 Quality checks

Phone apps. This also compares them with the web app's rules:

```bash
cd kotlin && ./gradlew :core:jvmTest
```

Web app:

```bash
npm run typecheck    # types
npm run lint         # code rules
npm test             # every test suite
npm run build:web    # production web build
```

| Suites | Cover |
| :--- | :--- |
| `attendance-*` · `schedule` · `subject-attendance` · `forecast` | Which classes count, skipping and recovery |
| `academic-engine` · `semester-*` · `marks-and-rules` · `reports` | SGPA, CGPA, finals plans, grading rules and PDFs |
| `timetable-views` · `class-form` · `deadlines` · `subjects` · `transfer` | Screens' rules, forms and file imports |
| `ai-providers` · `timetable-reader` · `timetable-photo` · `gemma-*` · `review` · `past-chats` | The order of providers, photo reading, review, saving and chats |
| `data-safety` · `backup` · `web-*` · `reminders` · `profile` · `privacy-policy` | Saved data, restoring a backup, browser adapters, reminders, setup and policy |

AI tests use mocked providers and **never contact a provider**. Mocked tests verify application logic; they do not guarantee the accuracy of live model extraction.

<img src="assets/readme/divider.svg" width="100%" alt="" />

## ❓ FAQ

<details>
<summary><strong>Do I need an API key to use CampusIQ?</strong></summary>
<br />
No. Timetable, attendance, grades, planning and exports all work without AI, and so do simple questions. A key, or a computer with Ollama, is only needed for open questions and photos.
</details>

<details>
<summary><strong>Does the AI run on my phone?</strong></summary>
<br />
No. Gemma, Claude and ChatGPT run at the company your key belongs to. With Ollama, Gemma runs on a computer you control and the phone connects to it over your network.
</details>

<details>
<summary><strong>Will an AI import overwrite my data?</strong></summary>
<br />
Not without your confirmation. Every import becomes an editable proposal; you choose the semester and replacement scope, and saving rolls back if anything fails.
</details>

<details>
<summary><strong>Is my data uploaded to a server?</strong></summary>
<br />
Your records stay in app or browser storage. Data leaves the device only when you send an AI request, and only to the provider you selected.
</details>

<details>
<summary><strong>Can I use it with my college's grading scheme?</strong></summary>
<br />
Yes. **Grading Setup** covers how many tests count, the marks for tests, assignments, labs and the final exam, and which marks earn which grade. All GPA maths follows it.
</details>

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 🤝 Contributing

Suggestions are welcome! By sending one you agree to the part of the [license](LICENSE) about suggested changes.

1. **Fork** the repo and create a branch: `git checkout -b feat/your-idea`
2. **Keep changes focused** on one fix or feature.
3. **Run the checks** in [Quality checks](#-quality-checks) before opening a PR.
4. **Open a pull request** that describes the problem and how you validated the fix.

For document-extraction bugs, include a small **redacted** example and explain the expected interpretation. Found a bug? [Open an issue →](https://github.com/priyanshusharan-cmd/campusiq/issues)

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 📚 Go deeper

| Guide | What's inside |
| :--- | :--- |
| 📘 [User manual](docs/USER_MANUAL.md) | Install, onboarding and every feature, step by step, plus troubleshooting |
| 🔒 [Privacy policy](docs/PRIVACY_POLICY.md) | Exactly what stays local, what AI sends, keys, permissions and deletion |
| [Setting up the assistant](docs/AI_SETUP.md) | Keys, the order of providers, Ollama and what to do when something fails |
| [Deployment](docs/DEPLOYMENT.md) | GitHub Pages workflow, releases and self-hosting |
| [Web validation](docs/WEB_VALIDATION.md) | Browser checks before release |
| [Dependency security](docs/DEPENDENCY_SECURITY.md) | Dependency policy and audit notes |

<img src="assets/readme/divider.svg" width="100%" alt="" />

## 👨‍💻 Built by a student, for student life

<table>
  <tr>
    <td align="center" width="160">
      <a href="https://github.com/priyanshusharan-cmd"><img src="https://github.com/priyanshusharan-cmd.png" width="96" style="border-radius:50%" alt="Priyanshu Sharan" /></a>
      <br /><strong>Priyanshu Sharan</strong>
    </td>
    <td>
      CS engineering student at BMS College of Engineering, Bangalore. CampusIQ started as a fix for my own semester and placed <strong>3rd at Hacktoberfest 2026</strong>.
      <br /><br />
      <a href="https://github.com/priyanshusharan-cmd"><img src="https://img.shields.io/badge/GitHub-priyanshusharan--cmd-181717?style=flat-square&logo=github" alt="GitHub" /></a>
      <a href="https://linkedin.com/in/priyanshusharan"><img src="https://img.shields.io/badge/LinkedIn-priyanshusharan-0A66C2?style=flat-square&logo=linkedin" alt="LinkedIn" /></a>
    </td>
  </tr>
</table>

The code is public to read, but not open source: **all rights reserved**. See the [license](LICENSE) for what you may do. Code up to commit `12c4999` was published under the MIT License. Model weights, dependencies and third-party services have their own licenses and terms. CampusIQ is not an official college system or an endorsement by the model providers.

<img src="assets/readme/divider.svg" width="100%" alt="" />

<div align="center">

## 🌤️ One logo, every look

A morning on campus. It follows your phone's light, dark, clear, tinted and themed icons.

<table>
  <tr>
    <td align="center" width="150"><img src="assets/readme/logos/light.png" width="84" alt="CampusIQ logo, light" /><br /><sub>Light</sub></td>
    <td align="center" width="150"><img src="assets/readme/logos/dark.png" width="84" alt="CampusIQ logo, dark" /><br /><sub>Dark</sub></td>
    <td align="center" width="150"><img src="assets/readme/logos/clear-light.png" width="84" alt="CampusIQ logo, clear light" /><br /><sub>Clear Light</sub></td>
    <td align="center" width="150"><img src="assets/readme/logos/clear-dark.png" width="84" alt="CampusIQ logo, clear dark" /><br /><sub>Clear Dark</sub></td>
  </tr>
  <tr>
    <td align="center" width="150"><img src="assets/readme/logos/tinted-light.png" width="84" alt="CampusIQ logo, tinted light" /><br /><sub>Tinted Light</sub></td>
    <td align="center" width="150"><img src="assets/readme/logos/tinted-dark.png" width="84" alt="CampusIQ logo, tinted dark" /><br /><sub>Tinted Dark</sub></td>
    <td align="center" width="150"><img src="assets/readme/logos/android.png" width="84" alt="CampusIQ logo, android" /><br /><sub>Android</sub></td>
    <td align="center" width="150"><img src="assets/readme/logos/android-themed.png" width="84" alt="CampusIQ logo, android themed" /><br /><sub>Android Themed</sub></td>
  </tr>
</table>

<br />

**Plan your week. Understand your progress. Keep the final say.**

If CampusIQ helps you, consider giving it a ⭐ — it really helps!

[Back to top ↑](#readme-top)

</div>
