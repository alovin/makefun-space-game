// The ship: thrust, drift, fuel, hull, cargo and the discovery log.
// Fuel makes every route a decision; the log makes every find a story.

import { WORLD_W, WORLD_H, nearestPlanet, nearestStation } from "./world.js";

export const CHART_GOAL = 12;

export function newShip(world) {
  const home = world.stations[0];
  return {
    x: home.x + 90, y: home.y + 40, vx: 0, vy: 0, angle: -0.6,
    fuel: 100, hull: 100, credits: 40, cargo: 0, cargoCap: 6,
    charted: 0, scans: 0, thrusting: false, docked: null,
    log: ["Left Cartographer's Rest with an empty chart and a full tank.",
          "The Guild pays for worlds. Bring back twelve."],
    upgrades: { tank: 0, engine: 0, scanner: 0 },
    dead: false, won: false, message: "", messageT: 0,
  };
}

export function logEvent(ship, text) {
  ship.log.push(text);
  if (ship.log.length > 7) ship.log.shift();
  ship.message = text;
  ship.messageT = 4.5;
}

export function stepShip(ship, world, keys, dt) {
  if (ship.dead || ship.won) return;
  const turn = 2.6 * dt;
  if (keys.left) ship.angle -= turn;
  if (keys.right) ship.angle += turn;
  const thrustPower = 150 + ship.upgrades.engine * 35;
  ship.thrusting = false;
  if (keys.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * thrustPower * dt;
    ship.vy += Math.sin(ship.angle) * thrustPower * dt;
    ship.fuel = Math.max(0, ship.fuel - dt * (2.6 - ship.upgrades.tank * 0.35));
    ship.thrusting = true;
  }
  if (keys.brake && ship.fuel > 0) {
    ship.vx *= Math.pow(0.25, dt);
    ship.vy *= Math.pow(0.25, dt);
    ship.fuel = Math.max(0, ship.fuel - dt * 1.1);
  }
  // Gentle drag: space, but playable space.
  const drag = Math.pow(0.86, dt);
  ship.vx *= drag; ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD_W - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD_H - 30, ship.y));
  if (ship.messageT > 0) ship.messageT -= dt;

  // Ion storms chew the hull and shove the ship.
  for (const h of world.hazards) {
    const d = Math.hypot(h.x - ship.x, h.y - ship.y);
    if (d < h.r) {
      ship.hull -= dt * 3.2;
      ship.vx += Math.cos(h.phase) * 26 * dt;
      ship.vy += Math.sin(h.phase) * 26 * dt;
      if (Math.random() < dt * 0.5) logEvent(ship, "Ion storm! Hull singing, instruments lying.");
    }
  }
  if (ship.hull <= 0) {
    ship.dead = true;
    logEvent(ship, "The hull gave out among the stars.");
  } else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6) {
    const { dist } = nearestStation(world, ship.x, ship.y);
    if (dist > 160) {
      ship.dead = true;
      logEvent(ship, "Out of fuel, out of reach. The chart ends here.");
    }
  }
}

export function scanWorld(ship, world) {
  // A scan pulse: charts every uncharted planet inside scanner range.
  const range = 620 + ship.upgrades.scanner * 260;
  ship.scans++;
  let found = 0;
  for (const p of world.planets) {
    if (!p.charted && Math.hypot(p.x - ship.x, p.y - ship.y) < range) {
      p.charted = true;
      ship.charted++;
      found++;
      const pay = Math.round(18 * p.richness);
      ship.credits += pay;
      logEvent(ship, `Charted ${p.name} — ${p.kind.kind.toLowerCase()}, ${p.kind.note}. Guild paid ${pay}c.`);
    }
  }
  if (!found) logEvent(ship, "Scan answers with silence. Fly further out.");
  if (ship.charted >= CHART_GOAL && !ship.won) {
    ship.won = true;
    logEvent(ship, "Twelve worlds on the chart. The Guild will name a lane after you.");
  }
  return found;
}

export function harvestPlanet(ship, world) {
  const { planet, surfaceDist } = nearestPlanet(world, ship.x, ship.y);
  if (!planet || surfaceDist > 70) {
    logEvent(ship, "Nothing to harvest here. Get close to a planet first.");
    return false;
  }
  if (!planet.charted) {
    logEvent(ship, `${planet.name} is uncharted. Scan it before you strip it.`);
    return false;
  }
  if (planet.harvested) {
    logEvent(ship, `${planet.name} has given what it can.`);
    return false;
  }
  if (ship.cargo >= ship.cargoCap) {
    logEvent(ship, "Cargo hold full. Sell at a station.");
    return false;
  }
  planet.harvested = true;
  const units = Math.max(1, Math.round(planet.richness * 2));
  ship.cargo = Math.min(ship.cargoCap, ship.cargo + units);
  ship.fuel = Math.max(0, ship.fuel - 3);
  if (planet.hazard > 0.72) {
    ship.hull -= 7;
    logEvent(ship, `Harvested ${units}× ${planet.kind.yield} on ${planet.name}. The ground bit back (−7 hull).`);
  } else {
    logEvent(ship, `Harvested ${units}× ${planet.kind.yield} on ${planet.name}.`);
  }
  return true;
}

export function dockAtStation(ship, world) {
  const { station, dist } = nearestStation(world, ship.x, ship.y);
  if (!station || dist > 150) {
    logEvent(ship, "No station in docking range.");
    return null;
  }
  const sold = ship.cargo * 14;
  ship.credits += sold;
  ship.cargo = 0;
  const fuelCost = Math.round((100 - ship.fuel) * 0.35);
  const paid = Math.min(ship.credits, fuelCost);
  ship.credits -= paid;
  ship.fuel = Math.min(100, ship.fuel + paid / 0.35);
  const repairCost = Math.round((100 - ship.hull) * 0.5);
  const paidRepair = Math.min(ship.credits, repairCost);
  ship.credits -= paidRepair;
  ship.hull = Math.min(100, ship.hull + paidRepair / 0.5);
  ship.vx = 0; ship.vy = 0;
  logEvent(ship, `Docked at ${station.name}. Cargo +${sold}c, refuel −${paid}c, repairs −${paidRepair}c.`);
  return station;
}

export function buyUpgrade(ship, which) {
  const prices = { tank: 60, engine: 70, scanner: 80 };
  const level = ship.upgrades[which];
  if (level >= 3) { logEvent(ship, "That system is already at its best."); return; }
  const price = prices[which] * (level + 1);
  if (ship.credits < price) {
    logEvent(ship, `Need ${price}c for that upgrade. Chart more worlds.`);
    return;
  }
  ship.credits -= price;
  ship.upgrades[which]++;
  const names = { tank: "fuel efficiency", engine: "engine thrust", scanner: "scanner range" };
  logEvent(ship, `Upgraded ${names[which]} to level ${ship.upgrades[which]} (−${price}c).`);
}
