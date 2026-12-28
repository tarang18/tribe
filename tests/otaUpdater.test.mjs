import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateOtaManifest,
  shouldSkipOtaAttempt,
  checkNativeShellRequirement,
  getInstalledNativeShellInfo
} from '../src/utils/otaUpdater.js';

test('evaluateOtaManifest detects buildId/entryScript changes and ignores identical builds', () => {
  const running = {
    buildId: 'abc123def456',
    entryScript: 'assets/index-AAA111.js',
    entryCss: 'assets/index-CSS111.css'
  };

  assert.equal(
    evaluateOtaManifest(running, {
      buildId: 'abc123def456',
      entryScript: 'assets/index-AAA111.js',
      entryCss: 'assets/index-CSS111.css'
    }).hasUpdate,
    false
  );

  const changed = evaluateOtaManifest(running, {
    buildId: 'zzz999yyy888',
    entryScript: 'assets/index-BBB222.js',
    entryCss: 'assets/index-CSS111.css'
  });
  assert.equal(changed.hasUpdate, true);
  assert.equal(changed.scriptChanged, true);
  assert.equal(changed.cssChanged, false);
  assert.equal(changed.remoteBuildId, 'zzz999yyy888');
});

test('shouldSkipOtaAttempt prevents reload loops within cooldown unless manual', () => {
  const now = 1_700_000_000_000;
  const recent = { buildId: 'newbuild1', at: now - 30_000 };
  const expired = { buildId: 'newbuild1', at: now - 6 * 60_000 };

  assert.equal(shouldSkipOtaAttempt(recent, 'newbuild1', now, false), true);
  assert.equal(shouldSkipOtaAttempt(recent, 'newbuild1', now, true), false);
  assert.equal(shouldSkipOtaAttempt(recent, 'otherbuild2', now, false), false);
  assert.equal(shouldSkipOtaAttempt(expired, 'newbuild1', now, false), false);
});

test('checkNativeShellRequirement never prompts APK redownload when requireApkRedownload is false', async () => {
  const prevWin = globalThis.window;
  const prevFetch = globalThis.fetch;
  try {
    globalThis.window = {
      location: { pathname: '/gymtrack/' },
      TribeAndroidBridge: {
        getAppVersionJson: () => '{bad json'
      }
    };
    const fallbackShell = getInstalledNativeShellInfo();
    assert.equal(fallbackShell.signingScheme, 'release-persistent');
    assert.ok(fallbackShell.versionCode >= 100);

    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        versionCode: 120,
        minNativeVersionCode: 1,
        requireApkRedownload: false,
        apkUrl: 'https://github.com/tarang18/gymtrack/releases/download/android-latest/tribe-gymtrack-android.apk'
      })
    });
    const req = await checkNativeShellRequirement();
    assert.equal(req, null);
  } finally {
    globalThis.window = prevWin;
    globalThis.fetch = prevFetch;
  }
});
