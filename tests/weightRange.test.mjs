import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateHealthyWeightRange } from '../src/utils/helpers.js';

test('calculateHealthyWeightRange returns accurate BMI 18.5-24.9 band and rejects invalid heights', () => {
  const range176 = calculateHealthyWeightRange(176);
  assert.deepEqual(range176, { minKg: 57.3, maxKg: 77.1 });

  const range180 = calculateHealthyWeightRange(180);
  assert.deepEqual(range180, { minKg: 59.9, maxKg: 80.7 });

  assert.equal(calculateHealthyWeightRange(0), null);
  assert.equal(calculateHealthyWeightRange(null), null);
  assert.equal(calculateHealthyWeightRange(300), null);
});
