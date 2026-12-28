# Changelog

All notable releases of **TRIBE** are documented here.

## [1.8.2] — 2026-12-28
- **Full Persistence & Cloud Sync**: Monthly Music Wrapped stats and Favorite Meals now sync across devices and save inside backup files.
- **Safe Exit Flushes**: Pending edits flush immediately on tab close or app hide (`visibilitychange` / `pagehide`), with a 60 KB `keepalive` guard for large photo backups.
- **Pre-Hydration Edit Protection**: Edits made offline or before initial cloud sync completes are preserved cleanly.
- **Honest Save Feedback**: `POST /api/sync` verifies storage writes and returns `503` on failure; `POST /api/workouts` now preserves session notes.
- **End-to-End QA**: Verified with 31 unit tests, local 2-device Playwright reload testing, and live production round-trip checks.

## [1.8.1] — 2026-12-28
- Redesigned Spotify Now Playing deck with blurred album artwork backdrop and richer Monthly Wrapped strip.
- Improved floating mini-player layout, single-row `EAT` quick prompts, high-contrast dark-mode BMI marker dot, calmer empty step bars, and cleaner Watch card copy.

## [1.8.0] — 2026-12-28
- Launched **Monthly Music Wrapped**: automatically tracks songs played, listening duration, top tracks, top artists, peak listening time, and shareable monthly recaps (with 1st–7th of month banner).

## [1.7.4] — 2026-12-28
- Added **Milestones & Badges** (8 real-data achievements on the Proof tab).
- Added **1-Tap Quick Meal Staples** on the Eat tab and **Edit Past Workout** modal in Workout History.

## [1.7.3] — 2026-12-28
- Redesigned the Profile hub into **Your Day & Sharing**, **Your Data & Backup**, and **App Updates** with plain-English copy and live saved counts.

## [1.7.2] — 2026-12-28
- Simplified wording throughout the app and redesigned Daily Summary and Recent Activity modals for everyday users.

## [1.7.1] — 2026-12-28
- Fixed 7-day weekly split truncation, singular/plural grammar, button contrast, and dynamic APK workflow versioning.

## [1.7.0] — 2026-12-28
- Rebuilt **Update Engine v2** (`tribe-ota-cache-v2`) with atomic delta caching, anti-loop reload protection, and zero forced APK redownloads.
