// state.js — one fisherman, one lake, one day at a time.
// Holds the run state, the seeded random source, the day clock,
// and what persists between visits (coins, gear, journal, best day).

import { SPOTS, GEAR, weatherForDay } from "./spots.js";

export const CREEL_CAPACITY = 10;
export const DAY_START_MIN = 5 * 60 + 30;   // 05:30, first light
export const DAY_END_MIN = 19 * 60;         // 19:00, last light
const SAVE_KEY = "first-light-ledger-v1";

// Small deterministic PRNG (mulberry32) so a seed replays the same lake.
export function makeRand(seed) {
  let a = (seed >>> 0) || 1;
  return function rand() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createState(seed) {
  const rand = makeRand(seed);
  const state = {
    seed, rand,
    mode: "title",            // title idle charging flying waiting bite fight catch ledger dayend
    paused: false,
    muted: false,
    time: 0,                  // seconds since boot, drives animation
    day: 1,
    clockMin: DAY_START_MIN,
    weather: weatherForDay(1, rand),
    coins: 60,
    spotIndex: 0,
    unlockedSpots: [true, false, false, false],
    gear: { rod: 0, line: 0, bait: 0 },
    creel: [],                // today's counted catch: {speciesId, weightKg, lengthCm, price}
    journal: {},              // speciesId -> {count, bestKg}
    bestDayValue: 0,
    daysFished: 0,
    aim: 0.55,                // 0..1 along the water
    cast: null,               // {power, quality, bobberX, bobberY, arc:[{x,y}], depth01}
    charge: 0, chargeDir: 1,
    waitTimer: 0, biteTimer: 0,
    shadows: [],              // fish silhouettes circling the bobber
    fight: null,              // {species, catchRoll, distanceM, tension, stamina, ...}
    lastCatch: null,
    message: "",
    particles: [],
    ripples: [],
    reducedMotion: false,
    staged: false,            // screenshot staging: do not persist
  };
  return state;
}

export function dayValue(state) {
  return state.creel.reduce((sum, c) => sum + c.price, 0);
}

export function creelFull(state) {
  return state.creel.length >= CREEL_CAPACITY;
}

export function journalCount(state) {
  return Object.keys(state.journal).length;
}

export function clockLabel(state) {
  const m = Math.floor(state.clockMin);
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// 0 at dawn, 1 at dusk — drives sun position and sky warmth.
export function dayFraction(state) {
  return Math.max(0, Math.min(1,
    (state.clockMin - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN)));
}

export function gearLevel(state, kind) {
  return GEAR[kind].levels[state.gear[kind]];
}

export function currentSpot(state) {
  return SPOTS[state.spotIndex];
}

// Advance the day clock. Returns "dusk" on the tick the day runs out.
export function advanceClock(state, dtSeconds) {
  if (state.mode === "title" || state.paused) return null;
  const minutesPerSecond = 1.6; // a full day in about eight and a half minutes
  state.clockMin += dtSeconds * minutesPerSecond;
  if (state.clockMin >= DAY_END_MIN) {
    state.clockMin = DAY_END_MIN;
    return "dusk";
  }
  return null;
}

export function startNextDay(state) {
  state.daysFished += 1;
  state.day += 1;
  state.clockMin = DAY_START_MIN;
  state.weather = weatherForDay(state.day, state.rand);
  state.creel = [];
  state.cast = null;
  state.fight = null;
  state.shadows = [];
  state.mode = "idle";
}

export function recordCatch(state, landed) {
  const isNew = !state.journal[landed.speciesId];
  const entry = state.journal[landed.speciesId] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, landed.weightKg);
  state.journal[landed.speciesId] = entry;
  state.creel.push(landed);
  if (dayValue(state) > state.bestDayValue) state.bestDayValue = dayValue(state);
  return isNew;
}

export function saveProgress(state) {
  if (state.staged) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: state.coins, day: state.day, gear: state.gear,
      unlockedSpots: state.unlockedSpots, journal: state.journal,
      bestDayValue: state.bestDayValue, daysFished: state.daysFished,
      muted: state.muted, spotIndex: state.spotIndex,
    }));
  } catch { /* private mode: the lake still works, it just forgets */ }
}

export function loadProgress(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    state.coins = saved.coins ?? state.coins;
    state.day = saved.day ?? state.day;
    state.gear = { ...state.gear, ...saved.gear };
    state.unlockedSpots = saved.unlockedSpots ?? state.unlockedSpots;
    state.journal = saved.journal ?? {};
    state.bestDayValue = saved.bestDayValue ?? 0;
    state.daysFished = saved.daysFished ?? 0;
    state.muted = !!saved.muted;
    state.spotIndex = saved.spotIndex ?? 0;
    if (!state.unlockedSpots[state.spotIndex]) state.spotIndex = 0;
    state.weather = weatherForDay(state.day, state.rand);
    return true;
  } catch {
    return false;
  }
}
