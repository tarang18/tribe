import { calculate1RM, kgToLbs, lbsToKg } from './helpers.js';

function roundToPlate(value, isMetric) {
  const step = isMetric ? 2.5 : 5;
  const minVal = isMetric ? 20 : 45;
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.max(minVal, Math.round(value / step) * step);
}

function normalizeKey(str) {
  return String(str || '').toLowerCase().trim();
}

function matchesExercise(entry, exerciseId, exerciseName) {
  if (!entry) return false;
  if (exerciseId && entry.exerciseId && entry.exerciseId === exerciseId) return true;
  const targetName = normalizeKey(exerciseName);
  const entryName = normalizeKey(entry.exerciseName);
  return Boolean(targetName && entryName && targetName === entryName);
}

/**
 * Builds a clean 3-set warm-up ramp (50% x 6, 70% x 4, 85% x 2) leading up to a working weight.
 */
export function buildWarmupRampSets(targetWeight, { isMetric = true } = {}) {
  const num = Number(targetWeight);
  if (!Number.isFinite(num) || num <= 0) return [];
  const step = isMetric ? 2.5 : 5;
  const round = (v) => Math.max(step, Math.round(v / step) * step);
  const barFloor = isMetric ? 20 : 45;
  const raw = [
    { pct: 0.5, reps: 6 },
    { pct: 0.7, reps: 4 },
    { pct: 0.85, reps: 2 }
  ];

  const out = [];
  let prev = 0;
  for (const r of raw) {
    let w = round(num * r.pct);
    if (num >= barFloor * 1.4 && w < barFloor) w = barFloor;
    if (w >= num) continue;
    if (w <= prev) w = prev + step;
    if (w >= num) continue;
    prev = w;
    out.push({
      weight: w,
      weightKg: isMetric ? w : Math.round(lbsToKg(w) * 10) / 10,
      reps: r.reps,
      type: 'warmup',
      completed: false
    });
  }
  return out;
}

/**
 * Computes a plain-English progressive overload target for the next session
 * from the most recent completed working sets of an exercise.
 */
export function getExerciseProgressionSuggestion(exercise, workoutLogs = [], { isMetric = true } = {}) {
  const unitLabel = isMetric ? 'kg' : 'lbs';
  const step = isMetric ? 2.5 : 5;
  const exId = exercise?.exerciseId || '';
  const exName = exercise?.exerciseName || exercise?.displayName || '';

  const sortedLogs = [...(workoutLogs || [])].sort((a, b) =>
    String(b?.date || '').localeCompare(String(a?.date || ''))
  );

  let matchedEx = null;
  let matchedDate = '';
  for (const log of sortedLogs) {
    const hit = (log?.exercises || []).find((e) => matchesExercise(e, exId, exName));
    if (hit && Array.isArray(hit.sets) && hit.sets.length > 0) {
      const workSets = hit.sets.filter(
        (s) => s?.type !== 'warmup' && Number(s?.weightKg) > 0 && Number(s?.reps) > 0
      );
      if (workSets.length > 0) {
        matchedEx = { ...hit, sets: workSets };
        matchedDate = log.date || '';
        break;
      }
    }
  }

  if (!matchedEx) {
    return {
      hasHistory: false,
      unitLabel,
      targetWeight: null,
      targetWeightKg: null,
      targetReps: null,
      previousBestText: '',
      headline: 'First time logging this lift',
      reason: 'Pick a comfortable weight you can lift cleanly for 8–10 reps to set your starting mark.',
      warmupRamp: []
    };
  }

  let bestSet = matchedEx.sets[0];
  let best1RM = calculate1RM(Number(bestSet.weightKg), Number(bestSet.reps));
  for (const s of matchedEx.sets.slice(1)) {
    const est = calculate1RM(Number(s.weightKg), Number(s.reps));
    if (est > best1RM) {
      best1RM = est;
      bestSet = s;
    }
  }

  const prevWeightKg = Number(bestSet.weightKg);
  const prevReps = Math.max(1, Math.round(Number(bestSet.reps)));
  const prevDisp = isMetric ? Math.round(prevWeightKg * 2) / 2 : Math.round(kgToLbs(prevWeightKg) / 2.5) * 2.5;
  const previousBestText = `${prevDisp} ${unitLabel} × ${prevReps}`;

  let targetWeight = prevDisp;
  let targetReps = prevReps;
  let headline = '';
  let reason = '';

  if (prevReps >= 10) {
    targetWeight = Math.round((prevDisp + step) * 2) / 2;
    targetReps = 8;
    headline = `Try ${targetWeight} ${unitLabel} × ${targetReps}`;
    reason = `You hit ${previousBestText} last time${matchedDate ? ` (${matchedDate})` : ''} — step up by +${step} ${unitLabel} and build back from 8 reps.`;
  } else if (prevReps >= 8) {
    targetWeight = Math.round((prevDisp + step) * 2) / 2;
    targetReps = Math.max(6, prevReps - 1);
    headline = `Go for ${targetWeight} ${unitLabel} × ${targetReps}`;
    reason = `Strong work on ${previousBestText} last session. Add +${step} ${unitLabel} today if warm-ups feel crisp.`;
  } else {
    targetWeight = prevDisp;
    targetReps = prevReps + 1;
    headline = `Aim for ${targetWeight} ${unitLabel} × ${targetReps}`;
    reason = `Match ${prevDisp} ${unitLabel} and chase 1 extra clean rep over last time (${previousBestText}).`;
  }

  const targetWeightKg = isMetric ? targetWeight : Math.round(lbsToKg(targetWeight) * 10) / 10;
  const warmupRamp = buildWarmupRampSets(targetWeight, { isMetric });

  return {
    hasHistory: true,
    unitLabel,
    targetWeight,
    targetWeightKg,
    targetReps,
    previousBestText,
    headline,
    reason,
    warmupRamp,
    lastDate: matchedDate
  };
}

/**
 * Returns logged exercises ranked by frequency for the Strength Progression Curve selector.
 */
export function getLoggedExercisesSummary(workoutLogs = []) {
  const map = new Map();
  for (const wo of workoutLogs || []) {
    for (const ex of wo?.exercises || []) {
      const workSets = (ex?.sets || []).filter(
        (s) => s?.type !== 'warmup' && Number(s?.weightKg) > 0 && Number(s?.reps) > 0
      );
      if (workSets.length === 0) continue;
      const key = ex.exerciseId || normalizeKey(ex.exerciseName);
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          key,
          exerciseId: ex.exerciseId || '',
          exerciseName: ex.exerciseName || ex.displayName || key,
          muscle: ex.muscle || '',
          sessions: 0
        });
      }
      map.get(key).sessions += 1;
    }
  }
  return Array.from(map.values()).sort((a, b) => b.sessions - a.sessions || a.exerciseName.localeCompare(b.exerciseName));
}

/**
 * Extracts chronological best-lift trend points for one exercise across all completed workouts.
 */
export function computeExerciseStrengthHistory(workoutLogs = [], exerciseKey) {
  if (!exerciseKey) return [];
  const points = [];
  const sortedLogs = [...(workoutLogs || [])].sort((a, b) =>
    String(a?.date || '').localeCompare(String(b?.date || ''))
  );

  for (const wo of sortedLogs) {
    const match = (wo?.exercises || []).find(
      (ex) => ex?.exerciseId === exerciseKey || normalizeKey(ex?.exerciseName) === normalizeKey(exerciseKey)
    );
    if (!match) continue;
    const workSets = (match.sets || []).filter(
      (s) => s?.type !== 'warmup' && Number(s?.weightKg) > 0 && Number(s?.reps) > 0
    );
    if (workSets.length === 0) continue;

    let bestSet = workSets[0];
    let best1RM = calculate1RM(Number(bestSet.weightKg), Number(bestSet.reps));
    let totalVol = 0;
    for (const s of workSets) {
      const w = Number(s.weightKg);
      const r = Number(s.reps);
      totalVol += w * r;
      const est = calculate1RM(w, r);
      if (est > best1RM) {
        best1RM = est;
        bestSet = s;
      }
    }

    points.push({
      date: wo.date || '',
      routineName: wo.routineName || 'Workout',
      bestWeightKg: Math.round(Number(bestSet.weightKg) * 10) / 10,
      bestReps: Math.round(Number(bestSet.reps)),
      est1RMKg: Math.round(best1RM * 10) / 10,
      totalVolumeKg: Math.round(totalVol)
    });
  }

  return points;
}

export { roundToPlate };
