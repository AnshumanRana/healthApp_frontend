# Stride · walking and running frontend

Stride is a working name. Start with a private activity calendar that opens without signup. Validate it against the phone first. Add a local profile next, then accounts, then comparisons with friends. The React Native client lives here. The sibling `healthApp_backend` directory is reserved for the later API.

## Run the first screen

Use Node 22 and npm. The project pins Expo SDK 54, React Native 0.81.5 and TypeScript. From the workspace root run the following commands.

```sh
cd healthApp_frontend
npm ci
npm run typecheck
npm start
```

The first screen shows **Sample data** so the calendar is usable before granting access. Tap any past day or today to change the summary. Use **Back to today** to reset the selection. A compatible Expo Go client can preview the JavaScript UI. Phone reads require the native module compiled into the app. [Expo native module guide](https://docs.expo.dev/modules/get-started/)

### Test on your iPhone

1. Install Xcode and CocoaPods. Pair an unlocked iPhone with the Mac, trust the computer and enable Developer Mode on the phone.
2. Use a unique bundle identifier in `app.json` for your Apple team. Run `npx expo prebuild --platform ios` and open the generated workspace in Xcode.
3. Select the app target, choose a signing team that supports HealthKit, and verify the HealthKit capability under Signing & Capabilities. A paid Apple Developer team may be needed for provisioning.
4. Run `npm run ios:standalone` and choose the phone, or select your iPhone and press Run in Xcode. The shared Run scheme uses Release to embed the app. Rebuild to pick up code changes.
5. Tap the **refresh icon** at the top right to connect to Apple Health. Allow any combination of steps, walking and running distance, and active energy. Compare a completed day with the same date in Health. Refresh after a walk and allow time for the phone or watch to update.
6. Stop the app in Xcode, disconnect the cable and open Stride from the Home Screen with the Mac off. Close the app and reopen it. After the first Apple Health permission request, check that real activity reloads on launch and when returning to the foreground. Reinstall with Xcode when the signing profile expires.
7. If a value is missing, check the metric in Health and the app's read access. HealthKit keeps read denial private. An empty response can also mean there are no samples for that day.

### Test on Android

1. Use Android Studio, the Android SDK and JDK 17. Connect a USB debugging device running Android 14 or newer with Health Connect available.
2. Check that a phone or fitness app has recorded activity in Health Connect. On some devices you need to enable writing in the source app.
3. Run `npm run android -- --device`. Tap the **refresh icon** at the top right to connect to Health Connect and select which metrics to read.
4. Check totals for yesterday and today, then revoke one permission and refresh. The remaining granted metrics should still display.

Native changes require a rebuild. If you change the Expo configuration, regenerate the relevant native project with Expo prebuild. Keep native source in `modules/activity` and manifest changes in the config plugin. The generated root iOS and Android folders are ignored.

## Phase 1 · Local activity calendar

**Current starter** — one screen, no account, no backend dependency. iPhone users see sample data until Apple Health access has been requested. Stride checks whether HealthKit needs a permission prompt, then reloads daily totals on launch and foreground when no prompt is needed. Android users connect manually. Phone totals live in memory for the session. The app requests read access only and sends no activity to a server.

| Dashboard item | How it works |
| --- | --- |
| Steps | Daily total rounded to the nearest whole step after aggregation. The default is 8,000 steps. In Profile, type a whole number from 1 to 99,999, choose a preset or adjust by 500, then tap **Save goal**. The phone remembers this setting after a restart. |
| Distance | Kilometers from HealthKit walking and running distance, or Health Connect distance across recorded activities. |
| Active kcal | Active energy recorded by the source. Other activities can contribute. Calories are never inferred from steps in device mode. |
| Active days | Count visible calendar dates with at least one recorded step. A partial day counts. |
| Weekly change | The percentage on the step card compares steps from Monday through today with the same weekdays last week. It stays on the current week as you browse. A dash indicates a missing step total or a zero baseline. |
| Calendar | Swipe across a Monday–Sunday week or tap the arrows. Select a day to update the totals and both charts. The date range covers the visible week. Goal days have checks, dashed circles indicate missing steps and future dates are disabled. |
| Progress | The bar caps at the daily goal. Active days count dates with steps in the displayed week. |
| Hourly charts | Each card displays one bar per local hour for the selected day. The four labels mark midnight, 6 AM, noon and 6 PM. The selected day's steps and walking/running distance are queried separately. Sample mode uses example walks. |
| Search | Search the calendar by date, weekday, metric or step count. Tap a result to select the day. |
| Missing data | Dashed circles indicate missing steps. A dash indicates a missing metric. Distance or energy can be present without steps. |

The dashboard summarizes daily movement. Separating a walk from a run requires workout records or a dedicated session tracker. The starter reads daily aggregates, so it cannot label individual sessions or show their routes.

### Data flow

- [App.tsx](App.tsx) renders the summary, date selection, contribution grid, and connection states.
- [src/activity.ts](src/activity.ts) builds local calendar dates, returns deterministic sample values, requests Android permissions and calls the native reader. A day has optional `steps`, `meters` and `kcal` values. Its key is a local Gregorian date such as `2026-12-25`.
- [iPhone reader](modules/activity/ios/ActivityModule.swift) requests up to 91 days in daily buckets using HealthKit statistics. [Apple authorization](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) · [Daily statistics](https://developer.apple.com/documentation/healthkit/hkstatisticscollectionquery)
- [Android reader](modules/activity/android/src/main/java/app/activity/ActivityModule.kt) uses the Android 14 framework and reads the last 30 calendar days. Older cells can be empty. Health Connect availability and coverage depend on the phone and connected sources. [Health Connect setup](https://developer.android.com/health-and-fitness/guides/health-connect/develop/get-started) · [Aggregation](https://developer.android.com/health-and-fitness/guides/health-connect/develop/read-data/aggregate-data)
- [app.json](app.json) declares access and [withHealthPrivacy.js](withHealthPrivacy.js) registers the Android permission usage screen. The app uses platform totals to avoid manually adding overlapping phone and watch records.

### Complete before starting profiles

- [x] Build the first dashboard, selectable calendar and sample preview.
- [x] Wire read-only native queries and manual refresh for both platforms.
- [ ] Check a signed iPhone build and an Android device against their health apps. Test full, partial and denied access, a missing provider, an empty history, a phone plus watch, and a day with zero steps.
- [ ] Test midnight, changing time zones, leap day and daylight saving on the device. Recheck the calendar after the app resumes.
- [x] Reload iPhone totals on launch and foreground without prompting returning users.
- [ ] Verify revoked and partial permissions on a physical phone. Add Android automatic refresh after initial access.
- [ ] Add a larger day picker for small screens and verify VoiceOver, TalkBack and larger text.
- [ ] Decide whether Android needs more than 30 days of history and support for Android 9–13 through the Jetpack client. Check platform support before requesting extended history.
- [ ] If separate walks and runs matter, read workout sessions with additional permission and show duration, distance and pace for each. Keep session totals separate from daily aggregates.

**Exit check** — after a real walk, refresh and verify the correct day, totals, missing fields and calendar shade on both phones. Confirm the app works offline and opens without creating a user.

## Phase 2 · Local profile customization

The Profile tab uses a bundled portrait and fictional identity from `src/Profile.tsx`. Tap **Step goal** to edit the local daily target. The 21-day grid uses Summary readings and ends today. Tap a square to inspect the date, steps, distance, active energy and percentage of the current goal. The darkest square represents 100% or more. Dashed squares indicate missing readings.

1. Replace the sample identity with an editable nickname, optional avatar, height and weight. Add distance units.
2. Save settings on the phone, validate a positive goal and support resetting preferences. Keep health records in the platform store.
3. Use the goal for the progress bar and update the calendar scale and legend together. Changing the goal updates historical progress and checks using the new target. Keep the underlying measurements in meters and kcal.
4. Verify that edits survive a restart, switching units preserves totals and resetting the profile leaves phone records intact.

**Exit check** — personalize the app offline, restart it and confirm the same preferences and activity history reappear after refresh.

## Phase 3 · Optional accounts and sync

1. Agree on an API contract with the backend developer. Add sign-in from Profile and keep local tracking available to guests.
2. Store session credentials in the platform secure store. Bind the local profile to an account only after the user chooses to link it.
3. Show a preview of the dates and fields to upload. Ask separately for sync consent. Exclude all sample records. Start with daily steps for comparisons.
4. Send date, time zone, source and daily totals. The server derives user identity from the session. Replace a day's snapshot on retry. For multiple phones, choose a primary source per day to prevent double counting.
5. Test offline retries, corrections to prior days, expired sessions, sign-out, switching accounts, disconnecting a device and deleting an account.

**Exit check** — two test accounts can sync independently. Repeated syncs produce identical totals. A guest can continue using the calendar.

## Phase 4 · Friends, sharing and ranking

1. Add invitations with accept, decline, remove and block actions. Keep sharing private by default.
2. Let users choose which friends can see a weekly score. Preview the shared information before joining. Keep calories, detailed history and routes private by default.
3. Start with a proposed Monday–Sunday steps leaderboard. Use a shared challenge time zone, explain the cutoff, tie equal scores and show the last sync time. For different time zones, define how daily buckets map to that shared week before enabling rankings.
4. Calculate scores on the backend from authorized daily snapshots. Show each friend's weekly total and the gap to the current user. Distinguish an unsynced score from a recorded zero.
5. Test with two accounts across a week boundary. Verify corrections, ties, late syncs and immediate removal from comparisons after sharing is disabled.

**Exit check** — two friends can opt in, compare the same week and withdraw access independently. Verify the server denies requests from unrelated accounts.
