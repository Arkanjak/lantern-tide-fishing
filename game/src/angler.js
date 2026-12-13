// angler.js — the fisher on the dock, drawn as a big warm-rimmed silhouette:
// wide hat, long coat, amber scarf, and a rod that bends with the fight.
// Also the line, the bobber and the firefly lure at the end of it.

import { VIEW } from './world.js';

const INK = '#141021';
const RIM = 'rgba(255, 196, 120, 0.85)';

/**
 * Draw the angler and rod. `bend` (0..1) is how hard the rod is loaded —
 * a charging cast, a surging fish. `lean` shifts the whole body into the
 * fight. Returns the rod tip and grip so the line can start exactly there.
 */
export function drawAngler(ctx, { t, bend = 0, lean = 0, charging = false }) {
  const feetY = VIEW.dockY - 13;
  const hipX = VIEW.anglerX + lean * 16;
  const hipY = feetY - 104;
  const shoulderX = hipX + 8 + lean * 22;
  const shoulderY = hipY - 72;
  const breathe = Math.sin(t * 1.3) * 1.6;

  // Long shadow and lantern rim on the boards.
  ctx.fillStyle = 'rgba(8, 6, 14, 0.45)';
  ctx.beginPath();
  ctx.ellipse(VIEW.anglerX + 26, feetY + 5, 86, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  // Legs: one planted, one braced forward, boots on the planks.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 21;
  ctx.beginPath();
  ctx.moveTo(hipX - 4, hipY);
  ctx.lineTo(hipX - 20, feetY - 46);
  ctx.lineTo(hipX - 26, feetY - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hipX + 8, hipY);
  ctx.lineTo(hipX + 34 + lean * 14, feetY - 50);
  ctx.lineTo(hipX + 48 + lean * 14, feetY - 4);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = INK;
  ctx.fillRect(hipX - 42, feetY - 11, 34, 11);
  ctx.fillRect(hipX + 34 + lean * 14, feetY - 11, 36, 11);
  ctx.fillStyle = RIM;
  ctx.fillRect(hipX - 42, feetY - 11, 34, 2.4);
  ctx.fillRect(hipX + 34 + lean * 14, feetY - 11, 36, 2.4);

  // Coat: a long tapered shape that flares at the hem and moves with breath.
  const hemSway = Math.sin(t * 0.9) * 4 - lean * 10;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 24, shoulderY + 6 + breathe);
  ctx.quadraticCurveTo(shoulderX - 34, hipY + 26, hipX - 40 + hemSway, feetY - 34);
  ctx.quadraticCurveTo(hipX + 2, feetY - 24, hipX + 44 + hemSway * 0.5, feetY - 38);
  ctx.quadraticCurveTo(shoulderX + 26, hipY + 8, shoulderX + 22, shoulderY + 10 + breathe);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 8 + breathe, shoulderX - 24, shoulderY + 6 + breathe);
  ctx.closePath();
  ctx.fill();
  // Lantern rim down the coat's lit edge.
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 21, shoulderY + 12 + breathe);
  ctx.quadraticCurveTo(shoulderX + 25, hipY + 8, hipX + 43 + hemSway * 0.5, feetY - 39);
  ctx.stroke();
  // Belt and a hanging creel basket at the hip.
  ctx.fillStyle = '#3a2413';
  ctx.fillRect(hipX - 26, hipY - 6, 56, 9);
  ctx.fillStyle = '#6d4a26';
  ctx.beginPath();
  ctx.moveTo(hipX - 52, hipY + 8);
  ctx.lineTo(hipX - 14, hipY + 8);
  ctx.lineTo(hipX - 20, hipY + 44);
  ctx.lineTo(hipX - 46, hipY + 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 18, 8, 0.8)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(hipX - 52 + i * 2, hipY + 8 + i * 9);
    ctx.lineTo(hipX - 14 - i * 2, hipY + 8 + i * 9);
    ctx.stroke();
  }

  // Head, wide-brim hat, and the amber scarf that is this fisher's flag.
  const headX = shoulderX + 4;
  const headY = shoulderY - 30 + breathe;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(headX, headY, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(headX, headY, 19, -0.5, 0.9);
  ctx.stroke();
  // Hat crown and brim, tipped toward the water.
  ctx.fillStyle = '#1d1428';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 13, 40, 8.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(headX - 17, headY - 14);
  ctx.quadraticCurveTo(headX - 12, headY - 38, headX + 3, headY - 39);
  ctx.quadraticCurveTo(headX + 19, headY - 37, headX + 18, headY - 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e08a2e';
  ctx.fillRect(headX - 16, headY - 19, 34, 6);
  ctx.strokeStyle = 'rgba(255, 205, 140, 0.9)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 13, 40, 8.5, -0.1, Math.PI * 1.55, Math.PI * 2.05);
  ctx.stroke();
  // Scarf: a wrapped band and a tail streaming in the sea breeze.
  ctx.fillStyle = '#d97b26';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY - 4 + breathe, 21, 9, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b85f16';
  const scarfWave = Math.sin(t * 2.4) * 7;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 14, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX - 52, shoulderY + 6 + scarfWave, shoulderX - 74, shoulderY + 26 + scarfWave * 1.4);
  ctx.quadraticCurveTo(shoulderX - 46, shoulderY + 26 + scarfWave, shoulderX - 12, shoulderY + 16);
  ctx.closePath();
  ctx.fill();

  // Arms to the rod grip; the far arm reaches lower, working the reel.
  const grip = { x: shoulderX + 52 + lean * 10, y: shoulderY + 42 + bend * 16 - (charging ? 14 : 0) };
  const reelHand = { x: grip.x - 16, y: grip.y + 26 };
  ctx.strokeStyle = INK;
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 12, shoulderY + 18);
  ctx.quadraticCurveTo(shoulderX + 40, shoulderY + 34, grip.x, grip.y);
  ctx.stroke();
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 24);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 56, reelHand.x, reelHand.y);
  ctx.stroke();
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 14, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 42, shoulderY + 28, grip.x, grip.y - 6);
  ctx.stroke();

  const tip = drawRod(ctx, grip, bend, charging, t);
  return { tip, grip };
}

/** The rod: a tapered curve whose tip is dragged down as bend grows. */
function drawRod(ctx, grip, bend, charging, t) {
  const back = charging ? 0.55 : 0;
  const tip = {
    x: grip.x + 196 - bend * 58 - back * 66,
    y: grip.y - 168 + bend * 96 + back * 34 + Math.sin(t * 1.3) * 2,
  };
  const ctrl = {
    x: grip.x + 108 - bend * 30 - back * 40,
    y: grip.y - 128 + bend * 30 + back * 8,
  };
  // Butt and reel.
  ctx.strokeStyle = '#2a1a0f';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 30, grip.y + 24);
  ctx.lineTo(grip.x + 12, grip.y - 8);
  ctx.stroke();
  ctx.fillStyle = '#8a6b42';
  ctx.beginPath();
  ctx.arc(grip.x - 8, grip.y + 18, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a16';
  ctx.beginPath();
  ctx.arc(grip.x - 8, grip.y + 18, 5, 0, Math.PI * 2);
  ctx.fill();
  // Blank, drawn in two passes so it tapers toward the tip.
  for (const [width, f] of [[6, 0.55], [3, 1]]) {
    ctx.strokeStyle = '#241407';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(grip.x, grip.y);
    const midX = (1 - f) * (1 - f) * grip.x + 2 * (1 - f) * f * ctrl.x + f * f * tip.x;
    const midY = (1 - f) * (1 - f) * grip.y + 2 * (1 - f) * f * ctrl.y + f * f * tip.y;
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, midX, midY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 205, 140, 0.55)';
    ctx.lineWidth = Math.max(1, width - 3.4);
    ctx.beginPath();
    ctx.moveTo(grip.x, grip.y - 2);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y - 2, midX, midY - 2);
    ctx.stroke();
  }
  // Line guides: little rings along the blank.
  ctx.strokeStyle = 'rgba(230, 220, 200, 0.8)';
  ctx.lineWidth = 1.6;
  for (const f of [0.3, 0.55, 0.78, 0.95]) {
    const gx = (1 - f) * (1 - f) * grip.x + 2 * (1 - f) * f * ctrl.x + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * grip.y + 2 * (1 - f) * f * ctrl.y + f * f * tip.y;
    ctx.beginPath();
    ctx.arc(gx, gy + 5, 4 - f * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  return tip;
}

/**
 * The fishing line from rod tip to lure. Slack line sags in a catenary-ish
 * curve; a loaded line pulls straight and hums with a visible shiver.
 */
export function drawLine(ctx, tip, end, { sag = 30, tension = 0, t = 0 } = {}) {
  const shiver = tension > 0.55 ? Math.sin(t * 46) * (tension - 0.5) * 5 : 0;
  const midX = (tip.x + end.x) / 2 + shiver;
  const midY = (tip.y + end.y) / 2 + sag * (1 - tension * 0.92);
  ctx.strokeStyle = tension > 0.8 ? 'rgba(255, 214, 170, 0.98)' : 'rgba(245, 240, 220, 0.92)';
  ctx.lineWidth = tension > 0.8 ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
}

/** The bobber: cream top, ember bottom, riding the swell. */
export function drawBobber(ctx, x, y, dip = 0) {
  const yy = y + dip;
  ctx.fillStyle = 'rgba(10, 30, 50, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, VIEW.waterY + 5, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c93b2a';
  ctx.beginPath();
  ctx.arc(x, yy, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath();
  ctx.arc(x, yy, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 16, 10, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, yy, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#2a1a0f';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, yy - 9);
  ctx.lineTo(x, yy - 19);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x, yy - 21, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The firefly lure in flight or under water: a glowing amber bead. */
export function drawLure(ctx, x, y, t, level = 0) {
  const pulse = 0.75 + 0.25 * Math.sin(t * 6);
  const glowR = (16 + level * 7) * pulse;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, glowR);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 190, 92, 0.45)');
  glow.addColorStop(1, 'rgba(255, 190, 92, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 60, 20, 0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x + 3, y + 6, 5, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
}
