import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvRows, parseWorkoutCsv } from '../src/utils/workoutCsvImport.js';

test('parseCsvRows handles quoted commas, escaped quotes, and CRLF', () => {
  const csv = '\uFEFFDate,Note\r\n2026-12-20,"Felt ""strong"", hit PR"';
  const rows = parseCsvRows(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0][0], 'Date');
  assert.equal(rows[1][1], 'Felt "strong", hit PR');
});

test('parseWorkoutCsv parses Strong format with lbs conversion and dedupes', () => {
  const strongCsv = [
    'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Workout Notes',
    '2026-12-20 09:00:00,Push Day,1h 5m,Bench Press (Barbell),1,135,8,"Smooth reps"',
    '2026-12-20 09:00:00,Push Day,1h 5m,Bench Press (Barbell),2,135,8,"Smooth reps"',
    '2026-12-20 09:00:00,Push Day,1h 5m,Rest Timer,Rest Timer,0,0,'
  ].join('\n');

  const res = parseWorkoutCsv(strongCsv, { defaultWeightUnit: 'lbs' });
  assert.equal(res.format, 'strong');
  assert.equal(res.workouts.length, 1);
  assert.equal(res.workouts[0].durationMinutes, 65);
  assert.equal(res.workouts[0].exercises[0].sets.length, 2);
  assert.equal(res.workouts[0].exercises[0].sets[0].weightKg, 61.2);
  assert.equal(res.workouts[0].totalVolumeKg, Math.round(61.2 * 16));

  // Re-importing same file skips duplicate
  const dupRes = parseWorkoutCsv(strongCsv, {
    existingWorkouts: res.workouts,
    defaultWeightUnit: 'lbs'
  });
  assert.equal(dupRes.workouts.length, 0);
  assert.equal(dupRes.skippedDuplicates, 1);
});

test('parseWorkoutCsv parses Hevy format and computes duration from timestamps', () => {
  const hevyCsv = [
    'title,start_time,end_time,description,exercise_title,set_index,weight_kg,reps',
    'Pull Day,2026-12-22T10:00:00Z,2026-12-22T10:50:00Z,Back focus,Lat Pulldown,0,60,10',
    'Pull Day,2026-12-22T10:00:00Z,2026-12-22T10:50:00Z,Back focus,Barbell Row,0,70,8'
  ].join('\n');

  const res = parseWorkoutCsv(hevyCsv);
  assert.equal(res.format, 'hevy');
  assert.equal(res.workouts.length, 1);
  assert.equal(res.workouts[0].durationMinutes, 50);
  assert.equal(res.workouts[0].exercises.length, 2);
  assert.equal(res.workouts[0].totalVolumeKg, 60 * 10 + 70 * 8);
});

test('parseWorkoutCsv parses FitNotes and TRIBE export formats', () => {
  const fitNotesCsv = [
    'Date,Exercise,Category,Weight (kgs),Reps,Comment',
    '2026-12-24,Barbell Squat,Legs,100,5,Solid depth'
  ].join('\n');
  const fitRes = parseWorkoutCsv(fitNotesCsv);
  assert.equal(fitRes.format, 'fitnotes');
  assert.equal(fitRes.workouts.length, 1);
  assert.equal(fitRes.workouts[0].exercises[0].muscle, 'Legs');

  const tribeCsv = [
    'Date,Routine,Duration (min),Total Volume (kg),Exercises,Completed Sets',
    '2026-12-25,Upper Power,55,4200,Barbell Bench Press | Lat Pulldown,12'
  ].join('\n');
  const tribeRes = parseWorkoutCsv(tribeCsv);
  assert.equal(tribeRes.format, 'tribe');
  assert.equal(tribeRes.workouts.length, 1);
  assert.equal(tribeRes.workouts[0].totalVolumeKg, 4200);
  assert.equal(tribeRes.workouts[0].exercises.length, 2);
});
