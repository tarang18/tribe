# TRIBE GymTrack — Google Play Store Launch Packet

## 1. App Identity
- **App Name**: `TRIBE GymTrack`
- **Package ID (`applicationId`)**: `com.tribe.gymtrack`
- **Category**: `Health & Fitness`
- **Tags**: Fitness, Workout, Nutrition, Weight loss, Health & fitness
- **Target SDK / Min SDK**: `targetSdk = 36` / `compileSdk = 36` / `minSdk = 26` (Android 8.0+)
- **Signed Release Bundle**: `tribe-gymtrack-play.aab` (built automatically by GitHub Actions `bundlePlayRelease`, published under release tag `android-latest`)
- **Play Flavor Permission Compliance**: `REQUEST_INSTALL_PACKAGES` is **removed** from `android/app/src/play/AndroidManifest.xml`. (Direct sideload updates stay on the separate `sideload` APK flavor only.)

## 2. Required Public URLs (Hosted on GitHub Pages)
- **Privacy Policy**: `https://tarang18.github.io/gymtrack/privacy.html`
- **Terms of Service**: `https://tarang18.github.io/gymtrack/terms.html`
- **Account & Data Deletion**: `https://tarang18.github.io/gymtrack/delete-account.html`
- **Website**: `https://tarang18.github.io/gymtrack/`
- **Support Email**: Update `tarang18@gmail.com` in `public/privacy.html`, `public/terms.html`, and `public/delete-account.html` if you prefer a dedicated support address.

## 3. Store Listing Copy

### Short Description (78 / 80 chars)
`Track workouts, PRs, calories, steps, Health Connect recovery & body progress.`

### Full Description
```
TRIBE GymTrack brings your entire training routine into one fast, focused Sunrise Energy fitness hub.

TRAIN & BREAK PRs
• Log sets, reps, and RPE with a focus mode designed for one-handed gym use
• One-tap Repeat Workout from history with previous loads pre-filled
• Automatic Personal Record detection with Brzycki estimated 1RM tracking
• Built-in barbell plate calculator and drift-free background rest timer with haptics & sound

SMART NUTRITION & HYDRATION
• Natural-language & voice meal parser backed by USDA nutrition math
• One-tap Copy Previous Day meals and Saved Favorite quick-add chips
• Macro targets, metabolic advisor (cut / maintain / lean bulk), and daily water tracker

BODY COMPOSITION & ANALYTICS ENGINE
• Daily weight progression with 7-day moving average and projected Goal ETA
• Body circumference tape tracker with V-Taper, Chest/Waist, and WHtR symmetry ratios
• Side-by-side progress photo timeline
• Active & best streaks, rolling 8-week volume progression, tap-to-inspect 365-day heatmap, PR Trophy Board, and CSV/JSON backup exports

STEPS, HEALTH CONNECT & SPOTIFY
• Hardware step counter + optional Android Health Connect sync for steps, heart rate, resting HR, sleep stages, workouts, distance, and calories
• Watch Recovery & Readiness score inside Analytics
• Optional Spotify mini-player controls right while you train
• Works offline with automatic dark/light theme sync and optional Google Sign-In cloud backup
```

### Release Notes (`v1.6.0` / web `1.6.9`)
```
• Initial Google Play Store release of TRIBE GymTrack
• Live Analytics Engine: streaks, 8-week volume progression, PR rankings, tap-to-inspect heatmap & Watch Readiness score
• Nutrition Copy Previous Day, Saved Favorite meals, Weight Goal ETA projection & Body Measurements symmetry ratios
• One-tap Repeat Workout, History Logbook search, 1RM & Smart Warm-Up Ramp calculator, and drift-free background rest timer
• In-app Privacy Policy, Terms of Service, and Account & Data Deletion controls
```

## 4. Included Store Graphics (`play-store/`)
- `icon-512.png` — `512 × 512` PNG app icon
- `feature-graphic-1024x500.png` — `1024 × 500` PNG feature graphic
- `screenshot-1-analytics.png` — `1080 × 1920` phone screenshot
- `screenshot-2-weight.png` — `1080 × 1920` phone screenshot
- `screenshot-3-nutrition.png` — `1080 × 1920` phone screenshot
- `screenshot-4-workouts.png` — `1080 × 1920` phone screenshot

## 5. Play Console Declarations (Copy-Paste Reference)

### Data Safety Form
- **Does your app collect or share user data?** `Yes` (optional account & cloud sync).
- **Is data encrypted in transit?** `Yes` (HTTPS/TLS everywhere; `usesCleartextTraffic="false"`).
- **Can users request data deletion?** `Yes` — in-app (`PROFILE → Privacy, Legal & Data Control → Delete Account & Data`) and web (`https://tarang18.github.io/gymtrack/delete-account.html`).
- **Data types**:
  - Personal info: Name, Email address (Account management, optional)
  - Health & fitness: Fitness info & Health Connect data (App functionality only, optional, NOT shared with advertisers, NOT used for ads)
  - Photos: Progress photos uploaded voluntarily by the user (App functionality only, optional)
  - App activity: Workout/nutrition/app preferences (App functionality)

### Health Connect Permissions Declaration
Declare **each** read permission as **App functionality (Fitness & wellness dashboard, personal progress tracking, readiness score, and user-initiated daily summaries — never ads/sale)**:
- `READ_STEPS`, `READ_DISTANCE`, `READ_ACTIVE_CALORIES_BURNED`, `READ_TOTAL_CALORIES_BURNED` — daily movement dashboard & adherence tracking.
- `READ_HEART_RATE`, `READ_RESTING_HEART_RATE` — Watch Recovery & Readiness score and trend chart.
- `READ_SLEEP` — Sleep stage breakdown and readiness calculation.
- `READ_EXERCISE` — 7-day workout import into the TRIBE logbook.
- `READ_WEIGHT` — Weight progression sync alongside manual check-ins.

### Notification Listener (`SpotifyListenerService`)
- Optional, user-initiated toggle only.
- Justification: Displays currently playing Spotify track title/artist/controls inside the workout mini-player without leaving an active workout session. Does not read messages, emails, or OTP notifications.

### Content Rating & Audience
- Target audience: `13+` / `18+` (no children's features).
- Ads: `No, my app does not contain ads.`
- IARC questionnaire: `Health & Fitness`, no violence/gambling/user-to-user public chat.

## 6. Exact Step-by-Step Launch Checklist
1. Create a Google Play Developer account (`$25` one-time registration) at `https://play.google.com/console`.
2. Click **Create app** → Name: `TRIBE GymTrack`, Default language: `English`, Type: `App`, Free.
3. Upload `tribe-gymtrack-play.aab` (from GitHub Actions artifact `tribe-gymtrack-play-aab` or release `android-latest`).
4. Opt in to **Play App Signing** (note the SHA-1 / SHA-256 **Play App Signing key certificate** and add it to Google Cloud OAuth if using native Android Google Sign-In!).
5. Fill out **Store listing** using the copy and graphics in `play-store/`.
6. Fill out **Privacy policy**, **App access** (provide a test account login for Google reviewers if needed, or state users can create one automatically), **Ads** (`No`), **Content rating**, **Target audience** (`13+`), **Data safety**, and **Health Connect declaration**.
7. **Closed testing (personal developer accounts)**: Invite **12+ opted-in testers** for **14 continuous days** (if required by your account type), then apply for **Production** access and roll out!
