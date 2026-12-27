/**
 * Computes a 0-100 Training Readiness score from synced Apple Watch / Health Connect vitals.
 * Returns null when no wearable vitals are connected for today.
 */
export function computeWatchReadiness(watch = {}, todaySteps = null, stepGoal = 10000) {
  if (!watch || !watch.connected) return null;

  const sleepHours = Number.isFinite(Number(watch.sleepHours)) ? Number(watch.sleepHours) : null;
  const restingHr = Number.isFinite(Number(watch.restingHeartRate)) ? Number(watch.restingHeartRate) : null;
  const avgHr = Number.isFinite(Number(watch.avgHeartRate)) ? Number(watch.avgHeartRate) : null;
  const activeCal = Number.isFinite(Number(watch.activeCalories)) ? Number(watch.activeCalories) : null;
  const exerciseMins = Number.isFinite(Number(watch.exerciseMinutes)) ? Number(watch.exerciseMinutes) : null;
  const steps = Number.isFinite(Number(watch.steps))
    ? Number(watch.steps)
    : Number.isFinite(Number(todaySteps?.steps))
    ? Number(todaySteps.steps)
    : null;

  const hasSignal =
    sleepHours !== null ||
    restingHr !== null ||
    avgHr !== null ||
    activeCal !== null ||
    exerciseMins !== null ||
    (steps !== null && steps > 0);

  if (!hasSignal) return null;

  let weightedScore = 0;
  let totalWeight = 0;
  const factors = [];

  if (sleepHours !== null && sleepHours > 0) {
    let sleepPts = Math.min(100, Math.round((sleepHours / 7.5) * 85));
    const stages = watch.sleepStages;
    if (stages) {
      const restorative = Number(stages.deepMinutes || 0) + Number(stages.remMinutes || 0);
      if (restorative >= 150) sleepPts = Math.min(100, sleepPts + 15);
      else if (restorative >= 90) sleepPts = Math.min(100, sleepPts + 8);
    }
    weightedScore += sleepPts * 0.45;
    totalWeight += 0.45;
    factors.push({ label: 'Sleep', score: sleepPts, detail: `${sleepHours}h` });
  }

  const hrMetric = restingHr ?? avgHr;
  if (hrMetric !== null && hrMetric > 30) {
    let hrPts;
    if (restingHr !== null) {
      if (restingHr <= 56) hrPts = 96;
      else if (restingHr <= 64) hrPts = 86;
      else if (restingHr <= 72) hrPts = 72;
      else if (restingHr <= 82) hrPts = 55;
      else hrPts = 40;
      factors.push({ label: 'Resting HR', score: hrPts, detail: `${restingHr} bpm` });
    } else {
      hrPts = avgHr <= 82 ? 82 : avgHr <= 95 ? 70 : 58;
      factors.push({ label: 'Avg HR', score: hrPts, detail: `${avgHr} bpm` });
    }
    weightedScore += hrPts * 0.3;
    totalWeight += 0.3;
  }

  if ((steps !== null && steps >= 0) || exerciseMins !== null || activeCal !== null) {
    const safeGoal = Math.max(1000, Number(stepGoal) || 10000);
    const stepRatio = steps !== null ? Math.min(1, steps / safeGoal) : 0.5;
    const exBonus = exerciseMins !== null ? Math.min(20, Math.round((exerciseMins / 30) * 20)) : 0;
    const calBonus = activeCal !== null ? Math.min(15, Math.round((activeCal / 400) * 15)) : 0;
    const movePts = Math.min(100, Math.round(stepRatio * 65 + Math.max(exBonus, calBonus) + 15));
    weightedScore += movePts * 0.25;
    totalWeight += 0.25;
    factors.push({
      label: 'Activity',
      score: movePts,
      detail: exerciseMins != null ? `${exerciseMins}m active` : `${(steps || 0).toLocaleString()} steps`
    });
  }

  const score = totalWeight > 0 ? Math.max(10, Math.min(100, Math.round(weightedScore / totalWeight))) : 75;

  let tier = 'Moderate';
  let tone = 'amber';
  let guidance = 'Focus on clean technique and controlled working sets today.';
  if (score >= 85) {
    tier = 'Peak';
    tone = 'emerald';
    guidance = 'Recovery markers are primed — push progressive overload or PR attempts.';
  } else if (score >= 70) {
    tier = 'Ready';
    tone = 'cyan';
    guidance = 'Solid baseline recovery — ideal for full hypertrophy or strength volume.';
  } else if (score < 55) {
    tier = 'Recover';
    tone = 'rose';
    guidance = 'Lower recovery signals — consider lighter RPE, mobility, and early sleep.';
  }

  return { score, tier, tone, guidance, factors };
}
