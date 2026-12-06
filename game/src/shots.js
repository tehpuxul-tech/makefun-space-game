// The screenshot scenes behind ?shot=title|survey|discover|end. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by the same autopilot the bot uses, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { stepWorld, EVENT_WIN, EVENT_OVER } from './world.js';
import { botControls, steerTo } from './pilot.js';
import { planetPosition } from './world.js';

/** Run the world forward with the bot until `done(world)` or `seconds` pass. */
function runBotUntil(world, seconds, done) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const ctrl = botControls(world) ?? { thrust: 0, turn: 0, brake: false };
    const ev = stepWorld(world, STEP, ctrl);
    if (ev & (EVENT_WIN | EVENT_OVER)) break;
    if (done && done(world)) break;
  }
}

/**
 * Set `world` to the named scene (title, survey, discover or end) and return
 * the screen the renderer should draw over it.
 */
export function stageShot(name, world) {
  world.state = 'play';
  if (name === 'survey') {
    // Freeze mid-scan: the ring around the planet and the scan progress bar.
    runBotUntil(world, 120, (w) => w.scan.target !== null && w.scan.progress > 0.4);
    return 'play';
  }
  if (name === 'discover') {
    // Freeze once three planets are surveyed and an anomaly has been found.
    runBotUntil(world, 200, (w) => w.surveyed >= 3 && w.anomalies.some((a) => a.revealed));
    return 'play';
  }
  if (name === 'end') {
    runBotUntil(world, 900, (w) => w.state === 'win' || w.state === 'over');
    return world.state;
  }
  // title: drift a little so the starfield reads, ship parked at home.
  for (let i = 0; i < 5 / STEP; i += 1) {
    stepWorld(world, STEP, { thrust: 0, turn: 0, brake: true });
  }
  world.state = 'title';
  return 'title';
}

/** Fly the ship toward a fixed point for the title shot's backdrop. */
export function titleDrift(world) {
  const home = world.stations[0];
  return steerTo(world, home.x, home.y + 120);
}

export { planetPosition };
