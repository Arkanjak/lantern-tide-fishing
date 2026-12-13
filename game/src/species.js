// species.js — who lives in the lantern-lit water, and what the tackle shop sells.
// Every name, colour and price here is original to Lantern Tide.

/**
 * A species of fish. `depth` is where it cruises (0 = just under the surface,
 * 1 = the deep dark), `reach` is how far out it will take a lure, `fight` is
 * how hard it surges against the line, and `coinsPerKg` is what the day's log
 * pays for it. `pattern` picks the markings fish.js paints on the body.
 */
export const SPECIES = [
  {
    id: 'ember-minnow', name: 'Ember Minnow', rarity: 'common',
    weightKg: [0.08, 0.35], lengthPx: [54, 78], coinsPerKg: 46,
    depth: 0.18, reach: 0.45, fight: 0.25, biteSpeed: 1.25,
    body: ['#ffb35c', '#f07f2e', '#b84a12'], belly: '#ffe3b0', fin: '#ffcf87',
    pattern: 'spots', glow: 0.15,
    blurb: 'A spark with fins. Darts at anything that glitters.',
  },
  {
    id: 'reed-perch', name: 'Reed Perch', rarity: 'common',
    weightKg: [0.3, 1.1], lengthPx: [86, 122], coinsPerKg: 38,
    depth: 0.34, reach: 0.6, fight: 0.42, biteSpeed: 1.0,
    body: ['#9fd08a', '#5d9c5f', '#2f6138'], belly: '#eef3c8', fin: '#cfe8a8',
    pattern: 'bars', glow: 0,
    blurb: 'Striped like the reeds it hides in. Honest, stubborn weight.',
  },
  {
    id: 'dusk-bream', name: 'Dusk Bream', rarity: 'uncommon',
    weightKg: [0.7, 2.2], lengthPx: [118, 158], coinsPerKg: 52,
    depth: 0.5, reach: 0.75, fight: 0.55, biteSpeed: 0.9,
    body: ['#c9b8e8', '#8d76c4', '#55407f'], belly: '#f0e8ff', fin: '#d9c8ff',
    pattern: 'scales', glow: 0.25,
    blurb: 'Violet as the last light. Feeds only while the sky is turning.',
  },
  {
    id: 'glimmer-eel', name: 'Glimmer Eel', rarity: 'uncommon',
    weightKg: [0.5, 1.8], lengthPx: [150, 210], coinsPerKg: 64,
    depth: 0.66, reach: 0.8, fight: 0.68, biteSpeed: 0.85,
    body: ['#7fe3d0', '#2ea89b', '#14655e'], belly: '#d8fff4', fin: '#a5f2e2',
    pattern: 'eel', glow: 0.55,
    blurb: 'A ribbon of green fire. It ties knots in careless lines.',
  },
  {
    id: 'starbelly-trout', name: 'Starbelly Trout', rarity: 'rare',
    weightKg: [1.2, 3.6], lengthPx: [150, 196], coinsPerKg: 78,
    depth: 0.42, reach: 0.92, fight: 0.78, biteSpeed: 0.8,
    body: ['#8fc7e8', '#4a86b8', '#26527a'], belly: '#fdf6d8', fin: '#bfe0f4',
    pattern: 'stars', glow: 0.4,
    blurb: 'Its belly carries a little constellation. Fights in bright bursts.',
  },
  {
    id: 'moonglass-koi', name: 'Moonglass Koi', rarity: 'rare',
    weightKg: [1.8, 5.2], lengthPx: [178, 238], coinsPerKg: 96,
    depth: 0.3, reach: 1.0, fight: 0.88, biteSpeed: 0.72,
    body: ['#fff3cf', '#f4c95d', '#c98a1e'], belly: '#fffaf0', fin: '#ffe9a8',
    pattern: 'koi', glow: 0.85,
    blurb: 'Cream and gold, lit from inside. The dock goes quiet when one rises.',
  },
  {
    id: 'pale-leviathan', name: 'The Pale Leviathan', rarity: 'legendary',
    weightKg: [6.0, 11.5], lengthPx: [270, 340], coinsPerKg: 130,
    depth: 0.82, reach: 1.0, fight: 1.0, biteSpeed: 0.6,
    body: ['#eef4f2', '#b9cdc9', '#6f8f8c'], belly: '#ffffff', fin: '#d5e6e2',
    pattern: 'leviathan', glow: 0.7,
    blurb: 'Older than the dock. One cast in a hundred nights finds it awake.',
  },
];

/** Rarity weights before depth, reach and lure luck bend them. */
export const RARITY_WEIGHT = {
  common: 46, uncommon: 26, rare: 11, legendary: 1.6,
};

/** Coin colour and label for each rarity, shared by the card and the log. */
export const RARITY_STYLE = {
  common:    { label: 'COMMON',    color: '#b9c9a8' },
  uncommon:  { label: 'UNCOMMON',  color: '#7fe3d0' },
  rare:      { label: 'RARE',      color: '#ffd166' },
  legendary: { label: 'LEGENDARY', color: '#fff3cf' },
};

/**
 * The tackle shop. Each track has levels; buying one changes the fishing for
 * real: a stronger line forgives a fuller tension meter, a luckier lure
 * pulls rarer fish in sooner, and a brighter lantern widens the lit water
 * where bites come quick and fish show themselves.
 */
export const SHOP = [
  {
    id: 'line', name: 'Braided Line', key: '1',
    note: 'Tension climbs slower and the red zone forgives more.',
    prices: [60, 140, 280],
    effect: (level) => `tension x${(1 - level * 0.16).toFixed(2)}`,
  },
  {
    id: 'lure', name: 'Firefly Lure', key: '2',
    note: 'Rarer fish notice you, and every bite comes sooner.',
    prices: [80, 180, 340],
    effect: (level) => `luck +${level * 35}%`,
  },
  {
    id: 'lantern', name: 'Brighter Lantern', key: '3',
    note: 'A wider pool of light: fish show, nibble and commit faster.',
    prices: [50, 120, 240],
    effect: (level) => `light radius ${150 + level * 70}px`,
  },
];

/** Seconds of dusk in one day of fishing. */
export const DAY_SECONDS = 180;

/** Letter grade for the day's worth, shown on the summary card. */
export function dayGrade(coins, catches) {
  if (coins >= 1400) return 'S — a night the dock will retell';
  if (coins >= 950) return 'A — the lanterns earned their oil';
  if (coins >= 600) return 'B — a full basket, a quiet walk home';
  if (coins >= 320) return 'C — supper, at least, is sorted';
  if (catches > 0) return 'D — the fish mostly won tonight';
  return '— the moon watched, the basket stayed empty';
}
