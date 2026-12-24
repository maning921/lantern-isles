// Lantern Isles: everything the player sees. The ground is painted once onto
// an offscreen canvas (sea, sand, grass, forests, mountain, roads, cottages,
// the dock and the still parts of the landmarks); each frame draws the
// visible slice of it, then the living things: the beam, the mill blades,
// the islanders, the horse, the courier, the quest beacon and the HUD.
import { WORLD, MOUNTAIN, FORESTS, ROADS, COLORS, VIEW } from './config.js';
import { makeRandom, range } from './random.js';
import { terrainAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DONE = 'done';

// ---------------------------------------------------------------- ground

/** One point on the island's wobbled shoreline, at the given angle. */
function shorePoint(angle, scale) {
  const wobble =
    Math.sin(angle * 3 + 1.7) * 0.45 +
    Math.sin(angle * 5 + 0.4) * 0.3 +
    Math.sin(angle * 8 + 2.9) * 0.25;
  const edge = scale * (1 + (wobble * WORLD.shoreWobble) / WORLD.radiusX);
  return {
    x: WORLD.centreX + Math.cos(angle) * WORLD.radiusX * edge,
    y: WORLD.centreY + Math.sin(angle) * WORLD.radiusY * edge,
  };
}

/** Trace the shoreline as a path, so it can be filled with sand or grass. */
function traceShore(ctx, scale) {
  ctx.beginPath();
  for (let step = 0; step <= 120; step += 1) {
    const angle = (step / 120) * Math.PI * 2;
    const point = shorePoint(angle, scale);
    if (step === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
  ctx.closePath();
}

function drawPine(ctx, x, y, size) {
  ctx.fillStyle = '#2c5d3a';
  ctx.beginPath();
  ctx.moveTo(x, y - 34 * size);
  ctx.lineTo(x - 18 * size, y + 6 * size);
  ctx.lineTo(x + 18 * size, y + 6 * size);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37704a';
  ctx.beginPath();
  ctx.moveTo(x, y - 44 * size);
  ctx.lineTo(x - 13 * size, y - 8 * size);
  ctx.lineTo(x + 13 * size, y - 8 * size);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 3 * size, y + 4 * size, 6 * size, 10 * size);
}

function drawOak(ctx, x, y, size) {
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 3 * size, y - 2 * size, 6 * size, 14 * size);
  ctx.fillStyle = '#4e7d3a';
  ctx.beginPath();
  ctx.arc(x, y - 12 * size, 17 * size, 0, Math.PI * 2);
  ctx.arc(x - 12 * size, y - 2 * size, 12 * size, 0, Math.PI * 2);
  ctx.arc(x + 12 * size, y - 2 * size, 12 * size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d9148';
  ctx.beginPath();
  ctx.arc(x - 4 * size, y - 18 * size, 10 * size, 0, Math.PI * 2);
  ctx.fill();
}

function drawCottage(ctx, cottage, random) {
  const { x, y, w, h } = cottage;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x + 4, y + h - 6, w, 10);
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = ['#b85c38', '#7a4a3a', '#96502e'][Math.floor(random() * 3)];
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + w / 2, y - 26);
  ctx.lineTo(x + w + 6, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(x + w / 2 - 7, y + h - 22, 14, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 8, y + 12, 12, 12);
  ctx.fillRect(x + w - 20, y + 12, 12, 12);
}

function drawLighthouseBase(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(x - 20, y - 66, 40, 92);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 20, y - 44, 40, 16);
  ctx.fillRect(x - 20, y - 6, 40, 16);
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(x - 16, y - 86, 32, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x - 11, y - 82, 22, 14);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 86);
  ctx.lineTo(x, y - 100);
  ctx.lineTo(x + 18, y - 86);
  ctx.closePath();
  ctx.fill();
}

function drawWindmillTower(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 30, 36, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9c9a8';
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 30);
  ctx.lineTo(x - 18, y - 62);
  ctx.lineTo(x + 18, y - 62);
  ctx.lineTo(x + 26, y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 62);
  ctx.lineTo(x, y - 84);
  ctx.lineTo(x + 20, y - 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(x - 7, y + 8, 14, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x - 12, y - 34, 10, 10);
  ctx.fillRect(x + 2, y - 34, 10, 10);
}

function drawRuinColumn(ctx, x, y, height) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8b0a0';
  ctx.fillRect(x - 11, y - height, 22, height);
  ctx.fillStyle = '#d6cfc0';
  ctx.fillRect(x - 13, y - height - 4, 26, 8);
  ctx.fillStyle = '#9a917f';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - height);
  ctx.lineTo(x - 4, y - height - 7);
  ctx.lineTo(x + 3, y - height - 2);
  ctx.lineTo(x + 11, y - height);
  ctx.closePath();
  ctx.fill();
}

function drawDock(ctx, harbor) {
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(harbor.x - 26, harbor.y - 150, 52, 150);
  ctx.fillStyle = '#a8875a';
  for (let y = harbor.y - 150; y < harbor.y; y += 18) {
    ctx.fillRect(harbor.x - 26, y, 52, 3);
  }
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(harbor.x - 30, harbor.y - 150, 8, 14);
  ctx.fillRect(harbor.x + 22, harbor.y - 150, 8, 14);
  // Two little boats moored beside the dock.
  for (const side of [-1, 1]) {
    const bx = harbor.x + side * 62;
    const by = harbor.y - 90;
    ctx.fillStyle = '#7a4a2e';
    ctx.beginPath();
    ctx.ellipse(bx, by, 26, 12, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath();
    ctx.moveTo(bx, by - 34);
    ctx.lineTo(bx + 12, by - 4);
    ctx.lineTo(bx - 2, by - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(bx - 1, by - 36, 2, 34);
  }
}

/** Paint the whole island once; the game then blits slices of this canvas. */
export function bakeTerrain(world) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');
  const random = makeRandom(world.seed + 77);

  // Sea, with soft wave strokes.
  ctx.fillStyle = COLORS.seaDeep;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 260; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    const length = range(random, 24, 70);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length / 2, y - 5, x + length, y);
    ctx.stroke();
  }
  // Shallow water hugging the shore.
  ctx.fillStyle = COLORS.seaShallow;
  traceShore(ctx, 1.045);
  ctx.fill();

  // Sand, then grass.
  ctx.fillStyle = COLORS.sand;
  traceShore(ctx, 1.0);
  ctx.fill();
  ctx.fillStyle = COLORS.grass;
  traceShore(ctx, 0.94);
  ctx.fill();

  // Grass texture: lighter and darker patches.
  for (let i = 0; i < 900; i += 1) {
    const angle = random() * Math.PI * 2;
    const dist = Math.sqrt(random());
    const x = WORLD.centreX + Math.cos(angle) * WORLD.radiusX * 0.9 * dist;
    const y = WORLD.centreY + Math.sin(angle) * WORLD.radiusY * 0.9 * dist;
    if (terrainAt(x, y) !== 'grass') continue;
    ctx.fillStyle = random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,60,0,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, range(random, 12, 46), 0, Math.PI * 2);
    ctx.fill();
  }

  // Forest floors.
  for (const forest of FORESTS) {
    ctx.fillStyle = COLORS.forestFloor;
    ctx.beginPath();
    ctx.arc(forest.x, forest.y, forest.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // The mountain ridge, with a pale crown.
  ctx.fillStyle = COLORS.mountain;
  ctx.beginPath();
  ctx.ellipse(MOUNTAIN.x, MOUNTAIN.y, MOUNTAIN.radiusX, MOUNTAIN.radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.mountainSnow;
  ctx.beginPath();
  ctx.ellipse(MOUNTAIN.x, MOUNTAIN.y - 40, MOUNTAIN.radiusX * 0.55, MOUNTAIN.radiusY * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.mountain;
  ctx.beginPath();
  ctx.ellipse(MOUNTAIN.x, MOUNTAIN.y + 30, MOUNTAIN.radiusX * 0.7, MOUNTAIN.radiusY * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dirt roads between the landmarks.
  for (const [fromKey, toKey] of ROADS) {
    const points = world.roadPoints(fromKey, toKey);
    ctx.strokeStyle = COLORS.roadEdge;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.quadraticCurveTo(points[1].x, points[1].y, points[2].x, points[2].y);
    ctx.stroke();
    ctx.strokeStyle = COLORS.road;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.quadraticCurveTo(points[1].x, points[1].y, points[2].x, points[2].y);
    ctx.stroke();
  }

  // Trees and rocks.
  for (const tree of world.trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(tree.x + 4, tree.y + 8, 14 * tree.size, 6 * tree.size, 0, 0, Math.PI * 2);
    ctx.fill();
    if (tree.kind === 'pine') drawPine(ctx, tree.x, tree.y, tree.size);
    else drawOak(ctx, tree.x, tree.y, tree.size);
  }
  for (const rock of world.rocks) {
    ctx.fillStyle = '#7d7466';
    ctx.beginPath();
    ctx.moveTo(rock.x - rock.size, rock.y + rock.size * 0.5);
    ctx.lineTo(rock.x - rock.size * 0.4, rock.y - rock.size * 0.7);
    ctx.lineTo(rock.x + rock.size * 0.6, rock.y - rock.size * 0.4);
    ctx.lineTo(rock.x + rock.size, rock.y + rock.size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a39a8a';
    ctx.beginPath();
    ctx.moveTo(rock.x - rock.size * 0.4, rock.y - rock.size * 0.7);
    ctx.lineTo(rock.x + rock.size * 0.2, rock.y - rock.size * 0.2);
    ctx.lineTo(rock.x - rock.size * 0.2, rock.y);
    ctx.closePath();
    ctx.fill();
  }

  // The village cottages, the harbour dock, the ruins and the stable.
  const groundRandom = makeRandom(world.seed + 5);
  for (const cottage of world.cottages) drawCottage(ctx, cottage, groundRandom);
  drawDock(ctx, world.landmarks.harbor);
  for (const column of world.ruinColumns) {
    drawRuinColumn(ctx, column.x, column.y, 52 + groundRandom() * 26);
  }
  // The stable: fence rails and a hay pile.
  const stable = world.landmarks.stable;
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 5;
  ctx.strokeRect(stable.x - 70, stable.y - 46, 140, 92);
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.arc(stable.x - 40, stable.y + 20, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4af4e';
  ctx.beginPath();
  ctx.arc(stable.x - 28, stable.y + 24, 12, 0, Math.PI * 2);
  ctx.fill();

  // The still towers; their moving parts are drawn live each frame.
  drawLighthouseBase(ctx, world.landmarks.lighthouse.x, world.landmarks.lighthouse.y);
  drawWindmillTower(ctx, world.landmarks.windmill.x, world.landmarks.windmill.y);

  return canvas;
}

// ---------------------------------------------------------------- figures

function drawShadow(ctx, x, y, radius) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + radius * 0.75, radius, radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCourier(ctx, x, y, facing, bob, mounted) {
  drawShadow(ctx, x, y, mounted ? 10 : 15);
  const lift = mounted ? -26 : 0;
  ctx.save();
  ctx.translate(x, y + lift + bob);
  ctx.scale(facing >= 0 ? 1 : -1, 1);
  // Cloak.
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.quadraticCurveTo(13, -12, 11, 8);
  ctx.lineTo(-11, 8);
  ctx.quadraticCurveTo(-13, -12, 0, -22);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath();
  ctx.arc(0, -24, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(2, -23, 6, 0, Math.PI * 2);
  ctx.fill();
  // The satchel that carries the letters.
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(6, -8, 9, 11);
  ctx.fillStyle = '#e8d29a';
  ctx.fillRect(8, -6, 5, 4);
  ctx.restore();
}

function drawHorse(ctx, x, y, facing, phase, mounted) {
  drawShadow(ctx, x, y, 22);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing >= 0 ? 1 : -1, 1);
  const legSwing = mounted ? Math.sin(phase) * 7 : 0;
  // Legs.
  ctx.strokeStyle = '#5b3a24';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const [legX, swing] of [[-14, legSwing], [-6, -legSwing], [8, -legSwing], [15, legSwing]]) {
    ctx.beginPath();
    ctx.moveTo(legX, 0);
    ctx.lineTo(legX + swing, 16);
    ctx.stroke();
  }
  // Body, neck and head.
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.ellipse(0, -12, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(20, -26, 9, 14, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(30, -36, 11, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Mane, tail and saddle.
  ctx.fillStyle = '#3a2417';
  ctx.beginPath();
  ctx.ellipse(14, -30, 5, 12, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-25, -16);
  ctx.quadraticCurveTo(-36, -6, -30, 8);
  ctx.quadraticCurveTo(-24, 0, -24, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-12, -26, 24, 8);
  ctx.restore();
}

function drawIslander(ctx, x, y, cloak, hat) {
  drawShadow(ctx, x, y, 13);
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 30);
  ctx.quadraticCurveTo(x + 12, y - 20, x + 10, y);
  ctx.lineTo(x - 10, y);
  ctx.quadraticCurveTo(x - 12, y - 20, x, y - 30);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 32, 8, 0, Math.PI * 2);
  ctx.fill();
  if (hat === 'beard') {
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 28);
    ctx.lineTo(x + 6, y - 28);
    ctx.lineTo(x, y - 16);
    ctx.closePath();
    ctx.fill();
  } else if (hat === 'straw') {
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(x, y - 38, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'hood') {
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.arc(x, y - 34, 9, Math.PI, 0);
    ctx.fill();
  }
}

function drawBeacon(ctx, x, y, time, label) {
  const pulse = 1 + Math.sin(time * 3) * 0.12;
  ctx.fillStyle = 'rgba(255, 214, 90, 0.16)';
  ctx.beginPath();
  ctx.arc(x, y, 46 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd65a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 30 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  // A pillar of light, so the goal is visible across the island.
  const gradient = ctx.createLinearGradient(x, y - 220, x, y);
  gradient.addColorStop(0, 'rgba(255, 214, 90, 0)');
  gradient.addColorStop(1, 'rgba(255, 214, 90, 0.35)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - 7, y - 220, 14, 220);
  ctx.fillStyle = '#3a2c10';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 228);
}

// ---------------------------------------------------------------- HUD

function drawMinimap(ctx, world, state) {
  const mapX = VIEW.width - 232;
  const mapY = 16;
  const mapW = 216;
  const mapH = 162;
  const scaleX = mapW / WORLD.width;
  const scaleY = mapH / WORLD.height;
  ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
  ctx.fillRect(mapX - 6, mapY - 6, mapW + 12, mapH + 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mapX - 6, mapY - 6, mapW + 12, mapH + 12);
  // The island.
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  for (let step = 0; step <= 60; step += 1) {
    const angle = (step / 60) * Math.PI * 2;
    const point = shorePoint(angle, 0.94);
    const px = mapX + point.x * scaleX;
    const py = mapY + point.y * scaleY;
    if (step === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // The mountain.
  ctx.fillStyle = '#8d8578';
  ctx.beginPath();
  ctx.ellipse(
    mapX + MOUNTAIN.x * scaleX, mapY + MOUNTAIN.y * scaleY,
    MOUNTAIN.radiusX * scaleX, MOUNTAIN.radiusY * scaleY, 0, 0, Math.PI * 2,
  );
  ctx.fill();
  // Landmarks: the stable is too close to the village to label on its own.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const key of Object.keys(world.landmarks)) {
    if (key === 'stable') continue;
    const place = world.landmarks[key];
    const px = mapX + place.x * scaleX;
    const py = mapY + place.y * scaleY;
    ctx.fillStyle = key === 'lighthouse' ? '#ffd65a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const labelY = key === 'village' ? py + 16 : py - 7;
    ctx.fillText(place.label, px, labelY);
  }
  // The route to the current goal.
  const objective = world.currentObjective(state.quests);
  if (objective) {
    const px = mapX + objective.place.x * scaleX;
    const py = mapY + objective.place.y * scaleY;
    const pulse = 6 + Math.sin(state.time * 4) * 2;
    ctx.strokeStyle = '#ffd65a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mapX + state.player.x * scaleX, mapY + state.player.y * scaleY);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The courier.
  const px = mapX + state.player.x * scaleX;
  const py = mapY + state.player.y * scaleY;
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawQuestPanel(ctx, world, state) {
  const objective = world.currentObjective(state.quests);
  ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
  ctx.fillRect(16, 16, 330, 108);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, 330, 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('LANTERN ISLES  ·  ISLAND COURIER', 28, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  const title = objective ? objective.quest.title : 'All letters delivered';
  ctx.fillText(title, 28, 62);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '14px system-ui, sans-serif';
  const line = objective
    ? `${objective.action}: ${objective.place.name} — ${objective.quest.hint}`
    : 'The island is yours. Ride where you like.';
  ctx.fillText(line, 28, 84, 306);
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Letters delivered: ${state.quests.delivered} / ${world.quests.length}`, 28, 108);
}

function drawStatusBar(ctx, state) {
  ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
  ctx.fillRect(16, VIEW.height - 52, 400, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(16, VIEW.height - 52, 400, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const mount = state.mounted ? 'On horseback — E to dismount' : 'On foot — E near the horse to ride';
  const action = state.prompt && state.prompt.includes('deliver')
    ? 'On foot — E delivers the letter'
    : state.prompt && state.prompt.includes('pick up')
      ? 'On foot — E picks up the letter'
      : mount;
  ctx.fillText(action, 28, VIEW.height - 30);
  // Stamina.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(312, VIEW.height - 40, 84, 10);
  ctx.fillStyle = state.stamina > 25 ? '#7fd67f' : '#e8a13a';
  ctx.fillRect(312, VIEW.height - 40, 84 * (state.stamina / 100), 10);
}

function drawClock(ctx, state) {
  const totalMinutes = 8 * 60 + Math.floor(state.time * 1);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  const text = `Day 1  ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
  ctx.fillRect(VIEW.width - 232, VIEW.height - 52, 216, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(VIEW.width - 232, VIEW.height - 52, 216, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width - 124, VIEW.height - 30);
  ctx.textAlign = 'left';
}

function drawObjectiveArrow(ctx, world, state, camera) {
  const objective = world.currentObjective(state.quests);
  if (!objective) return;
  const screenX = objective.place.x - camera.x;
  const screenY = objective.place.y - camera.y;
  const margin = 46;
  if (screenX > margin && screenX < VIEW.width - margin && screenY > margin && screenY < VIEW.height - margin) return;
  const centreX = VIEW.width / 2;
  const centreY = VIEW.height / 2;
  const angle = Math.atan2(screenY - centreY, screenX - centreX);
  const arrowX = centreX + Math.cos(angle) * (VIEW.width / 2 - 60);
  const arrowY = centreY + Math.sin(angle) * (VIEW.height / 2 - 60);
  ctx.save();
  ctx.translate(arrowX, arrowY);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPrompt(ctx, text) {
  ctx.font = 'bold 16px system-ui, sans-serif';
  const width = ctx.measureText(text).width + 32;
  ctx.fillStyle = 'rgba(10, 26, 40, 0.85)';
  ctx.fillRect((VIEW.width - width) / 2, VIEW.height - 108, width, 36);
  ctx.strokeStyle = '#ffd65a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect((VIEW.width - width) / 2, VIEW.height - 108, width, 36);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 84);
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------- screens

function drawTitleScreen(ctx, world, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, 'rgba(8, 22, 38, 0.25)');
  gradient.addColorStop(1, 'rgba(8, 22, 38, 0.78)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('AN OPEN WORLD IN YOUR POCKET', VIEW.width / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('LANTERN ISLES', VIEW.width / 2, 310);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('You are Mara, the island courier. Three letters. One island.', VIEW.width / 2, 352);
  ctx.fillText('Walk the roads, ride the horse, and find every landmark.', VIEW.width / 2, 382);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — walk      Shift — run      E — ride, pick up, deliver', VIEW.width / 2, 452);
  ctx.fillText('Click the map — walk there      The golden light marks your next stop', VIEW.width / 2, 482);
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.fillStyle = `rgba(255, 214, 90, ${pulse})`;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin', VIEW.width / 2, 560);
  ctx.textAlign = 'left';
}

function drawDoneScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8, 22, 38, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('THE LAST LETTER IS DELIVERED', VIEW.width / 2, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('All Letters Delivered!', VIEW.width / 2, 360);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '20px system-ui, sans-serif';
  const minutes = Math.floor(state.time / 60);
  const seconds = Math.floor(state.time % 60);
  ctx.fillText(`Mara crossed Lantern Isles in ${minutes}:${String(seconds).padStart(2, '0')}.`, VIEW.width / 2, 412);
  ctx.fillText('The lighthouse, the windmill and the ruins all know her name now.', VIEW.width / 2, 444);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to ride again', VIEW.width / 2, 520);
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------- frame

export class Renderer {
  constructor(world) {
    this.world = world;
    this.ground = bakeTerrain(world);
  }

  draw(ctx, state, camera) {
    const world = this.world;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    ctx.drawImage(
      this.ground,
      camera.x, camera.y, VIEW.width, VIEW.height,
      0, 0, VIEW.width, VIEW.height,
    );

    // The lighthouse beam sweeps the north shore.
    const beamAngle = state.time * 0.5;
    const lamp = world.landmarks.lighthouse;
    const beam = ctx.createLinearGradient(
      lamp.x - camera.x, lamp.y - 80 - camera.y,
      lamp.x - camera.x + Math.cos(beamAngle) * 420,
      lamp.y - 80 - camera.y + Math.sin(beamAngle) * 420,
    );
    beam.addColorStop(0, 'rgba(255, 233, 168, 0.5)');
    beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lamp.x - camera.x, lamp.y - 80 - camera.y);
    ctx.lineTo(
      lamp.x - camera.x + Math.cos(beamAngle - 0.09) * 420,
      lamp.y - 80 - camera.y + Math.sin(beamAngle - 0.09) * 420,
    );
    ctx.lineTo(
      lamp.x - camera.x + Math.cos(beamAngle + 0.09) * 420,
      lamp.y - 80 - camera.y + Math.sin(beamAngle + 0.09) * 420,
    );
    ctx.closePath();
    ctx.fill();

    // The windmill blades turn in the sea wind.
    const mill = world.landmarks.windmill;
    const bladeAngle = state.time * 0.7;
    ctx.save();
    ctx.translate(mill.x - camera.x, mill.y - 52 - camera.y);
    ctx.rotate(bladeAngle);
    ctx.fillStyle = '#f4f1e6';
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-3, -58, 6, 58);
      ctx.fillRect(3, -52, 16, 10);
    }
    ctx.restore();
    ctx.fillStyle = '#5b3a24';
    ctx.beginPath();
    ctx.arc(mill.x - camera.x, mill.y - 52 - camera.y, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // The islanders wait at their landmarks.
    drawIslander(ctx, lamp.x + 52, lamp.y + 30, '#7a5a8a', 'beard');
    drawIslander(ctx, mill.x + 56, mill.y + 34, '#8a6a42', 'straw');
    drawIslander(ctx, world.landmarks.ruins.x - 30, world.landmarks.ruins.y + 70, '#4a6a8a', 'hood');
    drawIslander(ctx, world.landmarks.village.x - 60, world.landmarks.village.y - 30, '#a85a5a', 'straw');

    // The quest beacon over the next stop.
    const objective = world.currentObjective(state.quests);
    if (objective && state.screen === SCREEN_PLAY) {
      drawBeacon(ctx, objective.place.x, objective.place.y, state.time, objective.action);
    }

    // The waypoint marker, where a mouse click sent the courier.
    if (state.waypoint) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.waypoint.x, state.waypoint.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(state.waypoint.x - 14, state.waypoint.y);
      ctx.lineTo(state.waypoint.x + 14, state.waypoint.y);
      ctx.moveTo(state.waypoint.x, state.waypoint.y - 14);
      ctx.lineTo(state.waypoint.x, state.waypoint.y + 14);
      ctx.stroke();
    }

    // The horse, then the courier on it or beside it.
    const horse = state.horse;
    const bob = state.moving ? Math.abs(Math.sin(state.walkPhase)) * 2 : 0;
    drawHorse(ctx, horse.x, horse.y, horse.facing, state.walkPhase, state.mounted);
    if (state.mounted) {
      drawCourier(ctx, horse.x, horse.y, horse.facing, 0, true);
    } else {
      drawCourier(ctx, state.player.x, state.player.y, state.player.facing, bob, false);
    }
    ctx.restore();

    // The HUD.
    drawQuestPanel(ctx, world, state);
    drawMinimap(ctx, world, state);
    drawStatusBar(ctx, state);
    drawClock(ctx, state);
    drawObjectiveArrow(ctx, world, state, camera);
    if (state.prompt && state.screen === SCREEN_PLAY) drawPrompt(ctx, state.prompt);

    if (state.screen === SCREEN_TITLE) drawTitleScreen(ctx, world, state);
    if (state.screen === SCREEN_DONE) drawDoneScreen(ctx, state);
  }
}
