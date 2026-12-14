// Painting the lagoon: sky and water that follow the clock, a pier with a
// lantern string, reeds or kelp per spot, an angler whose rod bends with the
// fight, and sixteen fish drawn from their own colours and shapes.

import { RARITY, SPECIES, VIEW } from './config.js';
import { clamp, lerp } from './random.js';
import { speciesById, timeOfDay } from './world.js';

const SKY_KEYS = [
  { h: 6, top: '#7fb2d9', mid: '#f7c98b', bot: '#ffe3b3', water: '#3e7d96', deep: '#1d4e63', hill: '#5d7f8c', sun: '#ffd9a0' },
  { h: 10, top: '#4aa3df', mid: '#8fd0f2', bot: '#dff4fb', water: '#2e8fb5', deep: '#17617f', hill: '#4e7d6b', sun: '#fff3c4' },
  { h: 16, top: '#5d8fd0', mid: '#f2b880', bot: '#ffd9a3', water: '#35718e', deep: '#1a4763', hill: '#546e7a', sun: '#ffcf8a' },
  { h: 18.6, top: '#3d3a6e', mid: '#c65d7b', bot: '#ff9e64', water: '#2c4a72', deep: '#152c4a', hill: '#33395e', sun: '#ff8c5a' },
  { h: 20.5, top: '#141a38', mid: '#26315e', bot: '#3d4470', water: '#1b3350', deep: '#0b1c30', hill: '#1c2440', sun: '#e8ecf7' },
  { h: 22, top: '#10142e', mid: '#1f2850', bot: '#333d66', water: '#172c46', deep: '#091728', hill: '#18203a', sun: '#e8ecf7' },
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

export function palette(clock) {
  let a = SKY_KEYS[0]; let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (clock >= SKY_KEYS[i].h && clock <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = clamp((clock - a.h) / Math.max(0.01, b.h - a.h), 0, 1);
  const out = {};
  for (const key of ['top', 'mid', 'bot', 'water', 'deep', 'hill', 'sun']) out[key] = mixHex(a[key], b[key], t);
  return out;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rr };

export function drawFish(ctx, species, x, y, len, flip = 1, t = 0, alpha = 1) {
  const [body, fin, belly] = species.colors;
  const wig = Math.sin(t * 7 + x * 0.02) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(wig * 0.5);
  ctx.globalAlpha = alpha;
  const h = len * (species.shape === 'round' ? 0.52 : species.shape === 'ray' ? 0.3 : 0.36);
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tailWag = Math.sin(t * 9 + x * 0.03) * len * 0.07;
  if (species.shape === 'eel') {
    ctx.strokeStyle = body; ctx.lineWidth = len * 0.16; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -len / 2 + (i / 10) * len;
      const py = Math.sin(t * 6 + i * 0.9) * len * 0.09 * (1 - i / 14);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (species.shape === 'ray') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.55, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 1.5 - Math.sin(t * 4) * 6, len * 0.42, -h * 0.3);
    ctx.quadraticCurveTo(len * 0.55, 0, len * 0.42, h * 0.3);
    ctx.quadraticCurveTo(-len * 0.1, h * 1.5 + Math.sin(t * 4) * 6, -len * 0.55, 0);
    ctx.fill();
    ctx.strokeStyle = fin; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-len * 0.5, 0); ctx.quadraticCurveTo(-len * 0.85, tailWag, -len * 1.05, tailWag * 1.6); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-len * 0.38, 0);
    ctx.lineTo(-len * 0.62, -h * 0.62 + tailWag);
    ctx.lineTo(-len * 0.55, 0);
    ctx.lineTo(-len * 0.62, h * 0.62 + tailWag);
    ctx.closePath(); ctx.fill();
    // body
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.4);
    ctx.quadraticCurveTo(len * 0.52, -h * 0.12, len * 0.52, 0);
    ctx.quadraticCurveTo(len * 0.52, h * 0.12, len * 0.3, h * 0.4);
    ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.42, 0);
    ctx.fill();
    // dorsal fin
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.8, len * 0.24, -h * 0.4);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.3, -len * 0.18, -h * 0.42);
    ctx.fill();
    // side fin
    ctx.globalAlpha = alpha * 0.85;
    ctx.beginPath();
    ctx.ellipse(len * 0.08, h * 0.16, len * 0.14, h * 0.2, 0.7 + wig, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    if (species.shape === 'bill') {
      ctx.strokeStyle = fin; ctx.lineWidth = Math.max(2.5, len * 0.035); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(len * 0.48, -h * 0.05); ctx.lineTo(len * 0.92, -h * 0.16); ctx.stroke();
    }
    // markings
    ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.16 + i * len * 0.17, 0, len * 0.035, h * 0.34, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  }
  // eye
  const eyeX = species.shape === 'eel' ? len * 0.4 : len * 0.36;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX, -h * 0.14, Math.max(2.4, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17222b';
  ctx.beginPath(); ctx.arc(eyeX + len * 0.012, -h * 0.14, Math.max(1.4, len * 0.026), 0, Math.PI * 2); ctx.fill();
  if (species.id === 'lantern') {
    const glow = ctx.createRadialGradient(len * 0.52, h * 0.3, 1, len * 0.52, h * 0.3, len * 0.34);
    glow.addColorStop(0, 'rgba(255,224,138,0.95)'); glow.addColorStop(1, 'rgba(255,224,138,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(len * 0.52, h * 0.3, len * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, s, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, pal.top); grad.addColorStop(0.62, pal.mid); grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);
  const tod = timeOfDay(s).id;
  if (tod === 'night' || s.clock > 19) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % VIEW.w; const y = (i * 97) % 300;
      ctx.globalAlpha = 0.35 + ((i * 37) % 10) / 16;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon travels the arc
  const dayT = clamp((s.clock - 6) / 13.5, 0, 1);
  const sunX = 180 + dayT * 920;
  const sunY = VIEW.waterY - 60 - Math.sin(dayT * Math.PI) * 250;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.25, pal.sun + ''); glow.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.globalAlpha = tod === 'night' ? 0.35 : 0.55;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, tod === 'night' ? 26 : 38, 0, Math.PI * 2); ctx.fill();
  if (tod === 'night') {
    ctx.fillStyle = pal.top;
    ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 22, 0, Math.PI * 2); ctx.fill();
  }
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + s.time * (4 + i)) % (VIEW.w + 260)) - 130;
    const cy = 56 + (i % 3) * 52;
    const scale = 0.7 + (i % 4) * 0.22;
    ctx.globalAlpha = tod === 'night' ? 0.16 : 0.5;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.arc(cx + ox * scale, cy + oy * scale, r * scale, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // hills + lighthouse silhouette
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.quadraticCurveTo(240, VIEW.waterY - 118, 520, VIEW.waterY - 54);
  ctx.quadraticCurveTo(820, VIEW.waterY - 132, 1080, VIEW.waterY - 62);
  ctx.quadraticCurveTo(1200, VIEW.waterY - 92, VIEW.w, VIEW.waterY - 40);
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.translate(1136, VIEW.waterY - 86);
  ctx.fillStyle = tod === 'night' || tod === 'dusk' ? '#2a3352' : '#e8e2d4';
  ctx.beginPath(); ctx.moveTo(-13, 86); ctx.lineTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(13, 86); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c65d4e';
  ctx.fillRect(-10, 26, 20, 13); ctx.fillRect(-12, 58, 24, 13);
  ctx.fillStyle = '#333c55'; ctx.fillRect(-11, -14, 22, 14);
  if (tod === 'dusk' || tod === 'night') {
    const beam = ctx.createLinearGradient(0, -7, -260, 26);
    beam.addColorStop(0, 'rgba(255,232,160,0.5)'); beam.addColorStop(1, 'rgba(255,232,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(-270, 6 + Math.sin(s.time * 0.4) * 16); ctx.lineTo(-270, 44 + Math.sin(s.time * 0.4) * 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe89a';
    ctx.beginPath(); ctx.arc(0, -7, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWater(ctx, s, pal) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  grad.addColorStop(0, pal.water); grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);
  // sun path sparkles
  const dayT = clamp((s.clock - 6) / 13.5, 0, 1);
  const sunX = 180 + dayT * 920;
  ctx.strokeStyle = 'rgba(255,240,200,0.5)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = VIEW.waterY + 12 + i * 7.6;
    const spread = 26 + i * 5.2;
    const wob = Math.sin(s.time * 1.7 + i * 1.93) * spread * 0.4;
    ctx.globalAlpha = 0.34 - i * 0.007;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sunX + wob - spread * 0.32, y);
    ctx.lineTo(sunX + wob + spread * 0.32, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // gentle wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 330; x <= VIEW.w; x += 26) {
      const y = VIEW.waterY + 26 + row * 48 + Math.sin(x * 0.02 + s.time * 1.3 + row * 2) * 3;
      if (x === 330) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // ambient fish silhouettes under the surface
  for (const a of s.ambient) {
    drawFish(ctx, SPECIES[a.species], a.x, a.y + Math.sin(a.phase) * 5, 74 * a.scale, a.vx > 0 ? 1 : -1, s.time + a.phase, 0.34);
  }
  // spot dressing
  if (s.spotId === 'shallows') {
    ctx.strokeStyle = '#3f7d4e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 380 + i * 36 + ((i * 53) % 17);
      const sway = Math.sin(s.time * 1.4 + i) * 7;
      ctx.beginPath(); ctx.moveTo(x, VIEW.h - 6);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.waterY + 90, x + sway, VIEW.waterY + 6 + (i % 4) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#4e9a5f';
    for (let i = 0; i < 9; i++) {
      const x = 470 + i * 92; const y = VIEW.waterY + 40 + (i % 3) * 34;
      ctx.beginPath(); ctx.ellipse(x, y, 26, 8, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
    }
  } else if (s.spotId === 'kelp' || s.spotId === 'deep') {
    ctx.strokeStyle = s.spotId === 'deep' ? 'rgba(90,200,180,0.4)' : 'rgba(46,125,90,0.75)';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const x = 430 + i * 58 + ((i * 41) % 23);
      const sway = Math.sin(s.time * 0.9 + i * 1.7) * 20;
      ctx.beginPath(); ctx.moveTo(x, VIEW.h);
      ctx.bezierCurveTo(x - sway, VIEW.h - 90, x + sway, VIEW.waterY + 130, x + sway * 0.6, VIEW.waterY + 52 + (i % 3) * 26);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(30,44,58,0.55)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(520 + i * 140, VIEW.h - 12, 74, 30, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }
  if (s.spotId === 'deep') {
    const glow = ctx.createRadialGradient(430, VIEW.waterY + 60, 10, 430, VIEW.waterY + 60, 420);
    glow.addColorStop(0, 'rgba(255,214,130,0.34)'); glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);
  }
}

function drawPierAndAngler(ctx, s) {
  const deckY = VIEW.waterY + 14;
  // posts
  ctx.fillStyle = '#5a4230';
  for (const x of [36, 150, 262, 348]) ctx.fillRect(x, deckY, 17, 150);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const x of [36, 150, 262, 348]) ctx.fillRect(x, VIEW.waterY + 66, 17, 98);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6547' : '#966f4f';
    ctx.fillRect(i * 44 - 6, deckY - 12, 42, 15);
  }
  ctx.fillStyle = '#6e4f36';
  ctx.fillRect(0, deckY + 2, 392, 7);
  // crates + bucket with today's fish peeking out
  ctx.fillStyle = '#a97c50'; ctx.fillRect(52, deckY - 52, 54, 40);
  ctx.strokeStyle = '#7d5a38'; ctx.lineWidth = 3; ctx.strokeRect(52, deckY - 52, 54, 40);
  ctx.beginPath(); ctx.moveTo(52, deckY - 52); ctx.lineTo(106, deckY - 12); ctx.moveTo(106, deckY - 52); ctx.lineTo(52, deckY - 12); ctx.stroke();
  const bucketX = 196; const bucketY = deckY - 12;
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath(); ctx.moveTo(bucketX - 24, bucketY - 34); ctx.lineTo(bucketX + 24, bucketY - 34); ctx.lineTo(bucketX + 18, bucketY); ctx.lineTo(bucketX - 18, bucketY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fb2bd'; ctx.fillRect(bucketX - 26, bucketY - 40, 52, 8);
  s.bucket.slice(-3).forEach((caught, i) => {
    drawFish(ctx, speciesById(caught.speciesId), bucketX - 12 + i * 13, bucketY - 42, 34, i % 2 ? -1 : 1, s.time + i, 1);
  });
  // lantern string
  const tod = timeOfDay(s).id;
  const lit = tod === 'dusk' || tod === 'night' || s.lantern;
  ctx.strokeStyle = 'rgba(40,30,24,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(14, deckY - 168);
  ctx.quadraticCurveTo(190, deckY - 118, 372, deckY - 160); ctx.stroke();
  ctx.fillStyle = '#5a4230'; ctx.fillRect(10, deckY - 172, 8, 160); ctx.fillRect(366, deckY - 164, 8, 152);
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const x = lerp(14, 372, t);
    const y = deckY - 168 + Math.sin(t * Math.PI) * 34 + t * 8;
    if (lit) {
      const glow = ctx.createRadialGradient(x, y + 12, 2, x, y + 12, 44);
      glow.addColorStop(0, 'rgba(255,205,110,0.75)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y + 12, 44, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffd98a' : '#c9b8a3';
    rr(ctx, x - 8, y, 16, 22, 6); ctx.fill();
    ctx.fillStyle = '#8a4b3a'; ctx.fillRect(x - 9, y - 4, 18, 5);
  }

  // angler
  const ax = 302; const feetY = deckY - 12;
  const lean = s.phase === 'fighting' ? -0.14 - s.fight.tension / 900 : s.phase === 'charging' ? -0.1 - s.power * 0.12 : 0.03;
  ctx.save();
  ctx.translate(ax, feetY);
  ctx.rotate(lean);
  // legs + boots
  ctx.strokeStyle = '#3d4a63'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.moveTo(2, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = '#5a3d2a';
  ctx.fillRect(-24, -8, 22, 8); ctx.fillRect(8, -8, 24, 8);
  // coat
  ctx.fillStyle = '#d96f4e';
  rr(ctx, -19, -112, 40, 66, 14); ctx.fill();
  ctx.fillStyle = '#c25a3c'; ctx.fillRect(-19, -62, 40, 9);
  // head + hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(3, -128, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2e28';
  ctx.beginPath(); ctx.arc(9, -130, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(8, -121, 6, 0.25, 1.5); ctx.stroke();
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath(); ctx.ellipse(2, -142, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  rr(ctx, -15, -162, 34, 22, 8); ctx.fill();
  ctx.fillStyle = '#c65d4e'; ctx.fillRect(-15, -146, 34, 6);
  // arms to the rod grip
  ctx.strokeStyle = '#d96f4e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(10, -100); ctx.lineTo(38, -76); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -92); ctx.lineTo(30, -64); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(39, -75, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // rod: grip at the hands, tip bends toward the fish under tension
  const grip = { x: ax + 40, y: feetY - 76 };
  const bend = s.phase === 'fighting' ? s.fight.tension / 100 : s.phase === 'charging' ? -s.power * 0.7 : 0.12;
  const tipAngle = -0.72 + bend * 0.55;
  const rodLen = 218;
  const tip = { x: grip.x + Math.cos(tipAngle) * rodLen, y: grip.y + Math.sin(tipAngle) * rodLen };
  const mid = { x: grip.x + Math.cos(tipAngle - bend * 0.34) * rodLen * 0.55, y: grip.y + Math.sin(tipAngle - bend * 0.34) * rodLen * 0.55 };
  ctx.strokeStyle = '#6e4f36'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 13); ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6547'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y); ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#c9a24e';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d5a1f';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 3.6, 0, Math.PI * 2); ctx.fill();
  return { grip, tip };
}

function drawLineAndBobber(ctx, s, tip) {
  const inWater = ['waiting', 'bite'].includes(s.phase);
  const target = s.phase === 'fighting'
    ? { x: s.fight.x + 26, y: fightFishY(s) }
    : { x: s.bobber.x, y: s.bobber.y };
  if (['casting', 'waiting', 'bite', 'fighting'].includes(s.phase)) {
    const tension = s.phase === 'fighting' ? s.fight.tension / 100 : 0.15;
    const sag = (1 - tension) * 90;
    ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.9)';
    ctx.lineWidth = tension > 0.82 ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
    ctx.stroke();
  }
  if (s.phase === 'casting' || inWater) {
    const dip = s.phase === 'bite' ? 9 : s.phase === 'waiting' ? Math.sin(s.time * 3.2) * 2.4 : 0;
    const bx = s.bobber.x; const by = s.bobber.y + dip;
    ctx.fillStyle = '#e84e3c';
    ctx.beginPath(); ctx.arc(bx, by, 10, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(bx - 1.6, by - 19, 3.2, 10);
    if (s.phase === 'bite') {
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(90,30,10,0.85)';
      const pop = 1 + Math.sin(s.time * 18) * 0.08;
      ctx.save(); ctx.translate(bx, by - 52); ctx.scale(pop, pop);
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = '#ffd76a'; ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }
  // aim ring
  if (s.phase === 'idle' || s.phase === 'charging') {
    const ay = VIEW.waterY + 34 + (s.aimX - 410) / 820 * 128;
    const pulse = 1 + Math.sin(s.time * 4) * 0.07;
    ctx.strokeStyle = 'rgba(142,240,200,0.95)'; ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.ellipse(s.aimX, ay, 48 * pulse, 15 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(142,240,200,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(s.aimX, ay, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function fightFishY(s) {
  if (!s.fight) return VIEW.waterY + 60;
  if (s.fight.mode === 'jump') return s.fight.y - Math.sin(s.fight.jumpT * Math.PI) * 98;
  if (s.fight.mode === 'dive') return s.fight.y + 44;
  return s.fight.y + Math.sin(s.time * 5) * 5;
}

function drawFightFish(ctx, s) {
  if (s.phase !== 'fighting' || !s.fight) return;
  const f = s.fight;
  const species = speciesById(f.fish.speciesId);
  const len = clamp(72 + f.fish.kg * 8, 78, 168);
  const y = fightFishY(s);
  ctx.save();
  if (f.mode === 'jump') {
    ctx.translate(f.x, y);
    ctx.rotate(-0.7 + f.jumpT * 1.5);
    ctx.translate(-f.x, -y);
  }
  drawFish(ctx, species, f.x, y, len, -1, s.time * 1.6, 1);
  ctx.restore();
  if (f.mode === 'telegraph') {
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(90,20,10,0.85)';
    ctx.strokeText('SURGE!', f.x, y - len * 0.55 - 18);
    ctx.fillStyle = '#ff9d7a';
    ctx.fillText('SURGE!', f.x, y - len * 0.55 - 18);
  }
  if (f.mode === 'jump') {
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,60,40,0.85)';
    ctx.strokeText('REEL NOW!', f.x, y - len * 0.55 - 14);
    ctx.fillStyle = '#8ef0c8';
    ctx.fillText('REEL NOW!', f.x, y - len * 0.55 - 14);
  }
}

function drawWeather(ctx, s) {
  if (s.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,225,245,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 97 + s.time * 260) % (VIEW.w + 80) - 40;
      const y = (i * 61 + s.time * 640) % VIEW.h;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,60,80,0.16)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  } else if (s.weather === 'fog') {
    for (let i = 0; i < 5; i++) {
      const y = 250 + i * 62;
      const x = Math.sin(s.time * 0.14 + i * 1.8) * 90;
      const grad = ctx.createLinearGradient(0, y - 34, 0, y + 34);
      grad.addColorStop(0, 'rgba(235,242,245,0)');
      grad.addColorStop(0.5, 'rgba(235,242,245,0.34)');
      grad.addColorStop(1, 'rgba(235,242,245,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 120, y - 34, VIEW.w + 240, 68);
    }
  } else if (s.weather === 'breeze') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const x = ((i * 211 + s.time * 150) % (VIEW.w + 200)) - 100;
      const y = 130 + i * 44;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 42, y - 9, x + 88, y);
      ctx.stroke();
    }
  }
}

export function drawScene(ctx, s) {
  const pal = palette(s.clock);
  drawSky(ctx, s, pal);
  drawWater(ctx, s, pal);
  // ripples under everything on the surface
  for (const r of s.ripples) {
    if (r.t < 0) continue;
    ctx.strokeStyle = `rgba(230,248,255,${0.55 * (1 - r.t / r.life)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const { tip } = drawPierAndAngler(ctx, s);
  drawFightFish(ctx, s);
  drawLineAndBobber(ctx, s, tip);
  // particles + floaters
  for (const p of s.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of s.floaters) {
    ctx.globalAlpha = clamp(1.4 - f.t / f.life, 0, 1);
    ctx.font = `900 ${f.size}px system-ui, sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,24,16,0.75)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawWeather(ctx, s);
  void RARITY;
}
