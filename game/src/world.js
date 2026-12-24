// Lantern Isles: the island itself. It owns the terrain, the landmarks, the
// colliders and the three-letter quest chain, and answers one question for
// the game loop: can a walker or a rider stand here?
import { WORLD, MOUNTAIN, FORESTS, LANDMARKS, ROADS, QUESTS } from './config.js';
import { makeRandom, range } from './random.js';

// ---------------------------------------------------------------- terrain

/** How far (x, y) sits from the island's wobbled edge: negative is inland. */
export function shoreDistance(x, y) {
  const dx = (x - WORLD.centreX) / WORLD.radiusX;
  const dy = (y - WORLD.centreY) / WORLD.radiusY;
  const angle = Math.atan2(dy, dx);
  const wobble =
    Math.sin(angle * 3 + 1.7) * 0.45 +
    Math.sin(angle * 5 + 0.4) * 0.3 +
    Math.sin(angle * 8 + 2.9) * 0.25;
  const edge = 1 + (wobble * WORLD.shoreWobble) / WORLD.radiusX;
  return Math.hypot(dx, dy) - edge;
}

function insideMountain(x, y) {
  const dx = (x - MOUNTAIN.x) / MOUNTAIN.radiusX;
  const dy = (y - MOUNTAIN.y) / MOUNTAIN.radiusY;
  return dx * dx + dy * dy < 1;
}

function insideForest(x, y, forest) {
  return Math.hypot(x - forest.x, y - forest.y) < forest.radius;
}

/** The ground under a point: sea, sand, grass, forest floor or mountain. */
export function terrainAt(x, y) {
  const shore = shoreDistance(x, y);
  if (shore > 0) return 'sea';
  if (shore > -WORLD.sandWidth / WORLD.radiusX) return 'sand';
  if (insideMountain(x, y)) return 'mountain';
  for (const forest of FORESTS) {
    if (insideForest(x, y, forest)) return 'forest';
  }
  return 'grass';
}

export function isLand(x, y) {
  return terrainAt(x, y) !== 'sea';
}

// ---------------------------------------------------------------- the world

/** A circle the player and the horse cannot pass through. */
export function makeCollider(x, y, radius, kind) {
  return { x, y, radius, kind };
}

/** A rectangle the player and the horse cannot pass through. */
export function makeBlock(x, y, width, height, kind) {
  return { x, y, width, height, kind };
}

export class IslandWorld {
  constructor(seed) {
    this.seed = seed;
    this.random = makeRandom(seed);
    this.trees = [];
    this.rocks = [];
    this.colliders = [];
    this.blocks = [];
    this.landmarks = LANDMARKS;
    this.quests = QUESTS;
    this.plantForests();
    this.scatterRocks();
    this.buildVillage();
    this.buildLandmarkColliders();
  }

  plantForests() {
    for (const forest of FORESTS) {
      for (let i = 0; i < forest.trees; i += 1) {
        const angle = this.random() * Math.PI * 2;
        const dist = Math.sqrt(this.random()) * (forest.radius - 24);
        const x = forest.x + Math.cos(angle) * dist;
        const y = forest.y + Math.sin(angle) * dist;
        if (terrainAt(x, y) !== 'forest') continue;
        if (this.nearRoad(x, y)) continue;
        const size = range(this.random, 0.85, 1.3);
        this.trees.push({ x, y, size, kind: this.random() < 0.7 ? 'pine' : 'oak' });
        this.colliders.push(makeCollider(x, y, 13 * size, 'tree'));
      }
    }
  }

  scatterRocks() {
    for (let i = 0; i < 42; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const dist = Math.sqrt(this.random()) * 0.9;
      const x = MOUNTAIN.x + Math.cos(angle) * MOUNTAIN.radiusX * dist;
      const y = MOUNTAIN.y + Math.sin(angle) * MOUNTAIN.radiusY * dist;
      if (terrainAt(x, y) !== 'mountain') continue;
      const size = range(this.random, 10, 26);
      this.rocks.push({ x, y, size });
      this.colliders.push(makeCollider(x, y, size * 0.8, 'rock'));
    }
  }

  buildVillage() {
    // Five cottages around the village square, each a solid rectangle.
    const cottages = [
      { x: 1470, y: 1290, w: 74, h: 56 },
      { x: 1620, y: 1270, w: 66, h: 52 },
      { x: 1700, y: 1400, w: 70, h: 54 },
      { x: 1480, y: 1460, w: 64, h: 50 },
      // West of the square, clear of the south road to the harbour.
      { x: 1440, y: 1520, w: 72, h: 54 },
    ];
    this.cottages = cottages;
    for (const cottage of cottages) {
      this.blocks.push(makeBlock(cottage.x, cottage.y, cottage.w, cottage.h, 'cottage'));
    }
  }

  buildLandmarkColliders() {
    const { lighthouse, windmill, ruins, harbor, stable } = this.landmarks;
    this.colliders.push(makeCollider(lighthouse.x, lighthouse.y, 30, 'lighthouse'));
    this.colliders.push(makeCollider(windmill.x, windmill.y, 30, 'windmill'));
    // The ruined columns stand apart; each one blocks the way.
    this.ruinColumns = [
      { x: ruins.x - 46, y: ruins.y - 30 },
      { x: ruins.x + 10, y: ruins.y - 52 },
      { x: ruins.x + 58, y: ruins.y - 6 },
      { x: ruins.x - 20, y: ruins.y + 44 },
      { x: ruins.x + 44, y: ruins.y + 52 },
    ];
    for (const column of this.ruinColumns) {
      this.colliders.push(makeCollider(column.x, column.y, 16, 'column'));
    }
    // The harbour dock is a walkway over the water; its posts block the edge.
    this.blocks.push(makeBlock(harbor.x - 26, harbor.y - 150, 52, 150, 'dock'));
    // The stable fence keeps the horse in until the courier takes it out.
    this.blocks.push(makeBlock(stable.x - 70, stable.y - 46, 140, 14, 'fence'));
    this.blocks.push(makeBlock(stable.x - 70, stable.y + 32, 14, 60, 'fence'));
    this.blocks.push(makeBlock(stable.x + 56, stable.y + 32, 14, 60, 'fence'));
  }

  /** True when a point sits close to any dirt road (kept clear of trees). */
  nearRoad(x, y) {
    for (const [fromKey, toKey] of ROADS) {
      const from = this.landmarks[fromKey];
      const to = this.landmarks[toKey];
      if (distanceToSegment(x, y, from.x, from.y, to.x, to.y) < 46) return true;
    }
    return false;
  }

  /** The road as a bent line: village, a midpoint that wanders, landmark. */
  roadPoints(fromKey, toKey) {
    const from = this.landmarks[fromKey];
    const to = this.landmarks[toKey];
    const midX = (from.x + to.x) / 2 + (to.y - from.y) * 0.08;
    const midY = (from.y + to.y) / 2 - (to.x - from.x) * 0.06;
    return [
      { x: from.x, y: from.y },
      { x: midX, y: midY },
      { x: to.x, y: to.y },
    ];
  }

  // ------------------------------------------------------------ movement

  /** Can a circle of `radius` stand at (x, y)? Sea and mountain say no. */
  canStand(x, y, radius) {
    if (terrainAt(x, y) === 'sea' || terrainAt(x, y) === 'mountain') return false;
    if (terrainAt(x - radius, y) === 'sea' || terrainAt(x + radius, y) === 'sea') return false;
    if (terrainAt(x, y - radius) === 'sea' || terrainAt(x, y + radius) === 'sea') return false;
    for (const collider of this.colliders) {
      const dx = x - collider.x;
      const dy = y - collider.y;
      if (dx * dx + dy * dy < (radius + collider.radius) * (radius + collider.radius)) return false;
    }
    for (const block of this.blocks) {
      if (block.kind === 'dock') continue;
      const nearX = Math.max(block.x, Math.min(x, block.x + block.width));
      const nearY = Math.max(block.y, Math.min(y, block.y + block.height));
      const dx = x - nearX;
      const dy = y - nearY;
      if (dx * dx + dy * dy < radius * radius) return false;
    }
    return true;
  }

  /** Move a circle by (dx, dy), sliding along anything in the way. */
  moveCircle(x, y, dx, dy, radius) {
    let nextX = x;
    let nextY = y;
    if (this.canStand(x + dx, y, radius)) nextX = x + dx;
    if (this.canStand(nextX, y + dy, radius)) nextY = y + dy;
    return { x: nextX, y: nextY, moved: nextX !== x || nextY !== y };
  }

  // ------------------------------------------------------------ quests

  /** Where the courier must go next: pickup first, then delivery. */
  currentObjective(questState) {
    const quest = this.quests[questState.index];
    if (!quest) return null;
    const key = questState.hasLetter ? quest.deliver : quest.pickup;
    const place = this.landmarks[key];
    return {
      quest,
      place,
      label: questState.hasLetter ? quest.deliver : quest.pickup,
      action: questState.hasLetter ? 'Deliver the letter' : 'Pick up the letter',
    };
  }
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  const nearX = x1 + t * dx;
  const nearY = y1 + t * dy;
  return Math.hypot(px - nearX, py - nearY);
}
