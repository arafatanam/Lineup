// Draws the shareable barber card as a 1080x1350 PNG (Instagram portrait size).
const C = { bg: '#0e0e0e', ink: '#ede8df', muted: '#8f897f', red: '#ff4632', line: '#2a2826' };

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load the preview image.'));
    img.src = src;
  });
}

function drawCover(ctx, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderBarberCard({ beforeUrl, afterUrl, cut, color, analysis }) {
  await Promise.all([
    document.fonts.load('80px Anton'),
    document.fonts.load('500 28px Archivo'),
    document.fonts.load('22px "JetBrains Mono"'),
  ]).catch(() => {});

  const [before, after] = await Promise.all([loadImage(beforeUrl), loadImage(afterUrl)]);
  const W = 1080;
  const H = 1350;
  const pad = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = C.ink;
  ctx.font = '56px Anton';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LINEUP', pad, 104);
  ctx.fillStyle = C.red;
  ctx.font = '22px "JetBrains Mono"';
  ctx.textAlign = 'right';
  ctx.fillText('BARBER CARD', W - pad, 100);
  ctx.textAlign = 'left';
  ctx.fillRect(pad, 128, W - pad * 2, 4);

  // Photos: big after, small before
  const top = 164;
  drawCover(ctx, after, pad, top, 600, 600);
  drawCover(ctx, before, 688, top, 328, 300);
  ctx.font = '20px "JetBrains Mono"';
  ctx.fillStyle = C.bg;
  ctx.fillRect(pad, top, 112, 36);
  ctx.fillRect(688, top, 120, 36);
  ctx.fillStyle = C.red;
  ctx.fillText('AFTER', pad + 14, top + 25);
  ctx.fillStyle = C.ink;
  ctx.fillText('BEFORE', 688 + 14, top + 25);

  // Face notes beside the photos
  let y = top + 352;
  ctx.fillStyle = C.muted;
  ctx.font = '20px "JetBrains Mono"';
  ctx.fillText('FACE SHAPE', 688, y);
  ctx.fillStyle = C.ink;
  ctx.font = '40px Anton';
  ctx.fillText((analysis?.faceShape || 'oval').toUpperCase(), 688, y + 48);
  y += 104;
  ctx.fillStyle = C.muted;
  ctx.font = '20px "JetBrains Mono"';
  ctx.fillText('TEXTURE', 688, y);
  ctx.fillStyle = C.ink;
  ctx.font = '40px Anton';
  ctx.fillText((analysis?.hairTexture || 'straight').toUpperCase(), 688, y + 48);
  y += 104;
  ctx.fillStyle = C.muted;
  ctx.font = '20px "JetBrains Mono"';
  ctx.fillText('COLOR', 688, y);
  ctx.fillStyle = C.ink;
  ctx.font = '500 26px Archivo';
  wrap(ctx, color.name, 328).slice(0, 2).forEach((l, i) => ctx.fillText(l, 688, y + 40 + i * 32));

  // Cut name
  y = top + 600 + 104;
  ctx.fillStyle = C.ink;
  ctx.font = '80px Anton';
  ctx.fillText(cut.name.toUpperCase(), pad, y);

  // Spec rows
  y += 40;
  const rows = [
    ['SIDES', cut.spec.sides],
    ['TOP', cut.spec.top],
    ['BACK', cut.spec.back],
    ['FINISH', cut.spec.finish],
  ];
  for (const [label, value] of rows) {
    ctx.fillStyle = C.line;
    ctx.fillRect(pad, y, W - pad * 2, 2);
    ctx.fillStyle = C.red;
    ctx.font = '20px "JetBrains Mono"';
    ctx.fillText(label, pad, y + 40);
    ctx.fillStyle = C.ink;
    ctx.font = '500 26px Archivo';
    ctx.fillText(wrap(ctx, value, W - pad * 2 - 180)[0], pad + 180, y + 40);
    y += 60;
  }

  // Ask-for strip
  y += 12;
  ctx.fillStyle = C.red;
  ctx.fillRect(pad, y, W - pad * 2, 96);
  ctx.fillStyle = C.bg;
  ctx.font = '20px "JetBrains Mono"';
  ctx.fillText('ASK FOR', pad + 24, y + 34);
  ctx.font = '600 26px Archivo';
  wrap(ctx, cut.ask, W - pad * 2 - 48).slice(0, 1).forEach((l) => ctx.fillText(l, pad + 24, y + 72));

  ctx.fillStyle = C.muted;
  ctx.font = '18px "JetBrains Mono"';
  ctx.fillText('AI preview. Real results depend on your hair and your barber.', pad, H - 40);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
