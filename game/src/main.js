// Last Light Lagoon — boot, the frame loop, and routing clicks and keys to
// the world. Juice lives here too: trauma shake on the camera, a breath of
// hit-stop when a fish lands, sounds on every world event.

import { BAITS, SPOTS, VIEW } from './config.js';
import { makeInput } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import { drawUi } from './ui.js';
import {
  buyItem, chooseSpot, newGame, nextDay, sellBucket, shopItems, update, waitHour,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shotName = params.get('shot');

const state = newGame(seed);
if (shotName) stageShot(state, shotName);

const input = makeInput(canvas, VIEW);
let buttons = [];
let hitStop = 0;
let frames = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function emit(name, arg) {
  if (name === 'caught') { sfx.caught(arg); hitStop = arg >= 3 ? 0.14 : 0.08; }
  else if (name === 'splash') sfx.splash(arg);
  else if (sfx[name]) sfx[name]();
}

function cycleBait() {
  const owned = BAITS.filter((b) => (state.baitStock[b.id] || 0) > 0);
  if (owned.length === 0) { emit('denied'); return; }
  const idx = owned.findIndex((b) => b.id === state.baitId);
  state.baitId = owned[(idx + 1) % owned.length].id;
  state.toast = { text: `Bait: ${owned[(idx + 1) % owned.length].name}`, color: '#ffe9bd', t: 0 };
  emit('ui');
}

function pressButton(id) {
  unlockAudio();
  if (id === 'start') { state.phase = 'idle'; emit('quest'); }
  else if (id === 'nextday') { nextDay(state); emit('ui'); }
  else if (id === 'close') { state.overlay = null; emit('ui'); }
  else if (id === 'shop') { state.overlay = state.overlay === 'shop' ? null : 'shop'; emit('ui'); }
  else if (id === 'log') { state.overlay = state.overlay === 'log' ? null : 'log'; emit('ui'); }
  else if (id === 'wait') waitHour(state, emit);
  else if (id === 'bait') cycleBait();
  else if (id === 'sell') sellBucket(state, emit);
  else if (id.startsWith('spot:')) chooseSpot(state, id.slice(5), emit);
  else if (id.startsWith('buy:')) {
    const [, kind, idx] = id.split(':');
    const item = shopItems(state).find((it) => it.kind === kind && it.idx === Number(idx));
    if (item) buyItem(state, item, emit);
  }
}

function routeKeys() {
  if (input.tapped('KeyM')) { toggleMute(); return; }
  if (state.phase === 'title') {
    if (input.tapped('Enter') || input.tapped('Space')) pressButton('start');
    return;
  }
  if (state.phase === 'summary') {
    if (input.tapped('Enter') || input.tapped('Space')) pressButton('nextday');
    return;
  }
  if (input.tapped('Escape')) { state.overlay = null; return; }
  if (input.tapped('KeyS')) pressButton('shop');
  else if (input.tapped('KeyL')) pressButton('log');
  else if (input.tapped('KeyH')) { state.overlay = state.overlay === 'help' ? null : 'help'; emit('ui'); }
  else if (!state.overlay && input.tapped('KeyB')) cycleBait();
  else if (!state.overlay && input.tapped('KeyT')) waitHour(state, emit);
  else if (!state.overlay) {
    const spotKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
    spotKeys.forEach((code, i) => { if (input.tapped(code)) chooseSpot(state, SPOTS[i].id, emit); });
  }
}

function routeClick() {
  if (!input.mouse.clicked) return;
  const { cx, cy } = input.mouse;
  // topmost button wins: overlays are drawn last, so search in reverse
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
      pressButton(b.id);
      input.mouse.clicked = false; // the world must not also cast on this click
      return;
    }
  }
  unlockAudio();
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (hitStop > 0) { hitStop -= dt; dt *= 0.12; }
  if (shotName) dt *= 0.12; // staged frames hold their pose for the camera

  routeKeys();
  routeClick();
  update(state, dt, input, emit);
  input.endFrame();

  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  const ox = (canvas.width - VIEW.w * scale) / 2;
  const oy = (canvas.height - VIEW.h * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#141a2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const shake = state.trauma * state.trauma;
  const shX = shake * 14 * Math.sin(state.time * 61);
  const shY = shake * 10 * Math.sin(state.time * 53 + 1.7);
  ctx.setTransform(scale, 0, 0, scale, ox + shX * scale, oy + shY * scale);
  drawScene(ctx, state);
  buttons = drawUi(ctx, state);

  frames += 1;
  if (frames === 4) {
    window.__shotReady = true;
    statusEl.textContent = 'Last Light Lagoon is ready. Hold Space to cast.';
  }
  if (frames % 90 === 0) {
    statusEl.textContent = `Day ${state.day}, ${state.today.length} fish caught today, ${state.coins} coins.`;
  }
}
requestAnimationFrame(frame);

