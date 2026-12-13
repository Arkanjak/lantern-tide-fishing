// game.js — Lantern Tide's rules and heartbeat.
// One evening on a lantern-lit dock: aim and charge a cast, watch the bobber,
// strike at the bite, then work the tension meter — hold to reel, ease off
// when the fish surges — until it lands in the creel and the day log tallies
// what it was worth. Coins buy tackle that genuinely changes the fishing.
// Static files only: no network, no library, keyboard and mouse.

import { SPECIES, RARITY_WEIGHT, SHOP, DAY_SECONDS } from './species.js';
import { VIEW, seeded, drawSky, drawWater, drawDock, drawRipples, drawDroplets } from './world.js';
import { drawFish, Cruiser } from './fish.js';
import { drawAngler, drawLine, drawBobber, drawLure } from './angler.js';
import {
  drawTopBar, drawTitle, drawPowerMeter, drawTensionMeter, drawPrompt,
  drawBiteMark, drawCatchCard, drawMiniLog, drawShopAndLog, drawDaySummary,
  drawHelp, drawPaused,
} from './hud.js';
import {
  wakeAudio, toggleMute, isMuted, castWhoosh, splash, nibbleTick, biteDing,
  reelClick, lineSnap, catchChime, coinClink, deniedBuzz,
} from './audio.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let rand = shot ? seeded(7100 + Number(shot) * 131) : Math.random;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (lo, hi) => lo + rand() * (hi - lo);

const state = {
  phase: 'aim',           // aim | charge | cast | wait | bite | reel | landed | summary
  t: 0,
  dayLeft: DAY_SECONDS,
  coins: 0,
  catches: 0,
  log: [],
  best: null,
  shop: { line: 0, lure: 0, lantern: 0 },
  shopOpen: false,
  shopButtons: [],
  paused: false,
  title: true,
  holding: false,
  power: 0,
  powerDir: 1,
  aimAngle: -0.74,        // radians; mouse steers it between shallow and steep
  rodTip: { x: 566, y: 196 },
  lure: null,             // { x, y, vx, vy } while it flies
  bobberX: 0,
  castMeters: 0,
  waitLeft: 0,
  nibbleAt: [],
  dip: 0,
  visitor: null,          // the fish coming to inspect the lure
  hooked: null,           // { species, weight, length, distance, tension, ... }
  caught: null,           // the landed fish on its card
  landedLeft: 0,
  message: '',
  messageLeft: 0,
  droplets: [],
  ripples: [],
  cruisers: [],
  frozen: false,          // screenshot scenes hold their pose
};

Object.defineProperty(state, 'dayFrac', {
  get() { return 1 - Math.max(0, state.dayLeft) / DAY_SECONDS; },
});

function say(text, seconds = 2.6) {
  state.message = text;
  state.messageLeft = seconds;
}

function spawnCruisers() {
  state.cruisers = [];
  // The Leviathan never cruises in plain sight; the rest patrol at a
  // believable size, spaced along the water.
  const weights = SPECIES.map((s) => (s.rarity === 'legendary' ? 0 : RARITY_WEIGHT[s.rarity]));
  for (let i = 0; i < 7; i++) {
    let roll = rand() * weights.reduce((a, b) => a + b, 0);
    let species = SPECIES[0];
    for (let j = 0; j < SPECIES.length; j++) {
      roll -= weights[j];
      if (roll <= 0) { species = SPECIES[j]; break; }
    }
    const cruiser = new Cruiser(
      species,
      540 + i * 108 + between(-34, 34),
      VIEW.waterY + 42 + species.depth * 168 + between(-14, 14),
      rand() < 0.5 ? 1 : -1,
      between(15, 32),
    );
    cruiser.length *= 0.74;
    state.cruisers.push(cruiser);
  }
}

function splashAt(x, count, spread = 130) {
  for (let i = 0; i < count; i++) {
    state.droplets.push({
      x: x + between(-10, 10), y: VIEW.waterY - 2,
      vx: between(-spread, spread) * 0.55, vy: between(-330, -90),
      r: between(1.6, 4.2), age: 0,
    });
  }
  state.ripples.push({ x, age: 0, life: 1.5, size: 74 });
  state.ripples.push({ x, age: -0.22, life: 1.7, size: 118 });
}

// ---------- choosing who bites ----------

/**
 * Which species takes the lure. Far casts reach deep, rare water; a firefly
 * lure bends the odds toward the rare; the lantern's lit pool makes common
 * fish bold and quick. The choice is weighted, never scripted.
 */
function chooseSpecies(castFrac) {
  const lureLevel = state.shop.lure;
  const weighted = SPECIES.map((species) => {
    let w = RARITY_WEIGHT[species.rarity];
    if (castFrac > species.reach) w *= 0.1;                 // too far out for it
    if (castFrac < species.reach - 0.45) w *= 0.45;         // it rarely comes in close
    if (species.rarity === 'rare' || species.rarity === 'legendary') {
      w *= 1 + lureLevel * 0.55;
    }
    w *= 0.7 + species.depth * castFrac;                     // deep fish want deep casts
    return { species, w };
  });
  let roll = rand() * weighted.reduce((sum, e) => sum + e.w, 0);
  for (const entry of weighted) {
    roll -= entry.w;
    if (roll <= 0) return entry.species;
  }
  return SPECIES[0];
}

function rollFish(species) {
  const frac = Math.pow(rand(), 0.8);
  const weight = species.weightKg[0] + frac * (species.weightKg[1] - species.weightKg[0]);
  const length = species.lengthPx[0] + frac * (species.lengthPx[1] - species.lengthPx[0]);
  return { species, weight, length };
}

function coinValue(fish) {
  return Math.max(3, Math.round(fish.weight * fish.species.coinsPerKg));
}

// ---------- the cast, the wait, the bite ----------

function startCharge() {
  state.phase = 'charge';
  state.power = 0;
  state.powerDir = 1;
  state.title = false;
}

/** Launch speed for the current charge: full power just reaches deep water. */
function castSpeed() {
  return 400 + state.power * 320;
}

function releaseCast() {
  const speed = castSpeed();
  state.lure = {
    x: state.rodTip.x, y: state.rodTip.y,
    vx: Math.cos(state.aimAngle) * speed,
    vy: Math.sin(state.aimAngle) * speed,
  };
  state.phase = 'cast';
  castWhoosh(state.power);
}

function lureLands() {
  state.bobberX = Math.min(1246, Math.max(486, state.lure.x));
  state.castMeters = Math.max(2.5, (state.bobberX - VIEW.dockEndX) / 38);
  state.lure = null;
  splashAt(state.bobberX, 16);
  splash(false);
  const castFrac = Math.min(1, Math.max(0, (state.bobberX - 500) / 740));
  const species = chooseSpecies(castFrac);
  const litWater = state.bobberX < 414 + 150 + state.shop.lantern * 70;
  const wait = between(3.0, 6.4)
    / species.biteSpeed
    / (1 + state.shop.lure * 0.16)
    / (litWater ? 1.3 : 1);
  state.waitLeft = wait;
  state.nibbleAt = [wait * 0.45, wait * 0.72, wait * 0.9];
  const fromLeft = rand() < 0.5;
  state.visitor = {
    ...rollFish(species),
    x: state.bobberX + (fromLeft ? -between(190, 300) : between(190, 300)),
    y: VIEW.waterY + 46 + species.depth * 130,
    phase: rand() * Math.PI * 2,
    dir: fromLeft ? 1 : -1,
    fleeing: 0,
  };
  state.phase = 'wait';
  say(litWater ? 'In the lantern light — watch the bobber…' : 'Deep water. Something out there is deciding…', 2.2);
}

function beginBite() {
  state.phase = 'bite';
  state.waitLeft = 0.95;
  state.dip = 14;
  splashAt(state.bobberX, 10, 80);
  biteDing();
}

function hookFish() {
  const v = state.visitor;
  state.hooked = {
    species: v.species, weight: v.weight, length: v.length,
    distance: state.castMeters, tension: 0.3,
    phase: 0, surgeIn: between(1.6, 2.8), surging: 0, leapIn: between(1.2, 2.4), leap: 0,
    clickIn: 0,
  };
  state.visitor = null;
  state.phase = 'reel';
  splashAt(state.bobberX, 26, 170);
  splash(true);
  say(`Hooked — a ${v.species.name}! Hold to reel, ease off when it surges.`, 2.8);
}

function missBite() {
  if (state.visitor) state.visitor.fleeing = 1;
  state.phase = 'aim';
  say('Too slow — it felt the hook and vanished.', 2.4);
}

function lineBreaks() {
  lineSnap();
  splashAt(hookedFishX(), 30, 190);
  say(`The line snapped! The ${state.hooked.species.name} keeps the lure.`, 3);
  state.hooked = null;
  state.phase = 'aim';
}

function landFish() {
  const h = state.hooked;
  const coins = coinValue(h);
  state.catches += 1;
  state.coins += coins;
  const entry = { species: h.species, weight: h.weight, coins };
  state.log.push(entry);
  if (!state.best || h.weight > state.best.weight) state.best = entry;
  state.caught = { ...entry, length: h.length, count: state.catches };
  state.hooked = null;
  state.phase = 'landed';
  state.landedLeft = 3.6;
  splashAt(VIEW.dockEndX + 60, 34, 210);
  catchChime(h.species.rarity);
}

function hookedFishX() {
  return VIEW.dockEndX + state.hooked.distance * 38;
}

// ---------- the shop ----------

function buy(item) {
  const level = state.shop[item.id];
  if (level >= item.prices.length) return;
  const price = item.prices[level];
  if (state.coins < price) {
    deniedBuzz();
    say(`Not yet — ${item.name} costs ${price} coins.`, 2);
    return;
  }
  state.coins -= price;
  state.shop[item.id] = level + 1;
  coinClink();
  say(`${item.name} upgraded. ${item.effect(level + 1)}.`, 2.4);
}

// ---------- update ----------

function update(dt) {
  state.t += dt;
  if (state.messageLeft > 0) state.messageLeft -= dt;
  for (const cruiser of state.cruisers) cruiser.update(dt, state.t, { min: 470, max: 1260 });
  updateParticles(dt);
  if (state.frozen) {
    if (state.phase === 'reel' && state.hooked) splashAt(hookedFishX(), 2, 150);
    if (state.phase === 'landed') splashAt(VIEW.dockEndX + 70, 2, 170);
    return;
  }
  if (state.paused || state.shopOpen || state.phase === 'summary') return;

  state.dayLeft -= dt;
  if (state.dayLeft <= 0) {
    state.dayLeft = 0;
    state.phase = 'summary';
    state.hooked = null;
    state.visitor = null;
    return;
  }

  switch (state.phase) {
    case 'charge': {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'cast': {
      const lure = state.lure;
      lure.vy += 1050 * dt;
      lure.x += lure.vx * dt;
      lure.y += lure.vy * dt;
      if (lure.y >= VIEW.waterY) lureLands();
      break;
    }
    case 'wait': {
      state.waitLeft -= dt;
      const v = state.visitor;
      v.phase += dt * 6;
      const targetX = state.bobberX + Math.sin(state.t * 1.8) * 26;
      const targetY = VIEW.waterY + 34 + Math.sin(state.t * 2.6) * 8;
      v.x += (targetX - v.x) * Math.min(1, dt * 0.85);
      v.y += (targetY - v.y) * Math.min(1, dt * 0.85);
      v.dir = targetX >= v.x ? 1 : -1;
      while (state.nibbleAt.length && state.waitLeft <= state.nibbleAt[0]) {
        state.nibbleAt.shift();
        state.dip = 7;
        nibbleTick();
        state.ripples.push({ x: state.bobberX, age: 0, life: 1.1, size: 44 });
      }
      if (state.waitLeft <= 0) beginBite();
      break;
    }
    case 'bite': {
      state.waitLeft -= dt;
      if (state.visitor) state.visitor.phase += dt * 16;
      if (state.waitLeft <= 0) missBite();
      break;
    }
    case 'reel': updateReel(dt); break;
    case 'landed': {
      state.landedLeft -= dt;
      if (state.landedLeft <= 0) state.phase = 'aim';
      break;
    }
    default: break;
  }

  if (state.visitor && state.visitor.fleeing) {
    const v = state.visitor;
    v.x += v.dir * 340 * dt;
    v.y += 60 * dt;
    v.phase += dt * 14;
    if (v.x < 420 || v.x > 1320) state.visitor = null;
  }
  state.dip = Math.max(0, state.dip - dt * 26);
}

function updateReel(dt) {
  const h = state.hooked;
  h.phase += dt * (7 + h.species.fight * 6);
  h.surgeIn -= dt;
  if (h.surgeIn <= 0 && h.surging <= 0) {
    h.surging = between(0.8, 1.35);
    h.surgeIn = between(2.1, 3.7) / (0.7 + h.species.fight * 0.5);
    splashAt(hookedFishX(), 14, 150);
  }
  if (h.surging > 0) h.surging -= dt;
  h.leapIn -= dt;
  if (h.leapIn <= 0 && h.leap <= 0) {
    h.leap = 0.85;
    h.leapIn = between(2.0, 3.6);
    splashAt(hookedFishX(), 18, 160);
    splash(false);
  }
  if (h.leap > 0) h.leap -= dt;

  const lineForgiveness = 1 - state.shop.line * 0.16;
  if (state.holding) {
    const reelRate = 3.4 - h.species.fight * 1.35 - h.weight * 0.09;
    h.distance -= Math.max(0.9, reelRate) * dt * (h.surging > 0 ? 0.35 : 1);
    h.tension += dt * (0.30 + h.species.fight * 0.34) * lineForgiveness * (h.surging > 0 ? 2.05 : 1);
    h.clickIn -= dt;
    if (h.clickIn <= 0) {
      reelClick(h.tension);
      h.clickIn = 0.09;
    }
    if (rand() < dt * 7) splashAt(hookedFishX(), 3, 110);
  } else {
    h.tension -= dt * 0.58;
    h.distance += dt * (h.surging > 0 ? 1.05 : 0.3) * (0.5 + h.species.fight);
  }
  h.tension = Math.max(0.04, h.tension);
  h.distance = Math.min(state.castMeters + 2.5, h.distance);
  if (h.tension >= 1) { lineBreaks(); return; }
  if (h.distance <= 0.45) landFish();
}

function updateParticles(dt) {
  for (const d of state.droplets) {
    d.age += dt;
    d.vy += 780 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  state.droplets = state.droplets.filter((d) => d.y < VIEW.waterY + 8 && d.age < 1.4);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
}

// ---------- drawing the scene ----------

function aimLabel() {
  if (state.power > 0.78) return 'deep moon water';
  if (state.power > 0.45) return 'open water';
  return 'the near reeds';
}

function promptText() {
  if (state.messageLeft > 0) return { text: state.message, urgent: false };
  switch (state.phase) {
    case 'aim': return { text: 'Hold SPACE or press and hold to charge your cast · mouse aims', urgent: false };
    case 'charge': return { text: 'Release to throw — past the mark is deep, rare water', urgent: false };
    case 'cast': return { text: 'Away it goes…', urgent: false };
    case 'wait': return { text: 'Watch the bobber. Strike the instant it plunges.', urgent: false };
    case 'bite': return { text: 'BITE! Press SPACE / click NOW!', urgent: true };
    case 'reel': return { text: 'Hold to reel · release when it surges or the line will snap', urgent: false };
    case 'landed': return { text: 'Landed and counted. Press SPACE to cast again · B for the shop', urgent: false };
    default: return { text: '', urgent: false };
  }
}

function draw() {
  const t = state.t;
  drawSky(ctx, t, state.dayFrac);
  drawWater(ctx, t, state.dayFrac, state.shop.lantern);
  for (const cruiser of state.cruisers) cruiser.draw(ctx);
  drawRipples(ctx, state.ripples);
  drawDock(ctx, t, state.shop.lantern);

  const bend = state.phase === 'charge' ? state.power * 0.45
    : state.phase === 'reel' && state.hooked ? 0.35 + state.hooked.tension * 0.65
    : state.phase === 'bite' ? 0.5 : 0.08;
  const lean = state.phase === 'reel' && state.hooked ? -state.hooked.tension * 0.7 : 0;
  const { tip } = drawAngler(ctx, { t, bend, lean, charging: state.phase === 'charge' });
  state.rodTip = tip;

  drawLineAndFish(tip, t);
  drawDroplets(ctx, state.droplets);

  if (state.title && state.phase !== 'summary') drawTitle(ctx, t);
  drawTopBar(ctx, state);
  if (!state.shopOpen && state.phase !== 'summary') drawMiniLog(ctx, state);
  if (state.phase === 'charge') drawPowerMeter(ctx, state.power, aimLabel());
  if (state.phase === 'reel' && state.hooked) {
    drawTensionMeter(ctx, state.hooked.tension, state.hooked.distance, state.hooked.surging > 0);
  }
  if (state.phase === 'landed' && state.caught) drawCatchCard(ctx, state.caught, t);
  if (state.shopOpen) state.shopButtons = drawShopAndLog(ctx, state);
  if (state.phase === 'summary') drawDaySummary(ctx, state);
  const prompt = promptText();
  if (prompt.text && !state.shopOpen && state.phase !== 'summary') {
    drawPrompt(ctx, prompt.text, prompt.urgent);
  }
  drawHelp(ctx, isMuted());
  if (state.paused) drawPaused(ctx);
}

function drawLineAndFish(tip, t) {
  const waterY = VIEW.waterY;
  switch (state.phase) {
    case 'aim':
    case 'charge': {
      // The lure dangles from the tip, swinging, ready.
      const sway = Math.sin(t * 2.1) * (state.phase === 'charge' ? 4 : 13);
      const lurePos = { x: tip.x + sway, y: tip.y + 64 };
      drawLine(ctx, tip, lurePos, { sag: 4, t });
      drawLure(ctx, lurePos.x, lurePos.y, t, state.shop.lure);
      if (state.phase === 'charge') drawAimPreview(tip);
      break;
    }
    case 'cast': {
      const lure = state.lure;
      drawLine(ctx, tip, lure, { sag: 26, t });
      drawLure(ctx, lure.x, lure.y, t, state.shop.lure);
      break;
    }
    case 'wait':
    case 'bite': {
      const bobY = waterY - 2 + Math.sin(t * 2.4) * 2.4 + state.dip;
      if (state.visitor) {
        const v = state.visitor;
        drawFish(ctx, {
          x: v.x, y: v.y, length: v.length,
          angle: v.dir > 0 ? 0 : Math.PI, flip: v.dir > 0 ? 1 : -1,
          phase: v.phase, species: v.species, silhouette: state.phase === 'wait',
        });
      }
      drawLine(ctx, tip, { x: state.bobberX, y: bobY - 18 }, { sag: 44, t });
      drawLure(ctx, state.bobberX, waterY + 30 + state.dip, t, state.shop.lure);
      drawBobber(ctx, state.bobberX, bobY, 0);
      if (state.phase === 'bite') drawBiteMark(ctx, state.bobberX, bobY, t);
      break;
    }
    case 'reel': {
      const h = state.hooked;
      const fx = hookedFishX();
      const leapF = h.leap > 0 ? Math.sin((1 - h.leap / 0.85) * Math.PI) : 0;
      const fy = waterY + 24 - leapF * 118 + Math.sin(t * 5.2) * 5;
      const thrash = Math.sin(h.phase * 1.6) * 0.16;
      const fishAngle = Math.PI + thrash - leapF * 0.5;
      drawFish(ctx, {
        x: fx, y: fy, length: h.length,
        angle: fishAngle, flip: -1,
        phase: h.phase, species: h.species,
      });
      const mouth = {
        x: fx + Math.cos(fishAngle) * h.length * 0.48,
        y: fy + Math.sin(fishAngle) * h.length * 0.48,
      };
      drawLine(ctx, tip, mouth, { sag: 12, tension: h.tension, t });
      drawLure(ctx, mouth.x, mouth.y + 8, t, state.shop.lure);
      if (leapF > 0.25 && rand() < 0.5) splashAt(fx, 2, 130);
      break;
    }
    case 'landed': {
      const c = state.caught;
      // The leap that ends in the creel, held at its shining apex.
      const f = state.frozen ? 0.5 : 1 - Math.max(0, state.landedLeft) / 3.6;
      const arc = Math.sin(Math.min(1, f * 1.6) * Math.PI);
      const fx = VIEW.dockEndX + 132 - f * 66;
      const fy = waterY - 26 - arc * 178;
      const fishAngle = -0.55 + f * 0.5;
      drawFish(ctx, {
        x: fx, y: fy, length: c.length,
        angle: fishAngle, phase: t * 8, species: c.species,
      });
      drawLine(ctx, tip, {
        x: fx + Math.cos(fishAngle) * c.length * 0.48,
        y: fy + Math.sin(fishAngle) * c.length * 0.48,
      }, { sag: 26, t });
      break;
    }
    default: break;
  }
}

/** Dotted preview of the cast arc while charging. */
function drawAimPreview(tip) {
  const speed = castSpeed();
  let x = tip.x, y = tip.y;
  let vx = Math.cos(state.aimAngle) * speed;
  let vy = Math.sin(state.aimAngle) * speed;
  ctx.fillStyle = 'rgba(255, 209, 102, 0.95)';
  ctx.strokeStyle = 'rgba(58, 36, 5, 0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 42; i++) {
    const dt = 0.055;
    vy += 1050 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y > VIEW.waterY) break;
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 4.6 - i * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  if (y >= VIEW.waterY - 4) {
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(Math.min(1246, x), VIEW.waterY + 3, 26, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------- input ----------

function press() {
  wakeAudio();
  if (state.paused || state.shopOpen || state.phase === 'summary') return;
  state.holding = true;
  if (state.phase === 'aim') startCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'landed') state.phase = 'aim';
}

function release() {
  state.holding = false;
  if (state.phase === 'charge' && !state.shopOpen && !state.paused) releaseCast();
}

function resetDay() {
  state.phase = 'aim';
  state.dayLeft = DAY_SECONDS;
  state.coins = 0;
  state.catches = 0;
  state.log = [];
  state.best = null;
  state.shop = { line: 0, lure: 0, lantern: 0 };
  state.shopOpen = false;
  state.title = true;
  state.hooked = null;
  state.visitor = null;
  state.caught = null;
  spawnCruisers();
  say('A new evening. The lanterns are lit.', 2.4);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ') {
    event.preventDefault();
    press();
  } else if (key === 'b') {
    wakeAudio();
    if (state.phase !== 'reel' && state.phase !== 'bite' && state.phase !== 'summary') {
      state.shopOpen = !state.shopOpen;
    }
  } else if (key === 'p') {
    state.paused = !state.paused;
  } else if (key === 'r') {
    resetDay();
  } else if (key === 'm') {
    wakeAudio();
    say(toggleMute() ? 'Sound off. Just the water.' : 'Sound on.', 1.6);
  } else if (state.shopOpen && ['1', '2', '3'].includes(key)) {
    buy(SHOP[Number(key) - 1]);
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') release();
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const point = canvasPoint(event);
  if (state.shopOpen) {
    wakeAudio();
    const button = state.shopButtons.find(
      (b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h,
    );
    if (button) buy(SHOP.find((item) => item.id === button.id));
    return;
  }
  press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointermove', (event) => {
  const point = canvasPoint(event);
  const dx = Math.max(60, point.x - state.rodTip.x);
  const dy = point.y - state.rodTip.y;
  state.aimAngle = Math.max(-1.08, Math.min(-0.42, Math.atan2(dy - 190, dx)));
});

// ---------- screenshot scenes (?shot=1..4): the game's richest moments ----------

function presetEntry(id, weight) {
  const species = SPECIES.find((s) => s.id === id);
  return { species, weight, coins: Math.round(weight * species.coinsPerKg) };
}

function presetEvening() {
  state.title = false;
  state.log = [
    presetEntry('ember-minnow', 0.24),
    presetEntry('reed-perch', 0.86),
    presetEntry('dusk-bream', 1.64),
    presetEntry('glimmer-eel', 1.18),
    presetEntry('starbelly-trout', 2.42),
    presetEntry('reed-perch', 1.02),
    presetEntry('dusk-bream', 2.05),
  ];
  state.catches = state.log.length;
  state.coins = state.log.reduce((sum, e) => sum + e.coins, 0);
  state.best = state.log.reduce((a, b) => (b.weight > a.weight ? b : a));
  state.dayLeft = 97;
}

function setupShot(which) {
  state.frozen = true;
  spawnCruisers();
  if (which === '1') {
    // Cover: title, giant moon, a cast charging toward deep water.
    presetEvening();
    state.title = true;
    state.phase = 'charge';
    state.power = 0.72;
    state.dayLeft = 132;
  } else if (which === '2') {
    // The fight: a Moonglass Koi on the line, surging against a red meter.
    presetEvening();
    const koi = SPECIES.find((s) => s.id === 'moonglass-koi');
    state.phase = 'reel';
    state.castMeters = 14;
    state.hooked = {
      species: koi, weight: 4.8, length: 234, distance: 7.1, tension: 0.79,
      phase: 2.2, surgeIn: 99, surging: 0.9, leapIn: 99, leap: 0.64, clickIn: 0,
    };
    splashAt(hookedFishX(), 42, 210);
  } else if (which === '3') {
    // The landing: koi in the air, card up, catch counted in the log.
    presetEvening();
    const entry = presetEntry('moonglass-koi', 4.8);
    state.log.push(entry);
    state.catches += 1;
    state.coins += entry.coins;
    state.best = entry;
    state.caught = { ...entry, length: 234, count: state.catches };
    state.phase = 'landed';
    state.landedLeft = 3.6;
    splashAt(VIEW.dockEndX + 80, 46, 220);
  } else if (which === '4') {
    // The ledger: log, day's worth and the tackle shop.
    presetEvening();
    const entry = presetEntry('moonglass-koi', 4.8);
    state.log.push(entry);
    state.catches += 1;
    state.coins += entry.coins;
    state.best = entry;
    state.shop = { line: 1, lure: 1, lantern: 2 };
    state.phase = 'aim';
    state.shopOpen = true;
  }
}

// ---------- main loop ----------

spawnCruisers();
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
