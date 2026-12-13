// fish.js — the twelve species of the lake: where they live, what they weigh,
// what the dock pays, how they fight, and how each one is drawn in code.

export const SPECIES = [
  { id: "glass-minnow", name: "Glass Minnow", spots: [0, 1], depth: 0.18, rarity: 0.30,
    weightKg: [0.04, 0.22], pricePerKg: 55, fight: "dart", stamina: 0.35, pull: 0.35,
    body: "#cfe3d8", belly: "#f4f1de", fin: "#9fc4b2", stripe: "#7fae9c", shape: "slim",
    note: "Almost see-through. The lake's small change." },
  { id: "emberfin", name: "Emberfin", spots: [0, 1, 3], depth: 0.32, rarity: 0.24,
    weightKg: [0.3, 1.6], pricePerKg: 42, fight: "runner", stamina: 0.6, pull: 0.6,
    body: "#d97c36", belly: "#f2c078", fin: "#a85424", stripe: "#8a3f1c", shape: "round",
    note: "Orange as the hour it bites best." },
  { id: "reed-pike", name: "Reed Pike", spots: [0, 3], depth: 0.42, rarity: 0.16,
    weightKg: [0.8, 3.4], pricePerKg: 38, fight: "thrasher", stamina: 0.75, pull: 0.85,
    body: "#5d7d4a", belly: "#d8dcb0", fin: "#405c33", stripe: "#2f4726", shape: "long",
    note: "All teeth and bad temper among the reeds." },
  { id: "silt-perch", name: "Silt Perch", spots: [0, 1, 2], depth: 0.5, rarity: 0.2,
    weightKg: [0.25, 1.1], pricePerKg: 48, fight: "dart", stamina: 0.5, pull: 0.5,
    body: "#b8a24e", belly: "#efe3b8", fin: "#8a7434", stripe: "#6d5a28", shape: "round",
    note: "Striped like a page of ruled lines." },
  { id: "dusk-bream", name: "Dusk Bream", spots: [1, 3], depth: 0.55, rarity: 0.15,
    weightKg: [0.6, 2.6], pricePerKg: 44, fight: "diver", stamina: 0.8, pull: 0.7,
    body: "#7d8aa0", belly: "#d9dee4", fin: "#55637a", stripe: "#424e63", shape: "deep",
    note: "Comes up silver when the light goes." },
  { id: "lantern-catfish", name: "Lantern Catfish", spots: [1, 2, 3], depth: 0.78, rarity: 0.1,
    weightKg: [1.8, 7.5], pricePerKg: 40, fight: "diver", stamina: 1.15, pull: 1.05,
    body: "#4a5568", belly: "#a8b2c0", fin: "#333d4d", stripe: "#e8a33d", shape: "catfish",
    note: "Whiskers first, opinions after. Glows faintly at the throat." },
  { id: "copper-trout", name: "Copper Trout", spots: [1, 2], depth: 0.38, rarity: 0.12,
    weightKg: [0.5, 2.2], pricePerKg: 72, fight: "runner", stamina: 0.85, pull: 0.8,
    body: "#b87347", belly: "#f0d3ae", fin: "#8a5433", stripe: "#5d3a22", shape: "slim",
    note: "Spotted like hammered metal. Runs for the channel." },
  { id: "mossback-carp", name: "Mossback Carp", spots: [0, 1, 2, 3], depth: 0.66, rarity: 0.13,
    weightKg: [1.2, 6.0], pricePerKg: 34, fight: "diver", stamina: 1.25, pull: 0.95,
    body: "#7a7d46", belly: "#dcd8ae", fin: "#585c30", stripe: "#454a26", shape: "deep",
    note: "Slow, heavy, and entirely unbothered." },
  { id: "veil-eel", name: "Veil Eel", spots: [2, 3], depth: 0.88, rarity: 0.07,
    weightKg: [0.9, 4.2], pricePerKg: 66, fight: "thrasher", stamina: 1.0, pull: 0.9,
    body: "#3e5c5a", belly: "#9fc4ba", fin: "#2a4340", stripe: "#cfe3d8", shape: "eel",
    note: "A ribbon with a grudge." },
  { id: "channel-sturgeon", name: "Channel Sturgeon", spots: [2], depth: 0.92, rarity: 0.05,
    weightKg: [4.0, 14.0], pricePerKg: 58, fight: "diver", stamina: 1.6, pull: 1.35,
    body: "#6d7a72", belly: "#cfd4c8", fin: "#4c5750", stripe: "#39433d", shape: "long",
    note: "Armoured, ancient, and stronger than your morning." },
  { id: "mist-koi", name: "Mist Koi", spots: [3], depth: 0.45, rarity: 0.045,
    weightKg: [1.0, 3.8], pricePerKg: 120, fight: "runner", stamina: 1.1, pull: 0.85,
    body: "#e8e2d4", belly: "#ffffff", fin: "#d8cdb4", stripe: "#c95d3a", shape: "round",
    note: "White and ember. The inlet keeps it like a secret." },
  { id: "old-king-carp", name: "Old King Carp", spots: [2, 3], depth: 0.95, rarity: 0.018,
    weightKg: [8.0, 18.0], pricePerKg: 95, fight: "thrasher", stamina: 2.0, pull: 1.6,
    body: "#c9973f", belly: "#f2dcab", fin: "#9c742a", stripe: "#7a5a1e", shape: "deep",
    legendary: true,
    note: "The ledger has a page waiting for this one." },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Pick who bites: spot table, cast depth, bait rare-pull, and a seeded rand.
export function pickSpecies(spotIndex, depth01, rarePull, rand) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotIndex));
  let total = 0;
  const weights = pool.map((s) => {
    const depthFit = 1 - Math.min(0.85, Math.abs(s.depth - depth01) * 1.5);
    const rareBoost = s.rarity < 0.08 ? 1 + rarePull * 6 : 1;
    const w = s.rarity * depthFit * rareBoost;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollCatch(species, rand) {
  const [lo, hi] = species.weightKg;
  // Skew toward the small end; the big ones stay stories until they don't.
  const t = Math.pow(rand(), 1.6);
  const weightKg = lo + (hi - lo) * t;
  const lengthCm = Math.round(14 + Math.cbrt(weightKg) * 26 + rand() * 4);
  const price = Math.max(2, Math.round(weightKg * species.pricePerKg * (0.9 + rand() * 0.25)));
  return { speciesId: species.id, weightKg: round2(weightKg), lengthCm, price };
}

export function round2(n) { return Math.round(n * 100) / 100; }

// Draw one fish centred at (x, y), facing left when flip is false.
// size = body length in px. Used for the fight, shadows, and the catch card.
export function drawFish(ctx, species, x, y, size, opts = {}) {
  const flip = opts.flip ? -1 : 1;
  const shadow = !!opts.shadow;
  const wiggle = opts.wiggle || 0;
  const body = shadow ? "rgba(6,26,24,0.55)" : species.body;
  const belly = shadow ? "rgba(6,26,24,0.4)" : species.belly;
  const fin = shadow ? "rgba(6,26,24,0.6)" : species.fin;
  const L = size, H = size * (species.shape === "deep" ? 0.46
    : species.shape === "eel" ? 0.16
    : species.shape === "long" ? 0.24
    : species.shape === "slim" ? 0.27 : 0.36);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(wiggle) * 0.09);

  // tail, wagging with the swim cycle
  const wag = Math.sin(wiggle * 6) * H * 0.22;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.36, 0);
  ctx.quadraticCurveTo(L * 0.62, -H * 0.62 + wag, L * 0.66, -H * 0.58 + wag);
  ctx.quadraticCurveTo(L * 0.55, wag * 0.4, L * 0.66, H * 0.58 + wag);
  ctx.quadraticCurveTo(L * 0.6, H * 0.5 + wag, L * 0.36, 0);
  ctx.fill();

  // body: tapered both ends, fuller at the shoulder
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, 0);
  ctx.bezierCurveTo(-L * 0.34, -H * 0.62, L * 0.05, -H * 0.58, L * 0.4, -H * 0.16);
  ctx.bezierCurveTo(L * 0.46, 0, L * 0.46, 0, L * 0.4, H * 0.16);
  ctx.bezierCurveTo(L * 0.05, H * 0.58, -L * 0.34, H * 0.62, -L * 0.5, 0);
  ctx.fill();

  // pale belly
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, H * 0.1);
  ctx.bezierCurveTo(-L * 0.2, H * 0.52, L * 0.15, H * 0.5, L * 0.38, H * 0.14);
  ctx.bezierCurveTo(L * 0.1, H * 0.3, -L * 0.25, H * 0.3, -L * 0.44, H * 0.1);
  ctx.fill();

  if (!shadow) {
    // flank stripe / spots by species
    ctx.strokeStyle = species.stripe;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1.5, H * 0.09);
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, -H * 0.05);
    ctx.quadraticCurveTo(0, -H * 0.22, L * 0.38, -H * 0.02);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.18 + i * L * 0.14, -H * 0.12 + (i % 2) * H * 0.16, H * 0.11, 0.4, 2.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.08, -H * 0.5);
  ctx.quadraticCurveTo(L * 0.12, -H * 0.95, L * 0.3, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.1, -H * 0.34, -L * 0.08, -H * 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, H * 0.22);
  ctx.quadraticCurveTo(-L * 0.05, H * 0.62, L * 0.06, H * 0.3);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.18, -L * 0.22, H * 0.22);
  ctx.fill();

  // gill curve, eye, mouth
  if (!shadow) {
    ctx.strokeStyle = "rgba(20,30,26,0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-L * 0.3, 0, H * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = "#14201c";
    ctx.beginPath(); ctx.arc(-L * 0.38, -H * 0.14, Math.max(2, H * 0.075), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f7efdb";
    ctx.beginPath(); ctx.arc(-L * 0.395, -H * 0.17, Math.max(0.8, H * 0.028), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,30,26,0.6)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, H * 0.04);
    ctx.quadraticCurveTo(-L * 0.44, H * 0.1, -L * 0.38, H * 0.08);
    ctx.stroke();
    if (species.shape === "catfish") {
      ctx.strokeStyle = species.stripe;
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-L * 0.48, H * 0.06);
        ctx.quadraticCurveTo(-L * 0.66, H * 0.06 + s * H * 0.3, -L * 0.78, s * H * 0.42);
        ctx.stroke();
      }
    }
    if (species.legendary) {
      ctx.strokeStyle = "rgba(232,163,61,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, L * 0.56, H * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
