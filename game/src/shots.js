// Deterministic staging for the four screenshots: a rich day-three lagoon at
// dusk, arranged so each frame shows the whole game — water, line, fish on
// the end of it, the counted catch, and what the day was worth. The live
// game never takes these paths; only ?shot= does.

import { VIEW } from './config.js';

function richDay(s) {
  s.day = 3;
  s.clock = 18.35;
  s.weather = 'clear';
  s.spotId = 'pier';
  s.coins = 486;
  s.rodIdx = 1; s.lineIdx = 1; s.bucketIdx = 1; s.lantern = true;
  s.baitId = 'roe';
  s.baitStock = { worm: 18, grub: 6, roe: 4, paste: 6 };
  s.today = [
    { speciesId: 'sunperch', kg: 0.9, price: 19, day: 3, spot: 'pier', time: 'noon' },
    { speciesId: 'trout', kg: 1.8, price: 82, day: 3, spot: 'kelp', time: 'dawn' },
    { speciesId: 'koi', kg: 2.4, price: 118, day: 3, spot: 'pier', time: 'dusk' },
    { speciesId: 'minnow', kg: 0.3, price: 5, day: 3, spot: 'shallows', time: 'noon' },
    { speciesId: 'grouper', kg: 4.1, price: 284, day: 3, spot: 'kelp', time: 'noon' },
    { speciesId: 'koi', kg: 1.7, price: 84, day: 3, spot: 'pier', time: 'dusk' },
    { speciesId: 'tetra', kg: 0.5, price: 51, day: 3, spot: 'deep', time: 'night' },
  ];
  s.bucket = s.today.slice(2);
  s.collection = {
    minnow: { count: 9, bestKg: 0.4 }, dace: { count: 5, bestKg: 0.6 },
    sunperch: { count: 7, bestKg: 1.0 }, mudcat: { count: 3, bestKg: 2.1 },
    koi: { count: 4, bestKg: 2.9 }, eel: { count: 2, bestKg: 1.3 },
    trout: { count: 6, bestKg: 2.6 }, grouper: { count: 2, bestKg: 5.4 },
    lantern: { count: 1, bestKg: 1.2 }, tetra: { count: 2, bestKg: 0.6 },
    ray: { count: 1, bestKg: 6.8 },
  };
  s.totalCaught = 42;
  s.totalEarned = 1480;
  s.quests = [
    { regular: { name: 'Mira the Cook', want: 'for tonight\'s soup' }, kind: 'species', speciesId: 'koi', need: 3, have: 2, reward: 130, done: false },
    { regular: { name: 'Old Bram', want: 'to prove a point' }, kind: 'count', need: 7, have: 7, reward: 70, done: true },
    { regular: { name: 'Sinta', want: 'for her aquarium wall' }, kind: 'weight', need: 14, have: 11.7, reward: 90, done: false },
  ];
  s.streak = 3; s.bestStreak = 5;
  s.time = 12.3;
  s.aimX = 920;
  s.bobber = { x: 920, y: VIEW.waterY + 118, t: 1, fromX: 372, fromY: 296, toX: 920, toY: VIEW.waterY + 118 };
  return s;
}

export function stageShot(s, name) {
  richDay(s);
  if (name === 'cover') {
    s.phase = 'fighting';
    s.fight = {
      fish: { speciesId: 'koi', kg: 2.6, price: 126 },
      dist: 44, tension: 57, snapMeter: 0, slackMeter: 0,
      stamina: 58, staminaMax: 102, mode: 'jump', modeT: 999,
      perfectHook: true, x: 796, y: VIEW.waterY + 112, jumpT: 0.46,
    };
    s.ripples.push({ x: 796, y: VIEW.waterY + 100, r: 46, t: 0.5, life: 1.6 });
    s.floaters.push({ x: 796, y: VIEW.waterY - 118, text: 'PERFECT HOOK!', color: '#8ef0c8', size: 27, t: 0.25, life: 1.5 });
    s.ripples.push({ x: 920, y: VIEW.waterY + 122, r: 26, t: 0.4, life: 1.6 });
  } else if (name === 'catch') {
    const caught = { speciesId: 'arowana', kg: 3.8, price: 612, day: 3, spot: 'pier', time: 'dusk' };
    s.today.push(caught);
    s.bucket.push(caught);
    s.collection.arowana = { count: 1, bestKg: 3.8 };
    s.phase = 'landed';
    s.banner = { caught, isNew: true, t: 0.55, streak: 4 };
    s.streak = 4;
  } else if (name === 'shop') {
    s.phase = 'idle';
    s.overlay = 'shop';
  } else if (name === 'log') {
    s.phase = 'idle';
    s.overlay = 'log';
  }
  return s;
}
