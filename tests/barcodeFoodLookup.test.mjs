import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidBarcode,
  lookupFoodByBarcode,
  parseOpenFoodFactsProduct,
  scaleFoodPortion,
  searchBuiltinBarcodes
} from '../src/utils/barcodeFoodLookup.js';

test('validates barcode length and strips formatting characters', () => {
  assert.equal(isValidBarcode('890-1262-010016'), true);
  assert.equal(isValidBarcode('1234'), false);
  assert.equal(isValidBarcode(''), false);
});

test('resolves offline packaged food instantly without network fetch', async () => {
  let fetched = false;
  const res = await lookupFoodByBarcode('8901262010016', {
    fetchFn: async () => {
      fetched = true;
      throw new Error('Should not hit network');
    }
  });
  assert.equal(res.found, true);
  assert.equal(res.item.source, 'builtin');
  assert.equal(fetched, false);
  assert.equal(searchBuiltinBarcodes('paneer').length, 1);
});

test('parses public catalog product nutrition and scales servings cleanly', async () => {
  const res = await lookupFoodByBarcode('5000159461122', {
    fetchFn: async () =>
      new Response(
        JSON.stringify({
          status: 1,
          product: {
            product_name: 'Protein Granola',
            serving_size: '50g',
            nutriments: {
              'energy-kcal_serving': 210,
              proteins_serving: 12,
              carbohydrates_serving: 24,
              fat_serving: 7
            }
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
  });
  assert.equal(res.found, true);
  assert.equal(res.item.calories, 210);
  const doubled = scaleFoodPortion(res.item, 2);
  assert.equal(doubled.calories, 420);
  assert.equal(doubled.protein, 24);
  assert.equal(parseOpenFoodFactsProduct({}, '123456'), null);
});
