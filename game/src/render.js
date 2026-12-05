// Rendering: nebulae, planets with terminators and rings, stations,
// ion storms, the ship with its thrust plume, and the full HUD —
// resource figures, discovery log, minimap and chart progress.

import { WORLD_W, WORLD_H, nearestPlanet } from "./world.js";
import { CHART_GOAL } from "./ship.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;

function planetGradient(ctx, p, x, y) {
  const g = ctx.createRadialGradient(
    x - p.r * 0.45, y - p.r * 0.45, p.r * 0.15, x, y, p.r * 1.05);
  const { hue, sat } = p.kind;
  g.addColorStop(0, `hsl(${hue} ${sat}% 72%)`);
  g.addColorStop(0.45, `hsl(${hue} ${sat}% 46%)`);
  g.addColorStop(0.8, `hsl(${hue} ${sat + 8}% 24%)`);
  g.addColorStop(1, `hsl(${hue} ${sat}% 10%)`);
  return g;
}

function drawPlanet(ctx, p, cam, t) {
  const x = p.x - cam.x, y = p.y - cam.y;
  if (x < -220 || y < -220 || x > VIEW_W + 220 || y > VIEW_H + 220) return;
  // Atmosphere glow
  const glow = ctx.createRadialGradient(x, y, p.r * 0.9, x, y, p.r * 1.55);
  glow.addColorStop(0, `hsla(${p.kind.hue} 80% 65% / 0.28)`);
  glow.addColorStop(1, "hsla(0 0% 0% / 0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, p.r * 1.55, 0, Math.PI * 2); ctx.fill();
  // Ring behind
  if (p.ring) {
    ctx.strokeStyle = `hsla(${p.kind.hue} 60% 78% / 0.5)`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.r * 1.65, p.r * 0.42, -0.32, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
  }
  // Body
  ctx.fillStyle = planetGradient(ctx, p, x, y);
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
  // Surface bands / continents, clipped to the disc
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = `hsla(${p.kind.hue} ${p.kind.sat}% 18% / 0.35)`;
  for (let i = 0; i < 5; i++) {
    const by = y - p.r + ((i * 37 + p.id * 53) % 100) / 100 * p.r * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(p.phase + i) * p.r * 0.4, by,
      p.r * (0.5 + (i % 3) * 0.22), p.r * 0.13, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "hsla(0 0% 100% / 0.16)";
  ctx.beginPath();
  ctx.ellipse(x - p.r * 0.38, y - p.r * 0.42, p.r * 0.34, p.r * 0.2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ring front
  if (p.ring) {
    ctx.strokeStyle = `hsla(${p.kind.hue} 65% 82% / 0.75)`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.r * 1.65, p.r * 0.42, -0.32, Math.PI * -0.05, Math.PI * 1.05);
    ctx.stroke();
  }
  // Moons
  for (let i = 0; i < p.moons; i++) {
    const a = p.phase + t * (0.12 + i * 0.07) + i * 2.4;
    const mx = x + Math.cos(a) * p.r * (1.7 + i * 0.45);
    const my = y + Math.sin(a) * p.r * (0.75 + i * 0.2);
    ctx.fillStyle = "#cfd6e4";
    ctx.beginPath(); ctx.arc(mx, my, 4.5 - i, 0, Math.PI * 2); ctx.fill();
  }
  // Label
  ctx.textAlign = "center";
  if (p.charted) {
    ctx.fillStyle = "rgba(232,238,255,0.95)";
    ctx.font = "600 15px Georgia, serif";
    ctx.fillText(p.name, x, y + p.r + 24);
    ctx.fillStyle = "rgba(170,190,230,0.85)";
    ctx.font = "12px Georgia, serif";
    ctx.fillText(p.harvested ? `${p.kind.kind} · harvested` : p.kind.kind,
      x, y + p.r + 41);
  } else {
    ctx.fillStyle = "rgba(190,205,240,0.55)";
    ctx.font = "italic 13px Georgia, serif";
    ctx.fillText("uncharted world", x, y + p.r + 24);
  }
}

function drawStation(ctx, s, cam, t) {
  const x = s.x - cam.x, y = s.y - cam.y;
  if (x < -200 || y < -200 || x > VIEW_W + 200 || y > VIEW_H + 200) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 0.1) * 0.06);
  ctx.strokeStyle = "rgba(255,205,120,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,205,120,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + t * 0.05;
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 44, Math.sin(a) * 44, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,217,138,0.5)";
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); ctx.stroke();
  }
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,230,180,0.95)";
  ctx.font = "600 15px Georgia, serif";
  ctx.fillText(s.name, x, y + 84);
  ctx.fillStyle = "rgba(255,220,170,0.7)";
  ctx.font = "12px Georgia, serif";
  ctx.fillText("dock: E — sell · refuel · repair", x, y + 101);
}

function drawShip(ctx, ship, cam, t) {
  const x = ship.x - cam.x, y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  ctx.scale(1.45, 1.45);
  if (ship.thrusting) {
    const flicker = 26 + Math.sin(t * 40) * 7;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, "rgba(255,240,200,0.95)");
    flame.addColorStop(0.4, "rgba(255,160,60,0.8)");
    flame.addColorStop(1, "rgba(255,80,40,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -6); ctx.lineTo(-14 - flicker, 0); ctx.lineTo(-13, 6);
    ctx.closePath(); ctx.fill();
  }
  // Hull: a long cartographer's dart with swept wings
  ctx.fillStyle = "#e8edf7";
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(2, -7); ctx.lineTo(-16, -20);
  ctx.lineTo(-11, -4); ctx.lineTo(-16, 0); ctx.lineTo(-11, 4);
  ctx.lineTo(-16, 20); ctx.lineTo(2, 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#3d5a99";
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(2, -7); ctx.lineTo(-4, 0); ctx.lineTo(2, 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath(); ctx.arc(8, 0, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,60,0.6)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-11, 4); ctx.stroke();
  ctx.restore();
  // Velocity vector
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > 25) {
    ctx.strokeStyle = "rgba(150,200,255,0.45)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + ship.vx * 0.55, y + ship.vy * 0.55); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.fillStyle = "rgba(10,16,34,0.72)";
  ctx.fillRect(x - 4, y - 15, w + 8, 34);
  ctx.fillStyle = "rgba(200,215,250,0.9)";
  ctx.font = "600 11px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y - 3);
  ctx.textAlign = "right";
  ctx.fillText(value, x + w, y - 3);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(x, y + 2, w, 8);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 2, w * Math.max(0, Math.min(1, frac)), 8);
}

function drawHud(ctx, ship, world, t) {
  // Title block
  ctx.fillStyle = "rgba(8,12,28,0.66)";
  ctx.fillRect(18, 16, 330, 64);
  ctx.strokeStyle = "rgba(150,175,235,0.35)";
  ctx.strokeRect(18, 16, 330, 64);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f2e9d8";
  ctx.font = "700 25px Georgia, serif";
  ctx.fillText("STARFALL CARTOGRAPHER", 32, 46);
  ctx.fillStyle = "rgba(185,205,245,0.9)";
  ctx.font = "italic 13.5px Georgia, serif";
  ctx.fillText(`Chart ${ship.charted} of ${CHART_GOAL} worlds for the Guild`, 32, 68);

  bar(ctx, 24, 104, 210, ship.fuel / 100,
    ship.fuel < 22 ? "#ff7a5c" : "#ffb45c", "FUEL", `${Math.round(ship.fuel)}`);
  bar(ctx, 24, 146, 210, ship.hull / 100,
    ship.hull < 30 ? "#ff7a5c" : "#7fd6a4", "HULL", `${Math.round(ship.hull)}`);
  bar(ctx, 24, 188, 210, ship.cargo / ship.cargoCap,
    "#8fc3ff", "CARGO", `${ship.cargo} / ${ship.cargoCap}`);

  ctx.fillStyle = "rgba(8,12,28,0.66)";
  ctx.fillRect(18, 222, 244, 40);
  ctx.fillStyle = "#ffd98a";
  ctx.font = "700 19px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(`◈ ${ship.credits} credits`, 32, 249);

  // Discovery log
  const logW = 470, logH = 34 + ship.log.length * 19;
  ctx.fillStyle = "rgba(8,12,28,0.62)";
  ctx.fillRect(18, VIEW_H - logH - 16, logW, logH);
  ctx.strokeStyle = "rgba(150,175,235,0.3)";
  ctx.strokeRect(18, VIEW_H - logH - 16, logW, logH);
  ctx.fillStyle = "rgba(255,217,138,0.95)";
  ctx.font = "700 12px Georgia, serif";
  ctx.fillText("DISCOVERY LOG", 32, VIEW_H - logH + 4);
  ctx.font = "13.5px Georgia, serif";
  ship.log.forEach((line, i) => {
    ctx.fillStyle = i === ship.log.length - 1
      ? "rgba(245,248,255,0.98)" : "rgba(185,200,235,0.78)";
    ctx.fillText("· " + line, 32, VIEW_H - logH + 26 + i * 19);
  });

  // Minimap
  const mw = 232, mh = 160, mx = VIEW_W - mw - 18, my = 16;
  ctx.fillStyle = "rgba(8,12,28,0.72)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "rgba(150,175,235,0.4)";
  ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = "rgba(255,217,138,0.95)";
  ctx.font = "700 11px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("SECTOR CHART", mx + 10, my + 17);
  const px = wx => mx + 8 + (wx / WORLD_W) * (mw - 16);
  const py = wy => my + 24 + (wy / WORLD_H) * (mh - 32);
  for (const s of world.stations) {
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(px(s.x) - 3, py(s.y) - 3, 6, 6);
  }
  for (const p of world.planets) {
    ctx.fillStyle = p.charted
      ? `hsl(${p.kind.hue} 75% 68%)` : "rgba(160,180,225,0.4)";
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.charted ? 3.4 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px(ship.x), py(ship.y), 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath(); ctx.arc(px(ship.x), py(ship.y), 7 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2); ctx.stroke();

  // Controls + nearest world readout
  ctx.fillStyle = "rgba(8,12,28,0.62)";
  ctx.fillRect(VIEW_W - 452, VIEW_H - 86, 434, 70);
  ctx.fillStyle = "rgba(205,220,250,0.92)";
  ctx.font = "13px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("W/↑ thrust · A D turn · S brake · SPACE scan · F harvest · E dock", VIEW_W - 436, VIEW_H - 58);
  ctx.fillText("1 tank · 2 engine · 3 scanner (at a station) · R new sector", VIEW_W - 436, VIEW_H - 36);
  const { planet, surfaceDist } = nearestPlanet(world, ship.x, ship.y);
  if (planet && surfaceDist < 420) {
    ctx.fillStyle = "rgba(255,230,180,0.95)";
    ctx.font = "italic 14px Georgia, serif";
    ctx.textAlign = "center";
    const label = planet.charted
      ? `${planet.name} — ${planet.kind.kind} · ${planet.kind.note}`
      : "An uncharted world hangs ahead — SPACE to scan";
    ctx.fillText(label, VIEW_W / 2, 40);
  }
  if (ship.messageT > 0 && ship.message) {
    ctx.fillStyle = `rgba(245,248,255,${Math.min(1, ship.messageT)})`;
    ctx.font = "600 17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(ship.message, VIEW_W / 2, VIEW_H - 108);
  }
}

export function drawScene(ctx, world, ship, t, scanPulse) {
  const cam = {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2)),
  };
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, "#070b1d");
  bg.addColorStop(0.55, "#05070f");
  bg.addColorStop(1, "#0a0716");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of world.nebulae) {
    const x = n.x - cam.x, y = n.y - cam.y;
    if (x < -n.r || y < -n.r || x > VIEW_W + n.r || y > VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, `hsla(${n.hue} 70% 55% / ${n.a})`);
    g.addColorStop(1, "hsla(0 0% 0% / 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, n.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of world.stars) {
    const x = s.x - cam.x * 0.92, y = s.y - cam.y * 0.92;
    if (x < -4 || y < -4 || x > VIEW_W + 4 || y > VIEW_H + 4) continue;
    const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + s.tw));
    ctx.fillStyle = s.warm ? `rgba(255,226,180,${a})` : `rgba(215,230,255,${a})`;
    ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  // Ion storms
  for (const h of world.hazards) {
    const x = h.x - cam.x, y = h.y - cam.y;
    if (x < -h.r || y < -h.r || x > VIEW_W + h.r || y > VIEW_H + h.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, h.r);
    g.addColorStop(0, "hsla(280 85% 65% / 0.20)");
    g.addColorStop(0.7, "hsla(280 85% 55% / 0.08)");
    g.addColorStop(1, "hsla(280 85% 55% / 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, h.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "hsla(300 90% 78% / 0.35)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const a = h.phase + t * (0.5 + i * 0.23) + i * 2.1;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * h.r * 0.25, y + Math.sin(a) * h.r * 0.25);
      ctx.lineTo(x + Math.cos(a + 0.7) * h.r * 0.62, y + Math.sin(a + 0.7) * h.r * 0.62);
      ctx.stroke();
    }
  }
  for (const p of world.planets) drawPlanet(ctx, p, cam, t);
  for (const s of world.stations) drawStation(ctx, s, cam, t);
  if (scanPulse > 0) {
    const range = 620 + ship.upgrades.scanner * 260;
    const r = range * (1 - scanPulse);
    ctx.strokeStyle = `rgba(140,220,255,${scanPulse * 0.75})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ship.x - cam.x, ship.y - cam.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawShip(ctx, ship, cam, t);
  drawHud(ctx, ship, world, t);
  if (ship.dead || ship.won) {
    ctx.fillStyle = "rgba(4,6,16,0.72)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = ship.won ? "#ffe9b8" : "#ffb8a3";
    ctx.font = "700 54px Georgia, serif";
    ctx.fillText(ship.won ? "THE CHART IS COMPLETE" : "THE CHART ENDS HERE",
      VIEW_W / 2, VIEW_H / 2 - 30);
    ctx.fillStyle = "rgba(230,238,255,0.95)";
    ctx.font = "20px Georgia, serif";
    ctx.fillText(
      `${ship.charted} worlds charted · ${ship.credits} credits · ${ship.scans} scans`,
      VIEW_W / 2, VIEW_H / 2 + 16);
    ctx.font = "italic 17px Georgia, serif";
    ctx.fillText("Press R to chart a new sector", VIEW_W / 2, VIEW_H / 2 + 54);
  }
}
