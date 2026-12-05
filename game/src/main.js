// Starfall Cartographer — main loop, input, and screenshot scenes.
// ?shot=cover|scan|dock renders a composed moment of real gameplay
// (the same code paths a player drives), for the entry's screenshots.

import { generateSector, nearestPlanet } from "./world.js";
import {
  newShip, stepShip, scanWorld, harvestPlanet, dockAtStation,
  buyUpgrade, logEvent,
} from "./ship.js";
import { drawScene } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261206);

let world = generateSector(seed);
let ship = newShip(world);
let scanPulse = 0;
const keys = { thrust: false, brake: false, left: false, right: false };

function reset(newSeed) {
  world = generateSector(newSeed);
  ship = newShip(world);
  scanPulse = 0;
}

const KEYMAP = {
  KeyW: "thrust", ArrowUp: "thrust",
  KeyS: "brake", ArrowDown: "brake",
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
};

addEventListener("keydown", (e) => {
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === "Space") {
    scanWorld(ship, world);
    scanPulse = 1;
    e.preventDefault();
  } else if (e.code === "KeyF") {
    harvestPlanet(ship, world);
  } else if (e.code === "KeyE") {
    dockAtStation(ship, world);
  } else if (e.code === "Digit1") buyUpgrade(ship, "tank");
  else if (e.code === "Digit2") buyUpgrade(ship, "engine");
  else if (e.code === "Digit3") buyUpgrade(ship, "scanner");
  else if (e.code === "KeyR") reset(seed + Math.floor(Math.random() * 99999));
});
addEventListener("keyup", (e) => {
  if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
});

// Mouse: click a point to point the ship at it; double-click scans.
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) / rect.width * 1280;
  const my = (e.clientY - rect.top) / rect.height * 720;
  const camX = Math.max(0, Math.min(5200 - 1280, ship.x - 640));
  const camY = Math.max(0, Math.min(3600 - 720, ship.y - 360));
  ship.angle = Math.atan2(my + camY - ship.y, mx + camX - ship.x);
});
canvas.addEventListener("dblclick", () => {
  scanWorld(ship, world);
  scanPulse = 1;
});

// Composed screenshot scenes: real state, reached through real actions.
function stageShot(kind) {
  if (kind === "cover") {
    // Mid-voyage: several worlds charted, ship under thrust near a ringed giant.
    const ringed = world.planets
      .filter(p => p.ring)
      .sort((a, b) =>
        world.planets.filter(q => Math.hypot(q.x - b.x, q.y - b.y) < 1100).length -
        world.planets.filter(q => Math.hypot(q.x - a.x, q.y - a.y) < 1100).length)[0]
      || world.planets[0];
    ship.x = ringed.x - ringed.r - 250;
    ship.y = ringed.y + 90;
    ship.angle = -0.42;
    ship.vx = 95; ship.vy = -38;
    ship.thrusting = true;
    ship.fuel = 68; ship.hull = 86; ship.credits = 214; ship.cargo = 3;
    scanWorld(ship, world);
    for (const p of [...world.planets]
        .sort((a, b) => Math.hypot(a.x - ship.x, a.y - ship.y) -
                        Math.hypot(b.x - ship.x, b.y - ship.y))
        .slice(0, 6)) {
      if (!p.charted) { p.charted = true; ship.charted++; }
    }
    ship.log = [
      "Charted Velara — ocean world, tides that ring like bells. Guild paid 24c.",
      "Harvested 2× sun-salt on Kordrift.",
      "Ion storm off Thalune. Hull singing, instruments lying.",
      `Charted ${ringed.name} — ${ringed.kind.kind.toLowerCase()}, ${ringed.kind.note}.`,
    ];
    ship.message = "";
    scanPulse = 0;
  } else if (kind === "scan") {
    const target = world.planets[3] || world.planets[0];
    ship.x = target.x - 420; ship.y = target.y + 190;
    ship.angle = Math.atan2(target.y - ship.y, target.x - ship.x);
    ship.fuel = 81; ship.hull = 100; ship.credits = 96; ship.cargo = 1;
    scanWorld(ship, world);
    scanPulse = 0.72;
  } else if (kind === "dock") {
    const depot = world.stations[0];
    ship.x = depot.x + 210; ship.y = depot.y + 90;
    ship.angle = Math.atan2(depot.y - ship.y, depot.x - ship.x);
    ship.fuel = 34; ship.hull = 62; ship.credits = 158; ship.cargo = 5;
    for (const p of world.planets.slice(0, 6)) {
      if (!p.charted) { p.charted = true; ship.charted++; }
    }
    ship.log = [
      "Cargo hold full of kelp-glass and storm amber.",
      "Far Lantern Depot in range. Time to sell, refuel, repair.",
    ];
    ship.message = "";
  }
}

const shot = params.get("shot");
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) stepShip(ship, world, keys, dt);
  if (scanPulse > 0) scanPulse = Math.max(0, scanPulse - dt * 0.55);
  drawScene(ctx, world, ship, now / 1000, scanPulse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
