// Autopilot: steer the ship toward a target point, slow down as it arrives,
// and keep clear of the nearest asteroid ahead. Used by mouse navigation,
// the bot, and the staged screenshot scenes.
import { SHIP, STAR } from './config.js';
import { planetPosition } from './world.js';

const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

/** Shortest distance from point (cx, cy) to the segment (px,py)->(tx,ty). */
function segmentDist(px, py, tx, ty, cx, cy) {
  const dx = tx - px, dy = ty - py;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((cx - px) * dx + (cy - py) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(cx - (px + t * dx), cy - (py + t * dy));
}

/** Controls that fly toward (tx, ty) and stop near it. */
export function steerTo(world, tx, ty) {
  const ship = world.ship;
  // Route around the star: if the straight line would cross the heat zone,
  // aim at a point on a ring around it, on the side of the target.
  const R = STAR.heatRadius + 70;
  if (segmentDist(ship.x, ship.y, tx, ty, STAR.x, STAR.y) < R) {
    const aShip = Math.atan2(ship.y - STAR.y, ship.x - STAR.x);
    const aTgt = Math.atan2(ty - STAR.y, tx - STAR.x);
    let d = aTgt - aShip;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const aDet = aShip + (d >= 0 ? 1 : -1) * 0.7;
    tx = STAR.x + Math.cos(aDet) * (R + 40);
    ty = STAR.y + Math.sin(aDet) * (R + 40);
  }
  const dx = tx - ship.x, dy = ty - ship.y;
  const d = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const want = Math.atan2(dy, dx);
  const diff = angleDiff(want, ship.angle);
  const turn = diff > 0.25 ? 1 : diff < -0.25 ? -1 : 0;
  // Brake when close or moving too fast for the remaining distance.
  const stopDist = (speed * speed) / (2 * SHIP.thrust * 0.7) + 30;
  if (d < stopDist || d < 60) {
    return { thrust: 0, turn, brake: speed > 40 };
  }
  // Dodge: if an asteroid is dead ahead, veer off.
  let dodge = 0;
  for (const a of world.asteroids) {
    const ax = a.x - ship.x, ay = a.y - ship.y;
    const along = ax * Math.cos(ship.angle) + ay * Math.sin(ship.angle);
    const side = -ax * Math.sin(ship.angle) + ay * Math.cos(ship.angle);
    if (along > 0 && along < 280 && Math.abs(side) < a.r + 50) { dodge = side > 0 ? -1 : 1; break; }
  }
  // Keep out of the star's heat.
  const sd = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  if (sd < STAR.heatRadius + 80) {
    const away = Math.atan2(ship.y - STAR.y, ship.x - STAR.x);
    const ad = angleDiff(away, ship.angle);
    return { thrust: 1, turn: ad > 0.2 ? 1 : ad < -0.2 ? -1 : 0, brake: false };
  }
  // Thrust only when well aligned, so fuel is not spent turning.
  return { thrust: Math.abs(diff) < 0.6 ? 1 : 0, turn: dodge !== 0 ? dodge : turn, brake: false };
}

/**
 * The bot's brain: pick the nearest unsurveyed planet (or home base when
 * fuel is low), fly to it, slow down and hold the scan. Returns the control
 * for this step, or null when the run is done.
 */
export function botControls(world) {
  const ship = world.ship;
  if (world.state !== 'play') return null;
  // Refuel latch: once fuel drops low, stay on the refuel run until nearly
  // full — leaving at half a tank strands the ship mid-belt.
  if (ship.fuel < 45) world.refueling = true;
  if (ship.fuel >= 90) world.refueling = false;
  if (world.refueling) {
    const home = world.stations[0];
    const d = Math.hypot(ship.x - home.x, ship.y - home.y);
    if (d > 140) return steerTo(world, home.x, home.y);
    return { thrust: 0, turn: 0, brake: true };
  }
  // Find the nearest unsurveyed planet.
  let best = null, bestD = Infinity;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const pos = planetPosition(p, world.time);
    const d = Math.hypot(ship.x - pos.x, ship.y - pos.y);
    if (d < bestD) { bestD = d; best = { p, pos }; }
  }
  if (!best) return { thrust: 0, turn: 0, brake: true };
  // Aim at a point just outside the planet, on the side we approach from.
  const dx = best.pos.x - ship.x, dy = best.pos.y - ship.y;
  const dl = Math.hypot(dx, dy) || 1;
  const tx = best.pos.x - (dx / dl) * (best.p.r + 55);
  const ty = best.pos.y - (dy / dl) * (best.p.r + 55);
  if (world.scan.target === best.p.id) {
    // Hold still while the scan runs.
    return { thrust: 0, turn: 0, brake: true };
  }
  return steerTo(world, tx, ty);
}
