// Sabuk Kala — tuning and world data. One star system, six planets worth
// reaching, two stations, drifting asteroids and floating caches. All names,
// places and discoveries are original to this game.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3400, height: 2400 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 260, // px/s^2
  turn: 3.4, // rad/s
  maxSpeed: 340,
  fuelMax: 100,
  fuelBurn: 3.5, // per second of thrust
  hullMax: 100,
  dockRadius: 130,
};

export const SCAN = {
  range: 110, // must be this close to a planet's edge to scan
  maxSpeed: 70, // must be slower than this while scanning
  seconds: 2.5, // hold the scan this long
};

export const STAR = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 150, heatRadius: 260, heatDps: 9 };

// Planets orbit the star. Each one holds one resource kind; surveying it
// banks that resource, writes a discovery to the log, and reveals nearby
// anomalies on the map. `orbit` is px from the star, `angle` its start angle,
// `speed` its orbital speed (rad/s), `r` its drawn radius.
export const PLANETS = [
  { id: 'tirta', name: 'Tirta', kind: 'air', color: '#3fa9f5', r: 52, orbit: 430, angle: 0.6, speed: 0.016, yield: 30,
    blurb: 'Samudra beku Tirta menyimpan es air purba di bawah kerak garamnya.' },
  { id: 'pasir', name: 'Pasir', kind: 'logam', color: '#e08a3c', r: 44, orbit: 640, angle: 2.4, speed: 0.012, yield: 25,
    blurb: 'Bukit pasir Pasir menyembunyikan urat besi meteorit yang kaya.' },
  { id: 'hija', name: 'Hija', kind: 'air', color: '#4cbb6a', r: 48, orbit: 850, angle: 4.2, speed: 0.009, yield: 30,
    blurb: 'Hutan lumut Hija melepaskan spora yang berkilau seperti kunang-kunang.' },
  { id: 'besi', name: 'Besi', kind: 'logam', color: '#b0483e', r: 40, orbit: 1050, angle: 1.2, speed: 0.007, yield: 35,
    blurb: 'Kawah Besi menyimpan inti logam murni dari tabrakan purba.' },
  { id: 'es', name: 'Es', kind: 'gas', color: '#a8d8ea', r: 46, orbit: 1240, angle: 5.3, speed: 0.005, yield: 30,
    blurb: 'Gletser Es menguapkan helium-3 yang terperangkap sejak zaman es.' },
  { id: 'kala', name: 'Kala', kind: 'gas', color: '#c9a227', r: 78, orbit: 1450, angle: 3.1, speed: 0.004, yield: 40, rings: true,
    blurb: 'Cincin Kala berputar lambat, menyimpan gas mulia di antara butir esnya.' },
];

export const STATIONS = [
  { id: 'dermaga', name: 'Dermaga Arunika', x: 1700, y: 300, r: 34,
    blurb: 'Dermaga rumah. Berlabuh di sini mengisi bahan bakar dan memperbaiki lambung.' },
  { id: 'pos', name: 'Pos Pantau', x: 3100, y: 2100, r: 26,
    blurb: 'Pos pantau tua. Sinyalnya menandai anomali di peta.' },
];

export const RESOURCES = {
  air: { label: 'Air', color: '#3fa9f5' },
  logam: { label: 'Logam', color: '#e08a3c' },
  gas: { label: 'Gas', color: '#c9a227' },
};

// Floating caches and anomalies, placed by seeded RNG at world build.
export const COUNTS = { asteroids: 26, caches: 14, anomalies: 6 };
export const ASTEROID = { rMin: 12, rMax: 34, speedMax: 22, damage: 12 };
export const CACHE = { fuel: 22, resource: 12 };
export const ANOMALY_SCORE = 25;
export const PLANET_SCORE = 100;
export const WIN_TIME_BONUS = 600; // seconds counted toward the time bonus

// The log keeps the last entries; the HUD shows the newest six.
export const LOG_KEEP = 30;
export const LOG_SHOW = 6;
