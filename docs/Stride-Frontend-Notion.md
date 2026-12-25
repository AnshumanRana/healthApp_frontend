# Stride | Mobile frontend brief

**Status** · Local-first prototype for iPhone and Android  
**Current milestone** · Validate daily activity and goal tracking on real phones  
**Working name** · Stride

## What are we building?

Stride lets people see how much they walked or ran, when they were most active, and how consistently they met a personal step goal. A user can open the app without creating an account, explore labeled sample activity, then connect their phone's health store.

A typical user question is “I hit 9,000 steps yesterday. Was that my evening walk, and how often have I done that lately?” Summary shows the daily total and hourly pattern. Training shows the week. Profile shows the last 21 days.

The core experience works locally. The app reads the phone's recorded activity and saves one daily goal on the device. Accounts, cross-device sync and social comparisons are future milestones.

## What can the team demo?

| Tab | What the user can do | Status |
| --- | --- | --- |
| Summary | Search dates and metrics, refresh phone readings, check daily totals, compare weeks and inspect hourly charts | Implemented |
| Training | Browse weekly totals, check daily progress and open a date in Summary | Implemented for daily activity |
| Leaderboard | Open a Coming soon screen | Placeholder |
| Profile | View an example identity, save a personal step target and explore 21 days of activity | Goal and activity work. Identity is a mockup. |

**Demo data:** The example name, portrait, height and weight are fixed. The calendar can display real phone activity even while the profile identity is fictional. Use the clearly labeled sample preview or a test device with approved demo readings when presenting.

## Summary

The screen answers “How am I doing today?” before asking users to explore history.

1. **Top row.** Refresh on the left, the footprint mark and Stride wordmark on the right. The refresh action also starts the first connection. A spinner replaces the arrow during loading.
2. **Search.** The full-width field searches local dates, weekdays, activity values and metric names. Up to five results appear. Choosing one updates the selected day. Try “today”, a month and day, or a step count.
3. **Step card.** Whole steps are the largest figure. The card also shows goal progress, distance in km, active kcal and active days in the displayed week. Back to today resets a past selection.
4. **Weekly comparison.** The top-right badge shows the change in steps from Monday through today against the same weekdays last week. On Wednesday, 18,000 steps versus 15,000 displays +20%. If a required reading is missing or last week's total is zero, the card shows a dash. The badge stays anchored to the current week while browsing history.
5. **Calendar.** One Monday–Sunday week is visible. Swipe horizontally or use the arrows. The header shows the date range. Tap a date to update the daily card and both charts. Goal completion gets a check, and future days are disabled.
6. **Hourly charts.** The left card shows steps, the right shows distance. Each has 24 local-hour positions, with labels at 12 AM, 6 AM, 12 PM and 6 PM. Each metric uses its own scale. Missing hourly records can coexist with a daily total.

### A detail worth testing

The step card mixes three time periods. Steps, km and kcal belong to the selected date. Active days belongs to the displayed week. The comparison belongs to the current week. Ask someone to select last month and explain each number. If they assume all three refer to that date, revise the labels.

## Training

The weekly screen shows total steps, distance, days at goal and seven daily progress rows. Week arrows support historical review. Selecting a day opens the same date on Summary.

The product currently combines activity into daily totals. Individual workout sessions, a start/stop timer, pace, GPS routes and a split between walking and running remain open work. The next product decision is whether to import recorded workouts, let people record new sessions in Stride, or support both.

## Profile and daily goals

The identity card contains an illustrated portrait, name, height, weight and daily step goal. Only the goal is editable in this version. The fictional measurements do not determine device calorie or distance readings.

- The default goal is **8,000 steps**. Users can choose 5,000, 8,000 or 10,000, adjust by 500, or enter a whole number from 1 to 99,999.
- Tap **Step goal**, edit, then **Save goal**. The value persists on that device and applies immediately across Summary, Training and Profile.
- Changing the goal also recalculates past goal checks and activity shading. Recorded step totals stay intact. We should decide whether a future version needs a history of previous targets.

### How to read the three-week grid

The grid has three rows of seven dates, covering the last 21 days through today. It counts active days and days at goal. Tapping a date shows steps, distance, active energy and the percentage of the current goal.

| Appearance | Meaning |
| --- | --- |
| Dashed outline | No step reading |
| Pale solid square | Recorded zero |
| Increasingly dark gray | More steps relative to the goal, with thresholds at 25%, 50% and 75% |
| Charcoal black | At least 100% of the daily goal |
| Outer selection ring | The day whose details appear below |

An active day means at least one recorded step. A day at goal means steps reached or exceeded the saved target. This distinction lets someone see a short walk even on a day they missed their goal.

## Visual direction

**Charcoal on paper.** The interface uses a black-and-white palette with light crayon grain. Keep the texture behind the content. Numbers and labels should stay sharp at phone size.

| Role | Color | Use |
| --- | --- | --- |
| Paper | #f6f6f4 | Page background |
| White | #ffffff | Calendar, charts, search and floating menu |
| Ink | #191919 | Step card, key numbers, active tab and goal hit |
| Graphite | #424242 | Secondary marks and chart detail |
| Muted gray | #606060 | Supporting labels |
| Divider | #d6d6d4 | Borders and separators |
| Soft gray | #ebebe9 | Inactive controls and recorded zero |
| Chalk | #f1f1ef | Supporting text on dark surfaces |

### Layout and interaction rules

- Keep the main step count dominant. Use whole steps, explicit units and compact supporting figures.
- Use rounded cards and circular date controls. Reserve the square contribution grid for Profile, where people compare many dates at once.
- Keep the four-tab menu centered over the page. Its width is 90% of the screen, capped at 360 points. Let the final item scroll above it.
- Show selection with outlines, checks and labels alongside shading. A missing reading should remain distinguishable from a recorded zero.
- Preserve the selected date during a refresh. Moving between dates should update the total and both charts together.

## Where the numbers come from

| Topic | iPhone | Android |
| --- | --- | --- |
| Source | Apple Health through HealthKit | Health Connect on Android 14 and later |
| Requested history | Up to 91 calendar days | 30 calendar days |
| Connecting | Tap refresh for the initial permission request when needed | Tap refresh to request and read allowed metrics |
| Returning to the app | Automatic check on launch and foreground | Manual refresh in this version |
| Distance | Walking and running distance | Recorded distance may include other activity types |
| Hourly activity | Steps and distance for the selected day | Steps and distance for the selected day |

Record availability depends on the phone, connected data sources and the user's permission choices. The calendar can reach back 13 weeks, so the oldest Android dates may have no readings. Either platform may lack individual metrics. A zero is a recorded value. A dash is unavailable information.

Stride requests read access. The current client keeps activity totals in memory, stores the goal locally and has no Stride server upload. Calorie readings can include other activities. The app currently has no friend-sharing controls or account sync.

## Frontend handoff

The client uses Expo SDK 54, React Native 0.81.5, React 19.1 and TypeScript. A local Expo module connects the shared interface to Swift on iPhone and Kotlin on Android. A signed native build is needed to check phone activity.

| Area | Starting point inside healthApp_frontend |
| --- | --- |
| Main layout, daily card and refresh | `App.tsx` |
| Shared data types, comparison and goal | `src/activity.ts` |
| Search and calendar | `src/ActivitySearch.tsx` and `src/WeekCalendar.tsx` |
| Step and distance charts | `src/HourlyCharts.tsx` |
| Weekly view | `src/Training.tsx` |
| Profile and 21-day grid | `src/Profile.tsx` and `src/ProfileCalendar.tsx` |
| Bottom menu and visual tokens | `src/Navigation.tsx` and `src/theme.tsx` |
| Device integration | `modules/activity/` |
| Build instructions and roadmap | `README.md` |

A day can include `steps`, `meters` and `kcal` under a local date such as `2026-12-22`. Each field is optional. A future sync API should distinguish missing fields from zero and include a time-zone and source policy. Anyone working on the backend should agree on these meanings before implementing comparisons.

## Five-minute team demo

1. Open Summary. Call out whether you are viewing sample data or authorized device totals.
2. Search for a previous date. Show the step card and compare the busiest hours for steps and distance.
3. Swipe one week back. Tap a day, then return to today.
4. Open Training, inspect the weekly totals and tap a daily row to return to Summary.
5. Open Profile. Select a square and inspect the daily breakdown. Change the goal and show how the same readings receive different shading. Restore the original target afterward.
6. Open Leaderboard and explain which decisions are still pending.

## Checks before the next milestone

- Compare a completed day with the phone's source on both platforms. Check whole steps, distance units, energy and the hourly pattern.
- Try first launch, partial permissions, no records, revoked access, failed refresh and returning from the background. Confirm personal readings and sample data remain distinguishable.
- Check a week crossing a month or year, a missing baseline, goal changes and a recorded zero.
- Restart after saving a target. Check that the same goal returns and the activity refreshes as expected for that platform.
- Try a small phone, larger text and a screen reader. Check that the calendar, chart labels, search results and floating menu remain usable.
- On iPhone, launch the installed Release build with the Mac disconnected.

## Team decisions

1. **Profile.** Which identity fields can people edit locally? Which ones would they ever want visible to friends?
2. **Training.** Is the next priority separate walk/run sessions or recording a new workout?
3. **Goals.** Should a new target apply retroactively or only from its effective date?
4. **Accounts.** Can a guest keep using every local feature after optional sign-in launches? Which daily fields should sync with consent?
5. **Leaderboard.** Do friends compare weekly steps, days at goal, or another measure? Decide who can join, the shared time zone, tie rules, and how to handle duplicate devices and missing days.

**Suggested next milestone:** Validate totals on both platforms, finish permission and empty states, and make the sample identity editable. Keep sign-in, shared data and rankings as distinct later releases so each can be tested independently.
