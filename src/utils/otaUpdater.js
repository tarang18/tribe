export const OTA_CACHE_NAME = 'tribe-ota-cache-v2';
const LEGACY_CACHE_NAMES = ['tribe-ota-cache-v1'];
const AUTO_OTA_PREF_KEY = 'tribe_auto_ota_enabled';
const OTA_ATTEMPT_KEY = 'tribe_ota_attempt_guard';
const OTA_RETRY_COOLDOWN_MS = 5 * 60 * 1000;
const CURRENT_WEB_VERSION = '1.7.0';

export function getAutoOtaEnabled() {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AUTO_OTA_PREF_KEY);
    return raw === null ? true : raw !== 'false';
  } catch {
    return true;
  }
}

export function setAutoOtaEnabled(enabled) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_OTA_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function getInstalledNativeShellInfo() {
  if (typeof window === 'undefined' || !window.TribeAndroidBridge) return null;
  let info = {
    versionCode: 100,
    versionName: '1.6.0',
    signingScheme: 'release-persistent',
    distribution: 'sideload',
    isPlay: false,
    supportsNativeApkUpdate: true,
    supportsOnlineOtaUpdate: true
  };
  try {
    if (
      typeof window.TribeAndroidBridge.isPlayDistribution === 'function' &&
      window.TribeAndroidBridge.isPlayDistribution()
    ) {
      info.distribution = 'play';
      info.isPlay = true;
      info.supportsNativeApkUpdate = false;
    }
    if (window.TribeAndroidBridge.getAppVersionJson) {
      const parsed = JSON.parse(window.TribeAndroidBridge.getAppVersionJson());
      const dist = parsed?.distribution === 'play' || info.isPlay ? 'play' : 'sideload';
      const vCode = Number(parsed?.versionCode || info.versionCode);
      info = {
        versionCode: vCode,
        versionName: parsed?.versionName || info.versionName,
        signingScheme:
          parsed?.signingScheme || (vCode >= 100 ? 'release-persistent' : 'legacy-debug'),
        distribution: dist,
        isPlay: dist === 'play',
        supportsNativeApkUpdate: dist !== 'play' && parsed?.supportsNativeApkUpdate !== false,
        supportsOnlineOtaUpdate: parsed?.supportsOnlineOtaUpdate !== false
      };
    }
  } catch {
    // Keep safe persistent defaults — never force a redownload on parse failure
  }
  return info;
}

export function getBaseAppPath() {
  if (typeof window === 'undefined') return '/';
  const p = window.location.pathname || '/';
  return p.endsWith('/') ? p : p.replace(/[^/]*$/, '');
}

export function stripOtaQueryParam() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('_ota')) {
      url.searchParams.delete('_ota');
      const clean = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, '', clean);
    }
  } catch {
    // Ignore history replace errors
  }
}

export function getRunningBundleInfo() {
  if (typeof document === 'undefined') {
    return { entryScript: '', entryCss: '', scriptHash: '', buildId: '' };
  }
  const scriptSrc =
    document.querySelector('script[src*="assets/index-"]')?.getAttribute('src') || '';
  const cssHref =
    document.querySelector('link[href*="assets/index-"]')?.getAttribute('href') || '';
  const metaBuildId =
    document.querySelector('meta[name="tribe-build-id"]')?.getAttribute('content') || '';
  const scriptMatch = scriptSrc.match(/(assets\/index-([A-Za-z0-9_-]+)\.js)/);
  const cssMatch = cssHref.match(/(assets\/index-([A-Za-z0-9_-]+)\.css)/);
  return {
    entryScript: scriptMatch?.[1] || '',
    scriptHash: scriptMatch?.[2] || '',
    entryCss: cssMatch?.[1] || '',
    buildId: metaBuildId || scriptMatch?.[2] || ''
  };
}

export function isOnlineOtaHost() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname || '';
  return (
    host.endsWith('github.io') ||
    host.endsWith('workers.dev') ||
    host.endsWith('vercel.app')
  );
}

/**
 * Pure helper to determine whether remote OTA metadata represents a real update
 * relative to the currently running bundle.
 */
export function evaluateOtaManifest(running = {}, remote = {}) {
  const remoteScript = String(remote.entryScript || '');
  const remoteCss = String(remote.entryCss || '');
  const remoteBuildId = String(
    remote.buildId || remoteScript.match(/assets\/index-([A-Za-z0-9_-]+)\.js/)?.[1] || ''
  );

  const scriptChanged = Boolean(
    remoteScript && running.entryScript && remoteScript !== running.entryScript
  );
  const cssChanged = Boolean(remoteCss && running.entryCss && remoteCss !== running.entryCss);
  const buildIdChanged = Boolean(
    remoteBuildId && running.buildId && remoteBuildId !== running.buildId
  );

  return {
    hasUpdate: scriptChanged || cssChanged || buildIdChanged,
    remoteBuildId,
    remoteScript,
    remoteCss,
    scriptChanged,
    cssChanged,
    buildIdChanged
  };
}

/**
 * Pure anti-loop guard: prevents endless reload cycles if a CDN edge cache
 * briefly serves older HTML immediately after a new buildId is published.
 */
export function shouldSkipOtaAttempt(attemptRecord, targetBuildId, nowMs = Date.now(), manual = false) {
  if (manual || !targetBuildId || !attemptRecord) return false;
  return (
    attemptRecord.buildId === targetBuildId &&
    Number(nowMs) - Number(attemptRecord.at || 0) < OTA_RETRY_COOLDOWN_MS
  );
}

function readAttemptGuard() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(OTA_ATTEMPT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeAttemptGuard(buildId) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      OTA_ATTEMPT_KEY,
      JSON.stringify({ buildId: String(buildId || ''), at: Date.now() })
    );
  } catch {
    // Ignore storage failures
  }
}

export function clearAttemptGuard() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(OTA_ATTEMPT_KEY);
  } catch {
    // Ignore
  }
}

export async function registerOnlineServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (window.location.protocol !== 'https:' || !isOnlineOtaHost()) return null;
  try {
    const swUrl = `${getBaseAppPath()}sw.js`;
    const reg = await navigator.serviceWorker.register(swUrl, {
      scope: getBaseAppPath(),
      updateViaCache: 'none'
    });
    if (reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    reg.update?.().catch(() => {});
    return reg;
  } catch {
    return null;
  }
}

function isValidAssetResponse(relPath, res) {
  if (!res || !res.ok) return false;
  const ct = String(res.headers?.get?.('content-type') || '').toLowerCase();
  // Guard against HTML 404 / fallback responses masquerading as JS or CSS
  if (/\.(js|mjs|css)$/i.test(relPath) && ct.includes('text/html')) {
    return false;
  }
  return true;
}

async function prefetchDeltaAssets(basePath, assets = [], indexHtmlText = '', requiredEntry = '') {
  const uniqueAssets = Array.from(new Set(assets.filter(Boolean)));
  const totalAssetsCount = uniqueAssets.length;
  let newAssetsCount = 0;
  let entryVerified = !requiredEntry;

  if (typeof window === 'undefined' || !('caches' in window)) {
    return { newAssetsCount: uniqueAssets.length, totalAssetsCount, entryVerified: true };
  }

  try {
    // Purge legacy v1 cache once
    for (const legacy of LEGACY_CACHE_NAMES) {
      await window.caches.delete(legacy).catch(() => {});
    }

    const cache = await window.caches.open(OTA_CACHE_NAME);
    const toFetch = [];

    for (const rel of uniqueAssets) {
      const fullUrl = new URL(`${basePath}${rel.replace(/^\/+/, '')}`, window.location.origin).href;
      const hit = await cache.match(fullUrl);
      if (!hit) {
        toFetch.push({ rel, fullUrl });
      } else if (requiredEntry && rel === requiredEntry) {
        entryVerified = isValidAssetResponse(rel, hit);
      }
    }

    newAssetsCount = toFetch.length;

    await Promise.all(
      toFetch.map(async ({ rel, fullUrl }) => {
        try {
          const res = await fetch(fullUrl, { cache: 'no-store' });
          if (isValidAssetResponse(rel, res)) {
            await cache.put(fullUrl, res.clone());
            if (requiredEntry && rel === requiredEntry) {
              entryVerified = true;
            }
          }
        } catch {
          // Individual optional chunk may fail offline; entryVerified protects reload
        }
      })
    );

    if (entryVerified && indexHtmlText && /<script/i.test(indexHtmlText)) {
      const shellUrl = new URL(`${basePath}index.html`, window.location.origin).href;
      const shellRes = new Response(indexHtmlText, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
      await cache.put(shellUrl, shellRes.clone());
    }

    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'PRUNE_ASSETS',
        validAssets: uniqueAssets
      });
    }

    return { newAssetsCount, totalAssetsCount, entryVerified };
  } catch {
    return { newAssetsCount: uniqueAssets.length, totalAssetsCount, entryVerified: false };
  }
}

export function applySyncedOnlineUpdate(buildId = '') {
  if (typeof window === 'undefined') return;
  writeAttemptGuard(buildId);
  const basePath = getBaseAppPath();
  const nextUrl = `${window.location.origin}${basePath}?_ota=${encodeURIComponent(
    buildId || String(Date.now())
  )}${window.location.hash || ''}`;

  try {
    if (window.TribeAndroidBridge?.applyOnlineUpdate) {
      window.TribeAndroidBridge.applyOnlineUpdate(nextUrl);
      return;
    }
  } catch {
    // Fall back to browser reload below
  }

  window.location.replace(nextUrl);
}

/**
 * Purges HTTP/Service Worker caches cleanly without touching signed-in accounts,
 * workouts, nutrition logs, progress photos, or device preferences.
 */
export async function forceCleanOnlineRefresh() {
  if (typeof window === 'undefined') return;
  clearAttemptGuard();
  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_OTA_CACHE' });
    }
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => {})));
    }
  } catch {
    // Ignore cache clear issues and reload cleanly anyway
  }
  applySyncedOnlineUpdate(`clean_${Date.now()}`);
}

export async function checkAndSyncOnlineUpdate({
  activeWorkout = false,
  isBusy = false,
  manual = false
} = {}) {
  const checkedAt = new Date().toISOString();
  const running = getRunningBundleInfo();

  if (!isOnlineOtaHost() || !running.scriptHash) {
    return {
      status: 'up_to_date',
      buildId: running.buildId || 'local',
      webVersion: CURRENT_WEB_VERSION,
      newAssetsCount: 0,
      totalAssetsCount: 0,
      checkedAt,
      message: 'Running latest local bundle.'
    };
  }

  if (manual) clearAttemptGuard();

  const basePath = getBaseAppPath();

  try {
    let remoteManifest = null;
    try {
      const manifestRes = await fetch(`${basePath}ota-manifest.json?_t=${Date.now()}`, {
        cache: 'no-store'
      });
      if (manifestRes.ok) {
        remoteManifest = await manifestRes.json().catch(() => null);
      }
    } catch {
      remoteManifest = null;
    }

    const htmlRes = await fetch(`${basePath}index.html?_ota=${Date.now()}`, {
      cache: 'no-store'
    });
    const htmlText = htmlRes.ok ? await htmlRes.text() : '';
    const htmlScript = htmlText.match(/(assets\/index-([A-Za-z0-9_-]+)\.js)/)?.[1] || '';
    const htmlCss = htmlText.match(/(assets\/index-([A-Za-z0-9_-]+)\.css)/)?.[1] || '';
    const htmlBuildId =
      htmlText.match(/<meta\s+name=["']tribe-build-id["']\s+content=["']([^"']+)["']/i)?.[1] || '';

    const evalRes = evaluateOtaManifest(running, {
      buildId: remoteManifest?.buildId || htmlBuildId,
      entryScript: remoteManifest?.entryScript || htmlScript,
      entryCss: remoteManifest?.entryCss || htmlCss
    });

    if (!evalRes.hasUpdate) {
      clearAttemptGuard();
      return {
        status: 'up_to_date',
        buildId: evalRes.remoteBuildId || running.buildId,
        webVersion: remoteManifest?.webVersion || CURRENT_WEB_VERSION,
        newAssetsCount: 0,
        totalAssetsCount: remoteManifest?.assetCount || 0,
        checkedAt,
        message: 'Up to date online — no redownload needed.'
      };
    }

    // Prevent endless reload loops if CDN edge briefly lags behind the manifest
    if (shouldSkipOtaAttempt(readAttemptGuard(), evalRes.remoteBuildId, Date.now(), manual)) {
      return {
        status: 'ready_deferred',
        buildId: evalRes.remoteBuildId,
        webVersion: remoteManifest?.webVersion || CURRENT_WEB_VERSION,
        newAssetsCount: 0,
        totalAssetsCount: remoteManifest?.assetCount || 0,
        checkedAt,
        message: 'New version syncing across CDN — tap Apply to retry refresh.'
      };
    }

    const deltaAssets =
      Array.isArray(remoteManifest?.assets) && remoteManifest.assets.length > 0
        ? remoteManifest.assets
        : [evalRes.remoteScript, evalRes.remoteCss].filter(Boolean);

    const { newAssetsCount, totalAssetsCount, entryVerified } = await prefetchDeltaAssets(
      basePath,
      deltaAssets,
      htmlText,
      evalRes.remoteScript
    );

    if (!entryVerified) {
      return {
        status: 'error',
        buildId: running.buildId,
        webVersion: remoteManifest?.webVersion || CURRENT_WEB_VERSION,
        newAssetsCount: 0,
        totalAssetsCount,
        checkedAt,
        message: 'Update files are still propagating — will retry automatically.'
      };
    }

    const autoApply = getAutoOtaEnabled();
    if (!manual && (activeWorkout || isBusy || !autoApply)) {
      return {
        status: 'ready_deferred',
        buildId: evalRes.remoteBuildId,
        webVersion: remoteManifest?.webVersion || CURRENT_WEB_VERSION,
        newAssetsCount,
        totalAssetsCount,
        checkedAt,
        message: `Synced ${newAssetsCount || 1} changed file${newAssetsCount === 1 ? '' : 's'} online — tap Apply when ready.`
      };
    }

    return {
      status: 'applying',
      buildId: evalRes.remoteBuildId,
      webVersion: remoteManifest?.webVersion || CURRENT_WEB_VERSION,
      newAssetsCount,
      totalAssetsCount,
      checkedAt,
      message: `Synced ${newAssetsCount || 1} updated file${newAssetsCount === 1 ? '' : 's'} — refreshing seamlessly...`
    };
  } catch {
    return {
      status: 'error',
      buildId: running.buildId,
      webVersion: '',
      newAssetsCount: 0,
      totalAssetsCount: 0,
      checkedAt,
      message: 'Could not reach update server right now.'
    };
  }
}

/**
 * Web/UI updates ALWAYS deliver seamlessly online via OTA v2 without redownloading the APK.
 * Only return a native APK requirement if a future release explicitly sets
 * `requireApkRedownload: true` AND raises `minNativeVersionCode` above the installed shell.
 */
export async function checkNativeShellRequirement() {
  const shell = getInstalledNativeShellInfo();
  if (!shell || shell.isPlay || shell.supportsNativeApkUpdate === false) return null;
  const basePath = getBaseAppPath();

  const res = await fetch(`${basePath}app-version.json?_t=${Date.now()}`, {
    cache: 'no-store'
  });
  if (!res.ok) return null;
  const remote = await res.json().catch(() => null);
  if (!remote) return null;

  const explicitlyRequired = remote.requireApkRedownload === true;
  const requiredMinNative = Number(remote.minNativeVersionCode || 1);
  if (explicitlyRequired && requiredMinNative > shell.versionCode && remote.apkUrl) {
    return {
      available: true,
      versionCode: Number(remote.versionCode || requiredMinNative),
      versionName: remote.versionName || 'latest',
      apkUrl: remote.apkUrl,
      isLegacyDebugUpgrade: false,
      notes: remote.notes || 'Required Android bridge update ready.'
    };
  }
  return null;
}
