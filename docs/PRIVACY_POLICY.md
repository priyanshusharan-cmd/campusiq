<a id="top"></a>

# CampusIQ Privacy Policy

**Last updated: 23 December 2026**

This is the same policy shown in the app under **Menu → Privacy**.

## At a glance

| | |
| :--- | :--- |
| 🙅 **No account** | CampusIQ has no sign-up, login or user accounts. |
| 🖥️ **No CampusIQ servers** | There is no backend, database, analytics or tracking service. |
| 📱 **Stays on your device** | Timetable, attendance, grades and settings live in app or browser storage. |
| 🧮 **Math runs locally** | Attendance and GPA calculations never need the internet. |
| ✈️ **AI is opt-in** | Only when you use AI does data go to the provider **you** chose (Google, Anthropic, OpenAI or your own computer). |
| 🔑 **Bring your own key** | No API key is bundled. Native apps keep your key in secure storage; the web keeps it in memory only. |
| 🚫 **No ads** | No advertising or data-broker trackers. |

## Contents

1. [Scope of this policy](#1-scope-of-this-policy)
2. [Information you choose to add](#2-information-you-choose-to-add)
3. [Device storage and offline use](#3-device-storage-and-offline-use)
4. [What is sent when you use AI](#4-what-is-sent-when-you-use-ai)
5. [Google, Anthropic and OpenAI](#5-google-anthropic-and-openai)
6. [Gemma on your own computer](#6-gemma-on-your-own-computer)
7. [Order, fallback and connection checks](#7-order-fallback-and-connection-checks)
8. [Uploaded images and clipboard content](#8-uploaded-images-and-clipboard-content)
9. [AI review and your control](#9-ai-review-and-your-control)
10. [Past chats and cancellation](#10-past-chats-and-cancellation)
11. [API keys and connection settings](#11-api-keys-and-connection-settings)
12. [Permissions and device services](#12-permissions-and-device-services)
13. [Exports, backups and external destinations](#13-exports-backups-and-external-destinations)
14. [Retention and deletion](#14-retention-and-deletion)
15. [Service limits and third-party links](#15-service-limits-and-third-party-links)
16. [Updates and privacy questions](#16-updates-and-privacy-questions)

---

## 1. Scope of This Policy

This policy explains the data handled by the current CampusIQ app, including its mobile experience, browser version and optional AI connections. CampusIQ has no backend: there is no CampusIQ server, account, database or analytics service. It describes how features work today rather than promising that every optional feature is offline. Last updated: 23 December 2026.

CampusIQ is developed by Priyanshu Sharan. It is a student planning tool, not an official college record system. The information you enter may include details about you, your courses and your faculty. Only include information you have permission to use.

## 2. Information You Choose to Add

Profile information can include your name, student identifier, college, branch, semester, semester dates and profile image. Academic records can include subject names and codes, faculty, credits, course types, rooms, timetable entries, attendance, assessment marks, grade points, semester results and notes.

The app also saves preferences such as appearance, attendance targets, college timings, grading configuration, notification choices and AI connection settings. You control the content of these records through the relevant app screens.

## 3. Device Storage and Offline Use

Core records are persisted in app storage on your device. The browser version uses storage associated with the site and browser profile. Attendance calculations, grade calculations and ordinary record editing do not require a remote AI request.

General academic records are not stored in the same secure credential store as native API keys. Device access controls, browser profiles, operating-system backups and shared-device access can affect their privacy. CampusIQ does not promise that all stored records are encrypted or recoverable after data loss.

## 4. What Is Sent When You Use AI

An AI request can include your message, recent conversation turns, the source image associated with the conversation and an academic summary. The summary can include subjects and their teachers, your timetable with rooms and holidays, attendance counts and targets, grades, semester totals and GPA information.

When you turn on “Change my data”, the request can additionally include relevant saved app state so the assistant can identify records to update. This can include subject details, class slots, calendar events and supported profile or preference fields. Reading a timetable photo sends only the photo and your message. Reading a marksheet photo also sends the results you have already saved.

## 5. Google, Anthropic and OpenAI

With your own key, CampusIQ sends requests directly from your device to the company the key belongs to: Google for Gemma, Anthropic for Claude and OpenAI for ChatGPT. Each processes the supplied text, images and context under its own terms and privacy policy. CampusIQ asks OpenAI not to store the conversation. CampusIQ does not provide a separate cloud account or synchronization backend for those records in this version.

How a provider handles submitted content depends on its service and account terms, including whether usage is paid or unpaid and how long it keeps requests. Google’s free-tier terms may allow content to be used for product improvement and human review. Do not upload sensitive records without checking the terms linked below. Removing an item in CampusIQ does not delete copies already processed by a provider.

## 6. Gemma on Your Own Computer

“Your computer” connects to an Ollama endpoint on a machine you choose. The model runs on that machine, not on the phone itself. Messages, selected images and context travel from the app to that configured machine.

The machine’s owner and its software control processing, logs and retention. Depending on the address configured, this connection may use an unencrypted local HTTP connection. Use an endpoint and network you trust. If you configure a remote address, the destination may be outside your local network.

## 7. Order, Fallback and Connection Checks

You decide the order in which your providers are asked. If the first one is busy, out of quota or unreachable, the same request goes to the next one that is set up and turned on. Turn off or remove every provider that should not receive your content, and check the order before sending private content.

Testing a key looks up the model with that key. For Claude and ChatGPT it also sends the word “Hi”, which can cost a tiny amount. A check of your computer reads the endpoint’s available models. None of these tests sends your records, and a successful test does not guarantee that a later request will succeed.

## 8. Uploaded Images and Clipboard Content

You can attach images through the photo picker and supported paste or drop actions. An attached timetable or marksheet may contain names, student identifiers, signatures, room information and grades. Crop or cover unrelated information before sending it to AI.

The conversation may reuse its most recent source image when you ask a follow-up question. Selecting a new image changes the active source for later questions. The chat screen does not need a background clipboard monitor; pasting or selecting an image is an action you initiate. Temporary image files may remain in app or operating-system caches.

## 9. AI Review and Your Control

“Change my data” enables the assistant to prepare supported changes. It does not give the model unrestricted access to the device or permission to save every suggestion. Proposed changes are presented for review, and saving requires confirmation.

The review may show suggested lab mappings, missing fields, duplicate records or timetable conflicts. You can edit or remove proposed rows. Replacement affects the selected semester and the scope shown in the review. AI can misread merged cells, section labels, batches, credits or faculty, so check the result against the original document.

## 10. Past Chats and Cancellation

Chats use recent messages and a source image to answer follow-ups. The last 50 chats are saved on your device or in your browser, without the photos you sent, so that you can continue them. They are not synchronized anywhere. Continuing a chat sends its recent messages to the provider that answers. You can delete one chat or all of them under Past chats.

Stopping an answer cancels the app’s active request. An answer keeps arriving while you look at another tab. Cancellation does not guarantee that an external service immediately stops processing, removes a submitted request or reverses usage charges. A busy provider can be asked several times, and one additional request may be used when an answer lacks the rows you asked for. Provider-side copies remain subject to the destination’s rules.

## 11. API Keys and Connection Settings

On supported native builds, the API keys you save are held using the operating system’s secure storage. The browser implementation holds them in memory for the current page session. Each key is only sent to the company it belongs to, never to another provider or to your own computer. CampusIQ is bring-your-own-key only: no key is bundled into the app, the web build or any release.

Clearing a saved key removes it from the app; it does not revoke the key with the provider. Never include keys in screenshots, chat messages, exported records or a public build. Manage revocation and restrictions with the provider that issued the key.

## 12. Permissions and Device Services

Features can use the system photo or document picker, local-network access, notifications, sharing and device authentication where supported. Availability and prompts vary between platforms. System pickers let you choose the file or image you intend to use.

If you enable device authentication, the operating system performs authentication; CampusIQ does not receive your fingerprint or face template. Notification previews and shared files may reveal academic information to someone with access to your screen or destination. You can manage system permissions in device settings.

## 13. Exports, Backups and External Destinations

When you export or share records, a file or report is created and passed to the destination you choose. The receiving application, person or storage service then controls its copy. Such copies are not automatically updated when you edit or delete the original record.

On a phone, CampusIQ also keeps a copy of your records for each of the last seven days you used it, in its own folder on that device. On an iPhone you can see this folder in the Files app. These copies are not sent anywhere, do not contain your API keys, and are removed when you delete all data or uninstall the app.

Keep backups somewhere you trust and review a file before sharing it. Browser downloads, operating-system backups, photo libraries, clipboard managers and files copied to another device can outlive the CampusIQ record that created them.

## 14. Retention and Deletion

Saved academic records remain in app or browser storage until you change them, remove them or clear the app’s data. Some deletion actions also remove linked academic records, as described in the app’s confirmation dialog.

The Settings deletion flow clears the main local stores, profile, preferences, past chats, automatic backups and saved API keys, then returns to onboarding. It does not revoke provider credentials or erase provider logs, exported files, original photos, device-wide backups or another device’s copies. Clearing browser site data or uninstalling an app can remove local records without providing a recovery option.

## 15. Service Limits and Third-party Links

The current implementation is not an advertising or data-broker service and does not add an advertising tracker to the academic workflow. Network services you choose, web hosting infrastructure and development tools may have their own operational logging. This policy does not claim that third-party systems collect no technical information.

External policy links open outside CampusIQ. Feature availability, network behavior and provider policies can change independently of this page.

## 16. Updates and Privacy Questions

We will revise this page as the app’s data flows change. Check the last-updated date when deciding whether to use an optional connection. Important choices should be based on the current app controls and the current terms of the selected destination.

For questions about the app’s behavior, open an issue on the CampusIQ GitHub repository. Do not send credentials or a full marksheet in an initial support message; share only the minimum information needed to explain the issue.

---

## External policies

- [Google Privacy Policy](https://policies.google.com/privacy)
- [Google AI API terms and data use](https://ai.google.dev/gemini-api/terms)
- [Anthropic Privacy Policy](https://www.anthropic.com/legal/privacy)
- [OpenAI Privacy Policy](https://openai.com/policies/privacy-policy)

## Contact

Questions about privacy: [open an issue](https://github.com/priyanshusharan-cmd/campusiq/issues). Don’t include API keys, full marksheets or student IDs.

<div align="center">

[↑ Back to top](#top)

</div>
