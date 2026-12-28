import { EXERCISE_LIBRARY } from '../data/initialData.js';

export const RECOVERY_ZONES = [
  { id: 'shoulders', label: 'Shoulders', windowHours: 72 },
  { id: 'chest', label: 'Chest', windowHours: 72 },
  { id: 'back', label: 'Back', windowHours: 72 },
  { id: 'arms', label: 'Arms', windowHours: 48 },
  { id: 'core', label: 'Core', windowHours: 48 },
  { id: 'hips', label: 'Glutes & Hips', windowHours: 72 },
  { id: 'thighs', label: 'Legs & Quads', windowHours: 72 },
  { id: 'calves', label: 'Calves', windowHours: 48 }
];

const EXERCISE_BY_ID = new Map(EXERCISE_LIBRARY.map((ex) => [ex.id, ex]));
const EXERCISE_BY_NAME = new Map(
  EXERCISE_LIBRARY.map((ex) => [ex.name.toLowerCase().trim(), ex])
);

function mapMuscleLabelToZone(label) {
  const s = String(label || '').toLowerCase();
  if (/chest|pec/.test(s)) return 'chest';
  if (/delt|shoulder/.test(s)) return 'shoulders';
  if (/back|lat|rhomboid|trap|erector/.test(s)) return 'back';
  if (/bicep|tricep|arm|forearm/.test(s)) return 'arms';
  if (/core|ab|oblique/.test(s)) return 'core';
  if (/glute|hip/.test(s)) return 'hips';
  if (/calf|calves/.test(s)) return 'calves';
  if (/quad|hamstring|leg|thigh/.test(s)) return 'thighs';
  return null;
}

function getZonesForExercise(ex) {
  const meta =
    EXERCISE_BY_ID.get(ex?.exerciseId) ||
    EXERCISE_BY_NAME.get(String(ex?.exerciseName || '').toLowerCase().trim());

  const primarySet = new Set();
  const secondarySet = new Set();

  if (meta?.muscle) {
    const p = mapMuscleLabelToZone(meta.muscle);
    if (p) primarySet.add(p);
  } else if (ex?.muscle) {
    const p = mapMuscleLabelToZone(ex.muscle);
    if (p) primarySet.add(p);
  } else {
    const nameZone = mapMuscleLabelToZone(ex?.exerciseName);
    if (nameZone) primarySet.add(nameZone);
  }

  // Add subtle secondary hits for compound exercises
  const lowerName = String(ex?.exerciseName || meta?.name || '').toLowerCase();
  if (/bench|push|press|dip/.test(lowerName) && !/leg press/.test(lowerName)) {
    secondarySet.add('arms');
    secondarySet.add('shoulders');
  }
  if (/row|pull up|pullup|pulldown|chin/.test(lowerName)) {
    secondarySet.add('arms');
    secondarySet.add('back');
  }
  if (/deadlift/.test(lowerName)) {
    secondarySet.add('hips');
    secondarySet.add('thighs');
    secondarySet.add('back');
  }
  if (/squat|lunge|leg press/.test(lowerName)) {
    primarySet.add('thighs');
    secondarySet.add('hips');
  }
  if (/calf/.test(lowerName)) {
    primarySet.add('calves');
  }
  if (Array.isArray(meta?.secondary)) {
    for (const sec of meta.secondary) {
      const z = mapMuscleLabelToZone(sec);
      if (z) secondarySet.add(z);
    }
  }

  for (const p of primarySet) secondarySet.delete(p);
  return {
    primary: Array.from(primarySet),
    secondary: Array.from(secondarySet)
  };
}

function getWorkoutTimestampMs(wo, nowMs) {
  if (wo?.completedAt) {
    const parsed = Date.parse(wo.completedAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const dateStr = wo?.date;
  if (!dateStr || typeof dateStr !== 'string') return NaN;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return NaN;
  // Treat a workout logged on a calendar date as happening at noon local time (capped at now)
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  const ms = dt.getTime();
  return ms > nowMs ? Math.max(nowMs - 2 * 3600000, nowMs - 1000) : ms;
}

/**
 * Computes per-muscle-group freshness (0–100%) from the last 7 days of completed workouts.
 * Fresh (>=80%) = Sunrise Teal (#0e9f8f)
 * Resting (45-79%) = Amber (#d97706)
 * Recovering (<45%) = Coral (#ff5a1f)
 */
export function computeMuscleRecovery(workoutLogs = [], now = new Date()) {
  const nowMs = now.getTime();
  const sevenDaysMs = 7 * 86400000;

  const zoneState = {};
  for (const z of RECOVERY_ZONES) {
    zoneState[z.id] = {
      id: z.id,
      label: z.label,
      windowHours: z.windowHours,
      fatigueSum: 0,
      setsLast7d: 0,
      lastTrainedMs: null,
      lastTrainedDate: null,
      lastExerciseName: ''
    };
  }

  let totalRecentSessions = 0;

  for (const wo of workoutLogs || []) {
    const ts = getWorkoutTimestampMs(wo, nowMs);
    if (!Number.isFinite(ts)) continue;
    const elapsedMs = nowMs - ts;
    if (elapsedMs < 0 || elapsedMs > sevenDaysMs) continue;
    totalRecentSessions += 1;

    const elapsedHours = elapsedMs / 3600000;
    const exercises = Array.isArray(wo?.exercises) ? wo.exercises : [];

    for (const ex of exercises) {
      const sets = Array.isArray(ex?.sets) ? ex.sets : [];
      const doneSets = sets.filter((s) => s?.completed !== false).length || sets.length || 1;
      const { primary, secondary } = getZonesForExercise(ex);

      const applyHit = (zoneId, weight) => {
        const z = zoneState[zoneId];
        if (!z) return;
        const load = Math.min(1.0, (doneSets / 8) * weight);
        const decay = Math.max(0, 1 - elapsedHours / z.windowHours);
        z.fatigueSum += load * decay;
        if (weight >= 1) z.setsLast7d += doneSets;
        else z.setsLast7d += Math.max(1, Math.round(doneSets * 0.5));
        if (z.lastTrainedMs === null || ts > z.lastTrainedMs) {
          z.lastTrainedMs = ts;
          z.lastTrainedDate = wo.date || '';
          z.lastExerciseName = ex?.exerciseName || '';
        }
      };

      for (const p of primary) applyHit(p, 1.0);
      for (const s of secondary) applyHit(s, 0.45);
    }
  }

  const zones = {};
  const orderedZones = [];
  const readyNow = [];
  const recoveringNow = [];

  for (const meta of RECOVERY_ZONES) {
    const z = zoneState[meta.id];
    const fatigue = Math.min(1, z.fatigueSum);
    const freshnessPct = Math.round((1 - fatigue) * 100);
    const hoursSince = z.lastTrainedMs !== null ? Math.max(0, Math.round((nowMs - z.lastTrainedMs) / 3600000)) : null;

    let status = 'fresh';
    let statusLabel = 'Ready';
    let color = '#0e9f8f';
    let fill = 'rgba(14, 159, 143, 0.38)';
    let stroke = '#0e9f8f';

    if (freshnessPct < 45) {
      status = 'recovering';
      statusLabel = 'Recovering';
      color = '#ff5a1f';
      fill = 'rgba(255, 90, 31, 0.48)';
      stroke = '#ff5a1f';
    } else if (freshnessPct < 80) {
      status = 'resting';
      statusLabel = 'Resting';
      color = '#d97706';
      fill = 'rgba(217, 119, 6, 0.42)';
      stroke = '#d97706';
    }

    const result = {
      id: meta.id,
      label: meta.label,
      windowHours: meta.windowHours,
      freshnessPct,
      status,
      statusLabel,
      color,
      fill,
      stroke,
      setsLast7d: z.setsLast7d,
      hoursSince,
      lastTrainedDate: z.lastTrainedDate,
      lastExerciseName: z.lastExerciseName
    };

    zones[meta.id] = result;
    orderedZones.push(result);
    if (status === 'fresh') readyNow.push(result);
    else recoveringNow.push(result);
  }

  return { zones, orderedZones, readyNow, recoveringNow, totalRecentSessions };
}
