import { getLocalDateString } from './dateUtils.js';
import { calculate1RM } from './helpers.js';

function addDays(dateObj, delta) {
  const d = new Date(dateObj);
  d.setDate(d.getDate() + delta);
  return d;
}

export function computeTrainingStreaks(workoutLogs = [], weightLogs = [], today = new Date()) {
  const activeSet = new Set();
  for (const w of workoutLogs) {
    if (w?.date) activeSet.add(w.date);
  }
  for (const wl of weightLogs) {
    if (wl?.date) activeSet.add(wl.date);
  }

  // Current streak (allow today to be unlogged yet if yesterday was active)
  const todayIso = getLocalDateString(today);
  let cursor = activeSet.has(todayIso) ? new Date(today) : addDays(today, -1);
  let currentStreak = 0;
  for (let i = 0; i < 400; i++) {
    const iso = getLocalDateString(cursor);
    if (activeSet.has(iso)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Best consecutive-day streak across all logged dates
  const sortedDates = Array.from(activeSet).sort();
  let bestStreak = 0;
  let running = 0;
  let prevMs = null;
  for (const iso of sortedDates) {
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) continue;
    const ms = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevMs = ms;
  }

  // Active days in last 30 days
  let activeDays30d = 0;
  for (let i = 0; i < 30; i++) {
    if (activeSet.has(getLocalDateString(addDays(today, -i)))) {
      activeDays30d += 1;
    }
  }

  return { currentStreak, bestStreak, activeDays30d };
}

export function computeWeeklyVolume(workoutLogs = [], weeks = 8, today = new Date()) {
  const buckets = [];
  const endOfCurrent = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // Align week buckets ending on today (rolling 7-day windows)
  for (let w = weeks - 1; w >= 0; w--) {
    const end = addDays(endOfCurrent, -w * 7);
    const start = addDays(end, -6);
    const startIso = getLocalDateString(start);
    const endIso = getLocalDateString(end);
    const label = w === 0 ? 'Now' : `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    buckets.push({
      label,
      startIso,
      endIso,
      volumeKg: 0,
      sessions: 0,
      durationMin: 0
    });
  }

  for (const wo of workoutLogs) {
    if (!wo?.date) continue;
    for (const bucket of buckets) {
      if (wo.date >= bucket.startIso && wo.date <= bucket.endIso) {
        bucket.volumeKg += Number(wo.totalVolumeKg || 0);
        bucket.sessions += 1;
        bucket.durationMin += Number(wo.durationMinutes || 0);
        break;
      }
    }
  }

  return buckets;
}

export function computeTopPRs(personalRecords = {}, limit = 6) {
  if (!personalRecords || typeof personalRecords !== 'object') return [];
  return Object.entries(personalRecords)
    .map(([id, pr]) => {
      const weightKg = Number(pr?.weightKg || 0);
      const reps = Number(pr?.reps || 1);
      const estimated1RM = Number(pr?.estimated1RM || calculate1RM(weightKg, reps) || weightKg);
      return {
        id,
        exerciseName: pr?.exerciseName || id,
        weightKg,
        reps,
        estimated1RM: Math.round(estimated1RM * 10) / 10,
        date: pr?.date || ''
      };
    })
    .filter((pr) => pr.weightKg > 0)
    .sort((a, b) => b.estimated1RM - a.estimated1RM)
    .slice(0, limit);
}

export function computeAdherenceStats({
  stepLogs = [],
  todaySteps = null,
  nutritionLogs = [],
  nutritionToday = null,
  dailyStepGoal = 10000,
  dailyCalorieGoal = 2400
} = {}) {
  const stepByDate = new Map();
  for (const s of stepLogs || []) {
    if (s?.date && Number.isFinite(Number(s.steps))) {
      stepByDate.set(s.date, Math.max(Number(s.steps), stepByDate.get(s.date) || 0));
    }
  }
  if (todaySteps?.date && Number.isFinite(Number(todaySteps.steps))) {
    stepByDate.set(
      todaySteps.date,
      Math.max(Number(todaySteps.steps), stepByDate.get(todaySteps.date) || 0)
    );
  }
  const stepValues = Array.from(stepByDate.values()).filter((v) => v > 0);
  const avgSteps =
    stepValues.length > 0
      ? Math.round(stepValues.reduce((sum, v) => sum + v, 0) / stepValues.length)
      : 0;
  const stepGoalHitDays = stepValues.filter((v) => v >= (dailyStepGoal || 10000)).length;

  const nutByDate = new Map();
  const summarizeMeals = (meals) =>
    (Array.isArray(meals) ? meals : []).reduce(
      (acc, m) => ({
        calories: acc.calories + Number(m?.calories || 0),
        protein: acc.protein + Number(m?.protein || 0)
      }),
      { calories: 0, protein: 0 }
    );

  for (const log of nutritionLogs || []) {
    if (log?.date) {
      const totals = summarizeMeals(log.meals);
      if (totals.calories > 0) nutByDate.set(log.date, totals);
    }
  }
  if (nutritionToday?.date && Array.isArray(nutritionToday.meals) && nutritionToday.meals.length > 0) {
    const totals = summarizeMeals(nutritionToday.meals);
    if (totals.calories > 0) nutByDate.set(nutritionToday.date, totals);
  }

  const nutEntries = Array.from(nutByDate.values());
  const avgCalories =
    nutEntries.length > 0
      ? Math.round(nutEntries.reduce((s, e) => s + e.calories, 0) / nutEntries.length)
      : 0;
  const avgProtein =
    nutEntries.length > 0
      ? Math.round(nutEntries.reduce((s, e) => s + e.protein, 0) / nutEntries.length)
      : 0;
  const targetKcal = dailyCalorieGoal || 2400;
  const calGoalHitDays = nutEntries.filter(
    (e) => Math.abs(e.calories - targetKcal) <= targetKcal * 0.15
  ).length;

  return {
    avgSteps,
    stepGoalHitDays,
    loggedStepDays: stepValues.length,
    avgCalories,
    avgProtein,
    calGoalHitDays,
    loggedNutDays: nutEntries.length
  };
}

function escapeCsvCell(val) {
  let str = String(val ?? '');
  // Guard against spreadsheet formula injection (Excel / Google Sheets)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildWorkoutsCsv(workoutLogs = []) {
  const header = ['Date', 'Routine', 'Duration (min)', 'Total Volume (kg)', 'Exercises', 'Completed Sets'];
  const rows = [header.join(',')];
  for (const wo of workoutLogs || []) {
    const exercises = Array.isArray(wo?.exercises) ? wo.exercises : [];
    const exNames = exercises.map((e) => e.exerciseName || e.exerciseId).join(' | ');
    const completedSets = exercises.reduce(
      (sum, e) => sum + (Array.isArray(e.sets) ? e.sets.filter((s) => s.completed).length : 0),
      0
    );
    rows.push(
      [
        wo?.date || '',
        wo?.routineName || 'Workout',
        wo?.durationMinutes || 0,
        wo?.totalVolumeKg || 0,
        exNames,
        completedSets
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

export function buildWeeklySummaryText({
  athleteName = 'Athlete',
  streaks,
  thisWeek,
  adherence,
  topPR,
  unitLabel = 'kg',
  formatWeight = (v) => Math.round(v)
}) {
  const lines = [
    `TRIBE Weekly Summary — ${athleteName}`,
    `Streak: ${streaks?.currentStreak || 0}d current · ${streaks?.bestStreak || 0}d best (${streaks?.activeDays30d || 0}/30 active days)`,
    `This week: ${thisWeek?.sessions || 0} workout${thisWeek?.sessions === 1 ? '' : 's'} · ${formatWeight(thisWeek?.volumeKg || 0).toLocaleString()} ${unitLabel} moved`,
  ];
  if (adherence?.loggedStepDays > 0) {
    lines.push(`Steps avg: ${adherence.avgSteps.toLocaleString()}/day (${adherence.stepGoalHitDays}/${adherence.loggedStepDays} goal hits)`);
  }
  if (adherence?.loggedNutDays > 0) {
    lines.push(`Nutrition avg: ${adherence.avgCalories.toLocaleString()} kcal · ${adherence.avgProtein}g protein`);
  }
  if (topPR) {
    lines.push(`Top PR: ${topPR.exerciseName} — ${formatWeight(topPR.weightKg)} ${unitLabel} × ${topPR.reps} (est 1RM ${formatWeight(topPR.estimated1RM)} ${unitLabel})`);
  }
  return lines.join('\n');
}

export function formatWorkoutShareText(workout, { isMetric = true, formatWeight } = {}) {
  const unitLabel = isMetric ? 'kg' : 'lbs';
  const fmt =
    formatWeight ||
    ((kg) => {
      const n = Number(kg) || 0;
      return isMetric ? Math.round(n * 10) / 10 : Math.round(n * 2.20462 * 10) / 10;
    });
  const name = workout?.routineName || workout?.name || 'Workout';
  const date = workout?.date || '';
  const mins = Number(workout?.durationMinutes || 0);
  const totalVolKg = Number(workout?.totalVolumeKg || 0);
  const exercises = Array.isArray(workout?.exercises) ? workout.exercises : [];
  let totalCompletedSets = 0;

  const exLines = exercises.map((ex) => {
    const sets = Array.isArray(ex?.sets) ? ex.sets : [];
    const logged = sets.filter((s) => Number(s?.weightKg) > 0 && Number(s?.reps) > 0);
    const done = logged.filter((s) => s?.completed !== false);
    const counted = done.length > 0 ? done : logged;
    totalCompletedSets += counted.length;
    const exName = ex?.exerciseName || ex?.displayName || 'Exercise';
    if (counted.length === 0) {
      return `• ${exName}: ${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`;
    }
    let topSet = counted[0];
    let best1RM = calculate1RM(Number(topSet.weightKg), Number(topSet.reps));
    for (const s of counted.slice(1)) {
      const est = calculate1RM(Number(s.weightKg), Number(s.reps));
      if (est > best1RM) {
        best1RM = est;
        topSet = s;
      }
    }
    const wDisp = fmt(topSet.weightKg);
    const estDisp = Math.round(fmt(best1RM));
    return `• ${exName}: ${counted.length} ${counted.length === 1 ? 'set' : 'sets'} · Top ${wDisp} ${unitLabel} × ${topSet.reps} (1RM ~${estDisp} ${unitLabel})`;
  });

  const lines = [
    `TRIBE Workout — ${name}${date ? ` (${date})` : ''}`,
    `${mins} min · ${Math.round(fmt(totalVolKg)).toLocaleString()} ${unitLabel} volume · ${totalCompletedSets} ${totalCompletedSets === 1 ? 'set' : 'sets'}`,
    ...(exLines.length ? ['', ...exLines] : []),
    ...(String(workout?.notes || '').trim() ? ['', `Note: ${String(workout.notes).trim()}`] : [])
  ];
  return lines.join('\n');
}

export function computeMilestones({
  workoutLogs = [],
  weightLogs = [],
  personalRecords = {},
  stepLogs = [],
  todaySteps = null,
  nutritionLogs = [],
  nutritionToday = null,
  dailyProteinGoal = 120,
  today = new Date()
} = {}) {
  const workoutsCount = Array.isArray(workoutLogs) ? workoutLogs.length : 0;
  const prsCount =
    personalRecords && typeof personalRecords === 'object'
      ? Object.values(personalRecords).filter((p) => Number(p?.weightKg) > 0).length
      : 0;
  const streaks = computeTrainingStreaks(workoutLogs, weightLogs, today);

  let maxSteps = Number(todaySteps?.steps ?? todaySteps?.count ?? 0) || 0;
  for (const s of stepLogs || []) {
    const val = Number(s?.steps || 0);
    if (val > maxSteps) maxSteps = val;
  }

  const pGoal = Math.max(40, Number(dailyProteinGoal) || 120);
  const sumProtein = (day) =>
    Array.isArray(day?.meals)
      ? Math.round(day.meals.reduce((acc, m) => acc + (Number(m?.protein) || 0), 0))
      : 0;
  let maxProtein = sumProtein(nutritionToday);
  for (const d of nutritionLogs || []) {
    const p = sumProtein(d);
    if (p > maxProtein) maxProtein = p;
  }

  const clampPct = (val, target) =>
    target > 0 ? Math.min(100, Math.round((Math.max(0, val) / target) * 100)) : 0;

  return [
    {
      id: 'first_workout',
      title: 'First Workout',
      desc: 'Finish 1 training session',
      unlocked: workoutsCount >= 1,
      progressPct: clampPct(workoutsCount, 1),
      progressLabel: `${Math.min(workoutsCount, 1)} / 1`
    },
    {
      id: 'streak_3',
      title: '3-Day Streak',
      desc: 'Show up 3 days in a row',
      unlocked: streaks.bestStreak >= 3,
      progressPct: clampPct(streaks.bestStreak, 3),
      progressLabel: `${Math.min(streaks.bestStreak, 3)} / 3 days`
    },
    {
      id: 'streak_7',
      title: '7-Day Streak',
      desc: 'Full week of momentum',
      unlocked: streaks.bestStreak >= 7,
      progressPct: clampPct(streaks.bestStreak, 7),
      progressLabel: `${Math.min(streaks.bestStreak, 7)} / 7 days`
    },
    {
      id: 'workouts_10',
      title: '10 Sessions',
      desc: 'Build a real lifting habit',
      unlocked: workoutsCount >= 10,
      progressPct: clampPct(workoutsCount, 10),
      progressLabel: `${Math.min(workoutsCount, 10)} / 10`
    },
    {
      id: 'steps_10k',
      title: '10k Steps Club',
      desc: 'Hit 10,000 steps in a day',
      unlocked: maxSteps >= 10000,
      progressPct: clampPct(maxSteps, 10000),
      progressLabel: `${Math.min(maxSteps, 10000).toLocaleString()} / 10,000`
    },
    {
      id: 'protein_hit',
      title: 'Protein Goal',
      desc: `Reach ${pGoal}g protein in a day`,
      unlocked: maxProtein >= pGoal,
      progressPct: clampPct(maxProtein, pGoal),
      progressLabel: `${Math.min(maxProtein, pGoal)} / ${pGoal}g`
    },
    {
      id: 'first_pr',
      title: 'First Best Lift',
      desc: 'Record a personal best',
      unlocked: prsCount >= 1,
      progressPct: clampPct(prsCount, 1),
      progressLabel: `${Math.min(prsCount, 1)} / 1`
    },
    {
      id: 'active_week',
      title: 'Consistent',
      desc: '5 active days in last 30 days',
      unlocked: streaks.activeDays30d >= 5,
      progressPct: clampPct(streaks.activeDays30d, 5),
      progressLabel: `${Math.min(streaks.activeDays30d, 5)} / 5 days`
    }
  ];
}
