# Changelog

All notable releases of **TRIBE** are documented here.

## [2.1.0] — 2026-12-28
- **Original Barcode Food Scanner**: Built TRIBE's own camera barcode scanner modal (`BarcodeDetector` + live video reticle) with manual barcode search, an offline packaged-food pantry (including Indian staples), free public nutrition lookup fallback, portion multiplier (`0.5×`–`2×`), and meal category picker.
- **English / हिन्दी Language Switcher**: Added TRIBE's own lightweight zero-dependency language engine (`English` / `हिन्दी`) toggleable live from Profile → Appearance & Theme.
- **Neutral Copy & Original Attribution**: Updated workout import descriptions and docs so TRIBE contains zero third-party app credits anywhere.

## [2.0.1] — 2026-12-28
- **Smart Calorie Cooldown**: After applying a new calorie target, TRIBE waits 7 days (`Target locked in`) before suggesting another shift so your body has time to respond instead of nagging immediately.
- **Focus Mode `TABS` Button**: Browse Routines, Exercises, History, or PRs right in the middle of a live workout without discarding or losing your session — tap **Live Session** to jump straight back.
- **Dark-Mode Chart Fix**: Fixed `8-Week Volume Progression` empty week bars turning bright white in Night Ember Dark mode.
- **Accessibility & Plain-English Polish**: Added screen-reader label to the Auto-Update switch, replaced `"Sync server"` offline banner with friendly copy, changed export toast to `"Saved X workouts to file!"`, and added `kg`/`lbs` unit label to `All-Time Volume`.

## [2.0.0] — 2026-12-28
- **Next Set Coach (Auto Progressive Overload)**: Analyzes your last session inside active Focus Mode and suggests your exact next working weight & reps, with 1-tap **Use Target** pre-fill and 1-tap **Add Warm-Ups** (`50% / 70% / 85%` plate-rounded ramp sets).
- **Set Type Toggles (`W` / `#` / `D`)**: Tap any set badge to switch between Warm-Up, Working, and Drop sets. Warm-up sets are now safely excluded from PR detection and progression targets.
- **Lift Strength Curve**: Free per-exercise strength progression chart inside Progress → Heatmap showing estimated best lift across sessions with tap-to-inspect points and gain percentage.
- **Shareable Progress Card**: Generate a high-resolution `1080×1350` TRIBE progress poster PNG right on-device (matches your Light or Dark theme) to share or save with one tap.
- **Daily Coach on Home**: Live personalized card connecting muscle recovery, calorie trend, protein left, and evening steps into one clear next action.
- **7-Day Fuel Trend Chart**: Visual weekly calorie & protein consistency chart inside Eat with daily target coloring.
- **Expanded Exercise Library (32 → 50)**: Added 18 popular Chest, Back, Legs, Shoulders, Arms, and Core exercises with full form cues and breathing notes.
- **Unit Polish**: Focus Mode column header now dynamically matches `KG` / `LBS`, and CSV export button uses plain-English `Export` label.

## [1.9.0] — 2026-12-28
- **Try Without Account**: Start tracking immediately on your phone with zero sign-in friction and zero background network errors; connect an account anytime from Profile without losing your logs.
- **Import Workouts (CSV Exports)**: Bring your past strength sessions right into History with automatic layout detection, `kg`/`lbs` conversion, duplicate skipping, and preview confirmation.
- **Smart Calorie Check-In**: Gentle trend-based daily calorie recommendations computed from your recent weigh-ins and goal (Cut / Maintain / Bulk), with one-tap target updates.
- **Interactive Muscle Recovery Map**: Tap any muscle group in Progress → Heatmap to see readiness (`Ready` / `Resting` / `Recovering`), freshness percentage, hours since last trained, and weekly set load.
- **Everyday Indian Meal Staples**: Added `2 Roti + Sabzi`, `Poha Bowl`, and `Curd Rice` to one-tap quick logging in Eat.

## [1.8.6] — 2026-12-28
- **Visual Polish & Dark-Mode Contrast**: Fixed dark-mode BMI marker dot visibility, redesigned Body Measurements target silhouette with tap support and neutral theme-safe fills, shortened heading + added `Ideal < 0.5` Waist/Height hint, unclipped Eat quick chips + comma-formatted calorie goal, and switched Sleep icon to Sunrise Teal.

## [1.8.5] — 2026-12-28
- **Plain-English Copy Everywhere**: Removed remaining technical words across Music Wrapped, Spotify connection help, Nutrition, Measurements, Step file import, Phone Install guide, and Reset dialogs for a simpler everyday experience.

## [1.8.4] — 2026-12-28
- **Spotify 4-Week Monthly Sync**: Expanded backend fetch to pull Spotify's `short_term` (~4-week) Top 20 Tracks, Top 20 Artists (with photos & genres), and max 50 recent plays — deduplicated automatically into exact calendar-month buckets.
- **On-Demand Monthly Endpoint**: Added `GET /api/integrations/spotify/monthly` and a 1-tap refresh button inside the Wrapped modal.
- **Spotify 4-Week vs Play Counts Toggle**: Switch between Spotify's official 4-week monthly rankings and TRIBE's play counts right on Top Tracks & Top Artists.
- **Full Spotify History JSON Import**: Drop an official Spotify `Streaming_History_Audio_*.json` / `StreamingHistory_music_*.json` privacy export inside Wrapped to import every single `>=30s` play from the entire month (and past months).

## [1.8.3] — 2026-12-28
- **Monthly Music Wrapped Redesign (Midnight Aurora Theme)**: Completely new obsidian plum, electric violet, hot magenta, cyan, and acid lime aesthetic with distinct mood gradients across all 5 slides.
- **Creative Poster Slides**: Spinning neon vinyl `#1` anthem spotlight, artist halo, equalizer-style daily rhythm chart with peak indicator, workout soundtrack count (`≈ X full workouts`), and holographic collectible share poster card.
- **Matching Card Strip & Banner**: Updated the Spotify card's Monthly Wrapped strip and 1st–7th ready banner to match the Midnight Aurora theme.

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
