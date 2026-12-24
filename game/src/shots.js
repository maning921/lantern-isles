// The staged scenes behind ?shot=cover|ride|deliver|done. Each one plays the
// real rules forward from a fresh world for a fixed number of ticks, steered
// by a scripted input that walks, mounts, rides and delivers exactly as a
// player would, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { SCREEN_DONE, SCREEN_PLAY } from './render.js';

const STEP = 1 / 60;

/** An input the screenshot scenes drive: taps fire once, then clear. */
export class ScriptedInput {
  constructor() {
    this.direction = null;
    this.taps = new Set();
    this.waypoint = null;
  }

  down() {
    return false;
  }

  tapped(key) {
    return this.taps.has(key);
  }

  moveDirection() {
    return this.direction;
  }

  clearWaypoint() {
    this.waypoint = null;
  }

  tap(key) {
    this.taps.add(key);
  }

  steer(x, y) {
    this.direction = { x, y };
  }

  stop() {
    this.direction = null;
  }

  endTick() {
    this.taps.clear();
  }
}

/**
 * The autopilot: steers whoever is moving toward a point, and when a wall
 * or a cottage corner holds it still for a while, sidesteps around the
 * obstacle instead of pushing into it forever.
 */
class Pilot {
  constructor(game, input) {
    this.game = game;
    this.input = input;
    this.lastX = 0;
    this.lastY = 0;
    this.stuckTicks = 0;
    this.detourUntil = -1;
    this.detourSign = 1;
    this.tick = 0;
  }

  /** Steer toward (x, y); true once within `arrive` of it. */
  seek(x, y, arrive) {
    const game = this.game;
    const input = this.input;
    const from = game.mounted ? game.horse : game.player;
    const dx = x - from.x;
    const dy = y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= arrive) {
      input.stop();
      return true;
    }
    const moved = Math.hypot(from.x - this.lastX, from.y - this.lastY);
    this.lastX = from.x;
    this.lastY = from.y;
    if (moved < 0.5) this.stuckTicks += 1;
    else this.stuckTicks = 0;
    if (this.stuckTicks > 25 && this.tick > this.detourUntil) {
      this.detourUntil = this.tick + 55;
      this.detourSign = -this.detourSign;
      this.stuckTicks = 0;
    }
    let dirX = dx / distance;
    let dirY = dy / distance;
    if (this.tick < this.detourUntil) {
      dirX = -dirY * this.detourSign;
      dirY = dx / distance * this.detourSign;
    }
    input.steer(dirX, dirY);
    this.tick += 1;
    return false;
  }
}

/** Step the real game forward `count` ticks, steering each one. */
function runTicks(game, input, count, steer) {
  for (let i = 0; i < count; i += 1) {
    steer(i);
    game.step(STEP);
    input.endTick();
  }
}

/** Walk to the horse, mount, and ride out through the stable's open side. */
function mountAndRideOut(game, input, pilot) {
  const stable = game.world.landmarks.stable;
  runTicks(game, input, 60 * 14, () => {
    if (game.mounted) {
      // Ride well clear of the yard before turning for the road.
      pilot.seek(stable.x + 10, stable.y + 170, 24);
    } else if (game.nearHorse()) {
      input.stop();
      input.tap('e');
    } else {
      pilot.seek(game.horse.x, game.horse.y, 40);
    }
  });
}

/** Ride toward (x, y) until close, or the tick budget runs out. */
function rideTo(game, input, pilot, x, y, seconds, arrive) {
  runTicks(game, input, 60 * seconds, () => {
    pilot.seek(x, y, arrive);
  });
}

/** Points along a road's curve, at the given t values, as route stops. */
function sampleCurve(world, fromKey, toKey, ts) {
  const points = world.roadPoints(fromKey, toKey);
  return ts.map((t) => {
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    return {
      x: a * points[0].x + b * points[1].x + c * points[2].x,
      y: a * points[0].y + b * points[1].y + c * points[2].y,
      arrive: 55,
    };
  });
}

/** Which landmark (or the stable) the mover is standing beside, if any. */
function nearestNode(world, from) {
  let best = null;
  let bestDistance = 220;
  for (const key of Object.keys(world.landmarks)) {
    const place = world.landmarks[key];
    const distance = Math.hypot(from.x - place.x, from.y - place.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = key;
    }
  }
  return best;
}

/** Press E once, on the next tick. */
function pressE(game, input) {
  runTicks(game, input, 1, () => input.tap('e'));
}

/** Start the game from its title screen. */
function beginPlay(game, input) {
  runTicks(game, input, 1, () => input.tap('Enter'));
}

/**
 * Set the game to the named scene and return the screen to draw over it.
 * Every scene starts from a fresh world and plays by the real rules.
 */
export function stageShot(name, game) {
  const scripted = new ScriptedInput();
  const pilot = new Pilot(game, scripted);
  game.input = scripted;
  const world = game.world;
  const lighthouse = world.landmarks.lighthouse;
  const windmill = world.landmarks.windmill;
  const ruins = world.landmarks.ruins;

  if (name === 'ride') {
    beginPlay(game, scripted);
    pressE(game, scripted); // Pick up the first letter at the post board.
    mountAndRideOut(game, scripted, pilot);
    // East along the road, past the pines, toward the ruins.
    rideTo(game, scripted, pilot, ruins.x, ruins.y, 8, 300);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'deliver') {
    beginPlay(game, scripted);
    pressE(game, scripted); // Pick up the first letter at the post board.
    mountAndRideOut(game, scripted, pilot);
    rideTo(game, scripted, pilot, lighthouse.x, lighthouse.y, 12, 130);
    pressE(game, scripted); // Dismount beside the lighthouse.
    runTicks(game, scripted, 60 * 3, () => {
      pilot.seek(lighthouse.x, lighthouse.y, 62);
    });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'done') {
    beginPlay(game, scripted);
    // Play the whole chain: pick up, ride, deliver, three times over. The
    // route goes by the roads, through the village, so the rider never has
    // to force a way through the pine forest.
    let route = null;
    let yardExited = false;
    const planRoute = (objective) => {
      const key = `${objective.label}:${game.quests.hasLetter ? 'deliver' : 'pickup'}`;
      if (route && route.key === key) return route;
      const village = world.landmarks.village;
      const from = game.mounted ? game.horse : game.player;
      const node = nearestNode(world, from);
      const stops = [];
      const targetKey = objective.label;
      if (targetKey === 'village') {
        if (node && node !== 'village' && node !== 'stable') {
          stops.push(...sampleCurve(world, 'village', node, [0.7, 0.45, 0.2, 0]));
        }
        stops.push({ x: village.x, y: village.y, arrive: 60 });
      } else {
        if (node === 'stable') {
          // Join the harbour road south of the village, ride it back in.
          const mid = world.roadPoints('village', 'harbor')[1];
          stops.push({ x: mid.x, y: mid.y, arrive: 55 });
          stops.push(...sampleCurve(world, 'village', 'harbor', [0.45, 0.2, 0]));
        } else if (node && node !== 'village') {
          stops.push(...sampleCurve(world, 'village', node, [0.7, 0.45, 0.2, 0]));
        }
        stops.push(...sampleCurve(world, 'village', targetKey, [0.3, 0.55, 0.8, 1.0]));
      }
      route = { key, stops, index: 0 };
      return route;
    };
    runTicks(game, scripted, 60 * 120, () => {
      const objective = game.objective();
      if (!objective || game.screen === SCREEN_DONE) {
        scripted.stop();
        return;
      }
      const from = game.mounted ? game.horse : game.player;
      const distance = Math.hypot(from.x - objective.place.x, from.y - objective.place.y);
      if (distance <= 70) {
        scripted.stop();
        scripted.tap('e');
        return;
      }
      // A far errand is a riding errand: fetch the horse first.
      if (!game.mounted && distance > 420) {
        if (game.nearHorse()) {
          scripted.stop();
          scripted.tap('e');
        } else {
          pilot.seek(game.horse.x, game.horse.y, 40);
        }
        return;
      }
      if (game.mounted && !yardExited) {
        const stable = world.landmarks.stable;
        const inYard =
          Math.abs(game.horse.x - stable.x) < 130 && Math.abs(game.horse.y - stable.y) < 130;
        if (inYard) {
          // Ride well clear of the yard: the stop must land outside the
          // yard's box, or the horse waits at its edge forever.
          pilot.seek(stable.x + 10, stable.y + 170, 24);
          return;
        }
        // Once out, never turn back for the yard: the road home runs
        // south first, and the yard's edge would pull the horse back.
        yardExited = true;
        route = null;
      }
      const planned = planRoute(objective);
      const stop = planned.stops[planned.index];
      if (pilot.seek(stop.x, stop.y, stop.arrive) && planned.index < planned.stops.length - 1) {
        planned.index += 1;
      }
    });
    // Let the completion screen settle.
    runTicks(game, scripted, 30, () => scripted.stop());
    return { screen: SCREEN_DONE };
  }

  // The cover: letter in hand, mounted on the north road, the lighthouse
  // ahead with its beacon lit.
  beginPlay(game, scripted);
  pressE(game, scripted); // Pick up the first letter at the post board.
  mountAndRideOut(game, scripted, pilot);
  rideTo(game, scripted, pilot, lighthouse.x, lighthouse.y, 8, 260);
  return { screen: SCREEN_PLAY };
}
