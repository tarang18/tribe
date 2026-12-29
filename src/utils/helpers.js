// Utility functions for TRIBE Gym Tracker

let lastQuotaToastAt = 0;

export function generateSecureId(prefix = 'id', byteLength = 16) {
  let hex = '';
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(byteLength);
    globalThis.crypto.getRandomValues(bytes);
    hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    hex = `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
  }
  return prefix ? `${prefix}_${hex}` : hex;
}

const UNSAFE_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeJsonObject(val, depth = 0) {
  if (depth > 10 || val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map((item) => sanitizeJsonObject(item, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(val)) {
    if (UNSAFE_JSON_KEYS.has(k)) continue;
    out[k] = sanitizeJsonObject(v, depth + 1);
  }
  return out;
}

export function safeGetItem(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

export function safeSetItem(key, value, { onQuotaExceeded } = {}) {
  if (typeof window === 'undefined') return { ok: false, quotaExceeded: false };
  try {
    window.localStorage.setItem(key, value);
    return { ok: true, quotaExceeded: false };
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' ||
      err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err?.code === 22 ||
      err?.code === 1014;
    if (isQuota && typeof onQuotaExceeded === 'function') {
      const now = Date.now();
      if (now - lastQuotaToastAt > 15000) {
        lastQuotaToastAt = now;
        onQuotaExceeded(key, err);
      }
    }
    return { ok: false, quotaExceeded: isQuota, error: err };
  }
}

export function safeRemoveItem(key) {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function kgToLbs(kg) {
  return Number((kg * 2.20462).toFixed(1));
}

export function lbsToKg(lbs) {
  return Number((lbs / 2.20462).toFixed(1));
}

export function cmToInches(cm) {
  return Number((cm / 2.54).toFixed(1));
}

export function inchesToCm(inches) {
  return Number((inches * 2.54).toFixed(1));
}

export function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return { bmi: 0, category: 'Unknown', color: 'text-gray-400' };
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  let category = 'Normal weight';
  let color = 'text-emerald-400';

  if (bmi < 18.5) {
    category = 'Underweight';
    color = 'text-amber-400';
  } else if (bmi >= 25 && bmi < 29.9) {
    category = 'Overweight / Muscular';
    color = 'text-cyan-400';
  } else if (bmi >= 30) {
    category = 'High Body Mass';
    color = 'text-rose-400';
  }

  return { bmi, category, color };
}

// Healthy weight range corresponding to BMI 18.5 - 24.9
export function calculateHealthyWeightRange(heightCm) {
  const h = Number(heightCm);
  if (!Number.isFinite(h) || h < 80 || h > 260) return null;
  const hM = h / 100;
  const minKg = Number((18.5 * hM * hM).toFixed(1));
  const maxKg = Number((24.9 * hM * hM).toFixed(1));
  return { minKg, maxKg };
}

const BACKUP_ARRAY_KEYS = [
  'weeklySplit',
  'nutritionLogs',
  'weightLogs',
  'workoutLogs',
  'activityLogs',
  'measurements',
  'photos',
  'stepLogs',
  'customRoutines',
  'favoriteMeals'
];

const BACKUP_OBJECT_KEYS = [
  'userProfile',
  'nutritionToday',
  'aiSuggestion',
  'personalRecords',
  'todaySteps',
  'spotifyState',
  'appleWatchData',
  'musicStats'
];

export function validateTribeBackup(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'Backup file must be a JSON object.' };
  }
  const clean = {};
  let recognizedCount = 0;

  for (const key of BACKUP_OBJECT_KEYS) {
    if (parsed[key] && typeof parsed[key] === 'object' && !Array.isArray(parsed[key])) {
      clean[key] = sanitizeJsonObject(parsed[key]);
      recognizedCount += 1;
    }
  }
  for (const key of BACKUP_ARRAY_KEYS) {
    if (Array.isArray(parsed[key])) {
      clean[key] = sanitizeJsonObject(parsed[key]);
      recognizedCount += 1;
    }
  }

  if (recognizedCount === 0) {
    return {
      valid: false,
      error: 'This JSON file does not contain any recognizable TRIBE backup data.'
    };
  }

  return {
    valid: true,
    data: clean,
    summary: {
      workouts: Array.isArray(clean.workoutLogs) ? clean.workoutLogs.length : 0,
      weights: Array.isArray(clean.weightLogs) ? clean.weightLogs.length : 0,
      measurements: Array.isArray(clean.measurements) ? clean.measurements.length : 0,
      photos: Array.isArray(clean.photos) ? clean.photos.length : 0,
      nutritionDays: Array.isArray(clean.nutritionLogs) ? clean.nutritionLogs.length : 0,
      favoriteMeals: Array.isArray(clean.favoriteMeals) ? clean.favoriteMeals.length : 0,
      musicMonths:
        clean.musicStats?.months && typeof clean.musicStats.months === 'object'
          ? Object.keys(clean.musicStats.months).length
          : 0
    }
  };
}

// Brzycki formula for estimated 1-Rep Max
export function calculate1RM(weight, reps) {
  if (!weight || !reps || reps <= 0) return 0;
  if (reps === 1) return weight;
  // Brzycki: Weight / (1.0278 - (0.0278 * Reps))
  const oneRM = weight / (1.0278 - (0.0278 * Math.min(reps, 15)));
  return Math.round(oneRM * 2) / 2; // round to nearest 0.5kg
}

// Calculate rolling 7-day moving average to filter daily water weight noise
export function calculateMovingAverage(logs, windowSize = 7) {
  const sorted = [...logs].sort((a, b) => new Date(a.date) - new Date(b.date));
  return sorted.map((entry, index) => {
    const start = Math.max(0, index - windowSize + 1);
    const windowSlice = sorted.slice(start, index + 1);
    const avg = windowSlice.reduce((sum, item) => sum + item.weightKg, 0) / windowSlice.length;
    return {
      ...entry,
      movingAvgKg: Number(avg.toFixed(2))
    };
  });
}

// Compress and resize user uploaded photos to clean base64 data URLs
export function processUploadedImage(file, maxWidth = 800, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

// Sound chime for timer completion using Web Audio API (zero external audio files needed!)
export function playBeepSound(frequency = 880, duration = 0.25) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    
    // Quick ramp up and down to prevent clicking
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    console.warn('Audio not allowed yet without user interaction', e);
  }
}
