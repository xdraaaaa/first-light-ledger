// main.js — boot, the frame loop, mode transitions, overlay wiring,
// screenshot staging (?shot=cover|cast|catch|ledger&seed=N), and the
// verification hooks window.render_game_to_text + window.advanceTime(ms).

import {
  createState, loadProgress, saveProgress, advanceClock, startNextDay,
  dayValue, journalCount, clockLabel, recordCatch,
} from "./state.js";
import { SPOTS } from "./spots.js";
import { speciesById, drawFish } from "./fish.js";
import {
  GEO, beginCharge, updateCharge, releaseCast, updateFlight,
  updateWaiting, updateBite, hookAttempt, updateFight, updateParticles,
  addRipple, addSplash, endCast,
} from "./cast.js";
import { drawScene } from "./render.js";
import { refreshHud } from "./hud.js";
import { openLedger, closeLedger, sellCreel, renderLedger } from "./ledger.js";
import { bindInput } from "./input.js";
import { sounds, setMuted, wakeAudio } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213) >>> 0;
const shot = params.get("shot");
const state = createState(seed);
state.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (shot) state.staged = true;
else loadProgress(state);
setMuted(state.muted);

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
const el = (id) => document.getElementById(id);
const refresh = () => refreshHud(state);

let held = { action: false, left: false, right: false };
let rippleAcc = 0;

function showOverlay(id) {
  for (const oid of ["overlay-title", "overlay-catch", "overlay-ledger", "overlay-pause", "overlay-dayend"]) {
    el(oid).classList.toggle("hidden", oid !== id);
  }
}
function hideOverlays() { showOverlay(null); }

function startDay() {
  hideOverlays();
  state.mode = "idle";
  state.paused = false;
  state.message = `Day ${state.day}, ${state.weather.label}. Hold Space to charge the first cast.`;
  sounds.dawnBird();
  refresh();
}

function showCatchCard() {
  const c = state.lastCatch;
  if (!c) return;
  el("catch-kicker").textContent =
    `Landed · creel ${state.creel.length} / 10 · day value ${dayValue(state)} coins`;
  el("catch-name").textContent = c.species.name;
  el("catch-weight").textContent = `${c.weightKg.toFixed(2)} kg`;
  el("catch-length").textContent = `${c.lengthCm} cm`;
  el("catch-price").textContent = `${c.price} coins`;
  el("catch-note").textContent = c.cleanFight
    ? `${c.species.note} Kept in the safe band.`
    : `${c.species.note} The line sang, but it held.`;
  el("catch-stamp").classList.toggle("hidden", !c.isNew);
  const fishCtx = el("catch-fish").getContext("2d");
  fishCtx.clearRect(0, 0, 300, 110);
  drawFish(fishCtx, c.species, 150, 55, 230, { wiggle: 1.2 });
  showOverlay("overlay-catch");
}

function showDayEnd() {
  state.mode = "dayend";
  el("dayend-title").textContent = `Day ${state.day} is written down.`;
  el("dayend-fish").textContent = `${state.creel.length}`;
  el("dayend-value").textContent = `${dayValue(state)} coins`;
  el("dayend-best").textContent = `${state.bestDayValue} coins`;
  showOverlay("overlay-dayend");
  refresh();
}

const actions = {
  actionDown() {
    if (state.paused) return;
    if (state.mode === "title") { startDay(); return; }
    if (state.mode === "catch") { hideOverlays(); state.mode = "idle"; state.message = ""; refresh(); return; }
    if (state.mode === "idle") beginCharge(state);
    else if (state.mode === "waiting" || state.mode === "bite") hookAttempt(state);
    refresh();
  },
  actionUp() {
    if (state.mode === "charging") releaseCast(state);
    refresh();
  },
  aimNudge(delta) {
    if (state.mode === "idle" || state.mode === "charging") {
      state.aim = Math.max(0, Math.min(1, state.aim + delta));
      refresh();
    }
  },
  aimAt(x01) {
    if (state.mode !== "idle" && state.mode !== "charging") return;
    // Map canvas X to aim along the water (dock occupies the left quarter).
    state.aim = Math.max(0, Math.min(1, (x01 - 0.3) / 0.64));
  },
  toggleLedger() {
    if (state.mode === "ledger") closeLedger(state, refresh);
    else if (["idle", "dayend", "catch"].includes(state.mode)) {
      hideOverlays();
      openLedger(state, refresh);
    }
    refresh();
  },
  togglePause() {
    if (state.mode === "title" || state.mode === "ledger") return;
    state.paused = !state.paused;
    if (state.paused) showOverlay("overlay-pause");
    else hideOverlays();
    refresh();
  },
  escape() {
    if (state.mode === "ledger") closeLedger(state, refresh);
    else actions.togglePause();
    refresh();
  },
  toggleMute() {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveProgress(state);
    refresh();
  },
  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  },
  switchSpot(index) {
    if (state.mode !== "idle" && state.mode !== "title") return;
    if (!state.unlockedSpots[index]) {
      state.message = `${SPOTS[index].name} is locked — unlock it in the ledger (L) for ${SPOTS[index].unlockCost} coins.`;
      sounds.denied();
    } else {
      state.spotIndex = index;
      state.message = `${SPOTS[index].name}. ${SPOTS[index].blurb}`;
      saveProgress(state);
    }
    refresh();
  },
  confirm() {
    if (state.mode === "title") startDay();
    else if (state.mode === "catch") actions.actionDown();
  },
};
held = bindInput(state, actions);

el("btn-start").addEventListener("click", () => { wakeAudio(); startDay(); });
el("btn-catch-ok").addEventListener("click", () => actions.actionDown());
el("btn-ledger").addEventListener("click", () => { wakeAudio(); actions.toggleLedger(); });
el("btn-ledger-close").addEventListener("click", () => closeLedger(state, refresh));
el("btn-sell").addEventListener("click", () => sellCreel(state, refresh));
el("btn-next-day").addEventListener("click", () => {
  el("overlay-ledger").classList.add("hidden");
  startNextDay(state);
  saveProgress(state);
  state.message = `Day ${state.day} dawns, ${state.weather.label}. The lake is yours again.`;
  sounds.dawnBird();
  refresh();
});
el("btn-dayend-ledger").addEventListener("click", () => {
  hideOverlays();
  openLedger(state, refresh);
  refresh();
});
el("btn-pause").addEventListener("click", () => actions.togglePause());
el("btn-resume").addEventListener("click", () => actions.togglePause());
el("btn-restart-day").addEventListener("click", () => {
  state.paused = false;
  hideOverlays();
  state.clockMin = 5 * 60 + 30;
  state.creel = [];
  endCast(state, `Day ${state.day} restarted at dawn.`);
  refresh();
});
el("btn-sound").addEventListener("click", () => actions.toggleMute());
el("btn-spot").addEventListener("click", () => {
  const next = (state.spotIndex + 1) % SPOTS.length;
  actions.switchSpot(next);
});

// One simulation step. The rAF loop and advanceTime both call this.
function step(dt) {
  if (state.paused) return;
  state.time += dt;
  if (held.left) actions.aimNudge(-dt * 0.7);
  if (held.right) actions.aimNudge(dt * 0.7);

  const wasMode = state.mode;
  updateCharge(state, dt);
  updateFlight(state, dt);
  updateWaiting(state, dt);
  updateBite(state, dt);
  updateFight(state, dt, held.action);
  updateParticles(state, dt);

  if (state.mode === "waiting" && state.cast) {
    rippleAcc += dt;
    if (rippleAcc > 0.9) { rippleAcc = 0; addRipple(state, state.cast.bobberX, 0.7); }
  }
  if (wasMode === "fight" && state.mode === "catch") {
    showCatchCard();
    saveProgress(state);
  }
  if (!["title", "ledger", "dayend", "catch"].includes(state.mode)) {
    if (advanceClock(state, dt) === "dusk" && state.mode !== "fight") showDayEnd();
  }
  refresh();
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  // Screenshot staging holds its moment still so the shot is reproducible.
  if (!state.staged) step(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

// ---- screenshot staging: real states, seeded, driven through the same code
function stageShot(name) {
  state.staged = true;
  state.day = 3;
  state.coins = 148;
  state.spotIndex = 1;                       // Old Pier
  state.unlockedSpots = [true, true, false, false];
  state.gear = { rod: 1, line: 1, bait: 1 };
  state.clockMin = 6 * 60 + 42;              // 06:42, first light still on the water
  state.weather = { id: "calm", label: "calm", biteRate: 1, ripple: 1, skyWarmth: 1.1 };
  state.aim = 0.62;
  const earlier = [
    { speciesId: "emberfin", weightKg: 1.24, lengthCm: 38, price: 52 },
    { speciesId: "silt-perch", weightKg: 0.86, lengthCm: 31, price: 41 },
    { speciesId: "copper-trout", weightKg: 1.67, lengthCm: 44, price: 120 },
    { speciesId: "dusk-bream", weightKg: 1.92, lengthCm: 47, price: 85 },
  ];
  for (const c of earlier) recordCatch(state, c);
  for (const id of ["glass-minnow", "reed-pike", "mossback-carp"]) {
    state.journal[id] = { count: 2, bestKg: 1.1 };
  }
  hideOverlays();

  if (name === "cover") {
    // Mid-fight: a Lantern Catfish breaking the surface on a taut line.
    const species = speciesById("lantern-catfish");
    state.cast = {
      power: 0.74, quality: "sweet", bobberX: 690, bobberY: GEO.surfaceY,
      arc: [], depth01: 0.78, flyT: 1,
    };
    state.fight = {
      species,
      landed: { speciesId: species.id, weightKg: 4.86, lengthCm: 71, price: 194 },
      distanceM: 6.2, startDistanceM: 19.4, tension: 0.58, stamina: 0.42,
      surgePhase: 0, surgeTimer: 99, surging: true,
      dangerTime: 0, slackTime: 0, fishX: 612, fishY: GEO.surfaceY + 16,
      reelClickAcc: 0, creakAcc: 0, cleanFight: true,
    };
    state.mode = "fight";
    addSplash(state, 612, GEO.surfaceY, 26);
    addRipple(state, 612, 1.6);
    state.message = "Hold to reel in the safe band. Release when the line sings.";
  } else if (name === "cast") {
    state.mode = "bite";
    state.biteTimer = 0.8;
    state.cast = {
      power: 0.74, quality: "sweet", bobberX: 664, bobberY: GEO.surfaceY,
      arc: arcPoints(664, 0.74), depth01: 0.7, flyT: 1,
    };
    state.shadows = [
      { x: 596, depth: 0.34, size: 92, phase: 1.2, speed: 0.4 },
      { x: 726, depth: 0.52, size: 118, phase: 3.4, speed: 0.3 },
      { x: 492, depth: 0.66, size: 76, phase: 5.1, speed: 0.5 },
    ];
    addRipple(state, 664, 1.2);
    state.message = "Now! Set the hook — Space!";
  } else if (name === "catch") {
    const species = speciesById("mist-koi");
    const landed = { speciesId: species.id, weightKg: 2.41, lengthCm: 52, price: 289 };
    const isNew = recordCatch(state, landed);
    state.lastCatch = { ...landed, species, isNew, cleanFight: true };
    state.mode = "catch";
    state.message = "";
    showCatchCard();
  } else if (name === "ledger") {
    state.mode = "idle";
    openLedger(state, refresh);
  } else {
    state.mode = "idle";
  }
  // Settle animation time so ripples/particles look alive in the still.
  state.time = 4.2;
  for (const r of state.ripples) { r.r = 38; r.alpha = 0.6; }
  for (const p of state.particles) { p.y -= 14 + state.rand() * 42; p.x += (state.rand() - 0.5) * 30; }
  refresh();
  drawScene(ctx, state);
}

function arcPoints(bobberX, power) {
  const pts = [];
  const peak = 90 + power * 150;
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    pts.push({
      x: GEO.rodTipX + (bobberX - GEO.rodTipX) * t,
      y: GEO.rodTipY + (GEO.surfaceY - GEO.rodTipY) * t - Math.sin(t * Math.PI) * peak,
    });
  }
  return pts;
}

// ---- verification hooks
window.render_game_to_text = () => JSON.stringify({
  coordinateSystem: "canvas 880x600, origin top-left, x right, y down; surfaceY=272",
  mode: state.mode, paused: state.paused,
  day: state.day, clock: clockLabel(state), weather: state.weather.id,
  spot: SPOTS[state.spotIndex].name, coins: state.coins,
  creel: state.creel.length, dayValue: dayValue(state),
  journal: `${journalCount(state)}/12`,
  aim: Number(state.aim.toFixed(2)), charge: Number(state.charge.toFixed(2)),
  bobberX: state.cast ? Math.round(state.cast.bobberX) : null,
  fight: state.fight ? {
    species: state.fight.species.name,
    distanceM: Number(state.fight.distanceM.toFixed(1)),
    tension: Number(state.fight.tension.toFixed(2)),
    stamina: Number(state.fight.stamina.toFixed(2)),
  } : null,
  message: state.message,
});
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) step(1 / 60);
  drawScene(ctx, state);
};
window.__ledger = { state, actions, stageShot };

if (shot) stageShot(shot);
else {
  state.mode = "title";
  el("btn-start").textContent = state.day > 1 || journalCount(state) > 0
    ? `Continue Day ${state.day} at dawn` : "Start Day 1 at dawn";
  refresh();
  drawScene(ctx, state);
}
requestAnimationFrame(frame);
