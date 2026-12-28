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

/**
 * Generates a high-DPI 1080x1350 shareable TRIBE progress poster PNG blob entirely on-device.
 */
export async function renderTribeFlexPosterBlob({
  athleteName = 'Athlete',
  streakDays = 0,
  bestStreak = 0,
  totalWorkouts = 0,
  weeklyVolumeText = '0 kg',
  topLiftText = 'Log lifts to unlock',
  readyMusclesText = 'All ready',
  dateLabel = '',
  dark = true
} = {}) {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Rich Sunrise / Night Ember gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (dark) {
    bg.addColorStop(0, '#0f0e13');
    bg.addColorStop(0.55, '#19141d');
    bg.addColorStop(1, '#23130f');
  } else {
    bg.addColorStop(0, '#faf5ee');
    bg.addColorStop(0.6, '#fff8f0');
    bg.addColorStop(1, '#ffe9dc');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow orbs
  const glow1 = ctx.createRadialGradient(900, 180, 20, 900, 180, 420);
  glow1.addColorStop(0, 'rgba(255, 90, 31, 0.36)');
  glow1.addColorStop(1, 'rgba(255, 90, 31, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(180, 1140, 20, 180, 1140, 420);
  glow2.addColorStop(0, 'rgba(14, 159, 143, 0.28)');
  glow2.addColorStop(1, 'rgba(14, 159, 143, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  const ink = dark ? '#ffffff' : '#16151a';
  const muted = dark ? 'rgba(255,255,255,0.62)' : '#8a8578';
  const cardBg = dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.92)';
  const cardStroke = dark ? 'rgba(255,255,255,0.12)' : '#efe8dc';

  // Top brand pill
  drawRoundRect(ctx, 84, 86, 224, 58, 29);
  ctx.fillStyle = '#ff5a1f';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('TRIBE', 148, 125);

  // Small emblem dot
  ctx.beginPath();
  ctx.arc(118, 115, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd23f';
  ctx.fill();

  if (dateLabel) {
    ctx.fillStyle = muted;
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(dateLabel.toUpperCase(), width - 84, 124);
    ctx.textAlign = 'left';
  }

  // Athlete Hero Heading
  ctx.fillStyle = muted;
  ctx.font = '700 26px ui-monospace, monospace';
  ctx.fillText('PROGRESS REPORT', 84, 240);

  ctx.fillStyle = ink;
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(athleteName || 'Athlete').slice(0, 18), 84, 336);

  ctx.fillStyle = '#ff5a1f';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${streakDays}-day streak · Best ${bestStreak} days`, 84, 396);

  // 2x2 Stat Grid
  const tiles = [
    { label: 'THIS WEEK', val: weeklyVolumeText, accent: '#ff5a1f' },
    { label: 'WORKOUTS LOGGED', val: String(totalWorkouts), accent: '#0e9f8f' },
    { label: 'TOP BEST LIFT', val: topLiftText, accent: dark ? '#ffd23f' : '#d97706', small: true },
    { label: 'READY TODAY', val: readyMusclesText, accent: '#0e9f8f', small: true }
  ];

  const colW = 434;
  const rowH = 228;
  const gap = 44;
  const startY = 480;

  tiles.forEach((tile, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 84 + col * (colW + gap);
    const y = startY + row * (rowH + gap);

    drawRoundRect(ctx, x, y, colW, rowH, 38);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = cardStroke;
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.font = '700 21px ui-monospace, monospace';
    ctx.fillText(tile.label, x + 36, y + 66);

    ctx.fillStyle = tile.accent;
    ctx.font = tile.small
      ? '800 34px system-ui, -apple-system, sans-serif'
      : '900 58px system-ui, -apple-system, sans-serif';
    const textVal = String(tile.val || '--');
    ctx.fillText(textVal.slice(0, tile.small ? 22 : 13), x + 36, y + 148);
  });

  // Footer strip
  drawRoundRect(ctx, 84, 1060, width - 168, 160, 42);
  ctx.fillStyle = dark ? 'rgba(255, 90, 31, 0.14)' : 'rgba(255, 90, 31, 0.1)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 90, 31, 0.35)';
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('Consistency compounds every week.', 130, 1134);
  ctx.fillStyle = muted;
  ctx.font = '600 24px ui-monospace, monospace';
  ctx.fillText('tarang18.github.io/tribe', 130, 1180);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not generate share card image.'));
      },
      'image/png',
      0.95
    );
  });
}
