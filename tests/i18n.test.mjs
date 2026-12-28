import test from 'node:test';
import assert from 'node:assert/strict';
import { SUPPORTED_LANGUAGES, translate } from '../src/utils/i18n.js';

test('supports English and Hindi with clean fallback', () => {
  assert.deepEqual(
    SUPPORTED_LANGUAGES.map((l) => l.id),
    ['en', 'hi']
  );
  assert.equal(translate('nav_eat', 'en'), 'EAT');
  assert.equal(translate('nav_eat', 'hi'), 'डाइट');
  assert.equal(translate('scan_barcode', 'hi'), 'स्कैन करें');
  assert.equal(translate('missing_key_xyz', 'hi'), 'missing_key_xyz');
});
