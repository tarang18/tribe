<div align="center">

<img src="./docs/images/tribe-banner.png" alt="TRIBE — Original Fitness, Nutrition, Health & Music App" width="100%" />

# TRIBE

**Your workouts, meals, body progress, Health Connect stats, Spotify playback, and Monthly Music Wrapped — in one fast, offline-first app.**

*An original solo idea designed, engineered, and shipped from scratch by [Tarang Goel](https://github.com/tarang18) — no cloned templates, no copied designs.*

<p>
  <a href="https://tarang18.github.io/tribe/"><img src="https://img.shields.io/badge/Live%20App-Open%20PWA-ff5a1f?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Open Live App" /></a>
  <a href="https://github.com/tarang18/tribe/releases/download/android-latest/tribe-gymtrack-android.apk"><img src="https://img.shields.io/badge/Android-Download%20APK-0e9f8f?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" /></a>
  <a href="https://github.com/tarang18/tribe/releases/tag/android-latest"><img src="https://img.shields.io/badge/Version-v2.1.0-16151a?style=for-the-badge" alt="Version v2.1.0" /></a>
  <img src="https://img.shields.io/badge/Tests-69%20Passing-1DB954?style=for-the-badge" alt="69 Tests Passing" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-4a463d?style=for-the-badge" alt="MIT License" /></a>
</p>

[Try Web App](https://tarang18.github.io/tribe/) · [Install Free APK](https://tarang18.github.io/tribe/download.html) · [Changelog](./CHANGELOG.md) · [Report a Bug](https://github.com/tarang18/tribe/issues)

</div>

---

## Why I Built TRIBE

Most fitness apps force you to juggle four separate apps during a single workout — one for logging sets, one for tracking calories and macros, one for steps/sleep, and another just to control your gym music. **TRIBE** brings everything together cleanly under one roof, built personally from first principles with zero ads, plain-English UI, instant offline saves, and automatic dark/light theme sync.

---

## App Showcase

<p align="center">
  <img src="./docs/images/showcase-core.png" alt="TRIBE Train, Eat, and Proof screens in Sunrise Light theme" width="100%" />
</p>

<p align="center">
  <img src="./docs/images/showcase-music-backup.png" alt="TRIBE Spotify Now Playing, Monthly Music Wrapped, and Cloud Backup in Night Ember theme" width="100%" />
</p>

> Every image above is a real screenshot captured from **TRIBE v2.1.0** (Sunrise Light & Night Ember themes).

---

## What TRIBE Does

| Area | Features |
| :--- | :--- |
| **Train** | **50 curated exercises**, full 7-day weekly split, live one-handed workout focus mode, **Next Set progressive overload coach + 1-tap Warm-Up ramp**, **Set type toggles (`W` / `#` / `D`)**, PR detection, plate calculator, rest timer, custom routines, repeat & edit workouts, **Import Workouts (CSV exports)** |
| **Eat** | **On-device Barcode Food Scanner** (camera + offline pantry + public food lookup), natural-language & voice meal logger, **7-Day Fuel Trend chart**, **1-tap Quick Meal Staples (incl. Indian everyday foods)**, **Smart Calorie Check-In** (trend-based adaptive targets), saved **Favorite Meals** (cloud-synced), copy previous day, daily macro rings, and hydration tracker |
| **Proof** | Daily weigh-ins with 7-day trend & healthy range indicator, **interactive Muscle Recovery Map**, **Lift Strength Curve** per exercise, **Shareable Progress Card PNG**, body tape measurements, progress photo slider, 365-day activity heatmap, strength PR board, and **8 real-data Milestones & Badges** |
| **Health & Daily Coach** | **Daily Coach card** on Home connecting recovery, protein, calorie pace & steps + hardware pedometer step tracking & optional **Android Health Connect** sync (steps, active calories, heart rate, resting HR, sleep hours, and readiness tier) |
| **Spotify & Monthly Wrapped** | Blurred-artwork Now Playing deck, floating mini-player across tabs, playback device picker, and **Monthly Music Wrapped** (counts real songs played, listening duration, top tracks, top artists, peak listening hours, and 1st–7th of month recap banner) |
| **Sync, Backup & Updates** | **Try Without Account** local mode (upgrade anytime without losing logs), **English / हिन्दी** instant language switcher, Google Sign-In or email/passcode accounts, per-account isolated cloud sync (Upstash Redis / Vercel KV), safe exit flushes on app close, one-tap **Save Everything Now**, Download/Restore JSON backups, automated daily recap emails, and **silent online delta updates** (no forced APK redownloads) |

---

## How It Works

```mermaid
flowchart LR
    U["Phone / Browser<br/>(Android APK · PWA · Web)"] -->|"Local First<br/>Instant Saves"| LS["On-Device Storage<br/>& Offline Queue"]
    U -->|"X-Tribe-Account<br/>X-Tribe-Token"| API["Node.js REST API<br/>(Vercel Serverless / Local)"]
    API -->|"Isolated Per-Account Data"| DB["Upstash Redis / Vercel KV<br/>(or Local JSON in Dev)"]
    API --> G["Google OAuth"]
    API --> S["Spotify Web API"]
    API --> M["Resend Daily Recaps"]
    U -.->|"Optional Native Bridge"| HC["Android Health Connect<br/>& Step Sensor"]
    U -.->|"Delta Manifest Check"| OTA["GitHub Pages<br/>(Update Engine v2)"]
```

---

## Quick Install

- **Instant Web App / PWA:** Open [tarang18.github.io/tribe](https://tarang18.github.io/tribe/) and choose *Add to Home Screen*.
- **Direct Free Android APK:** Visit the [Install Guide](https://tarang18.github.io/tribe/download.html) or download [`tribe-gymtrack-android.apk`](https://github.com/tarang18/tribe/releases/download/android-latest/tribe-gymtrack-android.apk).
  - Signed with a persistent release key so future updates install right over the existing app — and regular UI/feature updates arrive silently online via Update Engine v2.
- **Google Play Flavor:** A separate Play-compliant bundle (`targetSdk 36`, `minSdk 26`, `REQUEST_INSTALL_PACKAGES` stripped) is automatically built alongside each release. See [`play-store/PLAY_STORE_LISTING.md`](./play-store/PLAY_STORE_LISTING.md).

---

## Tech Stack

- **Frontend:** React 18, Vite 5, Tailwind CSS, Framer Motion, Lucide React
- **Backend:** Framework-agnostic Node.js REST router (`server/`), Vercel Serverless adapter (`api/index.js`), Upstash Redis / Vercel KV (with local JSON persistence when self-hosted)
- **Android Shell:** Kotlin WebView wrapper (`android/`) with Health Connect, hardware step sensor, Chrome Custom Tabs OAuth, and optional Spotify media bridge
- **CI/CD:** GitHub Actions for Pages deployment + signed APK/AAB releases, Vercel production API deployments, Node native test runner (`node --test`)

---

## Local Development

```bash
git clone https://github.com/tarang18/tribe.git
cd tribe
npm install

npm start     # Start local REST API on http://localhost:5050
npm run dev   # Start Vite frontend on http://localhost:5173 (proxies /api -> :5050)
```

### Tests & Production Build

```bash
npm test      # Runs 69 unit & full API lifecycle tests
npm run build # Builds production dist/ and generates ota-manifest.json
```

---

## Privacy & Security

- Zero third-party ad networks or tracking brokers.
- OAuth secrets are encrypted at rest; per-account data is strictly isolated.
- Users can delete their account and cloud data anytime inside the app (`Profile → Privacy, Legal & Data Control → Delete Account & Data`) or via the [Data Deletion page](https://tarang18.github.io/tribe/delete-account.html).
- See [Privacy Policy](https://tarang18.github.io/tribe/privacy.html), [Terms of Service](https://tarang18.github.io/tribe/terms.html), and [`SECURITY.md`](./SECURITY.md).

---

## License

MIT © 2026 [Tarang Goel](https://github.com/tarang18). See [`LICENSE`](./LICENSE) for details.
