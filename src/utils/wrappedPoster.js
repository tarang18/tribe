function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  const raw = String(text || '').trim();
  if (!raw) return '—';
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let s = raw;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) {
    s = s.slice(0, -1);
  }
  return `${s.trimEnd()}…`;
}

function loadCorsImage(url, timeoutMs = 3500) {
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      resolve(null);
    }, timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Generates an iconic 1080x1920 Wrapped story summary card PNG on-device.
 * Uses flat bold Spotify Wrapped color-blocking (#121212, #1ED760, #2E22D8, #FF4A22, #FFD22E).
 */
export async function renderMonthlyWrappedPosterBlob({
  athleteName = 'Athlete',
  monthLabel = 'This Month',
  shortLabel = '',
  durationLabel = '0 min',
  totalPlays = 0,
  hasTrackedData = false,
  topSongs = [],
  topArtists = [],
  topGenre = '',
  personalityTitle = 'Steady Groover',
  coverUrl = ''
} = {}) {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Jet-black Wrapped canvas
  ctx.fillStyle = '#121212';
  ctx.fillRect(0, 0, width, height);

  // 2. Bold flat geometric Wrapped ribbons (top + bottom edges)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(760, 0);
  ctx.bezierCurveTo(640, 220, 320, 140, 180, 360);
  ctx.bezierCurveTo(80, 510, 0, 540, -40, 560);
  ctx.closePath();
  ctx.fillStyle = '#1ED760';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(560, 0);
  ctx.lineTo(1120, 0);
  ctx.lineTo(1120, 420);
  ctx.bezierCurveTo(960, 330, 820, 180, 560, 0);
  ctx.closePath();
  ctx.fillStyle = '#2E22D8';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(1030, 380, 130, 0, Math.PI * 2);
  ctx.fillStyle = '#FF4A22';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 1730);
  ctx.bezierCurveTo(260, 1610, 540, 1860, 1080, 1670);
  ctx.lineTo(1080, 1920);
  ctx.lineTo(0, 1920);
  ctx.closePath();
  ctx.fillStyle = '#1ED760';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(320, 1920);
  ctx.bezierCurveTo(540, 1760, 820, 1820, 1080, 1720);
  ctx.lineTo(1080, 1920);
  ctx.closePath();
  ctx.fillStyle = '#121212';
  ctx.fill();
  ctx.restore();

  // 3. Top pill badge
  drawRoundRect(ctx, 76, 88, 350, 62, 31);
  ctx.fillStyle = '#121212';
  ctx.fill();
  ctx.fillStyle = '#1ED760';
  ctx.beginPath();
  ctx.arc(114, 119, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('TRIBE · WRAPPED', 142, 128);

  if (shortLabel) {
    ctx.fillStyle = '#FFD22E';
    ctx.font = '800 24px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(shortLabel.toUpperCase(), width - 76, 128);
    ctx.textAlign = 'left';
  }

  // 4. Centerpiece square album art frame (classic Wrapped card)
  const artSize = 460;
  const artX = (width - artSize) / 2;
  const artY = 232;

  ctx.fillStyle = '#FFD22E';
  drawRoundRect(ctx, artX + 24, artY + 24, artSize, artSize, 26);
  ctx.fill();

  ctx.save();
  drawRoundRect(ctx, artX, artY, artSize, artSize, 26);
  ctx.clip();
  const img = await loadCorsImage(coverUrl);
  if (img) {
    ctx.drawImage(img, artX, artY, artSize, artSize);
  } else {
    ctx.fillStyle = '#2E22D8';
    ctx.fillRect(artX, artY, artSize, artSize);
    ctx.fillStyle = '#1ED760';
    ctx.beginPath();
    ctx.arc(artX + artSize * 0.72, artY + artSize * 0.28, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF4A22';
    ctx.beginPath();
    ctx.arc(artX + artSize * 0.22, artY + artSize * 0.82, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 120px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(monthLabel || '♪').slice(0, 3).toUpperCase(), width / 2, artY + 275);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // Headline
  const firstName = String(athleteName || 'Athlete').trim().split(/\s+/)[0] || 'Athlete';
  ctx.fillStyle = '#1ED760';
  ctx.font = '800 28px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    firstName.toLowerCase() !== 'athlete'
      ? `${firstName.toUpperCase()} · ${String(monthLabel).toUpperCase()}`
      : String(monthLabel).toUpperCase(),
    width / 2,
    788
  );
  ctx.textAlign = 'left';

  // 5. Two-column Top Artists | Top Songs (iconic Spotify Wrapped card layout)
  const leftX = 84;
  const rightX = 564;
  const colWidth = 432;
  const listTopY = 860;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('Top Artists', leftX, listTopY);
  ctx.fillText('Top Songs', rightX, listTopY);

  ctx.fillStyle = '#1ED760';
  ctx.fillRect(leftX, listTopY + 18, 92, 6);
  ctx.fillStyle = '#FF4A22';
  ctx.fillRect(rightX, listTopY + 18, 92, 6);

  const artistRows = topArtists.slice(0, 5);
  const songRows = topSongs.slice(0, 5);

  for (let i = 0; i < 5; i += 1) {
    const ry = listTopY + 86 + i * 74;
    const a = artistRows[i];
    ctx.fillStyle = '#1ED760';
    ctx.font = '900 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${i + 1}`, leftX, ry);
    ctx.fillStyle = a ? '#FFFFFF' : 'rgba(255,255,255,0.32)';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(truncateText(ctx, a?.name || '—', colWidth - 52), leftX + 44, ry);

    const s = songRows[i];
    ctx.fillStyle = '#FF4A22';
    ctx.font = '900 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${i + 1}`, rightX, ry);
    ctx.fillStyle = s ? '#FFFFFF' : 'rgba(255,255,255,0.32)';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(truncateText(ctx, s?.title || '—', colWidth - 52), rightX + 44, ry);
  }

  // 6. Big Footer Stat Row (Minutes Listened + Top Genre / Vibe)
  const footerY = 1365;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(84, footerY, width - 168, 3);

  ctx.fillStyle = 'rgba(255,255,255,0.64)';
  ctx.font = '800 26px ui-monospace, monospace';
  ctx.fillText(hasTrackedData ? 'LISTENING TIME' : 'TOP SOUND', 84, footerY + 68);
  ctx.fillText('VIBE', 564, footerY + 68);

  ctx.fillStyle = '#1ED760';
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    truncateText(
      ctx,
      hasTrackedData ? durationLabel : (topGenre ? topGenre.toUpperCase() : `${songRows.length} TOP`),
      440
    ),
    84,
    footerY + 162
  );

  ctx.fillStyle = '#FFD22E';
  ctx.font = '900 54px system-ui, -apple-system, sans-serif';
  ctx.fillText(truncateText(ctx, personalityTitle, 430), 564, footerY + 150);

  if (hasTrackedData && totalPlays > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${totalPlays} ${totalPlays === 1 ? 'song' : 'songs'} played this month`, 84, footerY + 216);
  }

  drawRoundRect(ctx, 76, 1796, 476, 64, 32);
  ctx.fillStyle = '#121212';
  ctx.fill();
  ctx.fillStyle = '#1ED760';
  ctx.font = '900 24px ui-monospace, monospace';
  ctx.fillText('TARANG18.GITHUB.IO/TRIBE', 108, 1837);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not generate Wrapped card image.'));
      },
      'image/png',
      0.95
    );
  });
}
