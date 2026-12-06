// Sabuk Kala — the world: one ship, six planets, two stations, drifting
// asteroids, floating caches and anomalies. Pure simulation: no drawing, no
// input, no sound. A fixed step (STEP) makes replays deterministic.
import { WORLD, SHIP, SCAN, STAR, PLANETS, STATIONS, RESOURCES, COUNTS, ASTEROID, CACHE, ANOMALY_SCORE, PLANET_SCORE, WIN_TIME_BONUS, LOG_KEEP } from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SURVEY = 1 << 0;
export const EVENT_CACHE = 1 << 1;
export const EVENT_ANOMALY = 1 << 2;
export const EVENT_HIT = 1 << 3;
export const EVENT_DOCK = 1 << 4;
export const EVENT_WIN = 1 << 5;
export const EVENT_OVER = 1 << 6;

const TAU = Math.PI * 2;

function planetPos(p, time) {
  const a = p.angle + p.speed * time;
  return { x: STAR.x + Math.cos(a) * p.orbit, y: STAR.y + Math.sin(a) * p.orbit };
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const asteroids = [];
  for (let i = 0; i < COUNTS.asteroids; i += 1) {
    let x = range(rng, 120, WORLD.width - 120);
    let y = range(rng, 120, WORLD.height - 120);
    // Keep the spawn lane near home base clear.
    if (Math.hypot(x - 1700, y - 300) < 320) { x = 300 + rng() * 600; y = 1800 + rng() * 400; }
    asteroids.push({
      x, y,
      vx: range(rng, -ASTEROID.speedMax, ASTEROID.speedMax),
      vy: range(rng, -ASTEROID.speedMax, ASTEROID.speedMax),
      r: range(rng, ASTEROID.rMin, ASTEROID.rMax),
      rot: rng() * TAU, spin: range(rng, -0.4, 0.4),
      seed: rng(),
    });
  }
  const caches = [];
  for (let i = 0; i < COUNTS.caches; i += 1) {
    caches.push({
      x: range(rng, 150, WORLD.width - 150), y: range(rng, 150, WORLD.height - 150),
      kind: rng() < 0.4 ? 'fuel' : rng() < 0.5 ? 'air' : rng() < 0.5 ? 'logam' : 'gas',
      taken: false, bob: rng() * TAU,
    });
  }
  const anomalies = [];
  const notes = [
    'Sinyal deret prima dari wahana tua — seseorang pernah lewat sini.',
    'Pecahan lambung berukir angka 7. Bukan dari armada kita.',
    'Kristal berdenyut pelan, seirama dengan detak kapal.',
    'Rekaman suara: nyanyian paus antariksa, direkam 40 tahun lalu.',
    'Kapsul waktu berisi peta bintang yang belum dikenal.',
    'Bangkai satelit dengan panel surya masih menyala redup.',
  ];
  for (let i = 0; i < COUNTS.anomalies; i += 1) {
    anomalies.push({
      x: range(rng, 200, WORLD.width - 200), y: range(rng, 200, WORLD.height - 200),
      note: notes[i % notes.length], found: false, revealed: false, bob: rng() * TAU,
    });
  }
  // 220 background stars, fixed by the seed.
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: range(rng, 0.6, 2.2), tw: rng() * TAU });
  }
  return {
    seed,
    time: 0,
    state: 'title', // title | play | win | over
    ship: { x: 1700, y: 380, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax, hull: SHIP.hullMax, thrusting: false },
    planets: PLANETS.map((p) => ({ ...p, surveyed: false })),
    stations: STATIONS.map((s) => ({ ...s })),
    asteroids, caches, anomalies, stars,
    resources: { air: 0, logam: 0, gas: 0 },
    score: 0,
    surveyed: 0,
    scan: { target: null, progress: 0 },
    navTarget: null, // {x, y} set by mouse click, or null
    docked: false,
    refueling: false,
    log: [],
    overReason: '',
    events: EVENT_NONE,
  };
}

export function log(world, text) {
  const m = Math.floor(world.time / 60);
  const s = Math.floor(world.time % 60).toString().padStart(2, '0');
  world.log.push(`[${m}:${s}] ${text}`);
  if (world.log.length > LOG_KEEP) world.log.splice(0, world.log.length - LOG_KEEP);
}

export function addScore(world, n) { world.score += n; }

/** Distance from the ship to a point. */
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

/**
 * One fixed step. `ctrl` is { thrust: -1|0|1, turn: -1|0|1, brake: bool }.
 * Returns an event bitmask for this step (sound / log triggers).
 */
export function stepWorld(world, dt, ctrl) {
  let events = EVENT_NONE;
  const ship = world.ship;
  world.time += dt;

  // --- steering & thrust (inertia: velocity persists, thrust adds) ---
  ship.angle += ctrl.turn * 3.4 * dt;
  const wantThrust = ctrl.thrust !== 0;
  if (wantThrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * ctrl.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * ctrl.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }
  if (ctrl.brake) { ship.vx *= Math.pow(0.12, dt); ship.vy *= Math.pow(0.12, dt); }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) { ship.vx *= SHIP.maxSpeed / speed; ship.vy *= SHIP.maxSpeed / speed; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls: bounce off the map edge.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // --- planets orbit; asteroids drift ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < -40) a.x = WORLD.width + 40; if (a.x > WORLD.width + 40) a.x = -40;
    if (a.y < -40) a.y = WORLD.height + 40; if (a.y > WORLD.height + 40) a.y = -40;
  }

  // --- star heat: flying too close burns the hull ---
  if (dist(ship.x, ship.y, STAR.x, STAR.y) < STAR.heatRadius) {
    ship.hull -= STAR.heatDps * dt;
    if (world.heatWarnAt === undefined || world.time - world.heatWarnAt > 6) {
      world.heatWarnAt = world.time;
      log(world, 'Peringatan: lambung memanas di dekat Arunika!');
    }
  }

  // --- docking at home base: refuel + repair, slowly ---
  const home = world.stations[0];
  const homeDist = dist(ship.x, ship.y, home.x, home.y);
  const wasDocked = world.docked;
  world.docked = homeDist < SHIP.dockRadius && speed < 90;
  if (world.docked) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 20 * dt);
    ship.hull = Math.min(SHIP.hullMax, ship.hull + 6 * dt);
    if (!wasDocked) { events |= EVENT_DOCK; log(world, 'Berlabuh di Dermaga Arunika — bahan bakar dan lambung pulih.'); }
  }

  // --- asteroid collisions (one hit per rock per pass) ---
  for (const a of world.asteroids) {
    if (a.cool === undefined) a.cool = 0;
    if (a.cool > 0) { a.cool -= dt; continue; }
    if (dist(ship.x, ship.y, a.x, a.y) < a.r + SHIP.radius - 2) {
      a.cool = 1.2;
      ship.hull -= ASTEROID.damage;
      events |= EVENT_HIT;
      // Knockback away from the rock.
      const nx = (ship.x - a.x) / (a.r + SHIP.radius), ny = (ship.y - a.y) / (a.r + SHIP.radius);
      ship.vx += nx * 190; ship.vy += ny * 190;
      log(world, `Tabrakan asteroid! Lambung -${ASTEROID.damage}.`);
    }
  }

  // --- caches: fuel or resource pickups ---
  for (const c of world.caches) {
    if (c.taken) continue;
    if (dist(ship.x, ship.y, c.x, c.y) < 34) {
      c.taken = true;
      events |= EVENT_CACHE;
      if (c.kind === 'fuel') {
        ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + CACHE.fuel);
        log(world, `Kapsul bahan bakar diambil (+${CACHE.fuel}).`);
      } else {
        world.resources[c.kind] += CACHE.resource;
        addScore(world, 5);
        log(world, `Kapsul ${RESOURCES[c.kind].label} diambil (+${CACHE.resource}).`);
      }
    }
  }

  // --- anomalies: fly close and slow to log them ---
  for (const an of world.anomalies) {
    if (an.found) continue;
    if (dist(ship.x, ship.y, an.x, an.y) < 70 && speed < 90) {
      an.found = true;
      events |= EVENT_ANOMALY;
      addScore(world, ANOMALY_SCORE);
      log(world, `Anomali: ${an.note}`);
    }
  }

  // --- planet survey: close + slow, hold 2.5 s ---
  const scan = world.scan;
  let near = null;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const pos = planetPos(p, world.time);
    if (dist(ship.x, ship.y, pos.x, pos.y) < p.r + SCAN.range) { near = { p, pos }; break; }
  }
  if (near && speed < SCAN.maxSpeed) {
    if (scan.target !== near.p.id) { scan.target = near.p.id; scan.progress = 0; }
    scan.progress += dt / SCAN.seconds;
    if (scan.progress >= 1) {
      const p = near.p;
      p.surveyed = true;
      world.surveyed += 1;
      world.resources[p.kind] += p.yield;
      addScore(world, PLANET_SCORE);
      events |= EVENT_SURVEY;
      log(world, `${p.name} tersurvei: +${p.yield} ${RESOURCES[p.kind].label}. ${p.blurb}`);
      // Surveying reveals nearby anomalies on the map.
      for (const an of world.anomalies) {
        if (!an.revealed && dist(an.x, an.y, near.pos.x, near.pos.y) < 900) {
          an.revealed = true;
          log(world, `Sensor ${p.name} menandai anomali di sekitar.`);
        }
      }
      scan.target = null; scan.progress = 0;
      if (world.surveyed === world.planets.length) {
        const bonus = Math.max(0, Math.round(WIN_TIME_BONUS - world.time));
        addScore(world, bonus);
        world.state = 'win';
        events |= EVENT_WIN;
        log(world, `Misi selesai! Bonus waktu +${bonus}. Skor akhir ${world.score}.`);
      }
    }
  } else {
    scan.target = null; scan.progress = 0;
  }

  // --- stranded or destroyed ---
  if (ship.hull <= 0) {
    ship.hull = 0;
    world.state = 'over';
    world.overReason = 'Lambung hancur. Kapal Arunika hilang di sabuk.';
    events |= EVENT_OVER;
    log(world, world.overReason);
  } else if (ship.fuel <= 0 && speed < 12 && !world.docked) {
    world.state = 'over';
    world.overReason = 'Bahan bakar habis. Kapal melayang tanpa daya di kehampaan.';
    events |= EVENT_OVER;
    log(world, world.overReason);
  }
  world.events = events;
  return events;
}

/** Current position of a planet (orbits the star). */
export function planetPosition(p, time) { return planetPos(p, time); }

/** Total resources banked. */
export function resourceTotal(world) {
  return world.resources.air + world.resources.logam + world.resources.gas;
}
