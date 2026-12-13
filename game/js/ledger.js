// ledger.js — the day book and dock shop: every catch ruled in rows with
// weight and price, the day total, the twelve-species journal, gear upgrades,
// and unlocking deeper water. This page is what the day was worth.

import { SPOTS, GEAR } from "./spots.js";
import { SPECIES, speciesById } from "./fish.js";
import { dayValue, journalCount, saveProgress } from "./state.js";
import { sounds } from "./audio.js";

const el = (id) => document.getElementById(id);

export function openLedger(state, refresh) {
  state.modeBeforeLedger = state.mode;
  state.mode = "ledger";
  el("overlay-ledger").classList.remove("hidden");
  renderLedger(state, refresh);
  sounds.pageTurn();
}

export function closeLedger(state, refresh) {
  el("overlay-ledger").classList.add("hidden");
  state.mode = state.modeBeforeLedger === "dayend" ? "idle" : (state.modeBeforeLedger || "idle");
  if (state.mode === "ledger") state.mode = "idle";
  state.message = "";
  refresh();
}

export function renderLedger(state, refresh) {
  el("ledger-title").textContent = `The Ledger — Day ${state.day}`;
  el("ledger-coins").textContent = `${state.coins}`;
  el("journal-count").textContent = `${journalCount(state)} / 12`;

  const rows = el("ledger-rows");
  if (state.creel.length === 0) {
    rows.innerHTML = `<tr><td colspan="4" style="font-style:italic;color:#7a6438">Nothing landed yet today. The page is patient.</td></tr>`;
  } else {
    rows.innerHTML = state.creel.map((c, i) => {
      const s = speciesById(c.speciesId);
      return `<tr><td>${i + 1}</td><td>${s.name}</td><td class="num">${c.weightKg.toFixed(2)} kg</td><td class="num">${c.price}c</td></tr>`;
    }).join("");
  }
  const totalWeight = state.creel.reduce((sum, c) => sum + c.weightKg, 0);
  el("ledger-weight").textContent = `${totalWeight.toFixed(2)} kg`;
  el("ledger-total").textContent = `${dayValue(state)}c`;

  const best = [...state.creel].sort((a, b) => b.price - a.price)[0];
  el("ledger-best").textContent = best
    ? `Best fish: ${speciesById(best.speciesId).name}, ${best.weightKg.toFixed(2)} kg — ${best.price} coins.`
    : "Best fish: —";
  const sellBtn = el("btn-sell");
  sellBtn.disabled = state.creel.length === 0;
  sellBtn.textContent = state.creel.length === 0
    ? "Creel is empty"
    : `Sell the creel · ${state.creel.length} fish · +${dayValue(state)} coins`;

  renderShop(state, refresh);
  renderJournal(state);
}

function shopRow({ title, detail, buttonLabel, disabled, owned, onBuy }) {
  const row = document.createElement("div");
  row.className = "shop-row";
  row.innerHTML = `<div class="what"><strong>${title}</strong><span>${detail}</span></div>`;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = buttonLabel;
  btn.disabled = !!disabled;
  if (owned) btn.classList.add("owned");
  if (onBuy) btn.addEventListener("click", onBuy);
  row.appendChild(btn);
  return row;
}

function renderShop(state, refresh) {
  const list = el("shop-list");
  list.innerHTML = "";

  for (const kind of ["rod", "line", "bait"]) {
    const ladder = GEAR[kind];
    const level = state.gear[kind];
    const current = ladder.levels[level];
    const next = ladder.levels[level + 1];
    if (!next) {
      list.appendChild(shopRow({
        title: `${ladder.label}: ${current.name}`,
        detail: ladder.describe(current),
        buttonLabel: "Best owned", disabled: true, owned: true,
      }));
    } else {
      const afford = state.coins >= next.cost;
      list.appendChild(shopRow({
        title: `${ladder.label}: ${next.name}`,
        detail: `${ladder.describe(next)} (now ${current.name})`,
        buttonLabel: afford ? `Buy · ${next.cost}c` : `${next.cost}c — can't afford`,
        disabled: !afford,
        onBuy: () => {
          state.coins -= next.cost;
          state.gear[kind] += 1;
          sounds.buy();
          saveProgress(state);
          renderLedger(state, refresh);
          refresh();
        },
      }));
    }
  }

  SPOTS.forEach((spot, i) => {
    if (i === 0) return;
    if (state.unlockedSpots[i]) {
      list.appendChild(shopRow({
        title: `Water: ${spot.name}`,
        detail: `${spot.depthM} m deep · press ${i + 1} to fish it`,
        buttonLabel: "Unlocked", disabled: true, owned: true,
      }));
    } else {
      const afford = state.coins >= spot.unlockCost;
      list.appendChild(shopRow({
        title: `Water: ${spot.name}`,
        detail: `${spot.depthM} m deep · new species`,
        buttonLabel: afford ? `Unlock · ${spot.unlockCost}c` : `${spot.unlockCost}c — can't afford`,
        disabled: !afford,
        onBuy: () => {
          state.coins -= spot.unlockCost;
          state.unlockedSpots[i] = true;
          sounds.buy();
          saveProgress(state);
          renderLedger(state, refresh);
          refresh();
        },
      }));
    }
  });
}

function renderJournal(state) {
  const grid = el("journal-grid");
  grid.innerHTML = SPECIES.map((s) => {
    const entry = state.journal[s.id];
    if (!entry) {
      return `<div class="journal-cell missing"><strong>? ? ?</strong><span>not yet caught</span></div>`;
    }
    return `<div class="journal-cell"><strong>${s.name}</strong><span>×${entry.count} · best ${entry.bestKg.toFixed(2)} kg</span></div>`;
  }).join("");
}

// Sell the whole creel with a little coin count-up in the header.
export function sellCreel(state, refresh) {
  if (state.creel.length === 0) return;
  const amount = dayValue(state);
  const count = state.creel.length;
  state.creel = [];
  let shown = 0;
  const startCoins = state.coins;
  state.coins += amount;
  const ticks = Math.min(18, Math.max(4, count * 2));
  let i = 0;
  const timer = setInterval(() => {
    i += 1;
    shown = Math.round(amount * i / ticks);
    el("ledger-coins").textContent = `${startCoins + shown}`;
    sounds.coinTick(i);
    if (i >= ticks) {
      clearInterval(timer);
      renderLedger(state, refresh);
      refresh();
    }
  }, 55);
  saveProgress(state);
  renderLedger(state, refresh);
  refresh();
}
