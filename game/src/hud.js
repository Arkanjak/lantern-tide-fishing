// hud.js — everything the player reads: the day's tally across the top, the
// power and tension meters, the catch card, the day log and the tackle shop.
// Panels are deep indigo glass with amber rules, kept off the water's centre
// so the moon, the line and the fish stay the picture.

import { RARITY_STYLE, SHOP, dayGrade } from './species.js';

const CREAM = '#fdf3d8';
const AMBER = '#ffd166';
const MUTED = '#b9c4de';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, Helvetica, Arial, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10, 16, 40, ${alpha})`;
  ctx.strokeStyle = 'rgba(255, 205, 130, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function coinIcon(ctx, x, y, r = 11) {
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r);
  face.addColorStop(0, '#ffeec2');
  face.addColorStop(0.7, '#f4c95d');
  face.addColorStop(1, '#c98a1e');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122, 78, 10, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#8a5a10';
  ctx.font = `bold ${r * 1.15}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('L', x, y + 1);
}

/** The tally bar: coins, catches counted, best fish, and the dusk clock. */
export function drawTopBar(ctx, state) {
  panel(ctx, 18, 16, 712, 62, 0.78);
  ctx.textBaseline = 'middle';
  coinIcon(ctx, 52, 47, 15);
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 30px ${SANS}`;
  ctx.fillText(String(state.coins), 78, 48);
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('COINS', 80, 70);

  ctx.fillStyle = 'rgba(255, 205, 130, 0.4)';
  ctx.fillRect(196, 28, 1.6, 38);

  // A little fish glyph beside the catch counter.
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.ellipse(238, 44, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(222, 44); ctx.lineTo(208, 35); ctx.lineTo(208, 53);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#141021';
  ctx.beginPath();
  ctx.arc(247, 42, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = `bold 30px ${SANS}`;
  ctx.fillText(String(state.catches), 266, 48);
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('CAUGHT', 268, 70);

  ctx.fillStyle = 'rgba(255, 205, 130, 0.4)';
  ctx.fillRect(372, 28, 1.6, 38);
  ctx.fillStyle = CREAM;
  ctx.font = `bold 21px ${SANS}`;
  ctx.fillText(state.best ? `${state.best.weight.toFixed(1)} kg` : '— kg', 392, 42);
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText(state.best ? `BEST · ${state.best.species.name.toUpperCase()}` : 'BEST FISH', 392, 66);

  // Dusk clock: a moon sliding along a track as the day runs out.
  const clockX = 1010;
  panel(ctx, clockX, 16, 252, 62, 0.78);
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('DUSK LEFT', clockX + 20, 34);
  const mins = Math.floor(state.dayLeft / 60);
  const secs = Math.floor(state.dayLeft % 60);
  ctx.fillStyle = state.dayLeft < 30 ? '#ff9d7a' : CREAM;
  ctx.font = `bold 26px ${SANS}`;
  ctx.fillText(`${mins}:${String(secs).padStart(2, '0')}`, clockX + 20, 60);
  const trackX = clockX + 108;
  const trackW = 122;
  ctx.strokeStyle = 'rgba(185, 196, 222, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(trackX, 58);
  ctx.lineTo(trackX + trackW, 58);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(trackX + trackW * (1 - state.dayFrac), 58, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 16, 40, 0.9)';
  ctx.beginPath();
  ctx.arc(trackX + trackW * (1 - state.dayFrac) + 3.4, 55.6, 5.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The game's name over the water, shown until the first cast is away. */
export function drawTitle(ctx, t) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(4, 8, 24, 0.85)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = CREAM;
  ctx.font = `bold 84px ${SERIF}`;
  ctx.fillText('LANTERN', 44, 168);
  ctx.fillStyle = AMBER;
  ctx.fillText('TIDE', 44, 252);
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#e8eefc';
  ctx.font = `italic 600 23px ${SERIF}`;
  ctx.fillText('one dock, one moon, one evening of fish', 50, 292);
  ctx.restore();
  void t;
}

/** Cast power: a fat meter that fills amber and flashes at full stretch. */
export function drawPowerMeter(ctx, power, aimLabel) {
  const x = 440, y = 588, w = 400, h = 30;
  panel(ctx, x - 18, y - 40, w + 36, 98, 0.8);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = MUTED;
  ctx.font = `700 15px ${SANS}`;
  ctx.fillText(`CAST POWER · ${aimLabel}`, x + w / 2, y - 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fe3d0');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(0.85, '#ff9d5c');
  grad.addColorStop(1, '#ff6b4a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(14, w * power), h, 9);
  ctx.fill();
  // The sweet spot where far, rare water begins.
  ctx.strokeStyle = 'rgba(255, 243, 207, 0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.78, y - 5);
  ctx.lineTo(x + w * 0.78, y + h + 5);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = `bold 19px ${SANS}`;
  ctx.fillText(`${Math.round(power * 100)}%`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = MUTED;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('past the mark: deep water, rarer fish', x + w / 2, y + h + 18);
}

/** Line tension while reeling: green, amber, then the red that snaps. */
export function drawTensionMeter(ctx, tension, distance, surging) {
  const x = 390, y = 134, w = 500, h = 26;
  panel(ctx, x - 18, y - 42, w + 36, 104, 0.82);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = surging ? '#ff9d7a' : MUTED;
  ctx.font = `800 17px ${SANS}`;
  ctx.fillText(surging ? 'IT SURGES — EASE OFF!' : 'LINE TENSION · HOLD TO REEL', x + w / 2, y - 22);
  const zones = [[0, 0.55, '#57c785'], [0.55, 0.8, '#ffd166'], [0.8, 1, '#ff6b4a']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.roundRect(x + w * from, y, w * (to - from), h, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = tension > 0.8 ? '#ff6b4a' : tension > 0.55 ? '#ffd166' : '#7fe3a8';
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(12, w * Math.min(1, tension)), h, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 243, 216, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = `bold 18px ${SANS}`;
  ctx.fillText(`${distance.toFixed(1)} m to the dock`, x + w / 2, y + h + 20);
}

/** A one-line instruction pill along the bottom of the frame. */
export function drawPrompt(ctx, text, urgent = false) {
  ctx.font = `700 21px ${SANS}`;
  const w = ctx.measureText(text).width + 56;
  const x = (1280 - w) / 2;
  const y = 652;
  panel(ctx, x, y, w, 42, urgent ? 0.92 : 0.78);
  if (urgent) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 42, 14);
    ctx.stroke();
  }
  ctx.fillStyle = urgent ? '#ffe9a8' : CREAM;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, y + 22);
}

/** The bite, impossible to miss: a bouncing amber mark over the bobber. */
export function drawBiteMark(ctx, x, y, t) {
  const bounce = Math.abs(Math.sin(t * 9)) * 14;
  const yy = y - 64 - bounce;
  ctx.fillStyle = 'rgba(255, 209, 102, 0.28)';
  ctx.beginPath();
  ctx.arc(x, yy + 16, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#7a4e0a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 13, yy - 16, 26, 44, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, yy + 40, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2405';
  ctx.font = `900 34px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, yy + 7);
}

/** The card that lands with the fish: species, weight, value, running count. */
export function drawCatchCard(ctx, caught, t) {
  const { species, weight, coins, count } = caught;
  const x = 806, y = 116, w = 420, h = 196;
  panel(ctx, x, y, w, h, 0.9);
  const style = RARITY_STYLE[species.rarity];
  ctx.fillStyle = style.color;
  ctx.fillRect(x, y, w, 6);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 15px ${SANS}`;
  ctx.fillText(`${style.label} · CATCH #${count}`, x + 26, y + 34);
  ctx.fillStyle = CREAM;
  ctx.font = `bold 40px ${SERIF}`;
  ctx.fillText(species.name, x + 24, y + 74);
  ctx.fillStyle = MUTED;
  ctx.font = `italic 600 17px ${SERIF}`;
  ctx.fillText(species.blurb, x + 26, y + 108, w - 52);
  coinIcon(ctx, x + 44, y + 152, 15);
  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER;
  ctx.font = `bold 32px ${SANS}`;
  ctx.fillText(`+${coins}`, x + 70, y + 154);
  ctx.fillStyle = CREAM;
  ctx.font = `bold 26px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${weight.toFixed(2)} kg`, x + w - 26, y + 154);
  void t;
}

/** The small always-on log: last catches and what the day is worth so far. */
export function drawMiniLog(ctx, state) {
  const rows = state.log.slice(-4).reverse();
  const x = 1016, y = 492, w = 246, h = 58 + Math.max(1, rows.length) * 30;
  panel(ctx, x, y, w, h, 0.74);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = AMBER;
  ctx.font = `800 15px ${SANS}`;
  ctx.fillText("DAY LOG", x + 18, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 17px ${SANS}`;
  ctx.fillText(`${state.coins} coins`, x + w - 18, y + 24);
  ctx.textAlign = 'left';
  if (rows.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = `600 15px ${SANS}`;
    ctx.fillText('Nothing yet. The moon is patient.', x + 18, y + 56);
    return;
  }
  rows.forEach((entry, i) => {
    const ry = y + 56 + i * 30;
    ctx.fillStyle = RARITY_STYLE[entry.species.rarity].color;
    ctx.beginPath();
    ctx.arc(x + 24, ry, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = `600 16px ${SANS}`;
    ctx.fillText(entry.species.name, x + 40, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = AMBER;
    ctx.font = `bold 16px ${SANS}`;
    ctx.fillText(`+${entry.coins}`, x + w - 18, ry);
    ctx.textAlign = 'left';
  });
}

/**
 * The full ledger and tackle shop, side by side: every catch with its value,
 * the day's total worth, and three upgrade tracks that change the fishing.
 * Returns the clickable buy-button rectangles for mouse players.
 */
export function drawShopAndLog(ctx, state) {
  const x = 196, y = 92, w = 888, h = 536;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 40px ${SERIF}`;
  ctx.fillText("The Day's Worth", x + 36, y + 48);
  ctx.fillStyle = MUTED;
  ctx.font = `600 16px ${SANS}`;
  ctx.fillText('every fish counted, every coin tallied — press B to return to the water', x + 38, y + 82);
  coinIcon(ctx, x + w - 168, y + 48, 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER;
  ctx.font = `bold 34px ${SANS}`;
  ctx.fillText(String(state.coins), x + w - 142, y + 50);

  // Left: the catch ledger.
  const logX = x + 36, logW = 396;
  ctx.fillStyle = AMBER;
  ctx.font = `800 16px ${SANS}`;
  ctx.fillText(`CATCH LOG · ${state.catches} FISH`, logX, y + 122);
  const rows = state.log.slice(-9).reverse();
  if (rows.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = `600 17px ${SANS}`;
    ctx.fillText('No fish yet tonight.', logX, y + 160);
  }
  rows.forEach((entry, i) => {
    const ry = y + 156 + i * 36;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.0)';
    ctx.fillRect(logX - 8, ry - 16, logW + 16, 33);
    ctx.fillStyle = RARITY_STYLE[entry.species.rarity].color;
    ctx.beginPath();
    ctx.arc(logX + 8, ry, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText(entry.species.name, logX + 26, ry);
    ctx.fillStyle = MUTED;
    ctx.font = `600 16px ${SANS}`;
    ctx.fillText(`${entry.weight.toFixed(2)} kg`, logX + 252, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = AMBER;
    ctx.font = `bold 18px ${SANS}`;
    ctx.fillText(`+${entry.coins}`, logX + logW, ry);
    ctx.textAlign = 'left';
  });
  const totalY = y + h - 44;
  ctx.strokeStyle = 'rgba(255, 205, 130, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(logX, totalY - 26);
  ctx.lineTo(logX + logW, totalY - 26);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = `bold 21px ${SANS}`;
  ctx.fillText('Total worth of the day', logX, totalY);
  ctx.textAlign = 'right';
  ctx.fillStyle = AMBER;
  ctx.fillText(`${state.coins} coins`, logX + logW, totalY);
  ctx.textAlign = 'left';

  // Right: the tackle shop.
  const shopX = x + 478, shopW = w - 514;
  ctx.fillStyle = AMBER;
  ctx.font = `800 16px ${SANS}`;
  ctx.fillText('TACKLE SHOP · KEYS 1 2 3 OR CLICK', shopX, y + 122);
  const buttons = [];
  SHOP.forEach((item, i) => {
    const level = state.shop[item.id];
    const maxed = level >= item.prices.length;
    const price = maxed ? null : item.prices[level];
    const ry = y + 146 + i * 118;
    panel(ctx, shopX, ry, shopW, 104, 0.65);
    ctx.fillStyle = CREAM;
    ctx.font = `bold 23px ${SERIF}`;
    ctx.fillText(`${item.key}. ${item.name}`, shopX + 20, ry + 30);
    // Level pips.
    for (let p = 0; p < item.prices.length; p++) {
      ctx.fillStyle = p < level ? '#ffd166' : 'rgba(185, 196, 222, 0.35)';
      ctx.beginPath();
      ctx.arc(shopX + shopW - 66 + p * 24, ry + 30, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = MUTED;
    ctx.font = `600 15.5px ${SANS}`;
    ctx.fillText(item.note, shopX + 20, ry + 58, shopW - 40);
    ctx.fillStyle = '#7fe3d0';
    ctx.font = `700 15px ${SANS}`;
    ctx.fillText(`now: ${item.effect(level)}${maxed ? ' · finest on the dock' : `  →  ${item.effect(level + 1)}`}`, shopX + 20, ry + 84, shopW - 156);
    if (!maxed) {
      const afford = state.coins >= price;
      const bx = shopX + shopW - 118, by = ry + 62, bw = 98, bh = 34;
      ctx.fillStyle = afford ? '#e08a2e' : 'rgba(120, 130, 155, 0.4)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 9);
      ctx.fill();
      ctx.fillStyle = afford ? '#2a1602' : '#aeb9d4';
      ctx.font = `800 17px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(`BUY ${price}`, bx + bw / 2, by + bh / 2 + 1);
      ctx.textAlign = 'left';
      buttons.push({ id: item.id, x: bx, y: by, w: bw, h: bh });
    }
  });
  return buttons;
}

/** End of the day: the whole evening tallied and graded. */
export function drawDaySummary(ctx, state) {
  const x = 340, y = 108, w = 600, h = 470;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = AMBER;
  ctx.font = `800 17px ${SANS}`;
  ctx.fillText('THE MOON IS HIGH · THE DAY IS DONE', 640, y + 46);
  ctx.fillStyle = CREAM;
  ctx.font = `bold 52px ${SERIF}`;
  ctx.fillText("What the Day Was Worth", 640, y + 98);
  coinIcon(ctx, 556, y + 168, 20);
  ctx.fillStyle = AMBER;
  ctx.font = `bold 56px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins} coins`, 588, y + 172);
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = `600 23px ${SANS}`;
  const bestLine = state.best
    ? `best fish: ${state.best.species.name}, ${state.best.weight.toFixed(2)} kg`
    : 'best fish: the one that got away';
  ctx.fillText(`${state.catches} fish caught · ${bestLine}`, 640, y + 232);
  ctx.fillStyle = MUTED;
  ctx.font = `italic 600 22px ${SERIF}`;
  ctx.fillText(dayGrade(state.coins, state.catches), 640, y + 282, w - 70);
  const rows = state.log.slice(-4).reverse();
  rows.forEach((entry, i) => {
    const ry = y + 330 + i * 32;
    ctx.fillStyle = CREAM;
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText(`${entry.species.name} · ${entry.weight.toFixed(2)} kg · +${entry.coins} coins`, 640, ry);
  });
  ctx.fillStyle = AMBER;
  ctx.font = `800 20px ${SANS}`;
  ctx.fillText('Press R for another evening', 640, y + h - 36);
}

/** The controls, always one glance away in the corner. */
export function drawHelp(ctx, muted) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(232, 238, 252, 0.82)';
  ctx.font = `600 14.5px ${SANS}`;
  ctx.shadowColor = 'rgba(4, 8, 24, 0.9)';
  ctx.shadowBlur = 6;
  ctx.fillText('SPACE / click: cast · hook · reel    B: shop & log    P: pause    R: new day    M: ' + (muted ? 'unmute' : 'mute'), 22, 707);
  ctx.shadowBlur = 0;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  ctx.font = `bold 56px ${SERIF}`;
  ctx.fillText('Paused', 640, 340);
  ctx.fillStyle = MUTED;
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('the fish wait, politely — press P to fish on', 640, 392);
}
