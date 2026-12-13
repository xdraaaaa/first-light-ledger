// render.js — the lake itself, drawn in canvas: dawn sky, hill and pine
// silhouettes, the dock and fisherman, depth-banded water with weed and rock,
// fish shadows, the line (always legible), bobber, ripples, and splashes.

import { GEO, aimToBobberX, SWEET_SPOT } from "./cast.js";
import { drawFish, speciesById } from "./fish.js";
import { dayFraction, currentSpot } from "./state.js";

const { W, H, surfaceY } = GEO;

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => c.startsWith("rgb")
    ? c.match(/\d+/g).slice(0, 3).map(Number)
    : [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1), [r2, g2, b2] = p(c2);
  return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
}

// Deterministic scenery scatter (same lake every visit, varies by spot).
function scatter(seed, count) {
  let a = seed * 2654435761 >>> 0;
  const out = [];
  for (let i = 0; i < count; i++) {
    a = (a * 1664525 + 1013904223) >>> 0;
    out.push((a >>> 8) / 16777216);
  }
  return out;
}

export function drawScene(ctx, state) {
  const spot = currentSpot(state);
  const day = dayFraction(state);
  const warmth = state.weather.skyWarmth;
  drawSky(ctx, day, warmth, state);
  drawHillsAndPines(ctx, spot, state);
  drawWater(ctx, state, spot);
  drawUnderwater(ctx, state, spot);
  drawShadows(ctx, state);
  drawDock(ctx, state);
  drawFisherman(ctx, state);
  drawLineAndBobber(ctx, state);
  drawFightFish(ctx, state);
  drawRipplesAndSplashes(ctx, state);
  if (spot.mist && day < 0.45) drawMist(ctx, state, 1 - day / 0.45);
  if (state.weather.id === "rain") drawRain(ctx, state);
  drawVignette(ctx);
}

function drawSky(ctx, day, warmth, state) {
  // Dawn amber low, parchment high; cools toward dusk. No blue-purple.
  const dusk = Math.max(0, day - 0.72) / 0.28;
  const horizon = mixColor("#f2b35c", "#c96f4a", dusk);
  const zenith = mixColor("#e9d9b8", "#8a7a63", dusk);
  const grad = ctx.createLinearGradient(0, 0, 0, surfaceY);
  grad.addColorStop(0, zenith);
  grad.addColorStop(0.62, mixColor(zenith, horizon, 0.55 * warmth));
  grad.addColorStop(1, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, surfaceY);

  // Sun rides an arc tied to the day clock.
  const sunX = lerp(330, 780, day);
  const sunY = surfaceY - 30 - Math.sin(day * Math.PI) * 160;
  ctx.fillStyle = "rgba(232,163,61,0.28)";
  ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mixColor("#f7c873", "#e07b3f", dusk);
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fbe3ae";
  ctx.beginPath(); ctx.arc(sunX, sunY, 22, 0, Math.PI * 2); ctx.fill();

  // A few flat dawn clouds, drifting slowly.
  ctx.fillStyle = "rgba(247,239,219,0.75)";
  const drift = state.reducedMotion ? 0 : (state.time * 4) % 960;
  for (const [cx, cy, s] of [[180, 62, 1], [520, 44, 1.35], [740, 92, 0.85], [360, 110, 0.7]]) {
    const x = ((cx + drift) % 980) - 50;
    cloud(ctx, x, cy, s);
  }
  // Distant birds at first light.
  if (day < 0.3 && !state.reducedMotion) {
    ctx.strokeStyle = "rgba(40,60,52,0.8)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const bx = 560 + i * 46 + Math.sin(state.time * 0.7 + i) * 8;
      const by = 74 + i * 16 + Math.cos(state.time * 1.3 + i * 2) * 4;
      const flap = Math.sin(state.time * 7 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
      ctx.stroke();
    }
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y + 5 * s, 34 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 34 * s, y + 4 * s, 38 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHillsAndPines(ctx, spot, state) {
  // Far hill, then a nearer tree line — two solid silhouettes.
  ctx.fillStyle = mixColor(spot.hill, "#e9d9b8", 0.28);
  ctx.beginPath();
  ctx.moveTo(0, surfaceY);
  ctx.quadraticCurveTo(180, surfaceY - 96, 400, surfaceY - 58);
  ctx.quadraticCurveTo(640, surfaceY - 118, W, surfaceY - 64);
  ctx.lineTo(W, surfaceY); ctx.closePath(); ctx.fill();

  ctx.fillStyle = spot.hill;
  ctx.beginPath();
  ctx.moveTo(0, surfaceY);
  ctx.quadraticCurveTo(260, surfaceY - 52, 520, surfaceY - 34);
  ctx.quadraticCurveTo(720, surfaceY - 62, W, surfaceY - 30);
  ctx.lineTo(W, surfaceY); ctx.closePath(); ctx.fill();

  const r = scatter(state.spotIndex + 7, 60);
  ctx.fillStyle = "#12362c";
  for (let i = 0; i < 26; i++) {
    const x = 8 + r[i * 2] * (W - 16);
    const base = surfaceY - 8 - r[i * 2 + 1] * 30;
    const h = 34 + r[(i * 2 + 30) % 60] * 44;
    pine(ctx, x, base, h);
  }
  // Reeds at the near bank.
  ctx.strokeStyle = "#2a5a43";
  ctx.lineWidth = 2.4;
  const rr = scatter(state.spotIndex + 31, 40);
  for (let i = 0; i < 18; i++) {
    const x = W - 70 + rr[i] * 62;
    const sway = state.reducedMotion ? 0 : Math.sin(state.time * 1.4 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(x, surfaceY + 16);
    ctx.quadraticCurveTo(x + sway, surfaceY - 22, x + sway * 1.6, surfaceY - 44 - rr[i + 18] * 22);
    ctx.stroke();
  }
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + h * 0.24, baseY - h * 0.42);
  ctx.lineTo(x + h * 0.13, baseY - h * 0.42);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x - h * 0.13, baseY - h * 0.42);
  ctx.lineTo(x - h * 0.24, baseY - h * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 2, baseY - 4, 4, 6);
}

function drawWater(ctx, state, spot) {
  // Depth bands: lit surface skin down to ink at the floor.
  const bands = ["#2b6a5e", "#1f574e", "#17463f", "#113832", "#0c2c29"];
  const top = surfaceY, bottom = H;
  bands.forEach((color, i) => {
    const y0 = top + (bottom - top) * (i / bands.length) ** 1.25;
    const y1 = top + (bottom - top) * ((i + 1) / bands.length) ** 1.25;
    ctx.fillStyle = color;
    ctx.fillRect(0, y0, W, y1 - y0 + 1);
  });
  // Sun glitter path on the surface.
  const day = dayFraction(state);
  const sunX = lerp(330, 780, day);
  ctx.fillStyle = "rgba(247,200,115,0.5)";
  const r = scatter(99, 80);
  for (let i = 0; i < 46; i++) {
    const y = surfaceY + 6 + r[i] * 120;
    const spread = 26 + (y - surfaceY) * 0.55;
    const x = sunX + (r[i + 30] - 0.5) * 2 * spread +
      (state.reducedMotion ? 0 : Math.sin(state.time * 2 + i * 1.7) * 4);
    ctx.globalAlpha = 0.16 + r[(i + 55) % 80] * 0.4 * (1 - (y - surfaceY) / 150);
    ctx.fillRect(x, y, 12 + r[i] * 26, 2.2);
  }
  ctx.globalAlpha = 1;
  // Surface line + gentle wave dashes.
  ctx.fillStyle = "#a8d8c4";
  ctx.fillRect(0, surfaceY - 1.5, W, 3);
  ctx.strokeStyle = "rgba(207,227,216,0.5)";
  ctx.lineWidth = 2;
  const waveAmp = state.weather.ripple;
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 54 + (state.reducedMotion ? 0 : Math.sin(state.time * 1.2 + i * 2.1) * 7 * waveAmp);
    const y = surfaceY + 12 + (i % 4) * 17;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 13, y - 3.5 * waveAmp, x + 27, y);
    ctx.stroke();
  }
  // Depth markers down the right edge — the water has a floor and it matters.
  ctx.fillStyle = "rgba(207,227,216,0.55)";
  ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "right";
  for (let d = 1; d <= 3; d++) {
    const y = surfaceY + (GEO.floorY - surfaceY) * d / 3.4;
    ctx.fillText(`${(spot.depthM * d / 3).toFixed(1)} m`, W - 10, y);
    ctx.fillRect(W - 44, y - 3.5, 26, 1);
  }
  ctx.textAlign = "left";
}

function drawUnderwater(ctx, state, spot) {
  // Lake floor, rocks, and weed silhouettes.
  ctx.fillStyle = "#0a2622";
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(300, GEO.floorY - 8, 560, GEO.floorY + 6);
  ctx.quadraticCurveTo(760, GEO.floorY - 14, W, GEO.floorY + 2);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();

  const r = scatter(state.spotIndex + 53, 90);
  ctx.fillStyle = "#12332d";
  for (let i = 0; i < spot.rocks + 4; i++) {
    const x = 60 + r[i * 3] * (W - 120);
    const w = 26 + r[i * 3 + 1] * 62;
    const h = 12 + r[i * 3 + 2] * 26;
    ctx.beginPath();
    ctx.ellipse(x, GEO.floorY + 8 - h / 2, w / 2, h / 2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(63,122,78,0.85)";
  ctx.lineWidth = 3;
  for (let i = 0; i < spot.weed; i++) {
    const x = 40 + r[(i * 3 + 20) % 90] * (W - 80);
    const h = 44 + r[(i * 3 + 21) % 90] * 96;
    const sway = state.reducedMotion ? 0 : Math.sin(state.time * 0.9 + i * 1.3) * 7;
    ctx.beginPath();
    ctx.moveTo(x, GEO.floorY + 10);
    ctx.quadraticCurveTo(x + sway, GEO.floorY - h * 0.55, x + sway * 1.7, GEO.floorY - h);
    ctx.stroke();
  }
  // Light shafts slanting from the surface.
  ctx.fillStyle = "rgba(247,200,115,0.055)";
  for (let i = 0; i < 4; i++) {
    const x = 300 + i * 150;
    ctx.beginPath();
    ctx.moveTo(x, surfaceY); ctx.lineTo(x + 46, surfaceY);
    ctx.lineTo(x + 150, H); ctx.lineTo(x + 60, H);
    ctx.closePath(); ctx.fill();
  }
}

function drawShadows(ctx, state) {
  if (!["waiting", "bite", "flying"].includes(state.mode)) return;
  for (const s of state.shadows) {
    const y = surfaceY + 34 + s.depth * 190 + Math.sin(s.phase) * 7;
    const flip = Math.cos(s.phase) < 0;
    drawFish(ctx, speciesById("mossback-carp"), s.x, y, s.size,
      { shadow: true, flip, wiggle: state.time * 2 + s.phase });
  }
}

function drawDock(ctx, state) {
  const { dockX, dockW, dockY } = GEO;
  // Pilings into the water.
  ctx.fillStyle = "#3d2c1c";
  for (const px of [dockX + 14, dockX + 92, dockX + dockW - 22]) {
    ctx.fillRect(px, dockY, 13, 128);
    ctx.fillStyle = "rgba(168,216,196,0.35)";
    ctx.fillRect(px, surfaceY + 26, 13, 3);
    ctx.fillStyle = "#3d2c1c";
  }
  // Planks with grain lines and a warm top edge.
  ctx.fillStyle = "#6d4c2e";
  ctx.fillRect(dockX, dockY - 12, dockW, 14);
  ctx.fillStyle = "#8a6238";
  ctx.fillRect(dockX, dockY - 12, dockW, 4);
  ctx.strokeStyle = "rgba(40,26,14,0.55)";
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 7; i++) {
    const x = dockX + (dockW / 7) * i;
    ctx.beginPath(); ctx.moveTo(x, dockY - 12); ctx.lineTo(x, dockY + 2); ctx.stroke();
  }
  // Creel basket beside the fisherman, fuller as the catch counts up.
  const bx = dockX + 26, by = dockY - 12;
  ctx.fillStyle = "#9c742a";
  ctx.beginPath();
  ctx.moveTo(bx, by - 30); ctx.lineTo(bx + 44, by - 30);
  ctx.lineTo(bx + 38, by); ctx.lineTo(bx + 6, by); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,48,16,0.7)";
  ctx.lineWidth = 1.6;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(bx + 3, by - 30 + i * 7.5); ctx.lineTo(bx + 41, by - 30 + i * 7.5);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    const top = speciesById(state.creel[state.creel.length - 1].speciesId);
    drawFish(ctx, top, bx + 22, by - 34, 44, { wiggle: state.time * 3 });
  }
  ctx.fillStyle = "#f7efdb";
  ctx.font = "700 13px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(`${state.creel.length}`, bx + 18, by - 8);
  // Lantern on a post — first light still needs it.
  ctx.fillStyle = "#3d2c1c";
  ctx.fillRect(dockX + dockW - 30, dockY - 92, 6, 80);
  ctx.fillRect(dockX + dockW - 30, dockY - 92, 26, 5);
  const glow = dayFraction(state) < 0.35 || dayFraction(state) > 0.8;
  if (glow) {
    ctx.fillStyle = "rgba(232,163,61,0.3)";
    ctx.beginPath(); ctx.arc(dockX + dockW - 8, dockY - 76, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#2a1e10";
  ctx.fillRect(dockX + dockW - 17, dockY - 88, 18, 24);
  ctx.fillStyle = glow ? "#f2b35c" : "#c9b98f";
  ctx.fillRect(dockX + dockW - 14, dockY - 85, 12, 18);
}

function rodTipFor(state) {
  // The rod bends with charge and with fight tension.
  let bend = 0;
  if (state.mode === "charging") bend = state.charge * 26;
  if (state.mode === "fight" && state.fight) bend = 10 + state.fight.tension * 34;
  if (state.mode === "bite") bend = 14;
  return { x: GEO.rodTipX + bend * 0.4, y: GEO.rodTipY + bend };
}

function drawFisherman(ctx, state) {
  const x = GEO.fisherX, y = GEO.fisherY - 12; // feet on the planks
  const tip = rodTipFor(state);
  const lean = state.mode === "fight" ? -5 : state.mode === "charging" ? 3 : 0;
  ctx.save();
  ctx.translate(x, y);
  // legs + boots
  ctx.strokeStyle = "#22332e";
  ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(13, -4); ctx.stroke();
  ctx.fillStyle = "#17251f";
  ctx.fillRect(-19, -7, 17, 7); ctx.fillRect(6, -7, 18, 7);
  // coat (amber-trimmed teal), torso leaning into the work
  ctx.fillStyle = "#1b4a43";
  ctx.beginPath();
  ctx.moveTo(-15, -50);
  ctx.quadraticCurveTo(-18 + lean, -96, -6 + lean, -112);
  ctx.quadraticCurveTo(10 + lean, -118, 17 + lean, -104);
  ctx.quadraticCurveTo(19, -76, 14, -50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8a33d";
  ctx.fillRect(-15, -58, 30, 5);
  // head + wide hat
  ctx.fillStyle = "#d9a878";
  ctx.beginPath(); ctx.arc(6 + lean, -126, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a6238";
  ctx.beginPath(); ctx.ellipse(6 + lean, -134, 24, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6 + lean, -140, 13, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b84a3a";
  ctx.fillRect(-7 + lean, -138, 26, 4);
  // arms to the rod grip
  const gripX = 34 + lean, gripY = -88;
  ctx.strokeStyle = "#1b4a43";
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10 + lean, -104); ctx.quadraticCurveTo(28, -96, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6 + lean, -98); ctx.quadraticCurveTo(20, -82, gripX - 8, gripY + 9); ctx.stroke();
  ctx.fillStyle = "#d9a878";
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 9, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: grip to bent tip, with guide rings.
  const grip = { x: x + 34 + lean, y: y - 88 };
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2 + 12, (grip.y + tip.y) / 2 - 16, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2 + 12, (grip.y + tip.y) / 2 - 16, tip.x, tip.y);
  ctx.stroke();
  // Reel spool
  ctx.fillStyle = "#c9973f";
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a1e10";
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 3.4, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTipFor(state);
  ctx.lineCap = "round";

  if (state.mode === "idle" || state.mode === "title") {
    // Aim marker on the water + a slack line to a resting bobber by the dock.
    if (state.mode === "idle") {
      const ax = aimToBobberX(state);
      ctx.strokeStyle = "rgba(232,163,61,0.9)";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(ax, surfaceY + 4, 26, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ax, surfaceY + 4, 12, 3.4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e8a33d";
      ctx.beginPath();
      ctx.moveTo(ax, surfaceY - 18); ctx.lineTo(ax - 6, surfaceY - 30); ctx.lineTo(ax + 6, surfaceY - 30);
      ctx.closePath(); ctx.fill();
    }
    drawLine(ctx, tip, { x: GEO.waterLeft + 26, y: surfaceY + 2 }, 42);
    drawBobber(ctx, GEO.waterLeft + 26, surfaceY + 2, state);
    return;
  }

  if (state.mode === "charging") {
    const ax = aimToBobberX(state);
    const inSweet = state.charge >= SWEET_SPOT[0] && state.charge <= SWEET_SPOT[1];
    ctx.strokeStyle = inSweet ? "#7ac74f" : "rgba(232,163,61,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ax, surfaceY + 4, 28, 7, 0, 0, Math.PI * 2); ctx.stroke();
    // Preview arc, dotted, sized by current power.
    ctx.strokeStyle = "rgba(247,239,219,0.75)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([2, 8]);
    ctx.beginPath();
    const peak = 90 + state.charge * 150;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const px = tip.x + (ax - tip.x) * t;
      const py = tip.y + (surfaceY - tip.y) * t - Math.sin(t * Math.PI) * peak;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }

  if (!state.cast && state.mode !== "fight") return;

  if (state.mode === "flying" && state.cast) {
    const arc = state.cast.arc;
    const idx = Math.min(arc.length - 1, Math.floor(state.cast.flyT * arc.length));
    ctx.strokeStyle = "rgba(247,239,219,0.55)";
    ctx.lineWidth = 2; ctx.setLineDash([2, 7]);
    ctx.beginPath();
    arc.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke(); ctx.setLineDash([]);
    drawLine(ctx, tip, arc[idx], 10);
    drawBobber(ctx, arc[idx].x, arc[idx].y, state);
    return;
  }

  if ((state.mode === "waiting" || state.mode === "bite") && state.cast) {
    const bob = state.reducedMotion ? 0 : Math.sin(state.time * 2.6) * 2.6;
    const dip = state.mode === "bite" ? 9 : 0;
    const bx = state.cast.bobberX, by = surfaceY + 2 + bob + dip;
    // Faint memory of the cast arc.
    ctx.strokeStyle = "rgba(247,239,219,0.28)";
    ctx.lineWidth = 2; ctx.setLineDash([2, 9]);
    ctx.beginPath();
    state.cast.arc.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke(); ctx.setLineDash([]);
    drawLine(ctx, tip, { x: bx, y: by - 8 }, 26);
    drawBobber(ctx, bx, by, state);
    // Hook + bait below the bobber.
    ctx.strokeStyle = "rgba(247,239,219,0.8)";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(bx, by + 6); ctx.lineTo(bx, by + 40); ctx.stroke();
    ctx.fillStyle = "#e8a33d";
    ctx.beginPath(); ctx.arc(bx, by + 44, 4.5, 0, Math.PI * 2); ctx.fill();
    if (state.mode === "bite") {
      // The bite ring — the one sanctioned glow.
      const pulse = 1 + Math.sin(state.time * 14) * 0.14;
      ctx.strokeStyle = "#e8a33d";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(bx, surfaceY + 5, 44 * pulse, 11 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(232,163,61,0.55)";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(bx, surfaceY + 5, 66 * pulse, 16 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#f7efdb";
      ctx.font = "800 30px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", bx, surfaceY - 34);
      ctx.textAlign = "left";
    }
  }
}

// The line: light on dark water, sagging when slack, straight when singing.
function drawLine(ctx, from, to, sag) {
  ctx.strokeStyle = "rgba(247,239,219,0.92)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + sag, to.x, to.y);
  ctx.stroke();
}

function drawBobber(ctx, x, y, state) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#f7efdb";
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b84a3a";
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-9, -2.2, 18, 3);
  ctx.strokeStyle = "#2a1e10"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -19); ctx.stroke();
  ctx.fillStyle = "#e8a33d";
  ctx.beginPath(); ctx.arc(0, -21, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFightFish(ctx, state) {
  if (state.mode !== "fight" || !state.fight) return;
  const f = state.fight;
  const tip = rodTipFor(state);
  const size = 74 + Math.min(120, f.landed.weightKg * 15);
  const mouth = { x: f.fishX - size * 0.48, y: f.fishY };
  // Taut line rod-tip to mouth; vibrates near the snap threshold.
  const vib = f.tension > 0.85 && !state.reducedMotion
    ? Math.sin(state.time * 60) * 2.2 : 0;
  ctx.strokeStyle = f.tension > 0.86 ? "#f2b35c" : "rgba(247,239,219,0.95)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + mouth.x) / 2, (tip.y + mouth.y) / 2 + 8 + vib, mouth.x, mouth.y);
  ctx.stroke();
  // Hook glint at the mouth.
  ctx.fillStyle = "#f7efdb";
  ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 3.4, 0, Math.PI * 2); ctx.fill();

  const breaking = f.fishY < surfaceY + 42;
  drawFish(ctx, f.species, f.fishX, f.fishY, size,
    { wiggle: state.time * (f.surging ? 3.4 : 2) });
  if (breaking) {
    // White water where the fish breaks the surface.
    ctx.strokeStyle = "rgba(247,239,219,0.9)";
    ctx.lineWidth = 3;
    for (const [dx, r] of [[-size * 0.3, 30], [0, 44], [size * 0.32, 26]]) {
      ctx.beginPath();
      ctx.ellipse(f.fishX + dx, surfaceY + 4, r, r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Name plate over a hooked fish, like a story being told.
  ctx.font = "italic 700 17px Georgia, serif";
  const label = `${f.species.name} · ${f.landed.weightKg.toFixed(2)} kg`;
  const w = ctx.measureText(label).width + 22;
  const lx = Math.max(240, Math.min(W - w - 12, f.fishX - w / 2));
  const ly = Math.max(66, f.fishY - size * 0.42 - 44);
  ctx.fillStyle = "rgba(11,36,34,0.88)";
  ctx.fillRect(lx, ly, w, 30);
  ctx.strokeStyle = "#c97f22"; ctx.lineWidth = 1.6;
  ctx.strokeRect(lx, ly, w, 30);
  ctx.fillStyle = "#f7efdb";
  ctx.fillText(label, lx + 11, ly + 21);
}

function drawRipplesAndSplashes(ctx, state) {
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(207,227,216,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, surfaceY + 5, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(247,239,219,0.92)";
  for (const p of state.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMist(ctx, state, strength) {
  ctx.fillStyle = `rgba(233,217,184,${0.34 * strength})`;
  for (let i = 0; i < 5; i++) {
    const y = surfaceY - 26 - i * 22;
    const x = 420 + Math.sin(state.time * 0.16 + i * 1.8) * 60;
    ctx.beginPath();
    ctx.ellipse(x, y, 330 - i * 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, state) {
  ctx.strokeStyle = "rgba(207,227,216,0.4)";
  ctx.lineWidth = 1.6;
  const r = scatter(7, 120);
  ctx.beginPath();
  for (let i = 0; i < 60; i++) {
    const x = (r[i * 2] * W + (state.reducedMotion ? 0 : state.time * 130)) % W;
    const y = (r[i * 2 + 1] * surfaceY + (state.reducedMotion ? 0 : state.time * 340)) % surfaceY;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(4,18,16,0.34)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}
