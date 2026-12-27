package com.priyanshusharan.campusiq.app.info

internal class InfoSection(val title: String, vararg val paragraphs: String)

internal const val REPOSITORY = "https://github.com/priyanshusharan-cmd/campusiq"

/** What the app does and why. */
internal val aboutSections = listOf(
    InfoSection(
        "Why CampusIQ Exists",
        "College information often lives in separate screenshots, notebooks and spreadsheets. CampusIQ brings schedules, attendance and " +
            "academic progress into one place so you can see what is happening and make better day-to-day decisions.",
        "The goal is practical clarity: know which class is next, understand attendance against your own target, organise subjects and keep " +
            "reviewed results together. Your institution remains the authority on official attendance, credits and results.",
    ),
    InfoSection(
        "Home, Timetable and Subjects",
        "Home shows the next class and whether you can skip it, then the rest of the day, your attendance and your grades. Everything else " +
            "is in the menu behind your profile picture.",
        "The timetable supports Monday through Sunday, recurring weekly classes and one-off extra classes. Rooms and class types belong to " +
            "individual classes, so a lecture and a lab can meet in different places. Subjects keep their name, code, credits, teacher, type, " +
            "colour and icon.",
    ),
    InfoSection(
        "Attendance with Context",
        "Mark classes as attended, missed, cancelled or on holiday. Classes you never mark count as attended. Each subject shows how many " +
            "classes you can miss, or must attend, to stay at your target.",
        "Changes for a whole day or a range of dates apply to every class in it. Check the dates before you confirm a month-wide change, " +
            "especially if your institution applies a different attendance policy.",
    ),
    InfoSection(
        "SGPA, CGPA and Estimates",
        "Semester results keep each course with its credits, marks and grade points. SGPA is weighted by credits, and CGPA is worked out " +
            "from your saved semesters using your grading setup.",
        "Grades also estimates what each subject needs for a target SGPA. Estimates are based on the data you entered. They are not a " +
            "promise of a future result.",
    ),
    InfoSection(
        "AI Is Optional",
        "Ask questions in ordinary language, or turn on “Change my data” and attach a timetable or marksheet. Every change arrives as an " +
            "editable proposal, and nothing is saved until you confirm.",
        "Use your own key for Gemma, Claude or ChatGPT, or run Gemma on your own computer through Ollama. You decide who is asked first and " +
            "who takes over. Any of them can fail, reach a limit or misread an image, so always check the changes.",
    ),
    InfoSection(
        "No Backend, by Design",
        "CampusIQ has no server, sign-up or database of its own. Records live in app or browser storage on your device, and every " +
            "calculation runs there. The web version is a static site on GitHub Pages; the Android and iOS apps are self-contained.",
        "The only network traffic is what you choose: AI requests go directly to the provider you selected, and exports go where you send " +
            "them. The privacy policy explains the full data flow.",
    ),
    InfoSection(
        "People and Technology",
        "Created by Priyanshu Sharan, a computer science student at BMS College of Engineering, Bangalore. CampusIQ placed 3rd at " +
            "Hacktoberfest 2026.",
        "Built with Kotlin and Compose Multiplatform. References to Google, Gemma, Anthropic, Claude, OpenAI, ChatGPT and Ollama " +
            "identify the tools involved; they do not imply endorsement by those organizations or by your college.",
    ),
    InfoSection(
        "Feedback and Bug Reports",
        "Useful feedback names the screen, the result you expected and a small example of the mismatch. For an import issue, describe the " +
            "section or batch and the specific cell that was read incorrectly.",
        "Open an issue on GitHub. Remove student identifiers, private grades, signatures and API keys from any example you share.",
    ),
)

/** The same text as docs/PRIVACY_POLICY.md. Change both together. */
internal val privacySections = listOf(
    InfoSection(
        "Scope of This Policy",
        "This policy explains the data handled by the current CampusIQ app, including its mobile experience, browser version and optional AI " +
            "connections. CampusIQ has no backend: there is no CampusIQ server, account, database or analytics service. It describes how " +
            "features work today rather than promising that every optional feature is offline. Last updated: 23 December 2026.",
        "CampusIQ is developed by Priyanshu Sharan. It is a student planning tool, not an official college record system. The information " +
            "you enter may include details about you, your courses and your faculty. Only include information you have permission to use.",
    ),
    InfoSection(
        "Information You Choose to Add",
        "Profile information can include your name, student identifier, college, branch, semester, semester dates and profile image. " +
            "Academic records can include subject names and codes, faculty, credits, course types, rooms, timetable entries, attendance, " +
            "assessment marks, grade points, semester results and notes.",
        "The app also saves preferences such as appearance, attendance targets, college timings, grading configuration, notification choices " +
            "and AI connection settings. You control the content of these records through the relevant app screens.",
    ),
    InfoSection(
        "Device Storage and Offline Use",
        "Core records are persisted in app storage on your device. The browser version uses storage associated with the site and browser " +
            "profile. Attendance calculations, grade calculations and ordinary record editing do not require a remote AI request.",
        "General academic records are not stored in the same secure credential store as native API keys. Device access controls, browser " +
            "profiles, operating-system backups and shared-device access can affect their privacy. CampusIQ does not promise that all stored " +
            "records are encrypted or recoverable after data loss.",
    ),
    InfoSection(
        "What Is Sent When You Use AI",
        "An AI request can include your message, recent conversation turns, the source image associated with the conversation and an " +
            "academic summary. The summary can include subjects and their teachers, your timetable with rooms and holidays, attendance counts " +
            "and targets, grades, semester totals and GPA information.",
        "When you turn on “Change my data”, the request can additionally include relevant saved app state so the assistant can identify " +
            "records to update. This can include subject details, class slots, calendar events and supported profile or preference fields. " +
            "Reading a timetable photo sends only the photo and your message. Reading a marksheet photo also sends the results you have already " +
            "saved.",
    ),
    InfoSection(
        "Google, Anthropic and OpenAI",
        "With your own key, CampusIQ sends requests directly from your device to the company the key belongs to: Google for Gemma, Anthropic " +
            "for Claude and OpenAI for ChatGPT. Each processes the supplied text, images and context under its own terms and privacy policy. " +
            "CampusIQ asks OpenAI not to store the conversation. CampusIQ does not provide a separate cloud account or synchronization backend " +
            "for those records in this version.",
        "How a provider handles submitted content depends on its service and account terms, including whether usage is paid or unpaid and " +
            "how long it keeps requests. Google’s free-tier terms may allow content to be used for product improvement and human review. Do not " +
            "upload sensitive records without checking the terms linked below. Removing an item in CampusIQ does not delete copies already " +
            "processed by a provider.",
    ),
    InfoSection(
        "Gemma on Your Own Computer",
        "“Your computer” connects to an Ollama endpoint on a machine you choose. The model runs on that machine, not on the phone itself. " +
            "Messages, selected images and context travel from the app to that configured machine.",
        "The machine’s owner and its software control processing, logs and retention. Depending on the address configured, this connection " +
            "may use an unencrypted local HTTP connection. Use an endpoint and network you trust. If you configure a remote address, the " +
            "destination may be outside your local network.",
    ),
    InfoSection(
        "Order, Fallback and Connection Checks",
        "You decide the order in which your providers are asked. If the first one is busy, out of quota or unreachable, the same request " +
            "goes to the next one that is set up and turned on. Turn off or remove every provider that should not receive your content, and " +
            "check the order before sending private content.",
        "Testing a key looks up the model with that key. For Claude and ChatGPT it also sends the word “Hi”, which can cost a tiny amount. A " +
            "check of your computer reads the endpoint’s available models. None of these tests sends your records, and a successful test does " +
            "not guarantee that a later request will succeed.",
    ),
    InfoSection(
        "Uploaded Images and Clipboard Content",
        "You can attach images through the photo picker and supported paste or drop actions. An attached timetable or marksheet may contain " +
            "names, student identifiers, signatures, room information and grades. Crop or cover unrelated information before sending it to AI.",
        "The conversation may reuse its most recent source image when you ask a follow-up question. Selecting a new image changes the active " +
            "source for later questions. The chat screen does not need a background clipboard monitor; pasting or selecting an image is an " +
            "action you initiate. Temporary image files may remain in app or operating-system caches.",
    ),
    InfoSection(
        "AI Review and Your Control",
        "“Change my data” enables the assistant to prepare supported changes. It does not give the model unrestricted access to the device " +
            "or permission to save every suggestion. Proposed changes are presented for review, and saving requires confirmation.",
        "The review may show suggested lab mappings, missing fields, duplicate records or timetable conflicts. You can edit or remove " +
            "proposed rows. Replacement affects the selected semester and the scope shown in the review. AI can misread merged cells, section " +
            "labels, batches, credits or faculty, so check the result against the original document.",
    ),
    InfoSection(
        "Past Chats and Cancellation",
        "Chats use recent messages and a source image to answer follow-ups. The last 50 chats are saved on your device or in your browser, " +
            "without the photos you sent, so that you can continue them. They are not synchronized anywhere. Continuing a chat sends its recent " +
            "messages to the provider that answers. You can delete one chat or all of them under Past chats.",
        "Stopping an answer cancels the app’s active request. An answer keeps arriving while you look at another tab. Cancellation does not " +
            "guarantee that an external service immediately stops processing, removes a submitted request or reverses usage charges. A busy " +
            "provider can be asked several times, and one additional request may be used when an answer lacks the rows you asked for. " +
            "Provider-side copies remain subject to the destination’s rules.",
    ),
    InfoSection(
        "API Keys and Connection Settings",
        "On supported native builds, the API keys you save are held using the operating system’s secure storage. The browser implementation " +
            "holds them in memory for the current page session. Each key is only sent to the company it belongs to, never to another provider or " +
            "to your own computer. CampusIQ is bring-your-own-key only: no key is bundled into the app, the web build or any release.",
        "Clearing a saved key removes it from the app; it does not revoke the key with the provider. Never include keys in screenshots, chat " +
            "messages, exported records or a public build. Manage revocation and restrictions with the provider that issued the key.",
    ),
    InfoSection(
        "Permissions and Device Services",
        "Features can use the system photo or document picker, local-network access, notifications, sharing and device authentication where " +
            "supported. Availability and prompts vary between platforms. System pickers let you choose the file or image you intend to use.",
        "If you enable device authentication, the operating system performs authentication; CampusIQ does not receive your fingerprint or " +
            "face template. Notification previews and shared files may reveal academic information to someone with access to your screen or " +
            "destination. You can manage system permissions in device settings.",
    ),
    InfoSection(
        "Exports, Backups and External Destinations",
        "When you export or share records, a file or report is created and passed to the destination you choose. The receiving application, " +
            "person or storage service then controls its copy. Such copies are not automatically updated when you edit or delete the original " +
            "record.",
        "On a phone, CampusIQ also keeps a copy of your records for each of the last seven days you used it, in its own folder on that " +
            "device. On an iPhone you can see this folder in the Files app. These copies are not sent anywhere, do not contain your API keys, " +
            "and are removed when you delete all data or uninstall the app.",
        "Keep backups somewhere you trust and review a file before sharing it. Browser downloads, operating-system backups, photo libraries, " +
            "clipboard managers and files copied to another device can outlive the CampusIQ record that created them.",
    ),
    InfoSection(
        "Retention and Deletion",
        "Saved academic records remain in app or browser storage until you change them, remove them or clear the app’s data. Some deletion " +
            "actions also remove linked academic records, as described in the app’s confirmation dialog.",
        "The Settings deletion flow clears the main local stores, profile, preferences, past chats, automatic backups and saved API keys, " +
            "then returns to onboarding. It does not revoke provider credentials or erase provider logs, exported files, original photos, " +
            "device-wide backups or another device’s copies. Clearing browser site data or uninstalling an app can remove local records without " +
            "providing a recovery option.",
    ),
    InfoSection(
        "Service Limits and Third-party Links",
        "The current implementation is not an advertising or data-broker service and does not add an advertising tracker to the academic " +
            "workflow. Network services you choose, web hosting infrastructure and development tools may have their own operational logging. " +
            "This policy does not claim that third-party systems collect no technical information.",
        "External policy links open outside CampusIQ. Feature availability, network behavior and provider policies can change independently " +
            "of this page.",
    ),
    InfoSection(
        "Updates and Privacy Questions",
        "We will revise this page as the app’s data flows change. Check the last-updated date when deciding whether to use an optional " +
            "connection. Important choices should be based on the current app controls and the current terms of the selected destination.",
        "For questions about the app’s behavior, open an issue on the CampusIQ GitHub repository. Do not send credentials or a full " +
            "marksheet in an initial support message; share only the minimum information needed to explain the issue.",
    ),
)
