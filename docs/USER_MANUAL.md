<a id="top"></a>

<div align="center">

<img src="../assets/images/logo-light.png" alt="CampusIQ logo" width="96" />

# CampusIQ User Manual

**Everything you need to set up CampusIQ, run your semester with it and get the most out of its assistant.**

![Version](https://img.shields.io/badge/app-v2.0.0-7C5CFC?style=flat-square)
![Platforms](https://img.shields.io/badge/iOS_·_Android_·_Web-10B981?style=flat-square)
![Backend](https://img.shields.io/badge/backend-none-F59E0B?style=flat-square)

</div>

---

## Contents

1. [Before you start](#1-before-you-start)
2. [Installing CampusIQ](#2-installing-campusiq)
3. [First launch and onboarding](#3-first-launch-and-onboarding)
4. [Finding your way around](#4-finding-your-way-around)
5. [Subjects](#5-subjects)
6. [Timetable and classes](#6-timetable-and-classes)
7. [Attendance](#7-attendance)
8. [Grades: SGPA, CGPA and scorecards](#8-grades-sgpa-cgpa-and-scorecards)
9. [Goals and what you need in the finals](#9-goals-and-what-you-need-in-the-finals)
10. [Reminders](#10-reminders)
11. [Analytics and exports](#11-analytics-and-exports)
12. [Ask, and the AI behind it](#12-ask-and-the-ai-behind-it)
13. [Adding a timetable or marksheet from a photo](#13-adding-a-timetable-or-marksheet-from-a-photo)
14. [Settings reference](#14-settings-reference)
15. [Your data: storage, backups and deletion](#15-your-data-storage-backups-and-deletion)
16. [Using the web version](#16-using-the-web-version)
17. [Troubleshooting](#17-troubleshooting)
18. [Glossary](#18-glossary)
19. [Getting help](#19-getting-help)

---

## 1. Before you start

CampusIQ is a **local-first, backend-free** college companion. Keep these points in mind:

| What it is | What it isn't |
| :--- | :--- |
| A personal tracker for your timetable, attendance, subjects and grades | An official college record system |
| Stored entirely on your device (or in your browser) | A cloud account. There is no sign-up, login or sync server |
| Optionally assisted by AI, using **your own** key or computer | A service that bundles or pays for AI on your behalf |
| A tool that shows you estimates and projections | A guarantee of official attendance or results |

**You will need:**

- An iPhone, an Android phone or any modern browser.
- *(Optional, for AI)* A key for Gemma, Claude or ChatGPT, **or** a computer running [Ollama](https://ollama.com) on the same trusted Wi-Fi.

> [!TIP]
> Everything except open questions and photos works with no internet connection and no key.

[↑ Back to contents](#top)

---

## 2. Installing CampusIQ

Download the files from the **[latest release](https://github.com/priyanshusharan-cmd/campusiq/releases/latest)**.

### Android (APK)

1. Download `CampusIQ-<version>.apk` on your phone.
2. Open it. If Android asks, allow your browser or file manager to **install unknown apps** for this one install.
3. Tap **Install**, then **Open**.

Later versions install over the top and keep your data, as long as you don't uninstall first.

### iPhone / iPad (IPA)

The IPA is **unsigned**, because publishing to the App Store needs a paid Apple Developer account. Install it with a sideloading tool that signs it with your own Apple ID:

1. Download `CampusIQ-<version>.ipa`.
2. Install it with **[AltStore](https://altstore.io)** or **[Sideloadly](https://sideloadly.io)** using your Apple ID.
3. On the iPhone, open **Settings → General → VPN & Device Management** and trust your Apple ID if asked.

With a free Apple ID, sideloaded apps must be refreshed every 7 days (AltStore can do this automatically).

### Web

Open **<https://priyanshusharan-cmd.github.io/campusiq/>** in any browser. On a phone you can use **Share → Add to Home Screen** to get an app-like icon.

### Building from source

```bash
git clone https://github.com/priyanshusharan-cmd/campusiq.git
cd campusiq
npm ci
npm start            # Expo dev server
npm run android      # native Android build
npm run ios          # native iOS build (macOS + Xcode)
npm run build:web    # static web build in dist/
```

[↑ Back to contents](#top)

---

## 3. First launch and onboarding

Setup takes two short steps:

1. **Your semester.** Pick the semester you are in and the attendance your college needs. The start and end dates are filled in with the usual ones, so change them if your college's are different. Attendance is counted between these dates. Your name, college and branch are optional.
2. **Your timetable.** Choose how to add it:
   - **Use a photo of it.** AI reads it and you check the result (needs [AI](#12-ask-and-the-ai-behind-it) set up).
   - **Import a list.** A ready-made subject list for your college, or a file from a classmate.
   - **Type it in.** One subject at a time.
   - **Skip for now.** You can add everything later.

On the web, **Try Sample Data** fills the app with an example semester so you can look around first.

[↑ Back to contents](#top)

---

## 4. Finding your way around

### The bottom bar

| Tab | The question it answers |
| :--- | :--- |
| **Home** | What's next, and can I skip it? |
| **Timetable** | What does my day, week or month look like? |
| **Ask** | Anything you want to ask about your semester |
| **Attendance** | How many classes can I still miss in each subject? |
| **Grades** | Where are my SGPA and CGPA heading? |

### The menu

Tap your **profile picture** on Home, or swipe in from the left edge. The menu has your profile, *Subjects*, *Classes* and *Analytics*, then how your college works (*Attendance Target*, *College Timings*, *Grading Setup*), then *Settings* and *About*, which also has the privacy policy.

On a laptop these places are always visible on the left. **More** opens the rest.

### Reading the weather

CampusIQ shows attendance as a forecast:

| Weather | What it means |
| :--- | :--- |
| ☀️ **Sun** | You can miss this class and stay at or above your target |
| ⛅ **Cloud** | Two or fewer misses left, so be careful |
| 🌧️ **Rain** | You are below your target, so don't miss it |

The words next to the picture always say the same thing.

[↑ Back to contents](#top)

---

## 5. Subjects

Classes, attendance and grades all link back to your subjects.

### Adding a subject

Open **Subjects** from the menu and tap **Add**.

| Field | Notes |
| :--- | :--- |
| **Name** | The full course title, such as *Computer Networks* |
| **Code** | Helps imports match the right course |
| **Credits** | Used for your SGPA. Use 0 for a course that doesn't count |
| **Type** | *Theory* or *With Lab*. A lab gets its own attendance |
| **Teacher, description** | Optional |
| **Colour and icon** | Picked for you. Change them if you like |

### Changing or deleting one

Open a subject and tap **Edit**. Deleting a subject lists everything that goes with it, such as its classes and marks, and asks first.

### Importing and sharing

**Import Subjects** in the menu takes a ready-made college list or a file. In **Subjects**, the import and export button also saves your own list as a file for classmates.

[↑ Back to contents](#top)

---

## 6. Timetable and classes

### Day, week and month

- **Day** shows your classes on a timeline, with the time now. Tap a class to mark it, open its subject, edit or delete it. Tap the selected day again to mark the whole day.
- **Week** shows all your days side by side.
- **Month** shows what you attended and missed. Tap a day to mark all its classes at once.

Move with the arrows. The month is shown above the days. On another day, week or month, tap **Today** to come back.

### Adding a class

Tap **+**, then **Add a Class**, and choose:

- **Weekly class:** repeats on the same day until your semester ends.
- **Extra class:** happens on one date only, and counts like any other class.

Then pick the subject, day or date, start and end time, *Lecture* or *Lab*, and the room if you want it. You can also tap an empty time in the day view. **Save and Add Another** keeps the form open for the next class.

Once the semester has begun, **Counts From** decides what happens to the past. *Today* leaves your attendance so far as it is. *Semester Start* also counts the weeks before, as attended until you mark the ones you missed. Moving a class to another day works the same way, so your old marks stay right.

### All classes by subject

**Classes** in the menu lists every weekly class under its subject.

### Sharing a timetable

In **Timetable**, tap **+**, then **Share My Timetable**. It makes a file of your subjects and classes, without your attendance or marks. A classmate can bring it in with **+**, then **Import a Classmate's Timetable**. Importing shows what it adds and what it replaces before anything changes.

### Marking a whole day

Tap the selected day again in the day view, or tap a date in the month view. The buttons are the same as for one class. Choose **Cancelled** when classes are off for exams or an event, and **Holiday** for a holiday. Neither counts towards your attendance.

[↑ Back to contents](#top)

---

## 7. Attendance

### Marking a class

You can mark a class from Home, the timetable, **Mark Today** in Attendance, or the calendar on a subject's page.

| Mark | Counts as |
| :--- | :--- |
| **Attended** | Attended |
| **Missed** | Missed |
| **Cancelled** | Not held, so it doesn't change your percentage |
| **Holiday** | Not held, so it doesn't change your percentage |

To take a mark back, tap the same button again. **A class you never mark counts as attended once it is over**, so you only need to mark the ones you miss. The app says so wherever it matters.

You can also plan ahead: mark a coming class as *I'll miss it* or *It's cancelled*.

### A subject's page

Tap a subject in **Attendance** to see:

- whether you can miss the next class, and what your percentage becomes if you do
- how each class you go to brings you back, when you are below your target
- a calendar of every class, where you press a day to mark it
- **What If**, to try missing or attending the next few classes
- your past classes and the trend month by month

A subject with a lab shows theory and lab separately, because most colleges want the target in each.

### Your target

Set it under **Attendance Target** in the menu. Each subject can also have its own.

**Worked example:** 21 of 30 classes is 70%. With a 75% target you need ⌈(75 × 30 − 100 × 21) ÷ (100 − 75)⌉ = **6** classes in a row to get back.

> [!NOTE]
> Your college's register is what officially counts. CampusIQ is only as accurate as what you mark.

[↑ Back to contents](#top)

---

## 8. Grades: SGPA, CGPA and scorecards

### Check your grading setup first

Open **Grading Setup** from the menu. It has four parts:

- **Theory** and **Lab:** how many tests count, and the marks for tests, assignments and the final exam
- **Grades:** which marks earn which grade and points
- **Pass:** the marks needed to pass

The screen adds everything up for you. If new rules don't fit marks you already entered, you see which ones before anything is removed.

### This semester

**Grades** opens with your **expected SGPA** and says what it is based on. Each subject shows where you are heading out of 100, and what the final exam could still add. On its bar, yellow is the marks you are expected to get, the circle is where you are heading, blue is what you can still gain and grey is the marks already lost.

Tap a subject and type the marks you have. **Analytics** at the top compares all your marks. Dragging a slider instead tries out a mark you are aiming for.

### Earlier semesters

Tap the **CGPA** row to open **All Semesters**. For each one, either type the SGPA and credits from your marksheet or fill in the result of every subject.

| Metric | Formula |
| :--- | :--- |
| **SGPA** | Σ(grade point × credits) ÷ Σ credits |
| **CGPA** | Σ(SGPA × semester credits) ÷ Σ credits, across saved semesters |
| **Percentage (approx.)** | (CGPA − 0.75) × 10. Colleges differ |

Zero-credit courses can be recorded and don't affect your GPA.

### Finishing a semester

Open your profile and tap **Finish semester**. You can add the results then, or later if they aren't out yet.

[↑ Back to contents](#top)

---

## 9. Goals and what you need in the finals

### The SGPA you want

Under **What You Need in the Finals** in Grades, set your **Target SGPA** with − and +. CampusIQ shows the marks each subject needs:

- **Spread Evenly** asks for about the same share of the remaining marks in every subject.
- **Easiest Way** finds the smallest number of extra marks that gets you there.

### The CGPA you want

In **All Semesters**, set your **Target CGPA** after this semester. You see the SGPA it takes and the best still possible, and one tap makes it this semester's plan.

`required SGPA = (target × credits after this semester − current CGPA × completed credits) ÷ this semester's credits`

### One subject at a time

A subject's marks page shows the final exam marks each grade needs, and how much that subject adds to your SGPA.

> [!NOTE]
> These are estimates from what you entered, not official results.

[↑ Back to contents](#top)

---

## 10. Reminders

In the Android and iOS app, turn on *Class Reminders* in Settings. They are off until you do. You are only reminded about classes that take place: not on a holiday, not for a class you marked as cancelled or missed ahead of time, and not outside the semester. Up to 60 reminders are planned at a time, and the plan is renewed whenever you open the app.

[↑ Back to contents](#top)

---

## 11. Analytics and exports

- **Analytics** compares your marks, grades and attendance across subjects and semesters.
- **Save as PDF** in Analytics puts your marks, grades and attendance in one report. It is made on your device, with no internet needed.
- **Export All Data** in Settings saves everything as one file. **Restore a Backup** brings that file back, also on another phone or in another browser.
- Once you share a file, the app or person you sent it to controls that copy.

[↑ Back to contents](#top)

---

## 12. Ask, and the AI behind it

**Ask** answers questions about your semester and can prepare changes for you to check. Simple questions, such as how many classes you can skip, work without any AI. Open questions and photos need one.

### Add your AI

Open **Settings → AI Settings** and tap a provider:

| Answers | What you need | What it costs |
| :--- | :--- | :--- |
| **Gemma** | A key from Google AI Studio | Free, with a daily limit |
| **Claude** | An Anthropic key with credit | Paid by the answer |
| **ChatGPT** | An OpenAI key with credit | Paid by the answer |
| **Your Computer** | Ollama with Gemma, on the same Wi-Fi | Free |

Tap **Get a Key**, paste it and tap **Save and Test**. On iPhone and Android, keys stay in the system's secure storage. On the web they stay in memory and are gone when you reload the page. **No key ever comes with the app.**

### Decide who is asked first

The list goes from first to last, and the arrows change the order. If the first one is busy or can't answer, the next one is asked, and the answer says so. To switch quickly, tap the name at the top of Ask. **Without AI** there uses only your saved data.

### What works without any AI

These are answered from your saved data, also without internet:

- **Classes:** *“What's next?”*, *“When is my next CN lab?”*, *“Am I free on Friday afternoon?”*
- **Attendance:** *“Can I skip tomorrow?”*, *“If I miss 3 CN classes, what happens?”*, *“Which subject is worst?”*
- **Grades:** *“What do I need for an A in AI?”*, *“Can I reach a 9 CGPA?”*
- **Details:** *“Who teaches CN?”*, *“When does the semester end?”*

Short names, small spelling mistakes and follow-ups such as *“and on Friday?”* are understood. You can also write *“I missed CN today”* or *“Friday is a holiday”*, and check the change before it is saved. Photos and open questions need an AI.

[Setting up the assistant](AI_SETUP.md) explains every step, including your own computer.

### Asking

A new chat has a few suggestions under the title, which go away when you write. Tap one to put it in, change it if you like, then send. Or ask in your own words:

- *“How many classes can I skip in Computer Networks?”*
- *“What do I need in the finals to get an 8.5 SGPA?”*
- *“Which subject is pulling my SGPA down the most?”*

Every answer says who gave it. You can look at another tab while an answer is being written.

### Past chats

The clock at the top opens your last 50 chats. Tap one to continue it, or delete it. The pencil starts a new chat. Chats are saved on your device only, without the photos you sent.

[↑ Back to contents](#top)

---

## 13. Adding a timetable or marksheet from a photo

1. For a timetable, open **Timetable**, tap **+** and choose **Read It from a Photo**. Your photos open right away, and saving brings you back. You can also open **Ask**, tap **+** next to the message and choose **Add My Timetable from a Photo** or **Add My Results from a Marksheet**. You can also attach, paste or, on the web, drop a photo. JPEG, PNG and WebP photos work, and large ones are made smaller first.
2. To ask for other changes in your own words, tap **+** and choose **Change My Data** first. Without it, the chat only answers questions.
3. **Check the review.** Everything it read is on one screen, and rows that need a look come first. Tap a row to fix it. **Good to Know** lists what was left out or could not be named.
4. **Say which batch you are in** if labs for different batches run at the same time. You can also write it with the photo: “add my timetable, I'm in batch B2”.
5. **Choose what gets replaced** when it is a timetable: only weekly classes, or extra classes too. It only touches the semester you pick. If you already have a timetable that clashes, one button replaces it.
6. **Save.** Everything is saved together or not at all, and you can undo it right after.

### Tips for a clean result

- Include the row with the times and the list of courses. The AI only copies the table, and CampusIQ works out times, merged labs, names, teachers and credits from it.
- If something is missing, write “read it again”. The same photo is used.
- Crop the photo to the timetable or marksheet, and cover names and ID numbers you don't need to share.
- AM and PM don't have to be printed. The times of a day always move forward, so 1:05 after 12:10 is in the afternoon.
- Clashes are shown, never hidden by moving a class.
- Import one marksheet at a time and check the printed credits and grades.

> [!WARNING]
> AI can misread merged cells, batches, sections and names. Compare the review with the original. Nothing is saved until you save the review, whatever the chat says.

[↑ Back to contents](#top)

---

## 14. Settings reference

| Setting | Where | What it does |
| :--- | :--- | :--- |
| Theme | Settings | Automatic, light or dark |
| Accent colour | Settings | The colour of buttons and links |
| Week starts on | Settings | Monday or Sunday |
| Layout | Settings (web, on a laptop) | Desktop layout, or the phone view |
| AI Settings | Settings | Your keys, your computer and the order in which they are asked |
| Class Reminders | Settings (Android, iOS) | When to remind you |
| Vibration | Settings (Android, iOS) | A small tap when you press things |
| App lock | Settings (Android, iOS) | Face, fingerprint or passcode to open the app |
| Export all data, delete all data | Settings | See [§15](#15-your-data-storage-backups-and-deletion) |
| Attendance target | Menu | The percentage to keep, overall and per subject |
| College timings | Menu | When your college day starts and ends |
| Grading setup, pass mark | Menu | How marks become grades |
| Import subjects | Menu | Ready-made lists and files |

[↑ Back to contents](#top)

---

## 15. Your data: storage, backups and deletion

- **Where it lives:** in the app on your phone, or in your browser on the web. There is **no CampusIQ server**, so nobody else, including the developer, can see your records.
- **Automatic backups:** on a phone, CampusIQ keeps a copy of each day for a week. It never asks or reminds you. *Restore a Backup* in Settings lists them. They are on the same phone, so they are gone when you delete the app.
- **Your own copy:** *Export All Data* saves a backup file you can keep anywhere, and *Restore a Backup* in Settings or on the welcome screen brings it back. It replaces what is there, after asking, and you can undo it right away. AI keys aren't in the file. Without an exported file, uninstalling the app or clearing your browser's data deletes your records for good.
- **Deleting everything:** *Delete All Data* in Settings lists what goes, asks once more, then returns to setup. It doesn't cancel your keys with their providers or delete files you exported.
- **What AI sends:** only when you use it, and only to the providers you set up: your message, the recent chat, a summary of your subjects, timetable, attendance and grades, and any photo you attached. Reading a timetable photo sends just the photo and your message.

Read the full **[Privacy Policy](PRIVACY_POLICY.md)** for details.

[↑ Back to contents](#top)

---

## 16. Using the web version

- Data is stored per browser and per device. Your laptop and phone browsers won't share records.
- Your AI keys are kept in memory only and must be entered again after a reload.
- An HTTPS site may be blocked from reaching an `http://` Ollama server on your Mac; use the app for that instead.
- Private or incognito windows may delete your data when closed.
- On a laptop you can switch between the desktop layout and the phone view under **Settings → Layout**.

[↑ Back to contents](#top)

---

## 17. Troubleshooting

<details>
<summary><strong>The assistant doesn't answer</strong></summary>

The message says why:

- **Very busy:** the provider is overloaded. Try again in a minute, or add a second provider that can take over.
- **Didn't accept your key:** copy the whole key again under **Settings → AI Settings**.
- **No credit left:** add credit on the provider's billing page. A subscription to the Claude or ChatGPT app does not count.
- **Your computer can't be reached:** check that it is awake, that Ollama is running with `OLLAMA_HOST=0.0.0.0:11434`, and that both devices use the same Wi-Fi.
</details>

<details>
<summary><strong>A photo isn't read well</strong></summary>

Crop it to the timetable or marksheet and take it straight on, in good light. JPEG, PNG and WebP photos work, and large ones are made smaller first. If it still fails, try another provider or a more capable model.
</details>

<details>
<summary><strong>Imported times are wrong (AM/PM)</strong></summary>

Tap the row in the review and fix the time before you save. CampusIQ leaves unclear times to you rather than guessing.
</details>

<details>
<summary><strong>My attendance percentage looks off</strong></summary>

A class you never marked counts as attended once it is over, so check that the ones you missed are marked. Then check that cancelled classes and holidays are marked, and that your semester dates are right.
</details>

<details>
<summary><strong>SGPA doesn't match my marksheet</strong></summary>

Check credits and grade points for each row and confirm your grading scheme. Missing or zero-credit rows change the total.
</details>

<details>
<summary><strong>Android won't install the APK</strong></summary>

Allow *install unknown apps* for the app you opened the APK from. If an older build signed differently is installed, it has to be uninstalled first, which deletes its data. Export a copy before you do, so you can type things in again.
</details>

<details>
<summary><strong>The iOS app stopped opening after a week</strong></summary>

Apps sideloaded with a free Apple ID expire after 7 days. Refresh it in AltStore or reinstall with Sideloadly.
</details>

[↑ Back to contents](#top)

---

## 18. Glossary

| Term | Meaning |
| :--- | :--- |
| **SGPA** | Semester Grade Point Average: credit-weighted average for one semester |
| **CGPA** | Cumulative GPA across all completed semesters |
| **CIE / internals** | Continuous internal evaluation marks from tests and assignments |
| **SEE / externals** | Semester-end examination marks |
| **Grade Point** | The number (e.g. 10, 9, 8…) your grade maps to |
| **Credits** | The weight of a course in GPA calculations |
| **Review** | The changes AI prepared, waiting for you to check and save |
| **Ollama** | Free software that runs AI models like Gemma on your own computer |
| **BYOK** | Bring your own key: you supply the AI API key, nothing is bundled |

[↑ Back to contents](#top)

---

## 19. Getting help

- **Bug or feature request:** [open a GitHub issue](https://github.com/priyanshusharan-cmd/campusiq/issues). Say which screen, what you expected and what happened.
- **Import problem:** include a small **redacted** example and describe the cell that was misread.
- **Never** share API keys, full marksheets or student IDs in an issue.

<div align="center">

**Plan your week. Understand your progress. Keep the final say.**

[↑ Back to top](#top)

</div>
