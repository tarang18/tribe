import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISE_LIBRARY, PRESET_ROUTINES } from '../src/data/initialData.js';

test('EXERCISE_LIBRARY has unique ids and populates every muscle filter tab including Cardio and Core', () => {
  const ids = new Set();
  const counts = { Chest: 0, Back: 0, Legs: 0, Shoulders: 0, Arms: 0, Core: 0, Cardio: 0 };

  for (const ex of EXERCISE_LIBRARY) {
    assert.ok(ex.id && ex.name && ex.muscle, `Incomplete exercise: ${JSON.stringify(ex)}`);
    assert.equal(ids.has(ex.id), false, `Duplicate exercise id: ${ex.id}`);
    ids.add(ex.id);
    if (counts[ex.muscle] !== undefined) counts[ex.muscle] += 1;
  }

  for (const [muscle, count] of Object.entries(counts)) {
    assert.ok(count >= 3, `Expected >= 3 exercises for ${muscle}, got ${count}`);
  }
  assert.equal(EXERCISE_LIBRARY.length, 50);
});

test('PRESET_ROUTINES all reference valid EXERCISE_LIBRARY ids and include Conditioning & Upper Body', () => {
  const validIds = new Set(EXERCISE_LIBRARY.map((e) => e.id));
  const routineIds = new Set();
  assert.ok(PRESET_ROUTINES.length >= 5);
  for (const r of PRESET_ROUTINES) {
    assert.equal(routineIds.has(r.id), false, `Duplicate routine id: ${r.id}`);
    routineIds.add(r.id);
    assert.ok(r.exercises.length >= 4, `Routine ${r.id} has too few exercises`);
    for (const ex of r.exercises) {
      assert.ok(validIds.has(ex.exerciseId), `Routine ${r.id} references missing exerciseId ${ex.exerciseId}`);
    }
  }
  assert.ok(routineIds.has('upper_power'));
  assert.ok(routineIds.has('core_cardio'));
});
