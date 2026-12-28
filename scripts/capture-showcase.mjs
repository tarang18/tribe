import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const IMG_DIR = path.join(ROOT, 'docs', 'images');
const TMP = path.join(os.tmpdir(), `tribe-showcase-${Date.now()}`);

fs.mkdirSync(IMG_DIR, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const require = createRequire(import.meta.url);
function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    'playwright',
    path.join(ROOT, 'node_modules', 'playwright'),
    '/tmp/pw/node_modules/playwright',
    'C:/Users/rubyg/.gemini/antigravity/scratch/recorder/node_modules/playwright'
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      return require(c);
    } catch {
      // Try next location
    }
  }
  throw new Error('Playwright not found. Install playwright or set PLAYWRIGHT_PATH.');
}
const { chromium } = loadPlaywright();

const appVer = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'app-version.json'), 'utf8'));
const VERSION = appVer.versionName || '1.8.4';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

const now = new Date();
const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const dayStr = (offsetDays = 0) => {
  const d = new Date(now);
  d.setDate(d.getDate() - offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const today = dayStr(0);

const albumArtSvg =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff3b8d"/>
          <stop offset="50%" stop-color="#8b5cf6"/>
          <stop offset="100%" stop-color="#22d3ee"/>
        </linearGradient>
      </defs>
      <rect width="320" height="320" fill="url(#g)"/>
      <circle cx="160" cy="145" r="78" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5"/>
      <circle cx="160" cy="145" r="24" fill="#ccff00"/>
      <text x="160" y="268" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="26" letter-spacing="4">TRIBE MIX</text>
    </svg>`
  ).toString('base64');

const workoutLogs = [];
for (let i = 0; i < 18; i++) {
  workoutLogs.push({
    id: `wo_s${i}`,
    date: dayStr(i * 2 + (i % 3 === 0 ? 0 : 1)),
    routineName: ['Push Day', 'Pull Day', 'Legs Power', 'Upper Pump', 'Core & Move'][i % 5],
    durationMinutes: 48 + (i % 4) * 7,
    totalVolumeKg: 4200 + (i % 5) * 850,
    notes: i === 0 ? 'Top set felt crisp — ready to add 2.5 kg next week.' : '',
    exercises: [
      {
        exerciseId: 'bench_press',
        exerciseName: 'Barbell Bench Press',
        sets: [
          { setNum: 1, weightKg: 70 + (i % 4) * 5, reps: 8, completed: true },
          { setNum: 2, weightKg: 80 + (i % 4) * 2.5, reps: 6, completed: true }
        ]
      }
    ]
  });
}

const weightLogs = Array.from({ length: 10 }, (_, idx) => ({
  id: `wt_${idx}`,
  date: dayStr((9 - idx) * 4),
  weightKg: Number((70.8 + idx * 0.2).toFixed(1)),
  bodyFatPercent: Number((15.4 - idx * 0.1).toFixed(1))
}));

const stepLogs = Array.from({ length: 14 }, (_, idx) => ({
  date: dayStr(13 - idx),
  steps: [7420, 10840, 9120, 11430, 8650, 12190, 9540, 10310, 8820, 11260, 10420, 9780, 12640, 9180][idx],
  goal: 10000,
  distanceKm: 6.8,
  caloriesBurned: 367,
  activeMinutes: 82
}));

const musicStats = {
  version: 1,
  months: {
    [monthKey]: {
      totalMs: 214 * 60_000,
      totalPlays: 64,
      songs: {
        'id:t1': { title: 'Till I Collapse', artist: 'Eminem', albumArt: albumArtSvg, plays: 22, listenMs: 76 * 60_000 },
        'id:t2': { title: 'Blinding Lights', artist: 'The Weeknd', albumArt: '', plays: 16, listenMs: 52 * 60_000 },
        'id:t3': { title: 'Eye of the Tiger', artist: 'Survivor', albumArt: '', plays: 14, listenMs: 46 * 60_000 },
        'id:t4': { title: 'Believer', artist: 'Imagine Dragons', albumArt: '', plays: 12, listenMs: 40 * 60_000 }
      },
      artists: {
        eminem: { name: 'Eminem', plays: 22, listenMs: 76 * 60_000 },
        'the weeknd': { name: 'The Weeknd', plays: 16, listenMs: 52 * 60_000 },
        survivor: { name: 'Survivor', plays: 14, listenMs: 46 * 60_000 },
        'imagine dragons': { name: 'Imagine Dragons', plays: 12, listenMs: 40 * 60_000 }
      },
      days: {
        [dayStr(4)]: { plays: 9, listenMs: 30 * 60_000 },
        [dayStr(3)]: { plays: 15, listenMs: 51 * 60_000 },
        [dayStr(2)]: { plays: 8, listenMs: 27 * 60_000 },
        [dayStr(1)]: { plays: 14, listenMs: 46 * 60_000 },
        [today]: { plays: 18, listenMs: 60 * 60_000 }
      },
      hours: { '22': 130 * 60_000, '18': 84 * 60_000 }
    }
  },
  lastSeen: null
};

const topTracks = [
  { id: 't1', title: 'Till I Collapse', artist: 'Eminem', albumArt: albumArtSvg, durationMs: 297000 },
  { id: 't2', title: 'Blinding Lights', artist: 'The Weeknd', albumArt: '', durationMs: 200000 },
  { id: 't3', title: 'Eye of the Tiger', artist: 'Survivor', albumArt: '', durationMs: 245000 }
];
const topArtists = [
  { id: 'a1', name: 'Eminem', image: '', genres: ['hip hop', 'rap'] },
  { id: 'a2', name: 'The Weeknd', image: '', genres: ['synth-pop', 'r&b'] },
  { id: 'a3', name: 'Survivor', image: '', genres: ['classic rock'] }
];

const seedDb = {
  ownerAccountId: 'u_demo',
  ownerGmail: 'tarang@tribe.app',
  activeProfileId: 'p_1',
  userProfile: {
    name: 'Tarang',
    unitSystem: 'metric',
    currentWeightKg: 72.6,
    startingWeightKg: 70.8,
    targetWeightKg: 75,
    heightCm: 176,
    bodyFatPercent: 14.5,
    dailyCalorieGoal: 2450,
    dailyProteinGoal: 140,
    dailyCarbsGoal: 280,
    dailyFatGoal: 75,
    dailyWaterGoalMl: 3000,
    dailyStepGoal: 10000,
    streak: 14
  },
  weeklySplit: [
    { day: 'Mon', focus: 'Push', muscleGroup: 'Chest · Shoulders · Triceps', status: 'completed' },
    { day: 'Tue', focus: 'Pull', muscleGroup: 'Back · Biceps', status: 'completed' },
    { day: 'Wed', focus: 'Legs', muscleGroup: 'Quads · Hamstrings', status: 'active', isToday: true },
    { day: 'Thu', focus: 'Upper', muscleGroup: 'Upper Body Power', status: 'upcoming' },
    { day: 'Fri', focus: 'Core', muscleGroup: 'Core & Conditioning', status: 'upcoming' },
    { day: 'Sat', focus: 'Move', muscleGroup: 'Active Mobility', status: 'upcoming' },
    { day: 'Sun', focus: 'Rest', muscleGroup: 'Full Recovery', status: 'rest' }
  ],
  nutritionToday: {
    date: today,
    waterGlasses: 7,
    meals: [
      { id: 'm1', name: 'Oats, Whey & Banana', category: 'Breakfast', calories: 545, protein: 38, carbs: 79, fat: 9 },
      { id: 'm2', name: 'Chicken Rice Bowl', category: 'Lunch', calories: 640, protein: 46, carbs: 72, fat: 14 },
      { id: 'm3', name: 'Greek Yogurt & Almonds', category: 'Snack', calories: 290, protein: 21, carbs: 14, fat: 16 }
    ]
  },
  nutritionLogs: [
    {
      date: today,
      waterGlasses: 7,
      meals: [
        { id: 'm1', name: 'Oats, Whey & Banana', category: 'Breakfast', calories: 545, protein: 38, carbs: 79, fat: 9 },
        { id: 'm2', name: 'Chicken Rice Bowl', category: 'Lunch', calories: 640, protein: 46, carbs: 72, fat: 14 },
        { id: 'm3', name: 'Greek Yogurt & Almonds', category: 'Snack', calories: 290, protein: 21, carbs: 14, fat: 16 }
      ]
    }
  ],
  favoriteMeals: [
    { id: 'f1', name: '2 Boiled Eggs', category: 'Breakfast', calories: 155, protein: 13, carbs: 1, fat: 11 },
    { id: 'f2', name: 'Whey Shake', category: 'Snack', calories: 130, protein: 25, carbs: 3, fat: 2 }
  ],
  workoutLogs,
  personalRecords: {
    bench_press: { exerciseName: 'Barbell Bench Press', weightKg: 87.5, reps: 6, estimated1RM: 101.5, date: dayStr(2) },
    deadlift: { exerciseName: 'Conventional Deadlift', weightKg: 145, reps: 5, estimated1RM: 163, date: dayStr(5) },
    barbell_squat: { exerciseName: 'Barbell Back Squat', weightKg: 115, reps: 6, estimated1RM: 133.5, date: dayStr(7) }
  },
  weightLogs,
  measurements: [{ id: 'ms1', date: today, chestCm: 102, waistCm: 79, armsCm: 37, shouldersCm: 118, thighLeftCm: 57 }],
  photos: [],
  activityLogs: [
    { id: 'a1', date: today, timestamp: new Date().toISOString(), type: 'workout', title: 'Finished Push Day', description: '55 mins · 5,050 kg volume', icon: 'Dumbbell', badgeColor: 'orange' },
    { id: 'a2', date: today, timestamp: new Date().toISOString(), type: 'nutrition', title: 'Logged Lunch', description: 'Chicken Rice Bowl · 640 kcal (46g P)', icon: 'Utensils', badgeColor: 'orange' },
    { id: 'a3', date: today, timestamp: new Date().toISOString(), type: 'water', title: 'Logged Water', description: '1,750 ml today', icon: 'Droplets', badgeColor: 'cyan' }
  ],
  todaySteps: { date: today, steps: 9180, goal: 10000, distanceKm: 6.71, caloriesBurned: 367, activeMinutes: 83, source: 'health-connect' },
  stepLogs,
  customRoutines: [],
  spotifyState: {
    connected: true,
    mode: 'server-oauth',
    activeDevice: { id: 'd1', name: 'OnePlus Buds Pro', type: 'Smartphone', is_active: true },
    currentTrack: {
      id: 't1',
      title: 'Till I Collapse',
      artist: 'Eminem',
      album: 'The Eminem Show',
      albumArt: albumArtSvg,
      isPlaying: true,
      progressMs: 142000,
      durationMs: 297000
    },
    topTracks,
    topArtists,
    monthlyWindow: 'short_term',
    monthlySyncedAt: new Date().toISOString()
  },
  appleWatchData: {
    connected: true,
    deviceName: 'Health Connect',
    date: today,
    steps: 9180,
    activeCalories: 482,
    avgHeartRate: 71,
    restingHeartRate: 56,
    exerciseMinutes: 64,
    sleepHours: 7.6,
    source: 'health-connect',
    syncedAt: new Date().toISOString()
  },
  musicStats,
  profiles: [],
  dailyArchives: { [today]: { date: today, structured: { savedAt: new Date().toISOString() } } }
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  if (cleanUrl === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok' }));
  }
  if (cleanUrl.startsWith('/api/integrations/spotify/monthly')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(
      JSON.stringify({
        success: true,
        monthlyWindow: 'short_term',
        monthlySyncedAt: new Date().toISOString(),
        addedRecentPlays: 0,
        topTracks,
        topArtists,
        musicStats
      })
    );
  }
  if (cleanUrl.startsWith('/api/integrations/spotify/live')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(seedDb.spotifyState));
  }
  if (cleanUrl.startsWith('/api/data')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(seedDb));
  }
  if (cleanUrl.startsWith('/api/auth/config')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(
      JSON.stringify({
        googleEnabled: true,
        googleOAuthRedirectReady: true,
        spotifyEnabled: true,
        capabilities: { serverEmailConfigured: true, emailProvider: 'resend' }
      })
    );
  }
  if (cleanUrl.startsWith('/api/')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ success: true }));
  }
  let fp = path.join(DIST, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = path.join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });

try {
  async function makeContext(theme) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      colorScheme: theme
    });
    await ctx.addInitScript(
      ({ db, themeMode, ms }) => {
        localStorage.setItem(
          'gymtrack_account_session',
          JSON.stringify({ account: { id: 'u_demo', name: 'Tarang', gmail: 'tarang@tribe.app' }, token: 'demo_tok' })
        );
        localStorage.setItem('tribe_theme_mode', themeMode);
        localStorage.setItem('gymtrack_profile', JSON.stringify(db.userProfile));
        localStorage.setItem('gymtrack_weekly_split', JSON.stringify(db.weeklySplit));
        localStorage.setItem('gymtrack_nutrition', JSON.stringify(db.nutritionToday));
        localStorage.setItem('gymtrack_nutrition_logs', JSON.stringify(db.nutritionLogs));
        localStorage.setItem('gymtrack_weight_logs', JSON.stringify(db.weightLogs));
        localStorage.setItem('gymtrack_workout_logs', JSON.stringify(db.workoutLogs));
        localStorage.setItem('gymtrack_prs', JSON.stringify(db.personalRecords));
        localStorage.setItem('gymtrack_measurements', JSON.stringify(db.measurements));
        localStorage.setItem('gymtrack_activity_logs', JSON.stringify(db.activityLogs));
        localStorage.setItem('gymtrack_today_steps', JSON.stringify(db.todaySteps));
        localStorage.setItem('gymtrack_step_logs', JSON.stringify(db.stepLogs));
        localStorage.setItem('gymtrack_spotify_state', JSON.stringify(db.spotifyState));
        localStorage.setItem('gymtrack_apple_watch', JSON.stringify(db.appleWatchData));
        localStorage.setItem('tribe_favorite_meals', JSON.stringify(db.favoriteMeals));
        localStorage.setItem('tribe_music_stats_v1', JSON.stringify(ms));
        localStorage.setItem('gymtrack_daily_archives', JSON.stringify(db.dailyArchives));
      },
      { db: seedDb, themeMode: theme, ms: musicStats }
    );
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(1700);
    return { ctx, page };
  }

  // Light screens
  const light = await makeContext('light');
  await light.page.screenshot({ path: path.join(TMP, 'home-light.png') });
  await light.page.getByRole('button', { name: /train/i }).last().click();
  await light.page.waitForTimeout(700);
  await light.page.screenshot({ path: path.join(TMP, 'train-light.png') });
  await light.page.getByRole('button', { name: /eat/i }).last().click();
  await light.page.waitForTimeout(700);
  await light.page.screenshot({ path: path.join(TMP, 'eat-light.png') });
  await light.page.getByRole('button', { name: /proof/i }).last().click();
  await light.page.waitForTimeout(700);
  await light.page.getByRole('button', { name: /heatmap/i }).first().click();
  await light.page.waitForTimeout(700);
  await light.page.screenshot({ path: path.join(TMP, 'progress-light.png') });
  await light.page.getByRole('button', { name: /profile/i }).last().click();
  await light.page.waitForTimeout(800);
  const backupHeading = light.page.getByText('Your Data & Backup').first();
  if (await backupHeading.count()) {
    await backupHeading.scrollIntoViewIfNeeded();
    await light.page.waitForTimeout(400);
  }
  await light.page.screenshot({ path: path.join(TMP, 'profile-light.png') });
  await light.ctx.close();

  // Dark screens + Midnight Aurora Wrapped poster
  const dark = await makeContext('dark');
  await dark.page.screenshot({ path: path.join(TMP, 'home-dark.png') });
  await dark.page.getByRole('button', { name: /profile/i }).last().click();
  await dark.page.waitForTimeout(800);
  const spCard = dark.page.locator('#tribe-spotify-card').first();
  if (await spCard.count()) {
    await spCard.scrollIntoViewIfNeeded();
    await dark.page.waitForTimeout(500);
  }
  await dark.page.screenshot({ path: path.join(TMP, 'spotify-dark.png') });
  await dark.page.getByRole('button', { name: /Monthly Wrapped/i }).first().click();
  await dark.page.waitForTimeout(650);
  // Advance to slide 4 (Collectible Share Poster)
  for (let i = 0; i < 4; i++) {
    await dark.page.getByRole('button', { name: 'Next', exact: true }).click();
    await dark.page.waitForTimeout(350);
  }
  await dark.page.screenshot({ path: path.join(TMP, 'wrapped-dark.png') });
  await dark.ctx.close();

  const b64 = (name) => 'data:image/png;base64,' + fs.readFileSync(path.join(TMP, name)).toString('base64');
  const iconB64 = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'public', 'icon-192.png')).toString('base64');

  const comp = await browser.newContext({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 2 });
  const cp = await comp.newPage();

  // 1. Hero Banner
  await cp.setContent(`
    <!doctype html><html><head><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,-apple-system,sans-serif;}
    body{width:1280px;height:640px;overflow:hidden;position:relative;background:
      radial-gradient(900px 520px at 82% 20%, rgba(255,90,31,0.34), transparent 62%),
      radial-gradient(760px 500px at 18% 92%, rgba(14,159,143,0.28), transparent 60%),
      linear-gradient(135deg,#111014 0%,#19171e 55%,#12181a 100%);
    color:#fff;display:flex;align-items:center;padding:56px 72px;gap:56px;}
    .grid{position:absolute;inset:0;opacity:.08;background-image:linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px);background-size:48px 48px;}
    .left{position:relative;z-index:2;flex:1.15;}
    .brand{display:flex;align-items:center;gap:14px;margin-bottom:22px;}
    .brand img{width:54px;height:54px;border-radius:16px;box-shadow:0 12px 32px rgba(255,90,31,.45);}
    .badge{padding:6px 14px;border-radius:999px;background:rgba(255,90,31,.18);border:1px solid rgba(255,90,31,.45);color:#ff9b70;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;}
    h1{font-size:82px;font-weight:900;letter-spacing:-0.04em;line-height:.94;margin-bottom:18px;}
    h1 span{color:#ff5a1f;}
    p{font-size:21px;line-height:1.45;color:rgba(255,255,255,.78);max-width:560px;margin-bottom:28px;}
    .pills{display:flex;flex-wrap:wrap;gap:10px;}
    .pill{padding:9px 15px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);font-size:14px;font-weight:600;color:#f5efe6;}
    .right{position:relative;z-index:2;width:430px;height:540px;display:flex;align-items:center;justify-content:center;}
    .phone{position:absolute;border-radius:36px;padding:8px;background:linear-gradient(160deg,#3d3a46,#111014);box-shadow:0 36px 80px rgba(0,0,0,.62),0 0 0 1px rgba(255,255,255,.14);}
    .phone img{display:block;border-radius:28px;width:100%;}
    .p1{width:236px;left:0;top:52px;transform:rotate(-7deg);}
    .p2{width:258px;right:6px;top:16px;transform:rotate(5deg);z-index:3;}
    </style></head><body>
    <div class="grid"></div>
    <div class="left">
      <div class="brand">
        <img src="${iconB64}" />
        <span class="badge">Original Indie Build · v${VERSION}</span>
      </div>
      <h1>TRIBE<span>.</span></h1>
      <p>Train, eat, track body progress, sync Health Connect, control Spotify, and get a Monthly Music Wrapped — all in one fast, offline-first app.</p>
      <div class="pills">
        <span class="pill">Free Android APK</span>
        <span class="pill">Installable PWA</span>
        <span class="pill">Cloud Sync</span>
        <span class="pill">Health Connect</span>
        <span class="pill">Spotify + Wrapped</span>
      </div>
    </div>
    <div class="right">
      <div class="phone p1"><img src="${b64('home-light.png')}" /></div>
      <div class="phone p2"><img src="${b64('home-dark.png')}" /></div>
    </div>
    </body></html>
  `);
  await cp.waitForTimeout(250);
  await cp.screenshot({ path: path.join(IMG_DIR, 'tribe-banner.png') });

  // 2. Core Light Showcase
  await cp.setViewportSize({ width: 1280, height: 720 });
  await cp.setContent(`
    <!doctype html><html><head><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,-apple-system,sans-serif;}
    body{width:1280px;height:720px;overflow:hidden;background:linear-gradient(160deg,#fbf7f1 0%,#f3ebe0 55%,#eaf6f3 100%);padding:40px 48px;display:flex;flex-direction:column;justify-content:space-between;}
    .hdr{display:flex;align-items:baseline;justify-content:space-between;}
    h2{font-size:34px;font-weight:900;color:#16151a;letter-spacing:-0.025em;}
    h2 span{color:#ff5a1f;}
    .sub{font-size:15px;font-weight:600;color:#6c665a;}
    .row{display:flex;justify-content:center;gap:42px;align-items:flex-end;margin-top:16px;}
    .col{display:flex;flex-direction:column;align-items:center;gap:12px;}
    .phone{width:262px;padding:8px;border-radius:36px;background:linear-gradient(160deg,#2b2931,#121116);box-shadow:0 28px 60px rgba(22,21,26,.22);}
    .phone img{width:100%;display:block;border-radius:28px;}
    .cap{font-size:14px;font-weight:800;color:#16151a;letter-spacing:.02em;text-transform:uppercase;}
    .cap span{color:#0e9f8f;font-weight:600;text-transform:none;margin-left:6px;}
    </style></head><body>
    <div class="hdr">
      <h2>Train, Fuel &amp; <span>Prove Progress</span></h2>
      <div class="sub">Real v${VERSION} screenshots · Sunrise Light theme</div>
    </div>
    <div class="row">
      <div class="col"><div class="phone"><img src="${b64('train-light.png')}" /></div><div class="cap">Train <span>7-day split &amp; history</span></div></div>
      <div class="col"><div class="phone"><img src="${b64('eat-light.png')}" /></div><div class="cap">Eat <span>1-tap staples &amp; macros</span></div></div>
      <div class="col"><div class="phone"><img src="${b64('progress-light.png')}" /></div><div class="cap">Proof <span>Heatmap &amp; badges</span></div></div>
    </div>
    </body></html>
  `);
  await cp.waitForTimeout(250);
  await cp.screenshot({ path: path.join(IMG_DIR, 'showcase-core.png') });

  // 3. Night Ember, Midnight Aurora Wrapped & Cloud Sync Showcase
  await cp.setContent(`
    <!doctype html><html><head><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,-apple-system,sans-serif;}
    body{width:1280px;height:720px;overflow:hidden;background:
      radial-gradient(640px 420px at 18% 18%,rgba(139,92,246,.32),transparent 65%),
      radial-gradient(600px 420px at 54% 82%,rgba(255,59,141,.28),transparent 65%),
      radial-gradient(560px 400px at 88% 24%,rgba(34,211,238,.22),transparent 65%),
      linear-gradient(155deg,#0b0816 0%,#151026 100%);
    color:#fff;padding:40px 48px;display:flex;flex-direction:column;justify-content:space-between;}
    .hdr{display:flex;align-items:baseline;justify-content:space-between;}
    h2{font-size:34px;font-weight:900;letter-spacing:-0.025em;}
    h2 span{color:#ccff00;}
    .sub{font-size:15px;font-weight:600;color:rgba(255,255,255,.65);}
    .row{display:flex;justify-content:center;gap:42px;align-items:flex-end;margin-top:16px;}
    .col{display:flex;flex-direction:column;align-items:center;gap:12px;}
    .phone{width:262px;padding:8px;border-radius:36px;background:linear-gradient(160deg,#3d3a46,#121116);box-shadow:0 28px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.14);}
    .phone img{width:100%;display:block;border-radius:28px;}
    .cap{font-size:14px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;}
    .cap span{color:#22d3ee;font-weight:600;text-transform:none;margin-left:6px;}
    </style></head><body>
    <div class="hdr">
      <h2>Spotify, <span>Midnight Aurora Wrapped</span> &amp; Sync</h2>
      <div class="sub">Real v${VERSION} screenshots · Auto-updated via CI</div>
    </div>
    <div class="row">
      <div class="col"><div class="phone"><img src="${b64('spotify-dark.png')}" /></div><div class="cap">Spotify <span>Blurred deck &amp; strip</span></div></div>
      <div class="col"><div class="phone"><img src="${b64('wrapped-dark.png')}" /></div><div class="cap">Wrapped <span>4-week Top &amp; poster</span></div></div>
      <div class="col"><div class="phone"><img src="${b64('profile-light.png')}" /></div><div class="cap">Backup <span>Simple cloud safety</span></div></div>
    </div>
    </body></html>
  `);
  await cp.waitForTimeout(250);
  await cp.screenshot({ path: path.join(IMG_DIR, 'showcase-music-backup.png') });

  await comp.close();

  // Keep README version badge & screenshot caption synced automatically
  const readmePath = path.join(ROOT, 'README.md');
  if (fs.existsSync(readmePath)) {
    let readme = fs.readFileSync(readmePath, 'utf8');
    readme = readme.replace(
      /img\.shields\.io\/badge\/Version-v[0-9.]+-16151a/g,
      `img.shields.io/badge/Version-v${VERSION}-16151a`
    );
    readme = readme.replace(/alt="Version v[0-9.]+"/g, `alt="Version v${VERSION}"`);
    readme = readme.replace(
      /captured from \*\*TRIBE v[0-9.]+\*\*/g,
      `captured from **TRIBE v${VERSION}**`
    );
    fs.writeFileSync(readmePath, readme, 'utf8');
  }

  console.log(`SHOWCASE_UPDATED: v${VERSION}`, fs.readdirSync(IMG_DIR));
} finally {
  await browser.close();
  server.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
