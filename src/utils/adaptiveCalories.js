const GOAL_TARGETS = {
  cut: { label: 'Fat Loss', rateKgPerWeek: -0.45, minBand: -0.75, maxBand: -0.2 },
  lean_bulk: { label: 'Lean Bulk', rateKgPerWeek: 0.25, minBand: 0.08, maxBand: 0.5 },
  maintain: { label: 'Maintain', rateKgPerWeek: 0.0, minBand: -0.2, maxBand: 0.2 }
};

function parseIsoDayMs(iso) {
  if (!iso || typeof iso !== 'string') return NaN;
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return NaN;
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

function roundTo25(value) {
  return Math.round(value / 25) * 25;
}

export function inferFitnessGoal({ goal, currentWeightKg, targetWeightKg }) {
  if (goal && GOAL_TARGETS[goal]) return goal;
  if (goal === 'bulk') return 'lean_bulk';
  const cur = Number(currentWeightKg);
  const tgt = Number(targetWeightKg);
  if (Number.isFinite(cur) && Number.isFinite(tgt) && cur > 0 && tgt > 0) {
    if (tgt < cur - 0.5) return 'cut';
    if (tgt > cur + 0.5) return 'lean_bulk';
  }
  return 'maintain';
}

/**
 * Computes a gentle, trend-based daily calorie recommendation from recent weigh-ins.
 * Uses only plain-English wording suitable for everyday athletes.
 */
export function computeAdaptiveCalories({
  weightLogs = [],
  currentWeightKg = 70,
  targetWeightKg = 70,
  dailyCalorieGoal = 2400,
  dailyProteinGoal = 140,
  goal,
  lastAdjustDate = '',
  today = new Date(),
  windowDays = 21
} = {}) {
  const resolvedGoal = inferFitnessGoal({ goal, currentWeightKg, targetWeightKg });
  const cfg = GOAL_TARGETS[resolvedGoal];
  const currentCalories = Math.max(1400, Math.round(Number(dailyCalorieGoal) || 2400));

  const todayUtcMs = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const cutoffMs = todayUtcMs - windowDays * 86400000;

  // Respect a 7-day cooldown after applying a new target so weight trend has time to respond
  const lastAdjMs = parseIsoDayMs(lastAdjustDate);
  if (Number.isFinite(lastAdjMs)) {
    const daysSinceAdjust = Math.floor((todayUtcMs - lastAdjMs) / 86400000);
    if (daysSinceAdjust >= 0 && daysSinceAdjust < 7) {
      const waitDays = 7 - daysSinceAdjust;
      return {
        ready: true,
        status: 'on_track',
        goal: resolvedGoal,
        goalLabel: cfg.label,
        logsUsed: 0,
        spanDays: 0,
        currentCalories,
        suggestedCalories: currentCalories,
        deltaCalories: 0,
        weeklyRateKg: 0,
        targetRateKg: cfg.rateKgPerWeek,
        suggestedProtein: Math.round(Number(dailyProteinGoal) || Math.max(80, Math.round((Number(currentWeightKg) || 70) * 1.9))),
        suggestedCarbs: 0,
        suggestedFat: 0,
        cooldownDaysLeft: waitDays,
        headline: 'Target locked in',
        explanation: `You updated your target recently. Give your body ${waitDays} more ${waitDays === 1 ? 'day' : 'days'} before TRIBE suggests another shift.`
      };
    }
  }

  // Deduplicate by date keeping the latest weigh-in per day
  const byDate = new Map();
  for (const entry of weightLogs || []) {
    const ms = parseIsoDayMs(entry?.date);
    const kg = Number(entry?.weightKg);
    if (!Number.isFinite(ms) || !Number.isFinite(kg) || kg < 25 || kg > 350) continue;
    if (ms < cutoffMs || ms > todayUtcMs + 86400000) continue;
    byDate.set(entry.date, { date: entry.date, ms, kg });
  }

  const points = Array.from(byDate.values()).sort((a, b) => a.ms - b.ms);
  const spanDays =
    points.length >= 2 ? Math.round((points[points.length - 1].ms - points[0].ms) / 86400000) : 0;

  if (points.length < 3 || spanDays < 5) {
    return {
      ready: false,
      status: 'need_data',
      goal: resolvedGoal,
      goalLabel: cfg.label,
      logsUsed: points.length,
      spanDays,
      currentCalories,
      suggestedCalories: currentCalories,
      deltaCalories: 0,
      weeklyRateKg: 0,
      targetRateKg: cfg.rateKgPerWeek,
      suggestedProtein: Math.round(Number(dailyProteinGoal) || Math.max(80, Math.round((Number(currentWeightKg) || 70) * 1.9))),
      suggestedCarbs: 0,
      suggestedFat: 0,
      headline: 'Log a few more weigh-ins',
      explanation: `Add at least 3 weigh-ins across 5+ days (${points.length} logged so far) and TRIBE will fine-tune your daily calories from your real pace.`
    };
  }

  // Ordinary least-squares trend line over day offsets
  const t0 = points[0].ms;
  const xs = points.map((p) => (p.ms - t0) / 86400000);
  const ys = points.map((p) => p.kg);
  const n = points.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  const slopeKgPerDay = den > 0 ? num / den : 0;
  const weeklyRateKg = Math.round(slopeKgPerDay * 7 * 100) / 100;

  const insideBand = weeklyRateKg >= cfg.minBand && weeklyRateKg <= cfg.maxBand;

  // Compute safe, gentle calorie adjustment (damped so water swings never overreact)
  let deltaCalories = 0;
  let status = 'on_track';
  let headline = 'Right on track';
  let explanation = '';

  const rateText = `${weeklyRateKg > 0 ? '+' : ''}${weeklyRateKg.toFixed(2)} kg/week`;

  if (insideBand) {
    explanation = `Your weight is moving at ${rateText} over ${spanDays} days — right in the sweet spot for ${cfg.label.toLowerCase()}. Keep your current target steady.`;
  } else {
    const rateDiff = cfg.rateKgPerWeek - weeklyRateKg; // positive means need more food, negative means eat less
    const rawDelta = rateDiff * 1100 * 0.5;
    deltaCalories = Math.max(-250, Math.min(250, roundTo25(rawDelta)));
    if (Math.abs(deltaCalories) < 50) {
      deltaCalories = rateDiff > 0 ? 100 : -100;
    }

    const unclamped = currentCalories + deltaCalories;
    const clampedTarget = Math.max(1400, Math.min(4500, unclamped));
    deltaCalories = clampedTarget - currentCalories;

    if (deltaCalories === 0) {
      status = 'on_track';
      headline = 'Stay near safe floor';
      explanation = `Your pace is ${rateText} over ${spanDays} days, and you're already at your safe daily floor. Try adding light steps instead of cutting lower.`;
    } else if (deltaCalories > 0) {
      status = 'adjust_up';
      headline = `Ease up by +${deltaCalories} kcal`;
      explanation =
        resolvedGoal === 'cut'
          ? `You're dropping fast (${rateText} over ${spanDays} days). Adding a small +${deltaCalories} kcal cushion helps protect muscle and energy.`
          : resolvedGoal === 'lean_bulk'
            ? `Your weight trend is ${rateText} over ${spanDays} days — slightly slow for lean gains. Bump daily fuel by +${deltaCalories} kcal.`
            : `You're drifting down at ${rateText} over ${spanDays} days. Adding +${deltaCalories} kcal will help keep your weight steady.`;
    } else {
      status = 'adjust_down';
      headline = `Trim by ${deltaCalories} kcal`;
      explanation =
        resolvedGoal === 'cut'
          ? `Your weight trend is ${rateText} over ${spanDays} days — slower than planned for fat loss. A gentle ${deltaCalories} kcal shift gets things moving again.`
          : resolvedGoal === 'lean_bulk'
            ? `You're gaining quickly (${rateText} over ${spanDays} days). Trimming ${deltaCalories} kcal keeps gains leaner.`
            : `You're drifting up at ${rateText} over ${spanDays} days. Lowering by ${deltaCalories} kcal brings you back to balance.`;
    }
  }

  const suggestedCalories = currentCalories + deltaCalories;
  const refWeight = Number(points[points.length - 1].kg) || Number(currentWeightKg) || 70;
  const suggestedProtein = Math.max(
    60,
    Math.round(Number(dailyProteinGoal) || refWeight * (resolvedGoal === 'cut' ? 2.1 : 1.9))
  );
  const suggestedFat = Math.max(40, Math.round((suggestedCalories * 0.25) / 9));
  const suggestedCarbs = Math.max(50, Math.round((suggestedCalories - suggestedProtein * 4 - suggestedFat * 9) / 4));

  return {
    ready: true,
    status,
    goal: resolvedGoal,
    goalLabel: cfg.label,
    logsUsed: points.length,
    spanDays,
    currentCalories,
    suggestedCalories,
    deltaCalories,
    weeklyRateKg,
    targetRateKg: cfg.rateKgPerWeek,
    suggestedProtein,
    suggestedCarbs,
    suggestedFat,
    headline,
    explanation
  };
}
