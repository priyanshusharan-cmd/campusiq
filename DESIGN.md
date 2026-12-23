# CampusIQ design

The idea: **your college day as a forecast.** The sky shows where you are in the day. Sun, cloud and rain show whether a class can be missed. Every screen answers a question in plain words first, then shows the numbers behind it.

`src/features/today` is the reference implementation. When in doubt, do what Home does.

## Principles

1. **Answer first.** The top of a screen says what the student came to find out, in one sentence or one number.
2. **Calm.** One picture, one headline number, one filled button per screen. White space separates things, not boxes, patterns or colour.
3. **Plain words.** Write "Can miss 3 more", not "Buffer: 3". No jargon, no exclamation marks, no emoji.
4. **Say what a number assumes.** Estimates name their basis. No data shows "–" or says so, never 0% or 100%.
5. **Nothing hidden.** Every swipe or long-press action also has a visible button.
6. **Nothing lost.** Undo for anything reversible. Confirm only what cannot be undone, and list everything it removes.
7. **Once.** Each feature has one home. No second button, menu entry or line of text for something the screen already shows.
8. **Quiet.** The app never asks, reminds or reports on its own unless something would be lost otherwise.

## Look

- **Weather is the status language.** `WeatherIcon` with `getWeather()` and `describeOutlook()` from `src/lib/forecast.ts`. Sun: can miss classes. Cloud: two or fewer misses left. Rain: below target. Text always says the same thing.
- **The sky** (`SkyScene`) appears on Home, at the top of a subject's page and during setup. Nowhere else.
- **Marks have one name each:** Attended, Missed, Cancelled, Holiday. A class still to come is Going or Skipping. `getMarkLabel` decides.
- **Colour:** blue means pressable or selected. The selected part of a control uses `raised`, which is lighter than its track in both themes. Sun yellow and rain blue-grey belong to attendance. Red means a problem. A subject's own colour appears only in its small `SubjectTile` and as a thin marker in the timetable.
- **Type:** Figtree through `Text` variants. One `figure` per screen. Never set `fontSize`, `fontWeight` or `fontFamily` in a screen.
- **Surfaces:** every page has the same ground, `colors.bg`, in light and in dark. Cards are flat, 22 radius, in `colors.surface`. A card is never inside another card. Rows in a card are separated by hairlines (`RowGroup`).
- **Spacing:** tokens only. Text starts 20 from the edge, cards 12. Blocks are 24 apart, a title is 8 from its content.
- **Motion:** only to answer a press or show what changed, under 300 ms. No entrance animations on screens or lists. Reduced motion is respected.
- **Not used:** gradients (apart from the sky), shadows on cards, coloured side bars on cards, uppercase labels, badges for decoration, floating buttons.

## Structure

| Need | Use |
| --- | --- |
| Any screen | `Screen` (title, back, actions, footer). `width="page"` for multi-column desktop layouts |
| A titled block | `Section` |
| Lists of links or items | `RowGroup` + `ListRow` |
| Two to four numbers | `StatRow` |
| Progress against a target | `Meter` |
| Change over time | `TrendChart` |
| Dates with a status | `MonthCalendar` |
| Two to four choices | `SegmentedControl`; more: `Select` or `Chip` |
| Text, number, date, time | `TextInput`, `NumberField`, `DateTimeField` |
| A value to tune | `Slider` or `Stepper` |
| More than one action on an item | `IconButton` "ellipsis-horizontal" + `ActionMenu` |
| Short task over a screen | `Sheet` |
| Adding or editing one thing | `FormScreen`, guarded by `useLeaveForm` |
| Marking a class or a whole day | `StatusChoices`. A second tap takes the mark back |
| Something deleted or replaced, or a failure the screen does not show | `showToast`, with Undo when possible. Never for a change the student can see |
| Adding anything | `AddButton` at the top of the screen. More than one way to add: it opens an `ActionMenu` |
| Cannot be undone | `confirmAction` |
| Any action in words | `Button`: `primary` for the one main action, `secondary` for the rest, `danger` for removing. Never bare coloured text, except for the other choices on an empty screen |
| Nothing here yet | `EmptyState` with the next step as its button, and `others` for more ways |

Desktop: `useLayout().isWide` switches to the side navigation. Use the width with two columns where it helps comparison. Forms and reading stay in one column.

Forms: labels above fields, placeholders that say what to enter ("Enter subject name") and never look like a value, errors under the field that caused them, focus stays put. The save button stays enabled and explains what is missing. Leaving with unsaved changes asks first.

## Accessibility

WCAG 2.2 AA. Touch targets of at least 44. Every control has a role, a label and its state. Colour never carries meaning alone. Layouts hold at 1.5x text size and at 320 px wide.

## Code

- TypeScript strict. No `any`, no `as` to silence an error, no `@ts-ignore`. Values from outside (files, AI, route params) are validated once, where they enter.
- **Logic stays out of components.** Calculations and wording rules are pure functions in `src/lib`, or beside the feature, with tests in `tests/`. Never copy a calculation: attendance, SGPA and schedule rules already exist in `src/lib`.
- One component per file, small enough to read in one go (about 200 lines). Split by what it does, not by size alone.
- Screens in `src/app` are one-line re-exports or read route params and render a feature screen. Features live in `src/features/<name>/` with `components/` and `hooks/`.
- Colours, type and spacing come from the theme. No hex values in features.
- Select what you need from a store: `useStore((s) => s.value)`, never `useStore()`.
- Styles go in `StyleSheet.create` at the bottom. Inline styles only for values that change.
- Names say what a thing is. Comments explain why, never what. No commented-out code, no unused exports, no leftovers.
- Platform differences go in `.web.tsx` files or `src/platform`, not in conditions spread through screens.
