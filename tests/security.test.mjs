import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCorsHeaders,
  checkRateLimit,
  isSafePublicHttpsUrl,
  resetRateLimitsForTests,
  stripDangerousKeys
} from '../server/security.js';
import { encryptSecretJson, decryptSecretJson, signHmacState, verifyHmacState } from '../server/cryptoVault.js';
import { resolveAccountSession, handleAccountAndReportRoutes } from '../server/accountRouter.js';
import { sendServerEmail } from '../server/mailer.js';
import { buildWorkoutsCsv } from '../src/utils/analyticsMetrics.js';
import { generateSecureId, validateTribeBackup } from '../src/utils/helpers.js';

test('buildCorsHeaders restricts origins strictly and attaches security headers', () => {
  const allowed = buildCorsHeaders({ origin: 'https://tarang18.github.io' });
  assert.equal(allowed['Access-Control-Allow-Origin'], 'https://tarang18.github.io');
  assert.equal(allowed['X-Content-Type-Options'], 'nosniff');
  assert.equal(allowed['X-Frame-Options'], 'DENY');
  assert.ok(allowed['Strict-Transport-Security'].includes('max-age='));

  const evil = buildCorsHeaders({ origin: 'https://evil.example.com' });
  assert.equal(evil['Access-Control-Allow-Origin'], undefined);
  assert.equal(evil['Vary'], 'Origin');
});

test('isSafePublicHttpsUrl blocks SSRF vectors while allowing legitimate fc/fd domains', () => {
  assert.equal(isSafePublicHttpsUrl('http://example.com/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://localhost/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://127.0.0.1/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicHttpsUrl('https://10.0.0.5/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://[::ffff:127.0.0.1]/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://2130706433/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://user:pass@example.com/hook'), false);
  assert.equal(isSafePublicHttpsUrl('https://fcnews.example.com/webhook'), true);
  assert.equal(isSafePublicHttpsUrl('https://hooks.slack.com/services/a/b/c'), true);
});

test('stripDangerousKeys removes prototype pollution keys recursively', () => {
  const payload = JSON.parse('{"name":"ok","__proto__":{"polluted":true},"nested":{"constructor":{"x":1},"val":42}}');
  const clean = stripDangerousKeys(payload);
  assert.equal(clean.name, 'ok');
  assert.equal(clean.nested.val, 42);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean.nested, 'constructor'), false);
  assert.equal({}.polluted, undefined);
});

test('checkRateLimit enforces window ceiling and reports retryAfterSec', () => {
  resetRateLimitsForTests();
  assert.equal(checkRateLimit('test', 'ip1', { limit: 2, windowMs: 60_000, now: 1000 }).allowed, true);
  assert.equal(checkRateLimit('test', 'ip1', { limit: 2, windowMs: 60_000, now: 2000 }).allowed, true);
  const blocked = checkRateLimit('test', 'ip1', { limit: 2, windowMs: 60_000, now: 3000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 57);
});

test('cryptoVault fails closed in production without secrets and isolates HMAC state signature', () => {
  const prevVercel = process.env.VERCEL;
  const prevKey = process.env.TRIBE_TOKEN_ENCRYPTION_KEY;
  const prevG = process.env.GOOGLE_CLIENT_SECRET;
  const prevS = process.env.SPOTIFY_CLIENT_SECRET;
  const prevB = process.env.BLOB_READ_WRITE_TOKEN;
  try {
    process.env.VERCEL = '1';
    delete process.env.TRIBE_TOKEN_ENCRYPTION_KEY;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.SPOTIFY_CLIENT_SECRET;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    assert.throws(() => encryptSecretJson({ secret: 'abc' }));
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL; else process.env.VERCEL = prevVercel;
    if (prevKey !== undefined) process.env.TRIBE_TOKEN_ENCRYPTION_KEY = prevKey;
    if (prevG !== undefined) process.env.GOOGLE_CLIENT_SECRET = prevG;
    if (prevS !== undefined) process.env.SPOTIFY_CLIENT_SECRET = prevS;
    if (prevB !== undefined) process.env.BLOB_READ_WRITE_TOKEN = prevB;
  }

  const sealed = encryptSecretJson({ accessToken: 'tok_123' });
  assert.deepEqual(decryptSecretJson(sealed), { accessToken: 'tok_123' });
  const state = signHmacState({ ok: true, exp: Date.now() + 60_000 });
  assert.equal(verifyHmacState(state)?.ok, true);
  assert.equal(verifyHmacState(`${state}x`), null);
});

test('resolveAccountSession blocks query tokens by default, logout rotates token, and delete wipes OAuth secrets', async () => {
  resetRateLimitsForTests();
  const scopes = new Map();
  const loadScope = async (k) => (scopes.has(k) ? JSON.parse(JSON.stringify(scopes.get(k))) : null);
  const saveScope = async (v, k) => {
    if (v === null) scopes.delete(k);
    else scopes.set(k, JSON.parse(JSON.stringify(v)));
    return true;
  };

  const reg = await handleAccountAndReportRoutes({
    pathname: '/api/auth/login',
    method: 'POST',
    headers: { 'x-real-ip': '203.0.113.10' },
    searchParams: new URLSearchParams(),
    getBody: async () => ({ gmail: 'secuser@gmail.com', passcode: 'StrongPass9!' }),
    loadScope,
    saveScope
  });
  assert.equal(reg.status, 201);
  const { id } = reg.body.account;
  const oldToken = reg.body.token;
  await saveScope({ encrypted: true }, `spotify_secret_${id}`);
  await saveScope({ encrypted: true }, `google_secret_${id}`);

  // Query token rejected by default
  const viaQuery = await resolveAccountSession({
    headers: {},
    searchParams: new URLSearchParams({ accountId: id, token: oldToken }),
    loadScope
  });
  assert.equal(viaQuery.authenticated, false);

  // Query token allowed only when explicitly opted in (OAuth start redirect)
  const viaQueryAllowed = await resolveAccountSession({
    headers: {},
    searchParams: new URLSearchParams({ accountId: id, token: oldToken }),
    loadScope,
    allowQueryToken: true
  });
  assert.equal(viaQueryAllowed.authenticated, true);

  // Logout rotates sessionToken and revokes oldToken immediately
  const out = await handleAccountAndReportRoutes({
    pathname: '/api/auth/logout',
    method: 'POST',
    headers: { 'x-tribe-account': id, 'x-tribe-token': oldToken },
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope,
    saveScope
  });
  assert.equal(out.status, 200);
  const afterLogout = await resolveAccountSession({
    headers: { 'x-tribe-account': id, 'x-tribe-token': oldToken },
    loadScope
  });
  assert.equal(afterLogout.authenticated, false);
  assert.equal(afterLogout.errorStatus, 401);

  // Re-login gets new token, delete wipes vault AND OAuth secret scopes
  const relogin = await handleAccountAndReportRoutes({
    pathname: '/api/auth/login',
    method: 'POST',
    headers: { 'x-real-ip': '203.0.113.10' },
    searchParams: new URLSearchParams(),
    getBody: async () => ({ gmail: 'secuser@gmail.com', passcode: 'StrongPass9!' }),
    loadScope,
    saveScope
  });
  assert.equal(relogin.status, 200);
  assert.notEqual(relogin.body.token, oldToken);

  const del = await handleAccountAndReportRoutes({
    pathname: '/api/auth/account',
    method: 'DELETE',
    headers: { 'x-tribe-account': id, 'x-tribe-token': relogin.body.token },
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope,
    saveScope
  });
  assert.equal(del.status, 200);
  assert.equal(scopes.has(`acct_${id}`), false);
  assert.equal(scopes.has(`spotify_secret_${id}`), false);
  assert.equal(scopes.has(`google_secret_${id}`), false);
});

test('POST /api/auth/login rate-limits brute-force attempts with HTTP 429', async () => {
  resetRateLimitsForTests();
  const scopes = new Map();
  let lastStatus = 0;
  for (let i = 0; i < 12; i += 1) {
    const res = await handleAccountAndReportRoutes({
      pathname: '/api/auth/login',
      method: 'POST',
      headers: { 'x-real-ip': '198.51.100.77' },
      searchParams: new URLSearchParams(),
      getBody: async () => ({ gmail: 'victim@gmail.com', passcode: `guess${i}`, mode: 'login' }),
      loadScope: async (k) => scopes.get(k) || null,
      saveScope: async (v, k) => { scopes.set(k, v); return true; }
    });
    lastStatus = res.status;
  }
  assert.equal(lastStatus, 429);
});

test('CSV export neutralizes formula injection, backup validator strips proto keys, mailer blocks malformed email', async () => {
  const csv = buildWorkoutsCsv([
    {
      date: '2026-12-29',
      routineName: '=SUM(1,1)',
      durationMinutes: 40,
      totalVolumeKg: 500,
      exercises: [{ exerciseName: '@CMD|calc', sets: [] }]
    }
  ]);
  assert.match(csv, /'=SUM\(1,1\)/);
  assert.match(csv, /'@CMD\|calc/);

  const evilBackup = JSON.parse('{"userProfile":{"name":"A","__proto__":{"pwned":1}}}');
  const validated = validateTribeBackup(evilBackup);
  assert.equal(validated.valid, true);
  assert.equal(Object.prototype.hasOwnProperty.call(validated.data.userProfile, '__proto__'), false);

  const id1 = generateSecureId('h', 12);
  const id2 = generateSecureId('h', 12);
  assert.notEqual(id1, id2);
  assert.ok(id1.length >= 26);

  const mailRes = await sendServerEmail({
    to: 'bad@addr.com\r\nBcc:evil@x.com',
    subject: 'hi',
    text: 'hello',
    env: { RESEND_API_KEY: 're_test' }
  });
  assert.equal(mailRes.sent, false);
});
