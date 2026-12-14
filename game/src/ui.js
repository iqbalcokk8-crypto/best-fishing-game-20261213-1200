// Interface that stays out of the water: a top bar for the day, a quest card,
// a bottom bar for spots and bait, and three overlays — shop, log book, help.
// Every clickable thing is returned as a button so main.js can route clicks.

import { BAITS, HELP_LINES, RARITY, SPECIES, SPOTS, VIEW, WEATHER } from './config.js';
import { clamp, easeBack } from './random.js';
import { drawFish, rr } from './render.js';
import { baitOf, bucketOf, bucketWorth, clockLabel, dayWorth, questLabel, rodOf, shopItems, speciesById, spotOf, timeOfDay } from './world.js';

const INK = '#f4ead8';
const DIM = '#cbbfa8';
const PANEL = 'rgba(24,28,38,0.88)';
const GOLD = '#ffd76a';
const GREEN = '#8ef0c8';

function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}

function text(ctx, str, x, y, size = 17, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function pill(ctx, x, y, label, value, color = INK) {
  ctx.font = '700 16px system-ui, sans-serif';
  const w = ctx.measureText(`${label} ${value}`).width + 30;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  rr(ctx, x, y, w, 34, 17); ctx.fill();
  text(ctx, label, x + 14, y + 23, 14, DIM);
  const lw = ctx.measureText(label).width;
  text(ctx, value, x + 20 + lw, y + 23, 17, color, 'left', 900);
  return w;
}

function button(ctx, buttons, id, x, y, w, h, label, { active = false, accent = false, size = 16 } = {}) {
  ctx.fillStyle = accent ? '#c98a2e' : active ? '#2e6b57' : 'rgba(255,255,255,0.12)';
  rr(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = active || accent ? GOLD : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = active || accent ? 2.4 : 1.4;
  rr(ctx, x, y, w, h, 11); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, size, accent ? '#fff6df' : INK, 'center', 900);
  buttons.push({ id, x, y, w, h });
}

function drawTopBar(ctx, s) {
  ctx.fillStyle = 'rgba(18,22,32,0.86)';
  ctx.fillRect(0, 0, VIEW.w, 56);
  text(ctx, 'LAST LIGHT LAGOON', 18, 36, 21, GOLD, 'left', 900);
  let x = 292;
  x += pill(ctx, x, 11, 'DAY', `${s.day} · ${clockLabel(s)} ${timeOfDay(s).name}`) + 10;
  x += pill(ctx, x, 11, 'SKY', WEATHER.find((w) => w.id === s.weather).name) + 10;
  x += pill(ctx, x, 11, 'COINS', `${s.coins}`, GOLD) + 10;
  x += pill(ctx, x, 11, 'BUCKET', `${s.bucket.length}/${bucketOf(s).cap} · ${bucketWorth(s)}c`) + 10;
  pill(ctx, x, 11, 'TODAY', `${s.today.length} fish · ${dayWorth(s)}c`, GREEN);
}

function drawQuests(ctx, s) {
  panel(ctx, 14, 66, 332, 118, 'rgba(24,28,38,0.72)');
  text(ctx, 'PIER BOARD — TODAY\'S QUESTS', 28, 90, 14, GOLD, 'left', 900);
  s.quests.forEach((q, i) => {
    const y = 114 + i * 24;
    const label = questLabel(q);
    text(ctx, q.done ? '✓' : '○', 28, y, 16, q.done ? GREEN : DIM, 'left', 900);
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillStyle = q.done ? GREEN : INK;
    ctx.textAlign = 'left';
    let shown = label;
    while (ctx.measureText(shown).width > 188 && shown.length > 8) shown = shown.slice(0, -2);
    if (shown !== label) shown = `${shown.trimEnd()}…`;
    ctx.fillText(shown, 50, y);
    text(ctx, `${Math.min(q.have, q.need)}/${q.need} · +${q.reward}c`, 332, y, 13.5, q.done ? GREEN : DIM, 'right', 800);
  });
}

function promptFor(s) {
  if (s.phase === 'idle') return `Aim with the mouse · HOLD SPACE to charge your cast at ${spotOf(s).name}`;
  if (s.phase === 'charging') return 'Release in the green tick for a PERFECT CAST!';
  if (s.phase === 'casting') return 'Away it goes…';
  if (s.phase === 'waiting') return 'Watch the bobber… tap SPACE the instant it plunges';
  if (s.phase === 'bite') return 'NOW! Tap SPACE to hook!';
  if (s.phase === 'fighting') {
    const mode = s.fight.mode;
    if (mode === 'telegraph') return 'It is about to SURGE — let go of SPACE!';
    if (mode === 'surge') return 'SURGE! Release — do not reel into it!';
    if (mode === 'dive') return 'It dives deep — reel gently, watch the red';
    if (mode === 'jump') return 'It jumps! REEL NOW, tension is free!';
    return 'HOLD SPACE to reel · keep tension in the green';
  }
  if (s.phase === 'landed') return 'Counted in the bucket · SPACE to cast again';
  return '';
}

function drawPower(ctx, s) {
  if (s.phase !== 'charging' && s.phase !== 'idle') return;
  const x = 430; const y = 606; const w = 420; const h = 22;
  panel(ctx, x - 14, y - 30, w + 28, 66, 'rgba(24,28,38,0.78)');
  text(ctx, 'CAST POWER', x, y - 9, 13, DIM, 'left', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5db7e8'); grad.addColorStop(0.6, '#8ef0c8'); grad.addColorStop(1, '#ffb35c');
  ctx.fillStyle = grad;
  if (s.power > 0.01) { rr(ctx, x, y, w * s.power, h, 9); ctx.fill(); }
  const sweet = clamp((s.aimX - 410) / (800 * rodOf(s).cast), 0, 1);
  ctx.fillStyle = GREEN;
  ctx.fillRect(x + w * sweet - 3, y - 5, 6, h + 10);
  text(ctx, 'ring', x + w * sweet, y + h + 17, 12, GREEN, 'center', 800);
}

function drawTension(ctx, s) {
  if (s.phase !== 'fighting' || !s.fight) return;
  const f = s.fight;
  const species = speciesById(f.fish.speciesId);
  const x = 380; const y = 596; const w = 520; const h = 26;
  panel(ctx, x - 16, y - 58, w + 32, 104, 'rgba(24,28,38,0.82)');
  text(ctx, `${species.name} · ${f.fish.kg.toFixed(1)} kg`, x, y - 32, 19, RARITY[species.rarity].color, 'left', 900);
  text(ctx, `${Math.round(f.dist)} m of line out`, x + w, y - 32, 16, DIM, 'right', 800);
  // fish stamina
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y - 24, w, 9, 5); ctx.fill();
  ctx.fillStyle = '#5db7e8';
  rr(ctx, x, y - 24, w * clamp(f.stamina / f.staminaMax, 0, 1), 9, 5); ctx.fill();
  // tension zones
  const zones = [[0, 0.13, '#5b7078'], [0.13, 0.22, '#e8c85a'], [0.22, 0.82, '#3fae72'], [0.82, 1, '#e84e3c']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * a, y, w * (b - a), h);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 8); ctx.stroke();
  const mx = x + w * (f.tension / 100);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, y - 7); ctx.lineTo(mx - 8, y - 18); ctx.lineTo(mx + 8, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2.4, y, 4.8, h);
  text(ctx, 'SLACK', x + 4, y + h + 17, 12, DIM, 'left', 900);
  text(ctx, 'TENSION — reel in the green', x + w / 2, y + h + 17, 13, INK, 'center', 900);
  text(ctx, 'SNAP!', x + w - 4, y + h + 17, 12, '#ff9d7a', 'right', 900);
  if (f.snapMeter > 0.05) {
    ctx.fillStyle = '#e84e3c';
    rr(ctx, x + w - 130, y - 50, 130 * clamp(f.snapMeter / 0.85, 0, 1), 8, 4); ctx.fill();
  }
  if (f.slackMeter > 0.4) {
    ctx.fillStyle = '#e8c85a';
    rr(ctx, x, y - 50, 130 * clamp(f.slackMeter / 2.8, 0, 1), 8, 4); ctx.fill();
  }
}

function drawBottomBar(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(18,22,32,0.92)';
  ctx.fillRect(0, VIEW.h - 58, VIEW.w, 58);
  let x = 14;
  SPOTS.forEach((spot, i) => {
    const locked = spot.lockedBy === 'lantern' && !s.lantern;
    button(ctx, buttons, `spot:${spot.id}`, x, VIEW.h - 48, 168, 38,
      `${i + 1} ${spot.name}${locked ? ' 🔒' : ''}`, { active: s.spotId === spot.id, size: 14.5 });
    x += 176;
  });
  const bait = baitOf(s);
  button(ctx, buttons, 'bait', x + 4, VIEW.h - 48, 196, 38,
    `Bait: ${bait.name.split(' ').slice(-1)[0]} x${s.baitStock[bait.id] || 0} (B)`, { size: 14.5 });
  x += 212;
  button(ctx, buttons, 'shop', x, VIEW.h - 48, 104, 38, 'Shop (S)', { accent: true, size: 15 });
  button(ctx, buttons, 'log', x + 112, VIEW.h - 48, 104, 38, 'Log (L)', { size: 15 });
  button(ctx, buttons, 'wait', x + 224, VIEW.h - 48, 104, 38, 'Wait (T)', { size: 15 });
}

function drawBanner(ctx, s) {
  if (s.phase !== 'landed' || !s.banner) return;
  const { caught, isNew, t, streak } = s.banner;
  const species = speciesById(caught.speciesId);
  const pop = easeBack(clamp(t / 0.32, 0, 1));
  const w = 470; const h = 196;
  const x = 640 - (w * pop) / 2; const y = 150;
  ctx.save();
  ctx.translate(640, y + h / 2); ctx.scale(pop, pop); ctx.translate(-640, -(y + h / 2));
  panel(ctx, 640 - w / 2, y, w, h, 'rgba(26,30,42,0.94)');
  text(ctx, isNew ? '★ NEW SPECIES! ★' : 'CAUGHT!', 640, y + 36, 17, isNew ? GOLD : GREEN, 'center', 900);
  drawFish(ctx, species, 640, y + 86, 190, 1, s.time * 1.4, 1);
  text(ctx, species.name, 640, y + 140, 30, RARITY[species.rarity].color, 'center', 900);
  text(ctx, `${RARITY[species.rarity].name} · ${caught.kg.toFixed(1)} kg · worth ${caught.price} coins`, 640, y + 166, 17, INK, 'center', 800);
  text(ctx, `Today: ${s.today.length} fish · ${dayWorth(s)}c${streak >= 3 ? ` · streak x${streak}` : ''}`, 640, y + 188, 15, DIM, 'center', 700);
  ctx.restore();
  void x;
}

function drawToast(ctx, s) {
  if (!s.toast) return;
  ctx.font = '800 19px system-ui, sans-serif';
  const w = ctx.measureText(s.toast.text).width + 44;
  const x = 640 - w / 2; const y = 548;
  ctx.globalAlpha = clamp(1.6 - s.toast.t / 2.2, 0, 1);
  panel(ctx, x, y, w, 42, 'rgba(24,28,38,0.9)');
  text(ctx, s.toast.text, 640, y + 28, 19, s.toast.color, 'center', 800);
  ctx.globalAlpha = 1;
}

function drawShop(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(10,14,22,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 70, 62, 1140, 596);
  text(ctx, 'THE PIER SHOP', 104, 108, 30, GOLD, 'left', 900);
  text(ctx, 'Gear changes the cast: farther, stronger, rarer.', 104, 134, 16, DIM);
  pill(ctx, 880, 82, 'COINS', `${s.coins}`, GOLD);
  button(ctx, buttons, 'close', 1122, 78, 56, 40, '✕', { size: 19 });
  const items = shopItems(s);
  items.forEach((item, i) => {
    const col = i % 3; const row = Math.floor(i / 3);
    const x = 100 + col * 372; const y = 152 + row * 76;
    const afford = s.coins >= item.price;
    ctx.fillStyle = item.owned ? 'rgba(62,140,100,0.28)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x, y, 356, 66, 12); ctx.fill();
    ctx.strokeStyle = item.owned ? 'rgba(142,240,200,0.6)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.6; rr(ctx, x, y, 356, 66, 12); ctx.stroke();
    text(ctx, item.name, x + 14, y + 24, 16.5, INK, 'left', 900);
    text(ctx, item.note, x + 14, y + 45, 13, DIM, 'left', 600);
    text(ctx, item.tag, x + 14, y + 61, 12, '#9fc6d8', 'left', 700);
    if (item.owned) text(ctx, 'OWNED', x + 342, y + 28, 14, GREEN, 'right', 900);
    else {
      button(ctx, buttons, `buy:${item.kind}:${item.idx}`, x + 262, y + 12, 82, 42, `${item.price}c`,
        { accent: afford, size: 16 });
    }
  });
  const sellY = 152 + 5 * 76 + 6;
  text(ctx, `Bucket: ${s.bucket.length} fish`, 104, sellY + 30, 18, INK, 'left', 800);
  button(ctx, buttons, 'sell', 330, sellY, 340, 46,
    s.bucket.length ? `SELL BUCKET · +${bucketWorth(s)} coins` : 'BUCKET EMPTY',
    { accent: s.bucket.length > 0, size: 17 });
  text(ctx, `Today so far: ${s.today.length} fish worth ${dayWorth(s)}c · all-time earned ${s.totalEarned}c`, 104, sellY + 74, 15, DIM);
}

function drawLog(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(10,14,22,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 60, 54, 1160, 612);
  const found = Object.keys(s.collection).length;
  text(ctx, 'LOG BOOK', 96, 100, 30, GOLD, 'left', 900);
  text(ctx, `${found} of ${SPECIES.length} species found · ${s.totalCaught} fish landed all-time`, 96, 126, 16, DIM);
  button(ctx, buttons, 'close', 1132, 72, 56, 40, '✕', { size: 19 });
  SPECIES.forEach((species, i) => {
    const col = i % 4; const row = Math.floor(i / 4);
    const x = 92 + col * 196; const y = 142 + row * 112;
    const entry = s.collection[species.id];
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    rr(ctx, x, y, 184, 100, 12); ctx.fill();
    ctx.strokeStyle = entry ? RARITY[species.rarity].color : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = entry && species.rarity >= 3 ? 2.6 : 1.4;
    rr(ctx, x, y, 184, 100, 12); ctx.stroke();
    if (entry) {
      drawFish(ctx, species, x + 92, y + 36, species.shape === 'ray' ? 84 : 104, 1, s.time + i, 1);
      text(ctx, species.name, x + 92, y + 74, 14.5, RARITY[species.rarity].color, 'center', 900);
      text(ctx, `x${entry.count} · best ${entry.bestKg.toFixed(1)} kg`, x + 92, y + 92, 12.5, DIM, 'center', 700);
    } else {
      drawFish(ctx, species, x + 92, y + 36, species.shape === 'ray' ? 84 : 104, 1, s.time + i, 0.16);
      text(ctx, '???', x + 92, y + 74, 15, DIM, 'center', 900);
      text(ctx, `${RARITY[species.rarity].name} · ${species.spots.map((id) => SPOTS.find((sp) => sp.id === id).name.split(' ')[1] || id).join('/')}`, x + 92, y + 92, 11.5, DIM, 'center', 600);
    }
  });
  const sideX = 92 + 4 * 196 + 18;
  text(ctx, `TODAY — DAY ${s.day}`, sideX, 160, 17, GOLD, 'left', 900);
  if (s.today.length === 0) text(ctx, 'Nothing yet. The water is waiting.', sideX, 190, 14.5, DIM);
  s.today.slice(-11).forEach((caught, i) => {
    const species = speciesById(caught.speciesId);
    const y = 190 + i * 30;
    drawFish(ctx, species, sideX + 30, y - 6, 52, 1, s.time + i * 2, 1);
    text(ctx, species.name, sideX + 66, y, 14.5, RARITY[species.rarity].color, 'left', 800);
    text(ctx, `${caught.kg.toFixed(1)}kg · ${caught.price}c`, sideX + 252, y, 14, INK, 'right', 800);
  });
  const footY = 142 + 4 * 112 + 16;
  text(ctx, `Day worth: ${dayWorth(s)}c · bucket unsold: ${bucketWorth(s)}c · coins: ${s.coins}`, 96, footY, 17, GREEN, 'left', 900);
}

function drawHelp(ctx, buttons) {
  ctx.fillStyle = 'rgba(10,14,22,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 150, 680, 420);
  text(ctx, 'HOW TO FISH THE LAGOON', 640, 206, 27, GOLD, 'center', 900);
  HELP_LINES.forEach((line, i) => {
    ctx.font = '600 16.5px system-ui, sans-serif';
    ctx.fillStyle = INK; ctx.textAlign = 'left';
    const words = line.split(' ');
    let row = ''; let y = 252 + i * 52;
    for (const word of words) {
      if (ctx.measureText(`${row} ${word}`).width > 590) { ctx.fillText(row, 348, y); y += 24; row = word; }
      else row = row ? `${row} ${word}` : word;
    }
    ctx.fillText(row, 348, y);
  });
  button(ctx, buttons, 'close', 560, 502, 160, 44, 'Back (H)', { accent: true, size: 16 });
}

function drawTitle(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(12,16,28,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'LAST LIGHT LAGOON', 640, 196, 74, GOLD, 'center', 900);
  text(ctx, 'Read the water. Land the legend.', 640, 240, 27, INK, 'center', 700);
  text(ctx, '16 species · 4 spots · dawn to night · quests, a shop and a log book', 640, 282, 19, DIM, 'center', 700);
  panel(ctx, 340, 316, 600, 150, 'rgba(24,28,38,0.85)');
  const lines = [
    'Aim the ring, hold SPACE, release to cast.',
    'Tap SPACE the instant the bobber plunges.',
    'Reel in the green — release when it surges.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 362 + i * 36, 20, INK, 'center', 700));
  button(ctx, buttons, 'start', 500, 500, 280, 58, 'START FISHING', { accent: true, size: 21 });
  text(ctx, 'Keyboard + mouse · S shop · L log · T wait an hour · M mute', 640, 596, 15, DIM, 'center', 600);
  void s;
}

function drawSummary(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(10,14,22,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 390, 140, 500, 440);
  const sum = s.summary;
  text(ctx, `DAY ${sum.day} — THE LIGHT GOES`, 640, 202, 29, GOLD, 'center', 900);
  if (sum.best) {
    drawFish(ctx, speciesById(sum.best.speciesId), 640, 272, 210, 1, s.time * 1.3, 1);
    text(ctx, `Best of the day: ${speciesById(sum.best.speciesId).name}`, 640, 336, 20, INK, 'center', 900);
    text(ctx, `${sum.best.kg.toFixed(1)} kg · ${sum.best.price} coins`, 640, 362, 16, DIM, 'center', 700);
  } else {
    text(ctx, 'An empty bucket, but the lagoon keeps its secrets.', 640, 290, 18, DIM, 'center', 700);
  }
  text(ctx, `${sum.caught} fish landed · worth ${sum.worth}c`, 640, 410, 21, GREEN, 'center', 900);
  text(ctx, `${sum.questsDone} of 3 quests done · coins ${s.coins}`, 640, 442, 17, INK, 'center', 700);
  button(ctx, buttons, 'nextday', 490, 478, 300, 54, `SLEEP → DAY ${sum.day + 1}`, { accent: true, size: 19 });
}

export function drawUi(ctx, s) {
  const buttons = [];
  drawTopBar(ctx, s);
  if (s.phase !== 'title') drawQuests(ctx, s);
  drawPower(ctx, s);
  drawTension(ctx, s);
  drawBanner(ctx, s);
  const prompt = promptFor(s);
  if (prompt && !s.overlay && s.phase !== 'title' && s.phase !== 'summary') {
    ctx.font = '800 19px system-ui, sans-serif';
    const w = ctx.measureText(prompt).width + 40;
    const promptY = s.phase === 'fighting' ? 486 : VIEW.h - 104;
    panel(ctx, 640 - w / 2, promptY, w, 38, 'rgba(24,28,38,0.78)');
    text(ctx, prompt, 640, promptY + 25, 19, INK, 'center', 800);
  }
  drawToast(ctx, s);
  drawBottomBar(ctx, s, buttons);
  if (s.overlay === 'shop') drawShop(ctx, s, buttons);
  else if (s.overlay === 'log') drawLog(ctx, s, buttons);
  else if (s.overlay === 'help') drawHelp(ctx, buttons);
  if (s.phase === 'title') drawTitle(ctx, s, buttons);
  if (s.phase === 'summary' && s.summary) drawSummary(ctx, s, buttons);
  void BAITS;
  return buttons;
}
