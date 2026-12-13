// world.js — the place itself: dusk sky, a giant low moon, far mountains,
// layered water with moonlight and lantern reflections, and the wooden dock
// the angler stands on. Pure drawing; game.js owns everything that moves
// with intent. Coordinates are the canvas's own 1280x720.

export const VIEW = { w: 1280, h: 720, waterY: 468, dockY: 452, dockEndX: 442, anglerX: 330 };

/** Deterministic pseudo-random generator so the sky is the same every visit. */
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const rand = seeded(20261213);
const STARS = Array.from({ length: 170 }, () => ({
  x: rand() * VIEW.w, y: rand() * 400, r: 0.6 + rand() * 1.7, phase: rand() * Math.PI * 2,
}));
const CLOUDS = Array.from({ length: 7 }, (_, i) => ({
  x: rand() * VIEW.w, y: 46 + rand() * 170, scale: 0.7 + rand() * 1.3, speed: 2 + rand() * 4, i,
}));
const FIREFLIES = Array.from({ length: 26 }, () => ({
  x: 30 + rand() * 560, y: 300 + rand() * 190, phase: rand() * Math.PI * 2, drift: 8 + rand() * 22,
}));

/** Where the moon sits as the day runs out: it climbs and cools. */
export function moonAt(dayFrac) {
  return { x: 905 + dayFrac * 165, y: 252 - dayFrac * 78, r: 148 };
}

/** The two dock lanterns; the shop's brighter lantern widens their light. */
export function lanternsAt(level) {
  return [
    { x: 108, y: 352, radius: 130 + level * 55 },
    { x: 414, y: 330, radius: 150 + level * 70 },
  ];
}

function lerp(a, b, f) { return a + (b - a) * f; }

/** Mix two [r,g,b] colours. */
function mix(c1, c2, f) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], f))},${Math.round(lerp(c1[1], c2[1], f))},${Math.round(lerp(c1[2], c2[2], f))})`;
}

export function drawSky(ctx, t, dayFrac) {
  const { w, waterY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, mix([24, 30, 78], [7, 11, 38], dayFrac));
  sky.addColorStop(0.42, mix([38, 58, 112], [16, 28, 70], dayFrac));
  sky.addColorStop(0.72, mix([64, 104, 128], [28, 56, 92], dayFrac));
  sky.addColorStop(0.92, mix([214, 132, 74], [120, 78, 74], dayFrac));
  sky.addColorStop(1, mix([248, 176, 92], [150, 96, 78], dayFrac));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, waterY + 2);

  // Stars fade in as the dusk deepens.
  const starAlpha = 0.35 + dayFrac * 0.65;
  for (const star of STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(t * 1.7 + star.phase);
    ctx.globalAlpha = starAlpha * twinkle;
    ctx.fillStyle = '#fdf6dd';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawMoon(ctx, t, dayFrac);
  drawClouds(ctx, t, dayFrac);
  drawMountains(ctx, dayFrac);
}

function drawMoon(ctx, t, dayFrac) {
  const moon = moonAt(dayFrac);
  const halo = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.4, moon.x, moon.y, moon.r * 2.5);
  halo.addColorStop(0, 'rgba(255, 226, 160, 0.34)');
  halo.addColorStop(0.45, 'rgba(255, 205, 130, 0.13)');
  halo.addColorStop(1, 'rgba(255, 205, 130, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moon.x - moon.r * 2.5, moon.y - moon.r * 2.5, moon.r * 5, moon.r * 5);

  const face = ctx.createRadialGradient(
    moon.x - moon.r * 0.35, moon.y - moon.r * 0.4, moon.r * 0.15,
    moon.x, moon.y, moon.r,
  );
  face.addColorStop(0, '#fffbe9');
  face.addColorStop(0.62, '#ffeec2');
  face.addColorStop(0.9, '#f6d894');
  face.addColorStop(1, '#e8bd72');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.fill();

  // Soft maria and craters, kept pale so the moon stays a lantern, not a map.
  ctx.save();
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(196, 154, 92, 0.10)';
  const patches = [[-0.42, -0.3, 0.34], [0.28, -0.48, 0.26], [0.44, 0.22, 0.3], [-0.16, 0.44, 0.24], [0.05, 0.02, 0.18]];
  for (const [dx, dy, rr] of patches) {
    ctx.beginPath();
    ctx.arc(moon.x + dx * moon.r, moon.y + dy * moon.r, rr * moon.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 244, 0.16)';
  ctx.beginPath();
  ctx.arc(moon.x - moon.r * 0.45, moon.y - moon.r * 0.5, moon.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A slow ring of mist crossing the moon's lower edge.
  ctx.fillStyle = 'rgba(24, 34, 72, 0.11)';
  for (let i = 0; i < 3; i++) {
    const y = moon.y + moon.r * (0.42 + i * 0.2);
    const x = moon.x + Math.sin(t * 0.07 + i * 2.1) * 46;
    ctx.beginPath();
    ctx.ellipse(x, y, moon.r * (0.95 - i * 0.16), 13 - i * 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClouds(ctx, t, dayFrac) {
  for (const cloud of CLOUDS) {
    const x = ((cloud.x + t * cloud.speed) % (VIEW.w + 420)) - 210;
    const warm = cloud.y > 150;
    ctx.fillStyle = warm
      ? `rgba(255, 178, 112, ${0.16 - dayFrac * 0.06})`
      : `rgba(30, 42, 88, ${0.5})`;
    const s = cloud.scale;
    ctx.beginPath();
    ctx.ellipse(x, cloud.y, 118 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 62 * s, cloud.y + 8 * s, 72 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 70 * s, cloud.y + 7 * s, 80 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 6 * s, cloud.y - 14 * s, 66 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMountains(ctx, dayFrac) {
  const { w, waterY } = VIEW;
  const layers = [
    { base: waterY - 86, amp: 74, color: mix([58, 76, 122], [30, 42, 84], dayFrac), seed: 7 },
    { base: waterY - 34, amp: 52, color: mix([34, 54, 92], [17, 28, 58], dayFrac), seed: 19 },
  ];
  for (const layer of layers) {
    const r = seeded(layer.seed);
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, waterY);
    let x = -40;
    while (x < w + 80) {
      const peakX = x + 90 + r() * 150;
      ctx.lineTo(peakX, layer.base - r() * layer.amp);
      ctx.lineTo(peakX + 70 + r() * 110, layer.base + r() * 16);
      x = peakX + 70 + r() * 60;
    }
    ctx.lineTo(w, waterY);
    ctx.closePath();
    ctx.fill();
  }
  // A far shore of pine silhouettes on the right, under the moon.
  ctx.fillStyle = mix([18, 38, 54], [9, 20, 36], dayFrac);
  const r = seeded(41);
  for (let x = 760; x < w + 20; x += 17 + r() * 15) {
    const hgt = 34 + r() * 44;
    ctx.beginPath();
    ctx.moveTo(x, waterY);
    ctx.lineTo(x + 9, waterY - hgt);
    ctx.lineTo(x + 18, waterY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(740, waterY - 7, w - 740, 8);
}

export function drawWater(ctx, t, dayFrac, lanternLevel) {
  const { w, h, waterY } = VIEW;
  const sea = ctx.createLinearGradient(0, waterY, 0, h);
  sea.addColorStop(0, mix([44, 102, 118], [22, 58, 84], dayFrac));
  sea.addColorStop(0.16, mix([26, 76, 102], [14, 42, 70], dayFrac));
  sea.addColorStop(0.55, mix([14, 48, 78], [8, 26, 54], dayFrac));
  sea.addColorStop(1, '#061631');
  ctx.fillStyle = sea;
  ctx.fillRect(0, waterY, w, h - waterY);

  drawMoonReflection(ctx, t, dayFrac);
  for (const lantern of lanternsAt(lanternLevel)) drawLanternReflection(ctx, t, lantern);

  // Layered wave strokes, nearer rows longer and brighter.
  for (let row = 0; row < 9; row++) {
    const y = waterY + 12 + row * 27;
    const depth = row / 8;
    ctx.strokeStyle = `rgba(190, 232, 230, ${0.05 + depth * 0.13})`;
    ctx.lineWidth = 1.4 + depth * 1.6;
    ctx.beginPath();
    for (let x = -20; x <= w + 20; x += 26) {
      const yy = y + Math.sin(x * 0.018 + t * (0.9 + depth) + row * 1.7) * (2 + depth * 3.4);
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // The bright skin of the surface itself.
  const skin = ctx.createLinearGradient(0, 0, w, 0);
  skin.addColorStop(0, 'rgba(255, 196, 110, 0.55)');
  skin.addColorStop(0.4, 'rgba(170, 230, 225, 0.5)');
  skin.addColorStop(0.78, 'rgba(255, 230, 170, 0.85)');
  skin.addColorStop(1, 'rgba(190, 225, 235, 0.5)');
  ctx.strokeStyle = skin;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 16) {
    const y = waterY + Math.sin(x * 0.02 + t * 1.6) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawMoonReflection(ctx, t, dayFrac) {
  const moon = moonAt(dayFrac);
  const { waterY, h } = VIEW;
  for (let i = 0; i < 46; i++) {
    const f = i / 45;
    const y = waterY + 8 + f * (h - waterY - 22);
    const spread = 26 + f * 150;
    const wobble = Math.sin(t * 2.1 + i * 1.63) * (7 + f * 26);
    const len = (14 + ((i * 37) % 40)) * (0.55 + f);
    ctx.fillStyle = `rgba(255, 224, 158, ${0.34 * (1 - f * 0.72)})`;
    const x = moon.x + wobble - spread / 2 + ((i * 53) % Math.max(20, spread));
    ctx.beginPath();
    ctx.ellipse(x, y, len / 2, 1.7 + f * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLanternReflection(ctx, t, lantern) {
  const { waterY } = VIEW;
  for (let i = 0; i < 22; i++) {
    const f = i / 21;
    const y = waterY + 7 + f * 120;
    const wobble = Math.sin(t * 2.6 + i * 2.2 + lantern.x) * (4 + f * 17);
    ctx.fillStyle = `rgba(255, 183, 92, ${0.3 * (1 - f)})`;
    ctx.beginPath();
    ctx.ellipse(lantern.x + 26 + wobble, y, 9 + f * 22, 1.8 + f * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Expanding rings where something touched the water. */
export function drawRipples(ctx, ripples) {
  for (const ripple of ripples) {
    if (ripple.age < 0) continue;
    const f = Math.min(1, ripple.age / ripple.life);
    const radius = 6 + f * ripple.size;
    ctx.strokeStyle = `rgba(220, 245, 240, ${(1 - f) * 0.55})`;
    ctx.lineWidth = 2 - f * 1.2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, VIEW.waterY + 3, radius, radius * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Droplets thrown up by a splash, a leap or a thrashing fish. */
export function drawDroplets(ctx, droplets) {
  for (const d of droplets) {
    ctx.fillStyle = `rgba(225, 248, 246, ${Math.max(0, 0.9 - d.age * 1.1)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawDock(ctx, t, lanternLevel) {
  const { dockY, dockEndX, waterY } = VIEW;
  // Posts going down into the dark water, with their reflections.
  ctx.fillStyle = '#1c1410';
  for (const x of [26, 150, 282, 408]) {
    ctx.fillRect(x, dockY + 8, 17, 150);
    ctx.fillStyle = 'rgba(20, 16, 14, 0.4)';
    ctx.fillRect(x + 2, waterY + 26, 13, 92);
    ctx.fillStyle = '#1c1410';
  }
  // Cross braces.
  ctx.strokeStyle = 'rgba(16, 11, 9, 0.9)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(34, dockY + 118); ctx.lineTo(158, dockY + 26);
  ctx.moveTo(290, dockY + 118); ctx.lineTo(416, dockY + 26);
  ctx.stroke();

  // Planks: warm boards catching the lantern light, gaps between them.
  for (let x = -8; x < dockEndX; x += 46) {
    const warm = 0.55 + 0.45 * Math.max(0, 1 - Math.abs(x - 400) / 430);
    const board = ctx.createLinearGradient(x, dockY - 14, x, dockY + 14);
    board.addColorStop(0, mix([122, 82, 50], [196, 138, 78], warm));
    board.addColorStop(1, '#3d2716');
    ctx.fillStyle = board;
    ctx.fillRect(x + 2, dockY - 13, 42, 25);
    ctx.fillStyle = 'rgba(30, 18, 10, 0.55)';
    ctx.fillRect(x + 2, dockY + 8, 42, 4);
    ctx.fillStyle = 'rgba(255, 220, 170, 0.5)';
    ctx.fillRect(x + 6, dockY - 11, 3, 3);
    ctx.fillRect(x + 36, dockY - 11, 3, 3);
  }
  ctx.fillStyle = '#2a1a0f';
  ctx.fillRect(-8, dockY + 12, dockEndX + 14, 12);

  // A crate, a bucket and a coiled rope: the dock is somebody's workplace.
  drawCrate(ctx, 52, dockY - 13);
  drawBucket(ctx, 196, dockY - 13);
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(258, dockY - 16 - i * 4, 26 - i * 5, 7 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const lantern of lanternsAt(lanternLevel)) drawLantern(ctx, t, lantern);
  drawFireflies(ctx, t);
}

function drawCrate(ctx, x, groundY) {
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(x, groundY - 52, 62, 52);
  ctx.strokeStyle = '#33200f';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, groundY - 50, 58, 48);
  ctx.beginPath();
  ctx.moveTo(x + 2, groundY - 50); ctx.lineTo(x + 60, groundY - 2);
  ctx.moveTo(x + 60, groundY - 50); ctx.lineTo(x + 2, groundY - 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 205, 140, 0.35)';
  ctx.fillRect(x, groundY - 52, 62, 5);
}

function drawBucket(ctx, x, groundY) {
  const body = ctx.createLinearGradient(x, groundY - 44, x + 46, groundY);
  body.addColorStop(0, '#7d8b96');
  body.addColorStop(0.5, '#4c5a66');
  body.addColorStop(1, '#2c3842');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x, groundY - 42);
  ctx.lineTo(x + 46, groundY - 42);
  ctx.lineTo(x + 40, groundY);
  ctx.lineTo(x + 6, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a8d8dc';
  ctx.beginPath();
  ctx.ellipse(x + 23, groundY - 42, 23, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#93a5b1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 23, groundY - 42, 22, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
}

function drawLantern(ctx, t, lantern) {
  const { dockY } = VIEW;
  const flicker = 0.9 + 0.1 * Math.sin(t * 11 + lantern.x) + 0.05 * Math.sin(t * 23 + lantern.x * 2);
  // Post and curved arm.
  ctx.strokeStyle = '#191008';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(lantern.x - 34, dockY - 10);
  ctx.lineTo(lantern.x - 34, lantern.y - 34);
  ctx.quadraticCurveTo(lantern.x - 34, lantern.y - 62, lantern.x, lantern.y - 56);
  ctx.stroke();

  // The pool of light it throws over dock and water.
  const glow = ctx.createRadialGradient(lantern.x, lantern.y, 6, lantern.x, lantern.y, lantern.radius * flicker);
  glow.addColorStop(0, 'rgba(255, 205, 120, 0.5)');
  glow.addColorStop(0.35, 'rgba(255, 176, 92, 0.20)');
  glow.addColorStop(1, 'rgba(255, 176, 92, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lantern.x, lantern.y, lantern.radius * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Hanging lantern body: cap, glass, flame, base.
  ctx.strokeStyle = '#120b06';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lantern.x, lantern.y - 56);
  ctx.lineTo(lantern.x, lantern.y - 30);
  ctx.stroke();
  ctx.fillStyle = '#241407';
  ctx.beginPath();
  ctx.moveTo(lantern.x - 17, lantern.y - 18);
  ctx.lineTo(lantern.x, lantern.y - 34);
  ctx.lineTo(lantern.x + 17, lantern.y - 18);
  ctx.closePath();
  ctx.fill();
  const glass = ctx.createRadialGradient(lantern.x, lantern.y, 2, lantern.x, lantern.y, 20);
  glass.addColorStop(0, '#fff6d8');
  glass.addColorStop(0.55, '#ffd98a');
  glass.addColorStop(1, '#e08a2e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(lantern.x - 13, lantern.y - 18);
  ctx.lineTo(lantern.x + 13, lantern.y - 18);
  ctx.lineTo(lantern.x + 10, lantern.y + 16);
  ctx.lineTo(lantern.x - 10, lantern.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(36, 20, 7, 0.9)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lantern.x, lantern.y - 18); ctx.lineTo(lantern.x, lantern.y + 16);
  ctx.stroke();
  // Flame.
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.ellipse(lantern.x + Math.sin(t * 9 + lantern.x) * 1.6, lantern.y + 2, 4.4, 9 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241407';
  ctx.fillRect(lantern.x - 12, lantern.y + 16, 24, 6);
}

function drawFireflies(ctx, t) {
  for (const fly of FIREFLIES) {
    const x = fly.x + Math.sin(t * 0.4 + fly.phase) * fly.drift;
    const y = fly.y + Math.cos(t * 0.55 + fly.phase * 1.7) * 14;
    const pulse = Math.max(0, Math.sin(t * 1.4 + fly.phase * 3));
    if (pulse < 0.25) continue;
    ctx.fillStyle = `rgba(255, 236, 150, ${pulse * 0.85})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 220, 120, ${pulse * 0.18})`;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}
