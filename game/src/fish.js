// fish.js — drawing a fish worth looking at, and the small behaviours that
// make the water feel inhabited. A fish is drawn in local space: head toward
// +x, tail toward -x, then placed, rotated and flipped by the caller.

/**
 * Draw one fish.
 * opts: { x, y, length, angle, flip, phase, species, silhouette, alpha }
 * `phase` drives the tail wiggle; `silhouette` renders the dark shape seen
 * cruising under the surface before it commits to the lure.
 */
export function drawFish(ctx, opts) {
  const { x, y, length: L, species } = opts;
  const angle = opts.angle ?? 0;
  const flip = opts.flip ?? 1;
  const phase = opts.phase ?? 0;
  const silhouette = opts.silhouette ?? false;
  const alpha = opts.alpha ?? 1;
  const eel = species.pattern === 'eel';
  const H = L * (eel ? 0.17 : species.pattern === 'leviathan' ? 0.36 : 0.34);
  const wiggle = Math.sin(phase) * L * 0.055;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, flip);
  ctx.globalAlpha = alpha;

  if (!silhouette && species.glow > 0) {
    ctx.shadowColor = species.body[1];
    ctx.shadowBlur = 26 * species.glow;
  }

  drawTailFin(ctx, L, H, wiggle, species, silhouette);
  drawDorsalFin(ctx, L, H, species, silhouette);

  // Body: a plump teardrop, blunt at the head, tapering to the tail stock.
  const bodyPath = new Path2D();
  bodyPath.moveTo(L * 0.5, 0);
  bodyPath.bezierCurveTo(L * 0.34, -H * 0.58, L * 0.02, -H * 0.62, -L * 0.3, -H * 0.3);
  bodyPath.bezierCurveTo(-L * 0.42, -H * 0.16, -L * 0.46, -H * 0.07, -L * 0.48, 0);
  bodyPath.bezierCurveTo(-L * 0.46, H * 0.09, -L * 0.4, H * 0.2, -L * 0.28, H * 0.34);
  bodyPath.bezierCurveTo(L * 0.04, H * 0.62, L * 0.36, H * 0.54, L * 0.5, 0);
  bodyPath.closePath();

  if (silhouette) {
    ctx.fillStyle = 'rgba(8, 26, 48, 0.78)';
    ctx.fill(bodyPath);
    ctx.restore();
    return;
  }

  const skin = ctx.createLinearGradient(0, -H * 0.62, 0, H * 0.62);
  skin.addColorStop(0, species.body[2]);
  skin.addColorStop(0.34, species.body[1]);
  skin.addColorStop(0.62, species.body[0]);
  skin.addColorStop(0.86, species.belly);
  skin.addColorStop(1, species.belly);
  ctx.fillStyle = skin;
  ctx.fill(bodyPath);
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.clip(bodyPath);
  drawPattern(ctx, L, H, species);
  // Wet sheen along the back, as if moonlight were sliding off it.
  const sheen = ctx.createLinearGradient(0, -H * 0.62, 0, H * 0.1);
  sheen.addColorStop(0, 'rgba(255, 250, 225, 0.5)');
  sheen.addColorStop(1, 'rgba(255, 250, 225, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-L * 0.5, -H * 0.62, L, H * 0.74);
  ctx.restore();

  ctx.strokeStyle = 'rgba(10, 24, 40, 0.35)';
  ctx.lineWidth = Math.max(1.2, L * 0.008);
  ctx.stroke(bodyPath);

  drawPectoralFin(ctx, L, H, phase, species);
  drawHead(ctx, L, H, species);
  ctx.restore();
}

function drawTailFin(ctx, L, H, wiggle, species, silhouette) {
  const rootX = -L * 0.44;
  const tipX = -L * 0.68;
  const spread = H * (species.pattern === 'eel' ? 0.55 : 0.95);
  ctx.fillStyle = silhouette ? 'rgba(8, 26, 48, 0.78)' : species.fin;
  ctx.globalAlpha *= silhouette ? 1 : 0.92;
  ctx.beginPath();
  ctx.moveTo(rootX, 0);
  ctx.quadraticCurveTo(tipX + L * 0.06, -spread * 0.55 + wiggle, tipX, -spread + wiggle);
  ctx.quadraticCurveTo(tipX + L * 0.1, wiggle * 0.6, tipX, spread + wiggle);
  ctx.quadraticCurveTo(tipX + L * 0.06, spread * 0.55 + wiggle, rootX, 0);
  ctx.closePath();
  ctx.fill();
  if (!silhouette) {
    // Fin rays.
    ctx.strokeStyle = 'rgba(20, 40, 60, 0.28)';
    ctx.lineWidth = Math.max(1, L * 0.006);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(rootX, 0);
      ctx.quadraticCurveTo(tipX + L * 0.08, i * spread * 0.3 + wiggle, tipX + L * 0.015, i * spread * 0.48 + wiggle);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawDorsalFin(ctx, L, H, species, silhouette) {
  if (species.pattern === 'eel') return;
  ctx.fillStyle = silhouette ? 'rgba(8, 26, 48, 0.78)' : species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.24, -H * 0.42);
  ctx.quadraticCurveTo(-L * 0.02, -H * 0.98, L * 0.16, -H * 0.52);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.44, -L * 0.24, -H * 0.42);
  ctx.closePath();
  ctx.fill();
}

function drawPectoralFin(ctx, L, H, phase, species) {
  const flap = Math.sin(phase * 1.4) * 0.16;
  ctx.save();
  ctx.translate(L * 0.22, H * 0.18);
  ctx.rotate(0.7 + flap);
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.13, H * 0.1, -L * 0.17, H * 0.42);
  ctx.quadraticCurveTo(-L * 0.05, H * 0.34, L * 0.02, H * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHead(ctx, L, H, species) {
  // Gill curve.
  ctx.strokeStyle = 'rgba(12, 30, 48, 0.4)';
  ctx.lineWidth = Math.max(1.4, L * 0.01);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.42, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  // Mouth, slightly open: it was about to eat something.
  ctx.strokeStyle = 'rgba(40, 16, 12, 0.75)';
  ctx.lineWidth = Math.max(1.6, L * 0.012);
  ctx.beginPath();
  ctx.arc(L * 0.47, H * 0.08, L * 0.045, Math.PI * 0.55, Math.PI * 1.35);
  ctx.stroke();
  // Eye with a lantern-light catch.
  const eyeR = Math.max(2.6, L * 0.032);
  ctx.fillStyle = '#fdf8e8';
  ctx.beginPath();
  ctx.arc(L * 0.36, -H * 0.16, eyeR * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#101c2c';
  ctx.beginPath();
  ctx.arc(L * 0.375, -H * 0.16, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.39, -H * 0.2, eyeR * 0.38, 0, Math.PI * 2);
  ctx.fill();
  if (species.pattern === 'leviathan') {
    // A pale brow ridge: this one has seen many docks.
    ctx.strokeStyle = 'rgba(240, 248, 246, 0.8)';
    ctx.lineWidth = Math.max(2, L * 0.014);
    ctx.beginPath();
    ctx.arc(L * 0.36, -H * 0.24, eyeR * 1.9, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
  }
}

/** The markings that make each species read as itself at thumbnail size. */
function drawPattern(ctx, L, H, species) {
  const dark = 'rgba(14, 34, 54, 0.34)';
  const light = 'rgba(255, 252, 235, 0.55)';
  switch (species.pattern) {
    case 'bars': {
      ctx.fillStyle = dark;
      for (let i = 0; i < 5; i++) {
        const x = L * (0.24 - i * 0.15);
        ctx.beginPath();
        ctx.ellipse(x, 0, L * 0.035, H * 0.52, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'spots': {
      ctx.fillStyle = 'rgba(120, 44, 8, 0.45)';
      const spots = [[0.18, -0.2], [0.02, 0.05], [-0.14, -0.24], [-0.28, 0.02], [0.3, 0.12], [-0.05, -0.34]];
      for (const [fx, fy] of spots) {
        ctx.beginPath();
        ctx.arc(fx * L, fy * H, L * 0.028, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'scales': {
      ctx.strokeStyle = 'rgba(255, 244, 255, 0.4)';
      ctx.lineWidth = Math.max(1.1, L * 0.007);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
          const x = L * (0.3 - col * 0.11) + (row % 2) * L * 0.05;
          const y = H * (-0.34 + row * 0.22);
          ctx.beginPath();
          ctx.arc(x, y, L * 0.052, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        }
      }
      break;
    }
    case 'stars': {
      ctx.fillStyle = light;
      const stars = [[0.2, 0.18], [0.05, 0.3], [-0.1, 0.14], [-0.24, 0.28], [0.3, 0.02], [-0.02, -0.05]];
      for (const [fx, fy] of stars) drawSparkle(ctx, fx * L, fy * H, L * 0.035);
      break;
    }
    case 'koi': {
      // Cream body, gold and ember patches, like lamplight through glass.
      const patches = [
        [0.22, -0.18, 0.13, 'rgba(244, 201, 93, 0.85)'],
        [-0.02, 0.1, 0.16, 'rgba(232, 116, 44, 0.75)'],
        [-0.26, -0.12, 0.11, 'rgba(244, 201, 93, 0.8)'],
        [0.38, 0.08, 0.08, 'rgba(232, 116, 44, 0.7)'],
      ];
      for (const [fx, fy, fr, color] of patches) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(fx * L, fy * H, fr * L, fr * L * 0.62, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'eel': {
      ctx.fillStyle = 'rgba(216, 255, 244, 0.75)';
      for (let i = 0; i < 9; i++) {
        const x = L * (0.36 - i * 0.095);
        ctx.beginPath();
        ctx.arc(x, Math.sin(i * 1.4) * H * 0.16, Math.max(1.8, L * 0.014), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'leviathan': {
      ctx.strokeStyle = 'rgba(111, 143, 140, 0.55)';
      ctx.lineWidth = Math.max(2, L * 0.012);
      for (let i = 0; i < 4; i++) {
        const x = L * (0.16 - i * 0.16);
        ctx.beginPath();
        ctx.arc(x, 0, H * 0.46, -Math.PI * 0.4, Math.PI * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 243, 207, 0.8)';
      drawSparkle(ctx, L * 0.02, -H * 0.3, L * 0.045);
      break;
    }
    default:
      break;
  }
}

function drawSparkle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/**
 * One cruising fish under the surface. It patrols a stretch of water, turns
 * at the ends, and bobs with the swell; when the game tells it the lure is
 * interesting (`target`), it homes in and circles it.
 */
export class Cruiser {
  constructor(species, x, depthY, dir, speed) {
    this.species = species;
    this.x = x;
    this.baseY = depthY;
    this.y = depthY;
    this.dir = dir;
    this.speed = speed;
    this.phase = Math.random() * Math.PI * 2;
    this.length = species.lengthPx[0] + Math.random() * (species.lengthPx[1] - species.lengthPx[0]);
    this.target = null;
    this.excited = 0;
  }

  update(dt, t, bounds) {
    this.phase += dt * (5 + this.excited * 6);
    if (this.target) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      const want = 34 + Math.sin(t * 2.2 + this.phase) * 16;
      const speed = (46 + this.excited * 90) * this.species.biteSpeed;
      if (dist > want) {
        this.x += (dx / dist) * speed * dt;
        this.y += (dy / dist) * speed * dt;
      } else {
        // Circle the lure, nosing closer with every pass.
        this.x += Math.cos(t * 2.6 + this.phase) * 26 * dt;
        this.y += Math.sin(t * 3.1 + this.phase) * 12 * dt;
      }
      this.dir = dx >= 0 ? 1 : -1;
      return;
    }
    this.x += this.dir * this.speed * dt;
    this.y = this.baseY + Math.sin(t * 0.9 + this.phase) * 9;
    if (this.x < bounds.min) this.dir = 1;
    if (this.x > bounds.max) this.dir = -1;
  }

  draw(ctx) {
    drawFish(ctx, {
      x: this.x, y: this.y, length: this.length,
      angle: this.dir > 0 ? Math.sin(this.phase * 0.5) * 0.05 : Math.PI - Math.sin(this.phase * 0.5) * 0.05,
      flip: this.dir > 0 ? 1 : -1,
      phase: this.phase, species: this.species, silhouette: true,
    });
  }
}
