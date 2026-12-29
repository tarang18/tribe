export const ALLOWED_WEB_ORIGINS = [
  'https://tarang18.github.io',
  'https://gymtrack-tribe.vercel.app',
  'https://appassets.androidplatform.net',
  'https://gymtrack.tribe-gymtrack.workers.dev',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5050',
  'http://127.0.0.1:5050'
];

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload'
};

export function buildCorsHeaders(headers = {}) {
  const rawOrigin = String(headers.origin || headers.Origin || '').trim();
  const isAllowed = Boolean(rawOrigin && ALLOWED_WEB_ORIGINS.includes(rawOrigin));
  return {
    ...SECURITY_HEADERS,
    'Vary': 'Origin',
    ...(isAllowed ? { 'Access-Control-Allow-Origin': rawOrigin } : {}),
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Tribe-Account, X-Tribe-Token'
  };
}

export function getClientIp(headers = {}) {
  const realIp = String(headers['x-real-ip'] || headers['X-Real-Ip'] || '').trim();
  if (realIp) return realIp.slice(0, 64);
  const fwd = String(headers['x-forwarded-for'] || headers['X-Forwarded-For'] || '').trim();
  if (fwd) return fwd.split(',')[0].trim().slice(0, 64);
  return 'unknown';
}

const rateBuckets = new Map();
const MAX_RATE_KEYS = 4000;

export function checkRateLimit(bucketName, key, { limit = 20, windowMs = 60_000, now = Date.now() } = {}) {
  const safeKey = `${bucketName}:${String(key || 'anon').slice(0, 128)}`;
  if (rateBuckets.size > MAX_RATE_KEYS) {
    for (const [k, entry] of rateBuckets.entries()) {
      if (now - entry.windowStart >= entry.windowMs) rateBuckets.delete(k);
    }
    if (rateBuckets.size > MAX_RATE_KEYS) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest) rateBuckets.delete(oldest);
    }
  }
  const existing = rateBuckets.get(safeKey);
  if (!existing || now - existing.windowStart >= windowMs) {
    rateBuckets.set(safeKey, { count: 1, windowStart: now, windowMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSec: 0 };
  }
  existing.count += 1;
  if (existing.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - existing.windowStart)) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  return { allowed: true, remaining: Math.max(0, limit - existing.count), retryAfterSec: 0 };
}

export function resetRateLimitsForTests() {
  rateBuckets.clear();
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function stripDangerousKeys(value, maxDepth = 10, depth = 0) {
  if (depth > maxDepth || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, maxDepth, depth + 1));
  }
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (DANGEROUS_KEYS.has(k)) continue;
    clean[k] = stripDangerousKeys(v, maxDepth, depth + 1);
  }
  return clean;
}

export function isSafePublicHttpsUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'https:') return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('::ffff:') ||
      /^f[cd][0-9a-f]{2}:/i.test(host) ||
      /^fe80:/i.test(host) ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.startsWith('0.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^\d+$/.test(host) || // Decimal IP encoding (e.g. 2130706433)
      /^0x[0-9a-f]+$/i.test(host) || // Hex IP encoding
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const MAX_JSON_BODY_BYTES = 5 * 1024 * 1024;
