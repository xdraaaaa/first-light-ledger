// hud.js — the right rail and hint bar: day clock, counted creel, coins,
// the cast/tension meter with its safe band, and context hints per state.

import { SPOTS } from "./spots.js";
import { speciesById } from "./fish.js";
import { SWEET_SPOT, SAFE_TENSION } from "./cast.js";
import {
  clockLabel, dayValue, journalCount, currentSpot, CREEL_CAPACITY,
} from "./state.js";

const el = (id) => document.getElementById(id);

export function refreshHud(state) {
  el("hud-day").textContent = `Day ${state.day}`;
  el("hud-clock").textContent = clockLabel(state);
  el("hud-spot").textContent = currentSpot(state).name;
  el("hud-weather").textContent = state.weather.label;
  el("hud-depth").textContent = `${currentSpot(state).depthM} m`;
  el("hud-coins").innerHTML = `${state.coins} <span class="unit">coins</span>`;
  el("hud-creel").textContent = `${state.creel.length} / ${CREEL_CAPACITY}`;
  el("hud-value").innerHTML = `${dayValue(state)} <span class="unit">coins</span>`;
  el("hud-journal").textContent = `${journalCount(state)} / 12`;
  el("btn-sound").innerHTML = `${state.muted ? "Sound off" : "Sound on"} <kbd>M</kbd>`;
  refreshCreelList(state);
  refreshMeter(state);
  refreshSpotDots(state);
  refreshHint(state);
}

function refreshCreelList(state) {
  const list = el("creel-list");
  if (state.creel.length === 0) {
    list.innerHTML = `<li class="empty">Empty. The first cast is waiting.</li>`;
    return;
  }
  const recent = [...state.creel].slice(-4).reverse();
  list.innerHTML = recent.map((c) => {
    const s = speciesById(c.speciesId);
    return `<li><span>${s.name}</span><span class="w">${c.weightKg.toFixed(2)} kg</span><span class="p">${c.price}c</span></li>`;
  }).join("");
}

function setMeter({ label, value, fill, safe, danger, left, mid, right, needleAt }) {
  el("meter-label").textContent = label;
  el("meter-value").textContent = value;
  const fillEl = el("meter-fill");
  fillEl.style.width = `${Math.max(0, Math.min(1, fill)) * 100}%`;
  const safeEl = el("meter-safe");
  safeEl.style.left = `${safe[0] * 100}%`;
  safeEl.style.width = `${(safe[1] - safe[0]) * 100}%`;
  const dangerEl = el("meter-danger");
  if (danger) {
    dangerEl.style.left = `${danger[0] * 100}%`;
    dangerEl.style.width = `${(danger[1] - danger[0]) * 100}%`;
    dangerEl.style.display = "block";
  } else dangerEl.style.display = "none";
  el("meter-needle").style.left = `calc(${Math.max(0, Math.min(1, needleAt)) * 100}% - 1px)`;
  el("meter-left").textContent = left;
  el("meter-mid").textContent = mid;
  el("meter-right").textContent = right;
}

function refreshMeter(state) {
  const dist = el("hud-distance"), stam = el("hud-stamina");
  if (state.mode === "fight" && state.fight) {
    const f = state.fight;
    const inSafe = f.tension >= SAFE_TENSION[0] && f.tension <= SAFE_TENSION[1];
    setMeter({
      label: "Line tension",
      value: f.tension > 0.86 ? "SINGING — ease off!"
        : f.tension < 0.16 ? "slack — reel!"
        : inSafe ? "safe band" : "careful",
      fill: f.tension, safe: SAFE_TENSION, danger: [0.86, 1],
      left: "slack", mid: "safe band", right: "snap",
      needleAt: f.tension,
    });
    dist.textContent = `${Math.max(0, f.distanceM).toFixed(1)} m`;
    stam.textContent = `${Math.round(f.stamina * 100)}%`;
    return;
  }
  dist.textContent = "—"; stam.textContent = "—";
  if (state.mode === "charging") {
    const inSweet = state.charge >= SWEET_SPOT[0] && state.charge <= SWEET_SPOT[1];
    setMeter({
      label: "Cast power",
      value: inSweet ? "SWEET SPOT — release!" : `${Math.round(state.charge * 100)}%`,
      fill: state.charge, safe: SWEET_SPOT, danger: [0.93, 1],
      left: "short", mid: "sweet spot", right: "wild",
      needleAt: state.charge,
    });
  } else if (state.mode === "bite") {
    setMeter({
      label: "Hook window", value: "NOW!",
      fill: state.biteTimer / 0.95, safe: [0, 1], danger: null,
      left: "gone", mid: "set the hook", right: "bite",
      needleAt: state.biteTimer / 0.95,
    });
  } else if (state.mode === "waiting") {
    setMeter({
      label: "Watching the bobber", value: "wait for the ring",
      fill: 0.12, safe: SWEET_SPOT, danger: null,
      left: "patient", mid: "shadows circling", right: "bite soon",
      needleAt: 0.12,
    });
  } else {
    setMeter({
      label: "Cast power", value: state.mode === "idle" ? "ready — hold Space" : "—",
      fill: 0, safe: SWEET_SPOT, danger: [0.93, 1],
      left: "short", mid: "sweet spot", right: "wild",
      needleAt: 0,
    });
  }
}

function refreshSpotDots(state) {
  el("spot-dots").innerHTML = SPOTS.map((spot, i) => {
    const cls = i === state.spotIndex ? "here" : state.unlockedSpots[i] ? "" : "locked";
    const mark = state.unlockedSpots[i] ? `${i + 1}` : "✕";
    return `<span class="spot-dot ${cls}">${mark} ${spot.short}</span>`;
  }).join("");
}

const HINTS = {
  title: "One sentence of a goal: fill the creel before dusk, then close the day in the ledger.",
  idle: "Hold Space to charge the cast. Release in the amber sweet spot.",
  charging: "Release in the green band for a clean, quiet landing…",
  flying: "There it goes — watch where it lands.",
  waiting: "Watch the bobber and the shadows. Press Space only on the bite ring.",
  bite: "NOW! Set the hook — Space!",
  fight: "Hold to reel in the safe band. Release when the line sings; never let it go slack.",
  catch: "Counted and in the creel. The ledger remembers.",
  ledger: "Sell the creel, mend the gear, unlock deeper water.",
  dayend: "Dusk. Open the ledger and close the day.",
};

function refreshHint(state) {
  const hint = el("hint");
  hint.textContent = state.message || HINTS[state.mode] || "";
  hint.classList.toggle("urgent", state.mode === "bite" ||
    (state.mode === "fight" && state.fight && state.fight.tension > 0.86));
}
