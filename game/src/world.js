// Starfall Cartographer — the sector: seeded stars, planets, stations.
// Everything in the world is generated from one seed so a run is a place,
// not a dice roll: the same chart always holds the same worlds.

export const WORLD_W = 5200;
export const WORLD_H = 3600;

const NAME_A = ["Vel", "Kor", "Astra", "Nyx", "Thal", "Orin", "Sable", "Ilya",
  "Miren", "Cato", "Hesper", "Rune", "Alder", "Vesper", "Ondine", "Talos",
  "Meridian", "Kestrel", "Lumen", "Ashen", "Coral", "Dunmore", "Eira", "Fen"];
const NAME_B = ["ara", "is Prime", "une", "orath", "eia", "os", "haven", "reach",
  "fall", "gard", "mere", "spire", "drift", "holm", "aris", "une Minor"];

export const PLANET_KINDS = [
  { kind: "Ocean world", hue: 205, sat: 72, yield: "kelp-glass", note: "tides that ring like bells" },
  { kind: "Desert world", hue: 32, sat: 68, yield: "sun-salt", note: "dunes singing under a white sky" },
  { kind: "Ice world", hue: 190, sat: 45, yield: "cryo-pearls", note: "frozen seas over a warm dark" },
  { kind: "Jungle world", hue: 135, sat: 55, yield: "spore-silk", note: "canopy taller than the clouds" },
  { kind: "Volcanic world", hue: 12, sat: 78, yield: "obsidian hearts", note: "rivers of slow fire" },
  { kind: "Crystal world", hue: 275, sat: 60, yield: "resonant shards", note: "plains that hum in chords" },
  { kind: "Gas giant", hue: 42, sat: 62, yield: "storm amber", note: "a storm older than the chart" },
  { kind: "Ruined world", hue: 95, sat: 30, yield: "archive cores", note: "cities listening to no one" },
];

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateSector(seed) {
  const rnd = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 900; i++) {
    stars.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H,
      r: 0.6 + rnd() * 1.9, tw: rnd() * Math.PI * 2,
      warm: rnd() < 0.25 });
  }
  const nebulae = [];
  for (let i = 0; i < 14; i++) {
    nebulae.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H,
      r: 260 + rnd() * 520, hue: [222, 262, 190, 320, 168][i % 5],
      a: 0.05 + rnd() * 0.08 });
  }
  const planets = [];
  const usedNames = new Set();
  let guard = 0;
  while (planets.length < 26 && guard++ < 4000) {
    const x = 260 + rnd() * (WORLD_W - 520);
    const y = 240 + rnd() * (WORLD_H - 480);
    if (planets.some(p => Math.hypot(p.x - x, p.y - y) < 430)) continue;
    if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 420) continue;
    const kind = PLANET_KINDS[Math.floor(rnd() * PLANET_KINDS.length)];
    let name = NAME_A[Math.floor(rnd() * NAME_A.length)] +
               NAME_B[Math.floor(rnd() * NAME_B.length)];
    if (usedNames.has(name)) name += " " + (planets.length + 2);
    usedNames.add(name);
    planets.push({
      id: planets.length, name, x, y,
      r: 34 + rnd() * 46, kind,
      ring: rnd() < 0.22, moons: Math.floor(rnd() * 3),
      phase: rnd() * Math.PI * 2,
      richness: 0.6 + rnd() * 1.5,
      hazard: rnd(), charted: false, harvested: false,
    });
  }
  const stations = [
    { name: "Cartographer's Rest", x: WORLD_W / 2, y: WORLD_H / 2 },
    { name: "Far Lantern Depot", x: 620, y: 560 },
    { name: "Last Buoy Station", x: WORLD_W - 640, y: WORLD_H - 580 },
  ];
  const hazards = [];
  for (let i = 0; i < 9; i++) {
    hazards.push({ x: 300 + rnd() * (WORLD_W - 600),
      y: 300 + rnd() * (WORLD_H - 600), r: 90 + rnd() * 130,
      phase: rnd() * Math.PI * 2 });
  }
  return { seed, stars, nebulae, planets, stations, hazards };
}

export function nearestPlanet(world, x, y) {
  let best = null, bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, surfaceDist: bestD };
}

export function nearestStation(world, x, y) {
  let best = null, bestD = Infinity;
  for (const s of world.stations) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { station: best, dist: bestD };
}
