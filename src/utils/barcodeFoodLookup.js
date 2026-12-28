// Original on-device barcode validator, built-in packaged-food table,
// and free public nutrition lookup helper (zero paid API keys).

export const BUILTIN_BARCODE_FOODS = {
  '8901491101837': { name: 'Rolled Oats (50g serving)', serving: '50g', calories: 189, protein: 6.8, carbs: 33.5, fat: 3.3 },
  '8904004400137': { name: 'Amul Taaza Toned Milk (250ml)', serving: '250ml', calories: 145, protein: 7.5, carbs: 11.8, fat: 7.5 },
  '8901262010016': { name: 'Amul Paneer (100g)', serving: '100g', calories: 296, protein: 20, carbs: 3.4, fat: 22 },
  '8901262150163': { name: 'Amul Masti Dahi / Curd (200g)', serving: '200g', calories: 120, protein: 6.4, carbs: 8.8, fat: 6.2 },
  '8906067021014': { name: 'Peanut Butter Crunchy (32g)', serving: '32g (2 tbsp)', calories: 190, protein: 9.6, carbs: 6, fat: 16 },
  '8901725181222': { name: 'Whole Wheat Bread (2 slices)', serving: '2 slices', calories: 152, protein: 5.6, carbs: 28.4, fat: 1.8 },
  '8906080601019': { name: 'Whey Protein Scoop (33g)', serving: '1 scoop (33g)', calories: 126, protein: 24, carbs: 3.5, fat: 1.8 },
  '8901058852004': { name: 'Instant Oats Pouch (40g)', serving: '40g', calories: 154, protein: 5.2, carbs: 26.8, fat: 2.8 },
  '8904256001235': { name: 'Protein Bar Chocolate (60g)', serving: '60g', calories: 220, protein: 20, carbs: 21, fat: 7 },
  '0041303001233': { name: 'Greek Yogurt Plain (170g)', serving: '170g', calories: 100, protein: 17, carbs: 6, fat: 0.7 }
};

export function normalizeBarcode(raw) {
  return String(raw || '').replace(/[^\d]/g, '').trim();
}

export function isValidBarcode(raw) {
  const digits = normalizeBarcode(raw);
  return digits.length >= 6 && digits.length <= 14;
}

export function searchBuiltinBarcodes(query = '') {
  const q = String(query || '').trim().toLowerCase();
  const entries = Object.entries(BUILTIN_BARCODE_FOODS).map(([code, food]) => ({
    code,
    ...food,
    source: 'builtin'
  }));
  if (!q) return entries;
  return entries.filter((e) => e.code.includes(q) || e.name.toLowerCase().includes(q));
}

export function parseOpenFoodFactsProduct(product, code) {
  if (!product || typeof product !== 'object') return null;
  const n = product.nutriments || {};
  const kcalPer100 = Number(n['energy-kcal_100g'] ?? n['energy-kcal'] ?? (n.energy_100g ? Number(n.energy_100g) / 4.184 : NaN));
  const proteinPer100 = Number(n.proteins_100g ?? n.proteins ?? 0);
  const carbsPer100 = Number(n.carbohydrates_100g ?? n.carbohydrates ?? 0);
  const fatPer100 = Number(n.fat_100g ?? n.fat ?? 0);

  if (!Number.isFinite(kcalPer100) || kcalPer100 <= 0) {
    const kcalServ = Number(n['energy-kcal_serving'] ?? NaN);
    if (!Number.isFinite(kcalServ) || kcalServ <= 0) return null;
    return {
      code,
      name: String(product.product_name || product.generic_name || `Packaged Item (${code})`).trim(),
      serving: String(product.serving_size || '1 serving').trim(),
      calories: Math.round(kcalServ),
      protein: Math.round((Number(n.proteins_serving ?? proteinPer100) || 0) * 10) / 10,
      carbs: Math.round((Number(n.carbohydrates_serving ?? carbsPer100) || 0) * 10) / 10,
      fat: Math.round((Number(n.fat_serving ?? fatPer100) || 0) * 10) / 10,
      source: 'public_catalog'
    };
  }

  // Prefer per-serving when explicitly provided, otherwise clean 100g portion
  const useServing = Number.isFinite(Number(n['energy-kcal_serving'])) && Number(n['energy-kcal_serving']) > 0;
  return {
    code,
    name: String(product.product_name || product.generic_name || `Packaged Item (${code})`).trim(),
    serving: useServing ? String(product.serving_size || '1 serving').trim() : '100g',
    calories: Math.round(useServing ? Number(n['energy-kcal_serving']) : kcalPer100),
    protein: Math.round((Number(useServing ? n.proteins_serving : proteinPer100) || 0) * 10) / 10,
    carbs: Math.round((Number(useServing ? n.carbohydrates_serving : carbsPer100) || 0) * 10) / 10,
    fat: Math.round((Number(useServing ? n.fat_serving : fatPer100) || 0) * 10) / 10,
    source: 'public_catalog'
  };
}

export async function lookupFoodByBarcode(rawCode, { fetchFn = typeof fetch !== 'undefined' ? fetch : null } = {}) {
  const code = normalizeBarcode(rawCode);
  if (!isValidBarcode(code)) {
    return { found: false, item: null, error: 'Enter a valid 6 to 14 digit barcode number.' };
  }

  if (BUILTIN_BARCODE_FOODS[code]) {
    return {
      found: true,
      item: { code, ...BUILTIN_BARCODE_FOODS[code], source: 'builtin' },
      error: ''
    };
  }

  if (!fetchFn) {
    return { found: false, item: null, error: 'Item not in offline list — connect online to look it up.' };
  }

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;
    try {
      const res = await fetchFn(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`,
        { signal: controller?.signal }
      );
      if (!res.ok) {
        return { found: false, item: null, error: 'No product found for that barcode. You can log it manually.' };
      }
      const json = await res.json().catch(() => null);
      if (!json || json.status !== 1 || !json.product) {
        return { found: false, item: null, error: 'No product found for that barcode. You can log it manually.' };
      }
      const parsed = parseOpenFoodFactsProduct(json.product, code);
      if (!parsed) {
        return { found: false, item: null, error: 'Found product name, but nutrition numbers were missing.' };
      }
      return { found: true, item: parsed, error: '' };
    } finally {
      if (timer) clearTimeout(timer);
    }
  } catch {
    return { found: false, item: null, error: 'Lookup unavailable right now — pick a quick food below or enter manually.' };
  }
}

export function scaleFoodPortion(item, multiplier = 1) {
  const m = Math.max(0.25, Math.min(10, Number(multiplier) || 1));
  return {
    ...item,
    serving: m === 1 ? item.serving : `${m} × ${item.serving}`,
    calories: Math.round((Number(item.calories) || 0) * m),
    protein: Math.round((Number(item.protein) || 0) * m * 10) / 10,
    carbs: Math.round((Number(item.carbs) || 0) * m * 10) / 10,
    fat: Math.round((Number(item.fat) || 0) * m * 10) / 10
  };
}
