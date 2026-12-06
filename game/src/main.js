// Sabuk Kala — bootstrap and game loop. Screens: title → play → win / over.
// ?bot=1&seed=N runs the autopilot headlessly and reports the result in
// #bot-result (document.title becomes 'bot-done'). ?shot=<name>&seed=N stages
// a screenshot scene and freezes it.
import { VIEW, STEP } from './config.js';
import { createWorld, stepWorld, log, EVENT_SURVEY, EVENT_CACHE, EVENT_ANOMALY, EVENT_HIT, EVENT_DOCK, EVENT_WIN, EVENT_OVER } from './world.js';
import { createCamera, render } from './render.js';
import { createInput, readControls } from './input.js';
import { sfx } from './audio.js';
import { botControls, steerTo } from './pilot.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const isBot = params.get('bot') === '1';
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const camera = createCamera();
const input = createInput(canvas);
input.attach(camera);

// Title screen starts parked at the dock; the ship's first flight begins
// when the player launches.
log(world, 'Kapal Arunika siap. Enam planet menunggu di Sabuk Kala.');
log(world, 'Dermaga Arunika mengisi bahan bakar dan memperbaiki lambung.');

let last = performance.now();
let acc = 0;
let started = false;
let soundOn = true;

function playEventSounds(events) {
  if (!soundOn) return;
  if (events & EVENT_SURVEY) sfx.survey();
  if (events & EVENT_CACHE) sfx.cache();
  if (events & EVENT_ANOMALY) sfx.survey();
  if (events & EVENT_HIT) sfx.hit();
  if (events & EVENT_DOCK) sfx.dock();
  if (events & EVENT_WIN) sfx.win();
  if (events & EVENT_OVER) sfx.over();
}

function launch() {
  if (world.state !== 'title') return;
  world.state = 'play';
  started = true;
  sfx.click();
  log(world, 'Meluncur! Arahkan kapal ke planet terdekat dan pindai.');
}

function restart() {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.state = 'title';
  started = false;
  log(world, 'Kapal Arunika siap. Enam planet menunggu di Sabuk Kala.');
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;

  if (isBot) {
    // Headless bot run: step as fast as possible, no rendering.
    while (world.state === 'play') {
      const ctrl = botControls(world) ?? { thrust: 0, turn: 0, brake: false };
      const ev = stepWorld(world, STEP, ctrl);
      if (ev & (EVENT_WIN | EVENT_OVER)) break;
      if (world.time > 1200) break;
    }
    finishBot();
    return;
  }

  if (world.state === 'title') {
    if (input.anyKey || input.keys.has('enter')) { launch(); input.anyKey = false; }
    if (input.click) { launch(); input.click = null; }
    // Gentle drift behind the title.
    acc = 0;
    stepWorld(world, STEP, { thrust: 0, turn: 0, brake: true });
  } else if (world.state === 'play') {
    // Mouse click sets a nav target; keyboard overrides while held.
    if (input.click) { world.navTarget = input.click; input.click = null; }
    const keys = readControls(input);
    const usingKeys = keys.thrust !== 0 || keys.turn !== 0 || keys.brake;
    if (usingKeys) world.navTarget = null;
    while (acc >= STEP) {
      let ctrl = keys;
      if (!usingKeys && world.navTarget) {
        ctrl = steerTo(world, world.navTarget.x, world.navTarget.y);
        const d = Math.hypot(world.navTarget.x - world.ship.x, world.navTarget.y - world.ship.y);
        if (d < 50) world.navTarget = null;
      }
      const ev = stepWorld(world, STEP, ctrl);
      playEventSounds(ev);
      if (world.ship.thrusting && Math.random() < 0.06) sfx.thrust();
      acc -= STEP;
    }
  } else {
    // win / over: R restarts.
    if (input.keys.has('r')) { restart(); input.keys.delete('r'); }
    acc = 0;
  }

  if (input.keys.has('m')) { soundOn = !sfx.toggleMute(); input.keys.delete('m'); }

  camera.update(world.ship);
  render(ctx, world, camera);
  if (!isBot) requestAnimationFrame(frame);
}

function finishBot() {
  const el = document.getElementById('bot-result');
  const result = {
    state: world.state,
    score: world.score,
    surveyed: world.surveyed,
    time: Math.round(world.time * 10) / 10,
    fuel: Math.round(world.ship.fuel),
    hull: Math.round(world.ship.hull),
    resources: world.resources,
    log: world.log.slice(-8),
  };
  if (el) el.textContent = JSON.stringify(result);
  document.title = 'bot-done';
  // One final frame so a screenshot shows the end state.
  camera.update(world.ship);
  render(ctx, world, camera);
}

// Shot mode: stage the scene once, draw it, and stop.
if (shotName) {
  stageShot(shotName, world);
  camera.update(world.ship);
  render(ctx, world, camera);
  document.title = 'shot-done';
} else {
  if (isBot) world.state = 'play';
  requestAnimationFrame(frame);
}
