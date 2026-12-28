# TRIBE GymTrack

> Workouts, PRs, USDA macro nutrition, body composition, steps, Health Connect recovery, and Spotify mini-player — built as a free **Android APK**, installable **PWA**, and cloud-synced web app.

## Live Links
- **Web App / PWA:** https://tarang18.github.io/gymtrack/
- **Free Install Page (APK + PWA):** https://tarang18.github.io/gymtrack/download.html
- **Latest Signed Android APK:** https://github.com/tarang18/gymtrack/releases/download/android-latest/tribe-gymtrack-android.apk
- **Backend API:** https://gymtrack-tribe.vercel.app/api/health
- **Privacy Policy:** https://tarang18.github.io/gymtrack/privacy.html
- **Terms of Service:** https://tarang18.github.io/gymtrack/terms.html
- **Account & Data Deletion:** https://tarang18.github.io/gymtrack/delete-account.html

## Core Features
- **Live Workout Tracker:** One-handed focus mode, set/rep/RPE logging, Repeat Workout, PR detection, Brzycki 1RM & Smart Warm-Up Ramp calculator, barbell plate calculator, drift-free rest timer, and searchable history logbook.
- **Smart Nutrition & Hydration:** Natural-language & voice meal parser, Copy Previous Day, Saved Favorite chips, Mifflin-St Jeor macro targets, and daily water tracker.
- **Weight & Body Composition:** Daily weigh-ins with 7-day moving average, Goal ETA projection, circumference tape tracker with V-Taper/WHtR ratios, CSV export, and progress photo comparison slider.
- **Analytics Engine:** Active/best streaks, 8-week volume progression, 365-day tap-to-inspect heatmap, PR Trophy Board, and Watch Readiness score.
- **Steps, Health Connect & Spotify:** Hardware pedometer, optional Android Health Connect telemetry (heart rate, resting HR, sleep stages, workouts, calories, distance), and optional Spotify mini-player with device picker.
- **Auth, Offline & Auto-Updates:** Optional Google Sign-In or email/passcode cloud sync, offline-first local persistence, automatic dark/light theme sync, instant in-app + web account deletion (`DELETE /api/auth/account`), and seamless online OTA updates.

## Android Distribution Flavors
- **`sideload`** (`tribe-gymtrack-android.apk`): Direct free signed APK distributed via GitHub Releases with silent online delta updates and optional in-app APK updates when `minNativeVersionCode` rises.
- **`play`** (`tribe-gymtrack-play.aab`): Google Play compliant bundle (`targetSdk 36`, `minSdk 26`) with `REQUEST_INSTALL_PACKAGES` stripped and sideload updaters disabled.

Store metadata and graphics live in [`play-store/`](./play-store/PLAY_STORE_LISTING.md).

## Tech Stack
- **Frontend:** React 18, Vite 5, Tailwind CSS, Framer Motion, Lucide React
- **Backend:** Node.js REST API (`server/`), Vercel Serverless adapter (`api/`), Vercel Blob / local JSON storage
- **Android:** Kotlin WebView shell with Health Connect, hardware step sensor, Chrome Custom Tabs OAuth, and optional Spotify Notification Listener

## Local Development & Tests
```bash
npm install
npm run dev       # http://localhost:5173 (proxies /api to :5050)
npm start         # Run backend API server on :5050
npm test          # Run unit tests (node --test)
npm run build     # Production build + OTA manifest generation
```

## License
MIT License.
