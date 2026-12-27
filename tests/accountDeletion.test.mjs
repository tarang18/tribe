import test from 'node:test';
import assert from 'node:assert/strict';
import { handleAccountAndReportRoutes } from '../server/accountRouter.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    store,
    loadScope: async (scope) => {
      const val = store.get(scope);
      return val === undefined ? null : JSON.parse(JSON.stringify(val));
    },
    saveScope: async (data, scope) => {
      if (data === null) {
        store.delete(scope);
      } else {
        store.set(scope, JSON.parse(JSON.stringify(data)));
      }
      return true;
    }
  };
}

test('DELETE /api/auth/account rejects unauthenticated and invalid tokens', async () => {
  const mem = createMemoryStorage();
  const unauth = await handleAccountAndReportRoutes({
    pathname: '/api/auth/account',
    method: 'DELETE',
    headers: {},
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(unauth.status, 401);

  const badTok = await handleAccountAndReportRoutes({
    pathname: '/api/auth/account',
    method: 'DELETE',
    headers: { 'x-tribe-account': 'missing', 'x-tribe-token': 'bad' },
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(badTok.status, 401);
});

test('DELETE /api/auth/account permanently removes account, vault, and invalidates token', async () => {
  const mem = createMemoryStorage();

  // Create account via login
  const created = await handleAccountAndReportRoutes({
    pathname: '/api/auth/login',
    method: 'POST',
    headers: {},
    searchParams: new URLSearchParams(),
    getBody: async () => ({
      gmail: 'playreview@example.com',
      phone: '+919876543210',
      passcode: '1234',
      name: 'Play Reviewer'
    }),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(created.status, 201);
  const { token, account } = created.body;
  assert.ok(mem.store.has(`acct_${account.id}`));

  // Confirm session works before deletion
  const beforeSess = await handleAccountAndReportRoutes({
    pathname: '/api/auth/session',
    method: 'GET',
    headers: { 'x-tribe-account': account.id, 'x-tribe-token': token },
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(beforeSess.status, 200);

  // Permanently delete account
  const deleted = await handleAccountAndReportRoutes({
    pathname: '/api/auth/account',
    method: 'DELETE',
    headers: { 'x-tribe-account': account.id, 'x-tribe-token': token },
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.success, true);

  // Verify index & vault erased
  const idx = mem.store.get('accounts_index');
  assert.equal(idx.accountsById[account.id], undefined);
  assert.equal(idx.emailToId['playreview@example.com'], undefined);
  assert.equal(mem.store.has(`acct_${account.id}`), false);

  // Verify old token rejected with 401
  const afterSess = await handleAccountAndReportRoutes({
    pathname: '/api/auth/session',
    method: 'GET',
    headers: { 'x-tribe-account': account.id, 'x-tribe-token': token },
    searchParams: new URLSearchParams(),
    getBody: async () => ({}),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(afterSess.status, 401);

  // Verify same email can register fresh
  const recreated = await handleAccountAndReportRoutes({
    pathname: '/api/auth/login',
    method: 'POST',
    headers: {},
    searchParams: new URLSearchParams(),
    getBody: async () => ({
      gmail: 'playreview@example.com',
      passcode: '5678',
      name: 'Fresh User'
    }),
    loadScope: mem.loadScope,
    saveScope: mem.saveScope
  });
  assert.equal(recreated.status, 201);
  assert.equal(recreated.body.isNewAccount, true);
  assert.notEqual(recreated.body.account.id, account.id);
});
