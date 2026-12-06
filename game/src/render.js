// Sabuk Kala — everything drawn: starfield, star, planets, stations,
// asteroids, caches, anomalies, the ship, and the HUD (fuel, hull, resources,
// score, timer, log, minimap) plus the title / win / game-over screens.
// Canvas only; no images, no network.
import { VIEW, WORLD, SHIP, SCAN, STAR, RESOURCES, LOG_SHOW } from './config.js';
import { planetPosition } from './world.js';

const TAU = Math.PI * 2;

/** Camera that follows the ship, clamped to the world. */
export function createCamera() {
  return {
    x: 0, y: 0,
    update(ship) {
      this.x = Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2));
      this.y = Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2));
    },
    toWorld(sx, sy) { return { x: sx + this.x, y: sy + this.y }; },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function drawStarfield(ctx, cam, world) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of world.stars) {
    const x = s.x - cam.x, y = s.y - cam.y;
    if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
    const a = 0.35 + 0.3 * Math.sin(world.time * 1.5 + s.tw);
    ctx.fillStyle = `rgba(220,230,255,${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, TAU);
    ctx.fill();
  }
  // A faint nebula wash, fixed in world space.
  const neb = ctx.createRadialGradient(2600 - cam.x, 600 - cam.y, 50, 2600 - cam.x, 600 - cam.y, 700);
  neb.addColorStop(0, 'rgba(90,60,160,0.10)');
  neb.addColorStop(1, 'rgba(90,60,160,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawStar(ctx, cam, world) {
  const x = STAR.x - cam.x, y = STAR.y - cam.y;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, STAR.radius * 2.2);
  glow.addColorStop(0, 'rgba(255,220,120,0.55)');
  glow.addColorStop(0.5, 'rgba(255,160,60,0.18)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, STAR.radius * 2.2, 0, TAU); ctx.fill();
  const body = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, STAR.radius);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#ff7b2f');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, STAR.radius, 0, TAU); ctx.fill();
  // Heat warning ring.
  ctx.strokeStyle = 'rgba(255,90,40,0.35)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, STAR.heatRadius, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'ARUNIKA — JANGAN TERLALU DEKAT', x, y - STAR.heatRadius - 10, '12px sans-serif', 'rgba(255,140,80,0.8)', 'center');
}

function drawPlanet(ctx, cam, world, p) {
  const pos = planetPosition(p, world.time);
  const x = pos.x - cam.x, y = pos.y - cam.y;
  if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
  if (p.rings) {
    ctx.strokeStyle = 'rgba(220,190,90,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.7, p.r * 0.5, -0.4, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,190,90,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.95, p.r * 0.62, -0.4, 0, TAU); ctx.stroke();
  }
  const g = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.35, p.r * 0.1, x, y, p.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, p.color);
  g.addColorStop(1, '#101018');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill();
  // Craters / patches, seeded by the planet's angle so they stay put.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const n = 5;
  for (let i = 0; i < n; i += 1) {
    const a = p.angle * 7 + i * 2.4;
    const cx = x + Math.cos(a) * p.r * 0.45, cy = y + Math.sin(a) * p.r * 0.45;
    ctx.beginPath(); ctx.arc(cx, cy, p.r * 0.16, 0, TAU); ctx.fill();
  }
  // Surveyed marker.
  if (p.surveyed) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, p.r + 10, 0, TAU); ctx.stroke();
    if (y - p.r - 16 >= 70) text(ctx, '✓ TERSURVEI', x, y - p.r - 16, 'bold 12px sans-serif', '#7dff9a', 'center');
  } else {
    if (y - p.r - 12 >= 70) text(ctx, p.name, x, y - p.r - 12, 'bold 14px sans-serif', '#ffffff', 'center');
    if (y + p.r + 20 >= 70) text(ctx, `${RESOURCES[p.kind].label} • belum disurvei`, x, y + p.r + 20, '12px sans-serif', 'rgba(255,255,255,0.75)', 'center');
  }
  // Scan ring while scanning.
  if (world.scan.target === p.id) {
    const frac = world.scan.progress;
    ctx.strokeStyle = '#7dd7ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, p.r + 22, -Math.PI / 2, -Math.PI / 2 + frac * TAU); ctx.stroke();
    if (y + p.r + 38 >= 70) text(ctx, `MEMINDAI ${Math.round(frac * 100)}%`, x, y + p.r + 38, 'bold 13px sans-serif', '#7dd7ff', 'center');
  }
}

function drawStation(ctx, cam, s, label) {
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.fillStyle = '#1d2b3a';
  ctx.strokeStyle = '#8fb8d8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, s.r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8fb8d8';
  ctx.fillRect(x - 4, y - s.r - 16, 8, 16);
  ctx.fillRect(x - s.r - 16, y - 4, 16, 8);
  ctx.fillRect(x + s.r, y - 4, 16, 8);
  text(ctx, s.name, x, y - s.r - 22, 'bold 13px sans-serif', '#cfe6f5', 'center');
  if (label) text(ctx, label, x, y + s.r + 20, '12px sans-serif', 'rgba(207,230,245,0.8)', 'center');
}

function drawAsteroid(ctx, cam, a, time) {
  const x = a.x - cam.x, y = a.y - cam.y;
  if (x < -50 || x > VIEW.width + 50 || y < -50 || y > VIEW.height + 50) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#6b6259';
  ctx.strokeStyle = '#3f3a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const n = 8;
  for (let i = 0; i < n; i += 1) {
    const ang = (i / n) * TAU;
    const rad = a.r * (0.78 + 0.22 * Math.sin(a.seed * 13 + i * 2.7));
    const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.arc(-a.r * 0.25, -a.r * 0.2, a.r * 0.22, 0, TAU); ctx.fill();
  ctx.restore();
  void time;
}

function drawCache(ctx, cam, c, time) {
  if (c.taken) return;
  const bob = Math.sin(time * 2 + c.bob) * 4;
  const x = c.x - cam.x, y = c.y - cam.y + bob;
  if (x < -30 || x > VIEW.width + 30 || y < -30 || y > VIEW.height + 30) return;
  ctx.fillStyle = c.kind === 'fuel' ? '#ffd23f' : RESOURCES[c.kind].color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-8, -8, 16, 16);
  ctx.strokeRect(-8, -8, 16, 16);
  ctx.restore();
  text(ctx, c.kind === 'fuel' ? 'BBM' : RESOURCES[c.kind].label.toUpperCase(), x, y + 24, '10px sans-serif', 'rgba(255,255,255,0.85)', 'center');
}

function drawAnomaly(ctx, cam, an, time) {
  if (an.found || !an.revealed) return;
  const bob = Math.sin(time * 1.6 + an.bob) * 5;
  const x = an.x - cam.x, y = an.y - cam.y + bob;
  if (x < -30 || x > VIEW.width + 30 || y < -30 || y > VIEW.height + 30) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3 + an.bob);
  ctx.strokeStyle = `rgba(190,140,255,${0.5 + pulse * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 16 + pulse * 6, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#be8cff';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
  text(ctx, '? ANOMALI', x, y - 26, 'bold 11px sans-serif', '#d9b8ff', 'center');
}

function drawShip(ctx, cam, world) {
  const ship = world.ship;
  const x = ship.x - cam.x, y = ship.y - cam.y;
  // Nav target marker.
  if (world.navTarget) {
    const nx = world.navTarget.x - cam.x, ny = world.navTarget.y - cam.y;
    ctx.strokeStyle = 'rgba(125,215,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(nx, ny, 12, 0, TAU); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(nx - 18, ny); ctx.lineTo(nx - 6, ny);
    ctx.moveTo(nx + 6, ny); ctx.lineTo(nx + 18, ny);
    ctx.moveTo(nx, ny - 18); ctx.lineTo(nx, ny - 6);
    ctx.moveTo(nx, ny + 6); ctx.lineTo(nx, ny + 18);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // Thrust flame.
  if (ship.thrusting && ship.fuel > 0) {
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius, 6);
    ctx.lineTo(-SHIP.radius - fl, 0);
    ctx.lineTo(-SHIP.radius, -6);
    ctx.closePath(); ctx.fill();
  }
  // Hull: a swept survey ship silhouette.
  ctx.fillStyle = '#dfe8f2';
  ctx.strokeStyle = '#5a6b7d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius, 10);
  ctx.lineTo(-SHIP.radius + 5, 0);
  ctx.lineTo(-SHIP.radius, -10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3fa9f5';
  ctx.beginPath(); ctx.arc(2, 0, 4, 0, TAU); ctx.fill();
  ctx.restore();
  // Docked glow.
  if (world.docked) {
    ctx.strokeStyle = 'rgba(125,255,154,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, SHIP.radius + 12, 0, TAU); ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { rr(ctx, x, y, Math.max(6, w * frac), h, 4); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 4); ctx.stroke();
}

function drawHud(ctx, world) {
  const ship = world.ship;
  // Top bar.
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  text(ctx, 'SABUK KALA', 16, 26, 'bold 20px sans-serif', '#ffffff');
  text(ctx, 'Kapal Survei Arunika', 16, 46, '12px sans-serif', 'rgba(255,255,255,0.7)');
  // Fuel + hull.
  text(ctx, 'BAHAN BAKAR', 250, 22, '11px sans-serif', '#9fb4c8');
  bar(ctx, 250, 28, 170, 12, ship.fuel / SHIP.fuelMax, ship.fuel < 25 ? '#ff5a4e' : '#ffd23f', '#1c2733');
  text(ctx, `${Math.round(ship.fuel)}`, 426, 40, 'bold 12px sans-serif', '#ffffff');
  text(ctx, 'LAMBUNG', 470, 22, '11px sans-serif', '#9fb4c8');
  bar(ctx, 470, 28, 170, 12, ship.hull / SHIP.hullMax, ship.hull < 30 ? '#ff5a4e' : '#4cbb6a', '#1c2733');
  text(ctx, `${Math.round(ship.hull)}`, 646, 40, 'bold 12px sans-serif', '#ffffff');
  // Resources.
  let rx = 700;
  for (const key of ['air', 'logam', 'gas']) {
    text(ctx, RESOURCES[key].label.toUpperCase(), rx, 22, '11px sans-serif', '#9fb4c8');
    text(ctx, String(world.resources[key]), rx, 42, 'bold 16px sans-serif', RESOURCES[key].color);
    rx += 74;
  }
  // Score, surveyed, timer.
  const m = Math.floor(world.time / 60);
  const s = Math.floor(world.time % 60).toString().padStart(2, '0');
  text(ctx, `SKOR ${world.score}`, 940, 26, 'bold 16px sans-serif', '#ffffff');
  text(ctx, `Tersurvei ${world.surveyed}/6   ${m}:${s}`, 940, 46, '12px sans-serif', 'rgba(255,255,255,0.75)');
  // Log panel (bottom left).
  const lx = 16, ly = VIEW.height - 24 - LOG_SHOW * 20 - 30;
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  rr(ctx, lx - 8, ly - 8, 470, LOG_SHOW * 20 + 34, 8); ctx.fill();
  text(ctx, 'LOG PENEMUAN', lx, ly + 12, 'bold 12px sans-serif', '#ffd23f');
  const lines = world.log.slice(-LOG_SHOW);
  lines.forEach((line, i) => {
    text(ctx, line, lx, ly + 34 + i * 20, '12px monospace', 'rgba(230,240,255,0.9)');
  });
  // Minimap (bottom right).
  const mw = 190, mh = 134, mx = VIEW.width - mw - 16, my = VIEW.height - mh - 16;
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  rr(ctx, mx - 6, my - 6, mw + 12, mh + 12, 8); ctx.fill();
  const sx = mw / WORLD.width, sy = mh / WORLD.height;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(mx + STAR.x * sx, my + STAR.y * sy, 4, 0, TAU); ctx.fill();
  for (const p of world.planets) {
    const pos = planetPosition(p, world.time);
    ctx.fillStyle = p.surveyed ? '#7dff9a' : p.color;
    ctx.beginPath(); ctx.arc(mx + pos.x * sx, my + pos.y * sy, p.surveyed ? 4 : 3, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#8fb8d8';
  for (const st of world.stations) {
    ctx.fillRect(mx + st.x * sx - 2, my + st.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3.5, 0, TAU); ctx.fill();
  text(ctx, 'PETA', mx, my - 10, 'bold 11px sans-serif', '#9fb4c8');
  // Controls hint.
  text(ctx, 'WASD / panah: dorong & belok   •   Spasi: rem   •   Klik: tuju navigasi   •   M: bisu', VIEW.width / 2, VIEW.height - 8, '12px sans-serif', 'rgba(255,255,255,0.55)', 'center');
}

function drawCenter(ctx, lines, accent) {
  ctx.fillStyle = 'rgba(3,6,14,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  let y = 250;
  for (const line of lines) {
    text(ctx, line.s, VIEW.width / 2, y, line.font, line.color ?? '#ffffff', 'center');
    y += line.gap;
  }
  void accent;
}

export function render(ctx, world, cam) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawStarfield(ctx, cam, world);
  drawStar(ctx, cam, world);
  for (const p of world.planets) drawPlanet(ctx, cam, world, p);
  drawStation(ctx, cam, world.stations[0], 'Isi BBM + perbaiki');
  drawStation(ctx, cam, world.stations[1], 'Menandai anomali');
  for (const a of world.asteroids) drawAsteroid(ctx, cam, a, world.time);
  for (const c of world.caches) drawCache(ctx, cam, c, world.time);
  for (const an of world.anomalies) drawAnomaly(ctx, cam, an, world.time);
  drawShip(ctx, cam, world);
  drawHud(ctx, world);

  if (world.state === 'title') {
    drawCenter(ctx, [
      { s: 'SABUK KALA', font: 'bold 54px sans-serif', gap: 64 },
      { s: 'Survei enam planet di sabuk Arunika — sebelum bahan bakar habis.', font: '18px sans-serif', color: 'rgba(255,255,255,0.85)', gap: 30 },
      { s: 'Terbang mendekat dan melambat untuk memindai. Hindari asteroid dan panas bintang.', font: '16px sans-serif', color: 'rgba(255,255,255,0.7)', gap: 30 },
      { s: 'WASD / panah untuk terbang  •  Spasi rem  •  Klik untuk navigasi otomatis', font: '15px sans-serif', color: '#ffd23f', gap: 44 },
      { s: 'Tekan Enter atau klik untuk meluncur', font: 'bold 18px sans-serif', color: '#7dff9a', gap: 0 },
    ]);
  } else if (world.state === 'win') {
    drawCenter(ctx, [
      { s: 'MISI SELESAI', font: 'bold 48px sans-serif', color: '#7dff9a', gap: 56 },
      { s: 'Enam planet tersurvei. Peta Sabuk Kala kini lengkap.', font: '18px sans-serif', color: 'rgba(255,255,255,0.9)', gap: 34 },
      { s: `Skor akhir: ${world.score}   •   Air ${world.resources.air}   •   Logam ${world.resources.logam}   •   Gas ${world.resources.gas}`, font: '16px sans-serif', color: '#ffffff', gap: 40 },
      { s: 'Tekan R untuk terbang lagi', font: '15px sans-serif', color: '#ffd23f', gap: 0 },
    ]);
  } else if (world.state === 'over') {
    drawCenter(ctx, [
      { s: 'MISI GAGAL', font: 'bold 48px sans-serif', color: '#ff5a4e', gap: 56 },
      { s: world.overReason, font: '18px sans-serif', color: 'rgba(255,255,255,0.9)', gap: 34 },
      { s: `Skor: ${world.score}   •   Planet tersurvei: ${world.surveyed}/6`, font: '16px sans-serif', color: '#ffffff', gap: 40 },
      { s: 'Tekan R untuk mencoba lagi', font: '15px sans-serif', color: '#ffd23f', gap: 0 },
    ]);
  }
}
