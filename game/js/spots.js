// spots.js — the four waters of the lake, the weather that crosses them,
// and the gear the dock shop sells. Pure configuration; no game state here.

export const SPOTS = [
  {
    id: "reed-shallows", name: "Reed Shallows", short: "Reeds",
    depthM: 2, unlockCost: 0, castRange: 0.72,
    blurb: "Warm water among the reeds. Forgiving, and full of small bright fish.",
    hill: "#1d4a3e", weed: 26, rocks: 3,
  },
  {
    id: "old-pier", name: "Old Pier", short: "Pier",
    depthM: 4, unlockCost: 120, castRange: 0.85,
    blurb: "Pilings, shade, and fish that have learned a thing or two.",
    hill: "#184238", weed: 16, rocks: 6,
  },
  {
    id: "deep-channel", name: "Deep Channel", short: "Channel",
    depthM: 9, unlockCost: 320, castRange: 1.0,
    blurb: "Cold green water over the old riverbed. Heavy fish, long fights.",
    hill: "#12362f", weed: 8, rocks: 10,
  },
  {
    id: "misty-inlet", name: "Misty Inlet", short: "Inlet",
    depthM: 6, unlockCost: 650, castRange: 0.95,
    blurb: "Mist till mid-morning. Something old moves under it.",
    hill: "#1a4038", weed: 20, rocks: 5, mist: true,
  },
];

export const WEATHERS = [
  { id: "calm", label: "calm", biteRate: 1.0, ripple: 1.0, skyWarmth: 1.0 },
  { id: "breeze", label: "breeze", biteRate: 0.85, ripple: 1.8, skyWarmth: 0.8 },
  { id: "rain", label: "soft rain", biteRate: 1.35, ripple: 2.6, skyWarmth: 0.45 },
  { id: "golden", label: "golden still", biteRate: 1.15, ripple: 0.7, skyWarmth: 1.25 },
];

// Gear ladders. Each level is bought once, in order, at the dock shop.
export const GEAR = {
  rod: {
    label: "Rod", icon: "rod",
    levels: [
      { name: "Willow switch", cost: 0, castBonus: 0, forgive: 0 },
      { name: "Split-cane rod", cost: 90, castBonus: 0.08, forgive: 0.05 },
      { name: "Dawn-ash rod", cost: 240, castBonus: 0.16, forgive: 0.11 },
      { name: "Ledgermaster rod", cost: 520, castBonus: 0.26, forgive: 0.18 },
    ],
    describe: (l) => `cast +${Math.round(l.castBonus * 100)}% · steadier line`,
  },
  line: {
    label: "Line", icon: "line",
    levels: [
      { name: "Twine line", cost: 0, snapAt: 0.92, strength: 1.0 },
      { name: "Braided line", cost: 70, snapAt: 0.96, strength: 1.25 },
      { name: "Silk-core line", cost: 190, snapAt: 1.0, strength: 1.55 },
      { name: "First-light line", cost: 430, snapAt: 1.05, strength: 1.9 },
    ],
    describe: (l) => `snap threshold ${Math.round(l.snapAt * 100)}% · strength ×${l.strength}`,
  },
  bait: {
    label: "Bait", icon: "bait",
    levels: [
      { name: "Bread crumb", cost: 0, biteBonus: 1.0, rarePull: 0 },
      { name: "Garden worms", cost: 60, biteBonus: 1.3, rarePull: 0.06 },
      { name: "Lantern grubs", cost: 170, biteBonus: 1.6, rarePull: 0.14 },
      { name: "Amber paste", cost: 390, biteBonus: 2.0, rarePull: 0.24 },
    ],
    describe: (l) => `bites ×${l.biteBonus} · rare pull +${Math.round(l.rarePull * 100)}%`,
  },
};

export function spotByIndex(index) {
  return SPOTS[Math.max(0, Math.min(SPOTS.length - 1, index))];
}

export function weatherForDay(day, rand) {
  // Day 1 is always calm — the lake introduces itself gently.
  if (day <= 1) return WEATHERS[0];
  const roll = rand();
  if (roll < 0.42) return WEATHERS[0];
  if (roll < 0.66) return WEATHERS[1];
  if (roll < 0.86) return WEATHERS[2];
  return WEATHERS[3];
}
