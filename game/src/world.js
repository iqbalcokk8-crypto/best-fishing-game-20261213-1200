// The lagoon's rules: clock, weather, what swims where, the cast, the bite,
// and a fight you read instead of mash. Rendering reads this state; it never
// writes it. Sounds leave through `emit` so the world stays testable in Node.

import { BAITS, BUCKETS, LANTERN, LINES, RARITY, REGULARS, RODS, SPECIES, SPOTS, TIMES, VIEW, WEATHER } from './config.js';
import { clamp, makeRng, weightedPick } from './random.js';

export const rodOf = (s) => RODS[s.rodIdx];
export const lineOf = (s) => LINES[s.lineIdx];
export const bucketOf = (s) => BUCKETS[s.bucketIdx];
export const baitOf = (s) => BAITS.find((b) => b.id === s.baitId);
export const spotOf = (s) => SPOTS.find((sp) => sp.id === s.spotId);
export const speciesById = (id) => SPECIES.find((sp) => sp.id === id);

export function timeOfDay(s) {
  return TIMES.find((t) => s.clock >= t.from && s.clock < t.to) || TIMES[TIMES.length - 1];
}

export function clockLabel(s) {
  const h = Math.floor(s.clock);
  const m = Math.floor((s.clock - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function newGame(seed = 7) {
  const s = {
    rng: makeRng(seed), seed, time: 0,
    day: 1, clock: 6.2, weather: 'clear', spotId: 'pier',
    coins: 140, rodIdx: 0, lineIdx: 0, bucketIdx: 0, lantern: false,
    baitId: 'worm', baitStock: { worm: 24, grub: 3, roe: 0, paste: 0 },
    bucket: [], today: [], collection: {}, totalCaught: 0, totalEarned: 0,
    quests: [], phase: 'title', overlay: null,
    aimX: 900, power: 0, powerDir: 1, perfectCast: false,
    bobber: { x: 380, y: VIEW.waterY + 40, t: 0, fromX: 380, fromY: 300, toX: 900, toY: 500 },
    biteTimer: 0, nibbleTimer: 0, biteElapsed: 0, biteWindow: 0.95, pending: null,
    fight: null, banner: null, toast: null, summary: null,
    particles: [], ripples: [], floaters: [], ambient: [],
    trauma: 0, streak: 0, bestStreak: 0, reeling: false,
  };
  s.weather = s.rng.pick(WEATHER).id;
  s.quests = rollQuests(s);
  for (let i = 0; i < 7; i++) s.ambient.push(spawnAmbient(s, true));
  return s;
}

function spawnAmbient(s, anywhere = false) {
  return {
    x: anywhere ? s.rng.range(420, 1240) : (s.rng.chance(0.5) ? 400 : 1260),
    y: VIEW.waterY + s.rng.range(46, 210),
    vx: s.rng.range(9, 30) * (s.rng.chance(0.5) ? 1 : -1),
    species: s.rng.int(0, SPECIES.length - 1),
    scale: s.rng.range(0.35, 0.8), phase: s.rng.range(0, 6.28),
  };
}

export function rollQuests(s) {
  const regulars = [...REGULARS].sort(() => s.rng.next() - 0.5).slice(0, 3);
  const catchable = SPECIES.filter((sp) => sp.rarity <= 2);
  const wanted = s.rng.pick(catchable);
  return [
    { regular: regulars[0], kind: 'species', speciesId: wanted.id, need: wanted.rarity === 2 ? 1 : s.rng.int(2, 3), have: 0, reward: 60 + wanted.rarity * 70, done: false },
    { regular: regulars[1], kind: 'count', need: s.rng.int(4, 7), have: 0, reward: 70, done: false },
    { regular: regulars[2], kind: 'weight', need: s.rng.int(6, 11), have: 0, reward: 90, done: false },
  ];
}

export function questLabel(q) {
  if (q.kind === 'species') return `${q.regular.name}: ${q.need}x ${speciesById(q.speciesId).name} ${q.regular.want}`;
  if (q.kind === 'count') return `${q.regular.name}: land ${q.need} fish today ${q.regular.want}`;
  return `${q.regular.name}: ${q.need} kg of fish today ${q.regular.want}`;
}

// What swims here, right now: spot gates the pool, light and weather bend it,
// bait and a moonwood rod bend it toward the rare end.
export function rollFish(s) {
  const tod = timeOfDay(s).id;
  const bait = baitOf(s);
  const pool = SPECIES.filter((sp) => sp.spots.includes(s.spotId));
  const species = weightedPick(s.rng, pool, (sp) => {
    let w = RARITY[sp.rarity].weight;
    w *= sp.times.includes(tod) ? 1 : 0.1;
    if (sp.weather) w *= sp.weather === s.weather ? 3.4 : 0.22;
    if (sp.rarity >= 1) w *= Math.pow(bait.luck, sp.rarity * 0.65);
    if (rodOf(s).luck && sp.rarity >= 2) w *= rodOf(s).luck;
    if (s.perfectCast && sp.rarity >= 1) w *= 1.6;
    if (bait.night && tod === 'night' && sp.rarity >= 1) w *= 1.7;
    return w;
  });
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(s.rng.next(), 1.55);
  // Price bends with size: a giant is a jackpot, not the whole economy.
  const pricedKg = kg <= 2 ? kg : 2 + (kg - 2) * 0.45;
  const price = Math.max(3, Math.round(pricedKg * species.price * s.rng.range(0.9, 1.18)));
  return { speciesId: species.id, kg: Math.round(kg * 10) / 10, price };
}

export function dayWorth(s) { return s.today.reduce((sum, c) => sum + c.price, 0); }
export function bucketWorth(s) { return Math.round(s.bucket.reduce((sum, c) => sum + c.price, 0) * bucketOf(s).bonus); }

function toast(s, text, color = '#ffe9bd') { s.toast = { text, color, t: 0 }; }
function floater(s, x, y, text, color = '#ffd76a', size = 26) {
  s.floaters.push({ x, y, text, color, size, t: 0, life: 1.5 });
}
export function splash(s, x, y, n = 16, spread = 130) {
  for (let i = 0; i < n; i++) {
    s.particles.push({
      x, y, vx: s.rng.range(-spread, spread), vy: s.rng.range(-260, -60),
      g: 620, life: s.rng.range(0.35, 0.8), t: 0, r: s.rng.range(1.6, 4.2),
      color: s.rng.chance(0.4) ? '#ffffff' : '#bfe9f5',
    });
  }
  s.ripples.push({ x, y: y + 4, r: 6, t: 0, life: 1.6 });
  s.ripples.push({ x, y: y + 4, r: 2, t: -0.22, life: 1.6 });
}
function sparkle(s, x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = s.rng.range(0, 6.283); const v = s.rng.range(30, 190);
    s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, g: 190, life: s.rng.range(0.5, 1.1), t: 0, r: s.rng.range(1.8, 4.6), color });
  }
}

function canCast(s, emit) {
  if (s.bucket.length >= bucketOf(s).cap) { toast(s, 'Bucket full — sell in the shop (S)', '#ffb3a0'); emit('denied'); return false; }
  if ((s.baitStock[s.baitId] || 0) <= 0) {
    const fallback = BAITS.find((b) => (s.baitStock[b.id] || 0) > 0);
    if (fallback) { s.baitId = fallback.id; toast(s, `Out of bait — switched to ${fallback.name}`); }
    else { toast(s, 'No bait left — buy some in the shop (S)', '#ffb3a0'); emit('denied'); return false; }
  }
  return true;
}

function releaseCast(s, emit) {
  const rod = rodOf(s);
  const landingX = clamp(410 + s.power * 800 * rod.cast, 430, 1230);
  s.perfectCast = Math.abs(landingX - s.aimX) <= 48;
  s.baitStock[s.baitId] -= 1;
  s.bobber = {
    x: 372, y: 296, t: 0, fromX: 372, fromY: 296,
    toX: landingX, toY: VIEW.waterY + 34 + (landingX - 410) / 820 * 128,
  };
  s.phase = 'casting';
  emit('cast');
}

function startWaiting(s, emit) {
  const bait = baitOf(s);
  const weather = WEATHER.find((w) => w.id === s.weather);
  let wait = s.rng.range(2.4, 6.8) * spotOf(s).bite * weather.bite * bait.bite;
  if (s.perfectCast) wait *= 0.55;
  if (s.lantern && timeOfDay(s).id === 'night') wait *= 0.78;
  s.biteTimer = wait;
  s.nibbleTimer = s.rng.range(0.9, 1.8);
  s.pending = rollFish(s);
  s.phase = 'waiting';
  splash(s, s.bobber.x, s.bobber.y, s.perfectCast ? 26 : 15);
  if (s.perfectCast) floater(s, s.bobber.x, s.bobber.y - 56, 'PERFECT CAST', '#8ef0c8', 25);
  emit('splash', s.perfectCast);
}

function hookFish(s, emit) {
  const fish = s.pending;
  const species = speciesById(fish.speciesId);
  const perfect = s.biteElapsed <= 0.35;
  const staminaMax = 42 + fish.kg * 10 + species.rarity * 22;
  s.fight = {
    fish, dist: 100, tension: 34, snapMeter: 0, slackMeter: 0,
    stamina: staminaMax * (perfect ? 0.72 : 1), staminaMax,
    mode: 'calm', modeT: s.rng.range(1.0, 1.7), perfectHook: perfect,
    x: s.bobber.x, y: s.bobber.y, jumpT: 0,
  };
  s.phase = 'fighting';
  s.trauma = Math.min(1, s.trauma + 0.32);
  splash(s, s.bobber.x, s.bobber.y, 24, 170);
  floater(s, s.bobber.x, s.bobber.y - 74, perfect ? 'PERFECT HOOK!' : 'HOOKED!', perfect ? '#8ef0c8' : '#ffd76a', 30);
  emit('hook');
}

function loseFish(s, emit, why) {
  const species = s.fight ? speciesById(s.fight.fish.speciesId) : null;
  if (why === 'snap') { toast(s, `The line snapped — the ${species ? species.name : 'fish'} is gone`, '#ffb3a0'); emit('snap'); s.trauma = Math.min(1, s.trauma + 0.45); }
  else if (why === 'slack') { toast(s, 'Too much slack — it shook the hook free', '#ffb3a0'); emit('escape'); }
  else { toast(s, 'It slipped away…', '#ffb3a0'); emit('escape'); }
  if (s.fight) splash(s, s.fight.x, VIEW.waterY + 60, 18);
  s.fight = null; s.pending = null; s.streak = 0; s.phase = 'idle'; s.power = 0;
}

function landFish(s, emit) {
  const caught = s.fight.fish;
  const species = speciesById(caught.speciesId);
  caught.day = s.day; caught.spot = s.spotId; caught.time = timeOfDay(s).id;
  s.bucket.push(caught); s.today.push(caught);
  s.totalCaught += 1; s.streak += 1; s.bestStreak = Math.max(s.bestStreak, s.streak);
  const entry = s.collection[caught.speciesId] || { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  entry.count += 1; entry.bestKg = Math.max(entry.bestKg, caught.kg);
  s.collection[caught.speciesId] = entry;
  s.banner = { caught, isNew, t: 0, streak: s.streak };
  s.phase = 'landed'; s.fight = null; s.pending = null;
  s.clock = Math.min(22, s.clock + 1 / 3);
  s.trauma = Math.min(1, s.trauma + 0.22);
  sparkle(s, 430, 330, RARITY[species.rarity].color, species.rarity >= 3 ? 44 : 24);
  emit('caught', species.rarity);
  for (const q of s.quests) {
    if (q.done) continue;
    if (q.kind === 'species' && caught.speciesId === q.speciesId) q.have += 1;
    if (q.kind === 'count') q.have = s.today.length;
    if (q.kind === 'weight') q.have = Math.round(s.today.reduce((sum, c) => sum + c.kg, 0) * 10) / 10;
    if (q.have >= q.need) {
      q.done = true; s.coins += q.reward; s.totalEarned += q.reward;
      floater(s, 640, 210, `QUEST DONE  +${q.reward} coins`, '#8ef0c8', 30);
      emit('quest');
    }
  }
}

const FIGHT_TEMPO = {
  calm: { calm: [1.5, 2.4], surge: [0.7, 1.0] },
  dasher: { calm: [0.9, 1.5], surge: [0.8, 1.2] },
  diver: { calm: [1.1, 1.8], surge: [0.9, 1.3] },
  jumper: { calm: [1.0, 1.7], surge: [0.7, 1.1] },
  brute: { calm: [1.2, 1.9], surge: [1.1, 1.6] },
};

function nextFightMode(s, emit) {
  const f = s.fight;
  const style = speciesById(f.fish.speciesId).fight;
  const tempo = FIGHT_TEMPO[style];
  if (f.mode === 'calm') {
    f.mode = 'telegraph'; f.modeT = style === 'brute' ? 0.72 : 0.55;
    emit('surge');
  } else if (f.mode === 'telegraph') {
    const roll = s.rng.next();
    if (style === 'jumper' && roll < 0.55) { f.mode = 'jump'; f.modeT = 0.95; f.jumpT = 0; splash(s, f.x, f.y, 20, 150); }
    else if ((style === 'diver' || style === 'brute') && roll < 0.5) { f.mode = 'dive'; f.modeT = s.rng.range(1.2, 1.7); }
    else { f.mode = 'surge'; f.modeT = s.rng.range(tempo.surge[0], tempo.surge[1]); }
  } else {
    f.mode = 'calm'; f.modeT = s.rng.range(tempo.calm[0], tempo.calm[1]);
  }
}

function updateFight(s, dt, input, emit) {
  const f = s.fight;
  const rod = rodOf(s);
  f.modeT -= dt;
  if (f.modeT <= 0) nextFightMode(s, emit);
  if (f.mode === 'jump') f.jumpT = clamp(f.jumpT + dt / 0.95, 0, 1);

  const reeling = input.reelHeld();
  s.reeling = reeling;
  const tensionRate = { calm: 17, telegraph: 24, surge: 58, dive: 31, jump: 9 }[f.mode] / rod.grip;
  if (reeling) {
    f.tension = clamp(f.tension + tensionRate * dt, 0, 100);
    let reelRate = 12.5 + rod.grip * 4.5;
    if (f.mode === 'dive') reelRate *= 0.45;
    if (f.mode === 'jump') reelRate *= 1.7;
    if (f.mode === 'surge') reelRate *= 0.55;
    f.dist = Math.max(0, f.dist - reelRate * dt * (f.stamina <= 0 ? 2.4 : 1));
    if (f.tension >= 22 && f.tension <= 82) f.stamina = Math.max(0, f.stamina - 17 * dt);
    if (s.rng.chance(dt * 14)) emit('reelClick');
  } else {
    f.tension = clamp(f.tension - 23 * dt, 0, 100);
    const pull = f.mode === 'surge' ? 5.2 : f.mode === 'dive' ? 3.4 : 1.3;
    f.dist = clamp(f.dist + pull * dt, 0, 100);
  }

  if (f.tension > 82) f.snapMeter += dt * (f.tension - 82) / 18 / lineOf(s).snap;
  else f.snapMeter = Math.max(0, f.snapMeter - dt * 0.7);
  // Slack only bites while the fish is calm: releasing into a telegraph or
  // a surge is correct play and must never be punished as slack.
  if (f.tension < 9 && f.mode === 'calm') f.slackMeter += dt;
  else f.slackMeter = Math.max(0, f.slackMeter - dt * 1.8);

  const nearX = 452;
  f.x = nearX + (s.bobber.x - nearX) * (f.dist / 100);
  f.y = VIEW.waterY + 44 + (s.bobber.y - VIEW.waterY - 44) * (f.dist / 100);
  if (f.mode === 'surge' && s.rng.chance(dt * 9)) splash(s, f.x, f.y - 6, 5, 90);

  if (f.snapMeter >= 0.85) return loseFish(s, emit, 'snap');
  if (f.slackMeter >= 2.8) return loseFish(s, emit, 'slack');
  if (f.dist <= 0.5) return landFish(s, emit);
}

export function shopItems(s) {
  const items = [];
  RODS.forEach((rod, i) => items.push({ kind: 'rod', idx: i, name: rod.name, price: rod.price, note: rod.note, owned: i <= s.rodIdx, tag: `cast x${rod.cast} · grip x${rod.grip}` }));
  LINES.forEach((line, i) => items.push({ kind: 'line', idx: i, name: line.name, price: line.price, note: line.note, owned: i <= s.lineIdx, tag: `snap guard x${line.snap}` }));
  BUCKETS.forEach((bucket, i) => items.push({ kind: 'bucket', idx: i, name: bucket.name, price: bucket.price, note: bucket.note, owned: i <= s.bucketIdx, tag: `holds ${bucket.cap} fish` }));
  items.push({ kind: 'lantern', idx: 0, name: LANTERN.name, price: LANTERN.price, note: LANTERN.note, owned: s.lantern, tag: 'unlocks Lantern Deep' });
  BAITS.forEach((bait, i) => items.push({ kind: 'bait', idx: i, name: `${bait.name} x${bait.pack}`, price: bait.price, note: bait.note, owned: false, tag: `in stock: ${s.baitStock[bait.id] || 0}` }));
  return items;
}

export function buyItem(s, item, emit) {
  if (item.owned) { emit('denied'); return; }
  if (s.coins < item.price) { toast(s, `Need ${item.price} coins for the ${item.name}`, '#ffb3a0'); emit('denied'); return; }
  s.coins -= item.price;
  if (item.kind === 'rod') s.rodIdx = item.idx;
  if (item.kind === 'line') s.lineIdx = item.idx;
  if (item.kind === 'bucket') s.bucketIdx = item.idx;
  if (item.kind === 'lantern') s.lantern = true;
  if (item.kind === 'bait') { const bait = BAITS[item.idx]; s.baitStock[bait.id] = (s.baitStock[bait.id] || 0) + bait.pack; }
  toast(s, `Bought ${item.name}`, '#8ef0c8');
  emit('buy');
}

export function sellBucket(s, emit) {
  if (s.bucket.length === 0) { toast(s, 'The bucket is empty'); emit('denied'); return 0; }
  const worth = bucketWorth(s);
  s.coins += worth; s.totalEarned += worth;
  toast(s, `Sold ${s.bucket.length} fish for ${worth} coins`, '#8ef0c8');
  floater(s, 640, 240, `+${worth} coins`, '#ffd76a', 34);
  s.bucket = [];
  emit('coin');
  return worth;
}

export function chooseSpot(s, spotId, emit) {
  const spot = SPOTS.find((sp) => sp.id === spotId);
  if (spot.lockedBy === 'lantern' && !s.lantern) {
    toast(s, 'Lantern Deep is pitch dark — buy the Pier Lantern first', '#ffb3a0');
    emit('denied'); return;
  }
  if (!['idle', 'landed'].includes(s.phase)) return;
  s.spotId = spotId; s.phase = 'idle'; s.banner = null;
  toast(s, `${spot.name} — ${spot.note}`);
  emit('ui');
}

export function waitHour(s, emit) {
  if (s.phase !== 'idle') return;
  s.clock = Math.min(22, s.clock + 1);
  toast(s, `You watch the water… ${clockLabel(s)}, ${timeOfDay(s).name.toLowerCase()} light`);
  emit('ui');
}

function endDay(s, emit) {
  s.summary = {
    day: s.day, caught: s.today.length, worth: dayWorth(s),
    best: s.today.reduce((best, c) => (!best || c.price > best.price ? c : best), null),
    questsDone: s.quests.filter((q) => q.done).length,
  };
  s.phase = 'summary'; s.fight = null; s.pending = null;
  emit('quest');
}

export function nextDay(s) {
  s.day += 1; s.clock = 6.2; s.today = []; s.summary = null;
  s.weather = s.rng.pick(WEATHER).id;
  s.quests = rollQuests(s);
  s.phase = 'idle'; s.banner = null; s.streak = 0;
  toast(s, `Day ${s.day} — ${WEATHER.find((w) => w.id === s.weather).name.toLowerCase()} skies over the lagoon`);
}

export function update(s, dt, input, emit) {
  s.time += dt;
  s.trauma = Math.max(0, s.trauma - dt * 1.6);
  if (s.toast) { s.toast.t += dt; if (s.toast.t > 3.4) s.toast = null; }
  for (const p of s.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  s.particles = s.particles.filter((p) => p.t < p.life);
  for (const r of s.ripples) { r.t += dt; if (r.t > 0) r.r += dt * 46; }
  s.ripples = s.ripples.filter((r) => r.t < r.life);
  for (const f of s.floaters) { f.t += dt; f.y -= dt * 34; }
  s.floaters = s.floaters.filter((f) => f.t < f.life);
  for (const a of s.ambient) {
    a.x += a.vx * dt; a.phase += dt * 2;
    if (a.x < 390 || a.x > 1270) Object.assign(a, spawnAmbient(s));
  }

  if (s.phase === 'title' || s.phase === 'summary' || s.overlay) return;

  s.clock += dt / 20; // one lagoon hour per twenty real seconds
  if (s.clock >= 22) { s.clock = 22; endDay(s, emit); return; }

  if (s.phase === 'idle') {
    s.aimX = clamp(input.mouse.x, 440, 1225);
    if (input.tapped('Space') || input.mouse.clicked) {
      if (canCast(s, emit)) { s.phase = 'charging'; s.power = 0; s.powerDir = 1; }
    }
  } else if (s.phase === 'charging') {
    s.power += s.powerDir * dt / 1.05;
    if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
    if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
    if (!input.reelHeld()) releaseCast(s, emit);
  } else if (s.phase === 'casting') {
    const b = s.bobber;
    b.t += dt / 0.78;
    const t = clamp(b.t, 0, 1);
    b.x = b.fromX + (b.toX - b.fromX) * t;
    b.y = b.fromY + (b.toY - b.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) { b.x = b.toX; b.y = b.toY; startWaiting(s, emit); }
  } else if (s.phase === 'waiting') {
    s.biteTimer -= dt; s.nibbleTimer -= dt;
    if (s.nibbleTimer <= 0 && s.biteTimer > 0.7) {
      s.nibbleTimer = s.rng.range(1.1, 2.3);
      s.ripples.push({ x: s.bobber.x, y: s.bobber.y + 4, r: 4, t: 0, life: 1.1 });
      emit('nibble');
    }
    if (input.tapped('Space') || input.mouse.clicked) {
      s.biteTimer += 1.6;
      splash(s, s.bobber.x, s.bobber.y, 6, 70);
      toast(s, 'Too soon — something spooked', '#ffb3a0');
    }
    if (s.biteTimer <= 0) {
      s.phase = 'bite'; s.biteElapsed = 0;
      s.biteWindow = speciesById(s.pending.speciesId).rarity >= 3 ? 0.78 : 0.95;
      splash(s, s.bobber.x, s.bobber.y, 18, 120);
      emit('bite');
    }
  } else if (s.phase === 'bite') {
    s.biteElapsed += dt;
    if (input.tapped('Space') || input.mouse.clicked) hookFish(s, emit);
    else if (s.biteElapsed > s.biteWindow) loseFish(s, emit, 'missed');
  } else if (s.phase === 'fighting') {
    updateFight(s, dt, input, emit);
  } else if (s.phase === 'landed') {
    s.banner.t += dt;
    if (s.banner.t > 3.2 || input.tapped('Space') || input.mouse.clicked) {
      s.banner = null; s.phase = 'idle';
      if (s.clock >= 22) endDay(s, emit);
    }
  }
}
