// cast.js — the hands of the game: charge and throw the cast, watch the
// bobber, set the hook inside the bite window, then reel against tension.
// Greed snaps the line; slack lets the fish shake free.

import { pickSpecies, rollCatch } from "./fish.js";
import { gearLevel, currentSpot, recordCatch, CREEL_CAPACITY } from "./state.js";
import { sounds } from "./audio.js";

// Shared lake geometry (canvas is 880x600). The dock sits left, open water right.
export const GEO = {
  W: 880, H: 600,
  surfaceY: 272,
  dockX: 36, dockW: 196, dockY: 300,
  fisherX: 168, fisherY: 300,
  rodTipX: 258, rodTipY: 186,
  waterLeft: 232, waterRight: 852,
  floorY: 566,
};

export const SWEET_SPOT = [0.6, 0.84];   // cast power band that lands clean
export const SAFE_TENSION = [0.34, 0.78];

export function aimToBobberX(state) {
  const spot = currentSpot(state);
  const rod = gearLevel(state, "rod");
  const reach = Math.min(1, spot.castRange + rod.castBonus);
  const span = (GEO.waterRight - GEO.waterLeft) * reach;
  return GEO.waterLeft + 40 + state.aim * span;
}

export function beginCharge(state) {
  if (state.mode !== "idle") return false;
  if (state.creel.length >= CREEL_CAPACITY) {
    state.message = "Creel full (10/10). Open the ledger (L) and sell the day.";
    sounds.denied();
    return false;
  }
  state.mode = "charging";
  state.charge = 0;
  state.chargeDir = 1;
  return true;
}

export function updateCharge(state, dt) {
  if (state.mode !== "charging") return;
  state.charge += state.chargeDir * dt * 0.85;
  if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
  if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
}

export function castQuality(power) {
  if (power >= SWEET_SPOT[0] && power <= SWEET_SPOT[1]) return "sweet";
  if (power < 0.35) return "short";
  if (power > 0.93) return "wild";
  return "fair";
}

export function releaseCast(state) {
  if (state.mode !== "charging") return;
  const power = state.charge;
  const quality = castQuality(power);
  const targetX = aimToBobberX(state);
  // Power scales how far toward (or past) the aim point the bobber lands.
  const landing = GEO.waterLeft + 30 +
    (targetX - GEO.waterLeft - 30) * (0.35 + power * 0.78) +
    (quality === "wild" ? (state.rand() - 0.5) * 70 : 0);
  const bobberX = Math.max(GEO.waterLeft + 24, Math.min(GEO.waterRight, landing));
  const depth01 = Math.max(0.05, Math.min(1,
    (bobberX - GEO.waterLeft) / (GEO.waterRight - GEO.waterLeft) *
    (currentSpot(state).depthM / 9) + power * 0.25));

  // Pre-compute the flight arc so render can draw the dotted cast line.
  const arc = [];
  const steps = 26;
  const peak = 90 + power * 150;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    arc.push({
      x: GEO.rodTipX + (bobberX - GEO.rodTipX) * t,
      y: GEO.rodTipY + (GEO.surfaceY - GEO.rodTipY) * t - Math.sin(t * Math.PI) * peak,
    });
  }
  state.cast = { power, quality, bobberX, bobberY: GEO.surfaceY, arc, depth01, flyT: 0 };
  state.mode = "flying";
  sounds.castWhoosh();
}

export function updateFlight(state, dt) {
  if (state.mode !== "flying" || !state.cast) return;
  state.cast.flyT += dt * 1.7;
  if (state.cast.flyT >= 1) {
    state.cast.flyT = 1;
    landBobber(state);
  }
}

function landBobber(state) {
  const { quality } = state.cast;
  state.mode = "waiting";
  const bait = gearLevel(state, "bait");
  const waitBase = 2.2 + state.rand() * 4.2;
  const qualityFactor = quality === "sweet" ? 0.62 : quality === "wild" ? 1.5 : 1;
  state.waitTimer = waitBase * qualityFactor /
    (bait.biteBonus * state.weather.biteRate);
  spawnShadows(state);
  addRipple(state, state.cast.bobberX, quality === "sweet" ? 1 : 1.8);
  addSplash(state, state.cast.bobberX, GEO.surfaceY, quality === "wild" ? 16 : 8);
  sounds.splash(quality === "wild");
  state.message = quality === "sweet"
    ? "Sweet cast. Barely a ripple — now watch the bobber."
    : quality === "wild"
      ? "Wild cast! That splash scared half the lake."
      : "Bobber down. Watch for the dip and the ring.";
}

function spawnShadows(state) {
  const spot = currentSpot(state);
  const count = 2 + Math.floor(state.rand() * 3);
  state.shadows = [];
  for (let i = 0; i < count; i++) {
    state.shadows.push({
      x: state.cast.bobberX + (state.rand() - 0.5) * 340,
      depth: 0.2 + state.rand() * 0.65,
      size: 44 + state.rand() * 70 * (spot.depthM / 9 + 0.4),
      phase: state.rand() * Math.PI * 2,
      speed: 0.25 + state.rand() * 0.5,
      speciesId: null,
    });
  }
}

export function updateWaiting(state, dt) {
  if (state.mode !== "waiting") return;
  state.waitTimer -= dt;
  // Shadows drift toward the bobber as the bite approaches.
  for (const s of state.shadows) {
    s.phase += dt * s.speed * 2;
    s.x += (state.cast.bobberX - s.x) * dt * 0.12;
  }
  if (state.waitTimer <= 0) {
    state.mode = "bite";
    // The hook window; a better rod reads the bite a fraction sooner.
    state.biteTimer = 0.95 + gearLevel(state, "rod").forgive;
    addRipple(state, state.cast.bobberX, 2.4);
    sounds.bite();
    state.message = "Now! Set the hook — Space!";
  }
}

export function updateBite(state, dt) {
  if (state.mode !== "bite") return;
  state.biteTimer -= dt;
  if (state.biteTimer <= 0) {
    endCast(state, "Too slow — the fish took the bait and left. Cast again.");
    sounds.escape();
  }
}

// Pressing the action button during the bite window sets the hook;
// pressing it early while waiting spooks the fish.
export function hookAttempt(state) {
  if (state.mode === "waiting") {
    endCast(state, "Too eager — you yanked the bait away. Wait for the ring.");
    sounds.plip();
    return;
  }
  if (state.mode !== "bite") return;
  const bait = gearLevel(state, "bait");
  const species = pickSpecies(state.spotIndex, state.cast.depth01, bait.rarePull, state.rand);
  const landed = rollCatch(species, state.rand);
  const distanceM = 7 + state.cast.depth01 * 16 + species.weightKg[1] * 0.4;
  state.fight = {
    species, landed,
    distanceM, startDistanceM: distanceM,
    tension: 0.45, stamina: 1,
    surgePhase: state.rand() * Math.PI * 2,
    surgeTimer: 1.2 + state.rand() * 1.6,
    surging: false,
    dangerTime: 0, slackTime: 0,
    fishX: state.cast.bobberX, fishY: GEO.surfaceY + 46,
    reelClickAcc: 0, creakAcc: 0,
    cleanFight: true,
  };
  state.mode = "fight";
  sounds.hookSet();
  addSplash(state, state.cast.bobberX, GEO.surfaceY, 14);
  state.message = `Hooked! Something ${species.weightKg[1] > 4 ? "heavy" : "lively"} — hold to reel, ease off in the red.`;
}

export function updateFight(state, dt, holding) {
  if (state.mode !== "fight" || !state.fight) return;
  const f = state.fight;
  const rod = gearLevel(state, "rod");
  const line = gearLevel(state, "line");
  const pull = f.species.pull * (0.55 + f.landed.weightKg / Math.max(1, f.species.weightKg[1]) * 0.7);

  // Fish behaviour: runners surge in bursts, divers pull down steadily,
  // thrashers spike, darts jitter. Stamina drains the pattern over time.
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surging = !f.surging;
    const base = f.species.fight === "runner" ? (f.surging ? 0.9 : 1.7)
      : f.species.fight === "thrasher" ? (f.surging ? 0.55 : 1.1)
      : f.species.fight === "diver" ? (f.surging ? 1.6 : 1.2)
      : (f.surging ? 0.5 : 0.8);
    f.surgeTimer = base * (0.7 + state.rand() * 0.6) * (1.25 - f.stamina * 0.45);
  }
  const surgeForce = f.surging
    ? pull * (f.species.fight === "thrasher" ? 0.85 : 0.62) * (0.4 + f.stamina * 0.6)
    : pull * 0.12;

  if (holding) {
    const gain = (1.5 + rod.castBonus * 3) * (1.15 - f.tension * 0.45);
    f.distanceM -= gain * dt;
    f.tension += (0.34 + surgeForce * 0.55 - rod.forgive * 0.5) * dt;
    f.stamina -= dt * 0.055 * (1.3 - pull * 0.35) / f.species.stamina *
      (f.tension >= SAFE_TENSION[0] && f.tension <= SAFE_TENSION[1] ? 1.5 : 0.8);
    f.reelClickAcc += dt;
    if (f.reelClickAcc > 0.09) { f.reelClickAcc = 0; sounds.reelClick(); }
  } else {
    f.tension -= dt * 0.55;
    f.distanceM += dt * (f.surging ? pull * 0.85 : pull * 0.18);
    f.stamina += dt * 0.012; // resting the fish a little is the price of slack
  }
  f.tension += surgeForce * dt * (holding ? 0.35 : 0.08);
  f.tension = Math.max(0, Math.min(1.15, f.tension));
  f.stamina = Math.max(0.08, Math.min(1, f.stamina));
  f.distanceM = Math.min(f.startDistanceM + 6, f.distanceM);

  // Where the fish is drawn: closer to the dock and nearer the surface
  // as distance falls; surging fish break the surface.
  const closeness = 1 - Math.max(0, f.distanceM) / f.startDistanceM;
  f.fishX = GEO.waterLeft + 90 + (1 - closeness) * (state.cast.bobberX - GEO.waterLeft - 90);
  const depthPx = f.species.depth * 190 * (0.35 + f.stamina * 0.65);
  f.fishY = GEO.surfaceY + 26 + depthPx - (f.surging ? 44 : 0) - closeness * 30;
  if (f.fishY < GEO.surfaceY + 8 && state.rand() < dt * 6) {
    addSplash(state, f.fishX - 30, GEO.surfaceY, 5);
  }
  if (f.tension > 0.86) {
    f.creakAcc += dt;
    if (f.creakAcc > 0.35) { f.creakAcc = 0; sounds.creak(); }
  }

  // Failure: snap in the red, or shake free on slack.
  if (f.tension >= line.snapAt) {
    f.dangerTime += dt;
    f.cleanFight = false;
    if (f.dangerTime > 0.55) {
      endCast(state, "Snap! The line parted in the red. Ease off when it sings.");
      sounds.snap();
      return;
    }
  } else f.dangerTime = Math.max(0, f.dangerTime - dt * 2);

  if (f.tension < 0.14) {
    f.slackTime += dt;
    if (f.slackTime > 1.5) {
      endCast(state, "Slack line — the fish shook the hook free.");
      sounds.escape();
      return;
    }
  } else f.slackTime = Math.max(0, f.slackTime - dt * 2);

  if (f.distanceM <= 0) landFish(state);
}

function landFish(state) {
  const f = state.fight;
  const isNew = recordCatch(state, f.landed);
  state.lastCatch = { ...f.landed, species: f.species, isNew, cleanFight: f.cleanFight };
  state.mode = "catch";
  state.fight = null;
  state.cast = null;
  state.shadows = [];
  addSplash(state, GEO.waterLeft + 70, GEO.surfaceY, 22);
  sounds.splash(true);
  sounds.catchChime(!!f.species.legendary);
}

export function endCast(state, message) {
  state.mode = "idle";
  state.cast = null;
  state.fight = null;
  state.shadows = [];
  state.message = message;
}

export function addRipple(state, x, strength = 1) {
  if (state.reducedMotion) return;
  state.ripples.push({ x, r: 6, strength, alpha: 0.75 });
  if (state.ripples.length > 14) state.ripples.shift();
}

export function addSplash(state, x, y, count = 8) {
  if (state.reducedMotion) return;
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (state.rand() - 0.5) * 26, y,
      vx: (state.rand() - 0.5) * 90, vy: -(60 + state.rand() * 150),
      life: 0.45 + state.rand() * 0.4, r: 1.4 + state.rand() * 2.4,
    });
  }
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < GEO.surfaceY + 26);
  for (const r of state.ripples) { r.r += dt * 46 * r.strength; r.alpha -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
}
