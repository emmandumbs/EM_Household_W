# FamilyOS

FamilyOS is a unified household operating system built with **React**, **TypeScript**, **Tailwind CSS**, **Vite**, and an **Express** server API for optional server-side **Gemini AI** (`@google/genai`) features.

## Core Spaces & Features
- **Peaceful Sanctuary Cover & Local Onboarding**: Quick entry portal (`PeacefulCoverScreen`) with Guest Local / Create Local / Household Invite Code onboarding.
- **Kitchen & Meals**: Weekly meal calendar, allergy sentinel warnings across family member profiles, recipe cookbook (with URL/YouTube/PDF/text universal recipe importer, 47.6mm QR meal board card designer, and hands-free cooking mode with step timers), pantry/fridge/freezer inventory tracking, auto-generated grocery lists, and food waste tracking.
- **Home Chores**: Smart member rotation & open claim board, parent approval workflows, checklists, household supplies & manuals, and a family points reward store.
- **Wardrobe & Outfit Studio**: Closet inventory with automatic wear-to-laundry chore escalation, anatomical head-to-toe & moodboard Outfit Canvas Studio with AI Outfit Stylist, seasonal packing capsules, and laundry queue.
- **Body Care**: Daily AM/PM/weekly rituals with streak tracking, PAO (Period After Opening) product expiry shelf tracking, and one-tap grocery refills.
- **Library & Growth**: Home library catalog with lending & overdue tracking, live Pomodoro/Deep Work focus timer, study zone checklists, growth milestones, and AI Book/Study Plan mentor.
- **Family Suite & Tools**: Generational family tree, relationship care check-ins, 100% annual gift budget allocator, universal `.ics` calendar export, household email briefing composer, home maintenance & pinboard, printable sheets & 47.6mm recipe tile Print Center, RBAC permissions, 6 curated mood themes with light/dark modes, and full JSON backup/restore.

## Running Locally
```bash
npm install
npm run dev
```
Set `GEMINI_API_KEY` in `.env` to enable live Gemini AI responses (deterministic offline fallbacks are built in when no API key is configured).

## Platform Adaptations from Original Android App
- **Persisted State**: Local `Room` / `SharedPreferences` storage is replaced by browser `localStorage` (`familyos_web_state_v1`) plus downloadable JSON backup & restore.
- **Printing & Calendar**: Android `PrintManager` and `CalendarContract` are implemented as browser `window.print()` printable sheets and universal `.ics` calendar downloads.
- **Android-Native Only (Omitted)**: Home-screen Glance widgets, background Android `WorkManager` notifications, and direct device SMS receivers are omitted in the web runtime.
