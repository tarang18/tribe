import { EXERCISE_LIBRARY } from '../data/initialData.js';

const LBS_TO_KG = 0.45359237;

const EXERCISE_BY_NAME = new Map();
for (const ex of EXERCISE_LIBRARY) {
  EXERCISE_BY_NAME.set(normalizeText(ex.name), ex);
  EXERCISE_BY_NAME.set(normalizeText(ex.id.replace(/_/g, ' ')), ex);
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slugify(value) {
  return (
    String(value || 'exercise')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'custom_exercise'
  );
}

function guessMuscleFromName(name) {
  const n = normalizeText(name);
  if (/bench|chest|pec|fly|push up|pushup|dip/.test(n)) return 'Chest';
  if (/deadlift|row|pull up|pullup|chin up|chinup|pulldown|lat|shrug|back/.test(n)) return 'Back';
  if (/squat|leg press|lunge|hamstring|quad|calf|rdl|romanian|hip thrust|glute|leg curl|leg ext/.test(n)) return 'Legs';
  if (/shoulder|ohp|overhead|military|lateral raise|front raise|rear delt|face pull|arnold/.test(n)) return 'Shoulders';
  if (/bicep|tricep|curl|skullcrusher|pushdown|extension|hammer|forearm/.test(n)) return 'Arms';
  if (/ab|crunch|plank|sit up|situp|leg raise|russian twist|core/.test(n)) return 'Core';
  if (/run|jog|sprint|walk|cycle|bike|swim|rowing machine|treadmill|elliptical|jump rope/.test(n)) return 'Cardio';
  return 'Back';
}

function resolveExercise(rawName) {
  const cleaned = String(rawName || '').trim() || 'Exercise';
  const norm = normalizeText(cleaned);
  if (EXERCISE_BY_NAME.has(norm)) {
    const hit = EXERCISE_BY_NAME.get(norm);
    return { exerciseId: hit.id, exerciseName: hit.name, muscle: hit.muscle };
  }
  // Light substring / token overlap lookup against library
  for (const ex of EXERCISE_LIBRARY) {
    const exNorm = normalizeText(ex.name);
    if (norm && (exNorm.includes(norm) || norm.includes(exNorm))) {
      return { exerciseId: ex.id, exerciseName: cleaned, muscle: ex.muscle };
    }
  }
  return {
    exerciseId: `imp_${slugify(cleaned)}`,
    exerciseName: cleaned,
    muscle: guessMuscleFromName(cleaned)
  };
}

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, escaped quotes, CRLF/LF, and BOM.
 */
export function parseCsvRows(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

function parseDateIso(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const slashMatch = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const [, a, b, y] = slashMatch;
    const month = Number(a) > 12 ? b : a;
    const day = Number(a) > 12 ? a : b;
    return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function parseDurationMinutes(raw, startRaw, endRaw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s) {
    if (/^\d+(\.\d+)?$/.test(s)) {
      const n = Number(s);
      return n > 300 ? Math.round(n / 60) : Math.max(1, Math.round(n));
    }
    let totalMin = 0;
    const hMatch = s.match(/(\d+(?:\.\d+)?)\s*h/);
    const mMatch = s.match(/(\d+(?:\.\d+)?)\s*m/);
    const sMatch = s.match(/(\d+(?:\.\d+)?)\s*s/);
    if (hMatch) totalMin += Number(hMatch[1]) * 60;
    if (mMatch) totalMin += Number(mMatch[1]);
    if (sMatch) totalMin += Number(sMatch[1]) / 60;
    if (totalMin > 0) return Math.max(1, Math.round(totalMin));
  }
  if (startRaw && endRaw) {
    const t1 = Date.parse(startRaw);
    const t2 = Date.parse(endRaw);
    if (!Number.isNaN(t1) && !Number.isNaN(t2) && t2 > t1) {
      return Math.max(1, Math.round((t2 - t1) / 60000));
    }
  }
  return 45;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function toKg(val, unit) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return unit === 'lbs' ? round1(num * LBS_TO_KG) : round1(num);
}

function detectFormat(headers) {
  const h = headers.map((col) => col.trim().toLowerCase());
  if (h.includes('exercise_title') && h.includes('start_time')) return 'hevy';
  if (h.includes('workout name') && h.includes('exercise name')) return 'strong';
  if (h.includes('date') && h.includes('exercise') && h.includes('category')) return 'fitnotes';
  if (h.includes('date') && h.includes('routine') && h.includes('exercises')) return 'tribe';
  // Flexible fallback for generic Strong-like or Hevy-like sheets
  if (h.some((c) => c.includes('exercise')) && h.some((c) => c.includes('reps'))) return 'generic';
  return 'unknown';
}

function makeDedupSignature(wo) {
  const nameNorm = normalizeText(wo?.routineName || 'workout');
  const exCount = Array.isArray(wo?.exercises) ? wo.exercises.length : 0;
  const vol = Math.round(Number(wo?.totalVolumeKg || 0));
  return `${wo?.date || ''}|${nameNorm}|${exCount}|${vol}`;
}

function finalizeWorkout(rawSession, idx) {
  const exercises = [];
  let totalVolumeKg = 0;

  for (const exData of rawSession.exercisesMap.values()) {
    const sets = exData.sets.map((s, sIdx) => {
      const weightKg = Math.max(0, round1(Number(s.weightKg) || 0));
      const reps = Math.max(0, Math.round(Number(s.reps) || 0));
      totalVolumeKg += weightKg * reps;
      return {
        setNum: sIdx + 1,
        weightKg,
        reps,
        completed: true
      };
    });
    if (sets.length === 0) continue;
    exercises.push({
      exerciseId: exData.exerciseId,
      exerciseName: exData.exerciseName,
      muscle: exData.muscle,
      sets
    });
  }

  return {
    id: `imp_${rawSession.date}_${idx}_${slugify(rawSession.routineName).slice(0, 12)}`,
    date: rawSession.date,
    routineName: rawSession.routineName || 'Imported Workout',
    durationMinutes: Math.max(1, Math.round(rawSession.durationMinutes || 45)),
    totalVolumeKg: Math.round(totalVolumeKg),
    notes: Array.from(rawSession.notesSet).filter(Boolean).join(' • ').slice(0, 400),
    source: rawSession.source,
    exercises
  };
}

/**
 * Parses workout CSV exports across common strength-log column layouts and TRIBE backups.
 */
export function parseWorkoutCsv(csvText, { existingWorkouts = [], defaultWeightUnit = 'kg' } = {}) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      format: 'unknown',
      formatLabel: 'Unknown',
      workouts: [],
      skippedDuplicates: 0,
      totalSets: 0,
      warnings: ['That file looks empty — choose a workout history file with at least one logged session.']
    };
  }

  const headers = rows[0].map((c) => c.trim());
  const headerIdx = new Map(headers.map((h, i) => [h.toLowerCase(), i]));
  const format = detectFormat(headers);

  if (format === 'unknown') {
    return {
      format: 'unknown',
      formatLabel: 'Unknown',
      workouts: [],
      skippedDuplicates: 0,
      totalSets: 0,
      warnings: ['Could not recognize those columns. Choose a workout export file with Date, Exercise, Weight, and Reps columns.']
    };
  }

  const get = (r, ...names) => {
    for (const n of names) {
      const i = headerIdx.get(n.toLowerCase());
      if (i !== undefined && r[i] !== undefined) return String(r[i]).trim();
    }
    return '';
  };

  const formatLabels = {
    strong: 'Workout Export',
    hevy: 'Workout Export',
    fitnotes: 'Workout Export',
    tribe: 'TRIBE',
    generic: 'Workout File'
  };

  const hasLbsHeader = headers.some((h) => /\(lbs?\)|\blbs\b|weight_lbs/i.test(h));
  const hasKgHeader = headers.some((h) => /\(kgs?\)|\bkg\b|weight_kg/i.test(h));
  const detectedUnit = hasLbsHeader && !hasKgHeader ? 'lbs' : hasKgHeader && !hasLbsHeader ? 'kg' : defaultWeightUnit;

  const sessionsMap = new Map();
  const warnings = [];
  let totalSets = 0;

  const getOrCreateSession = (key, date, routineName, durationMinutes) => {
    if (!sessionsMap.has(key)) {
      sessionsMap.set(key, {
        date,
        routineName: routineName || 'Workout',
        durationMinutes: durationMinutes || 45,
        source: format,
        notesSet: new Set(),
        exercisesMap: new Map()
      });
    }
    return sessionsMap.get(key);
  };

  const addSetToSession = (session, exName, weightKg, reps, note) => {
    if (!exName) return;
    const resolved = resolveExercise(exName);
    const exKey = normalizeText(exName);
    if (!session.exercisesMap.has(exKey)) {
      session.exercisesMap.set(exKey, {
        ...resolved,
        sets: []
      });
    }
    session.exercisesMap.get(exKey).sets.push({ weightKg, reps });
    if (note) session.notesSet.add(note);
    totalSets += 1;
  };

  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];

    if (format === 'tribe') {
      const date = parseDateIso(get(r, 'date'));
      if (!date) continue;
      const routine = get(r, 'routine') || 'Workout';
      const duration = parseDurationMinutes(get(r, 'duration (min)', 'duration'));
      const totalVol = Math.round(Number(get(r, 'total volume (kg)', 'total volume')) || 0);
      const exNamesRaw = get(r, 'exercises');
      const key = `${date}|${routine}`;
      const session = getOrCreateSession(key, date, routine, duration);
      const parts = exNamesRaw ? exNamesRaw.split('|').map((s) => s.trim()).filter(Boolean) : [];
      for (const name of parts) {
        addSetToSession(session, name, 0, 1, '');
      }
      session.overrideVolumeKg = totalVol;
      continue;
    }

    if (format === 'strong') {
      const dateRaw = get(r, 'date');
      const date = parseDateIso(dateRaw);
      if (!date) continue;
      const workoutName = get(r, 'workout name') || 'Workout';
      const duration = parseDurationMinutes(get(r, 'duration'));
      const exName = get(r, 'exercise name');
      const setOrder = get(r, 'set order').toLowerCase();
      if (setOrder === 'rest timer' || !exName) continue;
      const weightCol = get(r, 'weight', 'weight (kg)', 'weight (lbs)');
      const repsCol = get(r, 'reps');
      const notes = get(r, 'workout notes', 'notes');
      const weightUnit = get(r, 'weight unit').toLowerCase().includes('lb') ? 'lbs' : detectedUnit;
      const weightKg = toKg(weightCol, weightUnit);
      const reps = Math.max(0, Math.round(Number(repsCol) || 0));
      if (reps === 0 && weightKg === 0) continue;
      const key = `${dateRaw}|${workoutName}`;
      const session = getOrCreateSession(key, date, workoutName, duration);
      addSetToSession(session, exName, weightKg, reps, notes);
      continue;
    }

    if (format === 'hevy') {
      const startRaw = get(r, 'start_time');
      const endRaw = get(r, 'end_time');
      const date = parseDateIso(startRaw);
      if (!date) continue;
      const title = get(r, 'title') || 'Workout';
      const duration = parseDurationMinutes('', startRaw, endRaw);
      const exName = get(r, 'exercise_title');
      if (!exName) continue;
      const weightKgVal = get(r, 'weight_kg');
      const weightLbsVal = get(r, 'weight_lbs');
      const weightKg = weightKgVal !== '' ? toKg(weightKgVal, 'kg') : toKg(weightLbsVal, 'lbs');
      const reps = Math.max(0, Math.round(Number(get(r, 'reps')) || 0));
      if (reps === 0 && weightKg === 0) continue;
      const notes = get(r, 'exercise_notes') || get(r, 'description');
      const key = `${startRaw}|${title}`;
      const session = getOrCreateSession(key, date, title, duration);
      addSetToSession(session, exName, weightKg, reps, notes);
      continue;
    }

    if (format === 'fitnotes') {
      const date = parseDateIso(get(r, 'date'));
      if (!date) continue;
      const exName = get(r, 'exercise');
      if (!exName) continue;
      const category = get(r, 'category');
      const rawWeightKg = get(r, 'weight (kgs)', 'weight (kg)');
      const rawWeightLbs = get(r, 'weight (lbs)', 'weight (lb)');
      const rawWeight = rawWeightKg || rawWeightLbs || get(r, 'weight');
      const unit = rawWeightLbs && !rawWeightKg ? 'lbs' : rawWeightKg ? 'kg' : detectedUnit;
      const weightKg = toKg(rawWeight, unit);
      const reps = Math.max(0, Math.round(Number(get(r, 'reps')) || 0));
      if (reps === 0 && weightKg === 0) continue;
      const notes = get(r, 'comment', 'notes');
      const key = `${date}|fitnotes`;
      const session = getOrCreateSession(key, date, category ? `${category} Day` : 'Imported Workout', 45);
      addSetToSession(session, exName, weightKg, reps, notes);
      continue;
    }

    // Generic lift CSV fallback
    const date = parseDateIso(get(r, 'date', 'workout date', 'day'));
    if (!date) continue;
    const exName = get(r, 'exercise', 'exercise name', 'movement');
    if (!exName) continue;
    const workoutName = get(r, 'workout', 'workout name', 'routine', 'session') || 'Imported Workout';
    const weightCol = get(r, 'weight', 'weight (kg)', 'weight_kg', 'weight (lbs)', 'weight_lbs');
    const reps = Math.max(0, Math.round(Number(get(r, 'reps')) || 0));
    if (reps === 0 && Number(weightCol || 0) === 0) continue;
    const weightKg = toKg(weightCol, detectedUnit);
    const key = `${date}|${workoutName}`;
    const session = getOrCreateSession(key, date, workoutName, 45);
    addSetToSession(session, exName, weightKg, reps, get(r, 'notes', 'comment'));
  }

  const existingSigs = new Set((existingWorkouts || []).map(makeDedupSignature));
  const workouts = [];
  let skippedDuplicates = 0;

  let idx = 0;
  for (const rawSession of sessionsMap.values()) {
    const finalized = finalizeWorkout(rawSession, idx);
    if (typeof rawSession.overrideVolumeKg === 'number' && rawSession.overrideVolumeKg > 0) {
      finalized.totalVolumeKg = rawSession.overrideVolumeKg;
    }
    idx += 1;
    if (finalized.exercises.length === 0) continue;
    const sig = makeDedupSignature(finalized);
    if (existingSigs.has(sig)) {
      skippedDuplicates += 1;
      continue;
    }
    existingSigs.add(sig);
    workouts.push(finalized);
  }

  workouts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  if (workouts.length === 0 && skippedDuplicates === 0) {
    warnings.push('No strength sets were found inside that file.');
  }

  return {
    format,
    formatLabel: formatLabels[format] || 'Workout File',
    workouts,
    skippedDuplicates,
    totalSets,
    warnings
  };
}
