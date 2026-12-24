// Lantern Isles: the game itself. It owns the state (title, play, done), the
// courier and her horse, the three-letter quest chain and the camera, and
// steps the world forward one fixed tick at a time, from real input or from
// a scripted one when a screenshot scene is staged.
import { WORLD, VIEW, PLAYER, HORSE, LANDMARKS } from './config.js';
import { IslandWorld } from './world.js';
import { Input } from './input.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_DONE } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const INTERACT_RANGE = 78;
const MOUNT_RANGE = 70;

export class Game {
  constructor(seed, input) {
    this.seed = seed;
    this.world = new IslandWorld(seed);
    this.renderer = new Renderer(this.world);
    this.input = input;
    this.reset();
  }

  reset() {
    const village = this.world.landmarks.village;
    this.screen = SCREEN_TITLE;
    this.time = 0;
    this.player = { x: village.x - 40, y: village.y + 60, facing: 1 };
    this.horse = { x: this.world.landmarks.stable.x + 10, y: this.world.landmarks.stable.y + 10, facing: -1 };
    this.mounted = false;
    this.stamina = PLAYER.staminaMax;
    this.walkPhase = 0;
    this.moving = false;
    this.waypoint = null;
    this.prompt = null;
    this.quests = { index: 0, hasLetter: false, delivered: 0 };
    this.camera = this.cameraFor(this.player.x, this.player.y);
  }

  cameraFor(x, y) {
    return {
      x: Math.max(0, Math.min(WORLD.width - VIEW.width, x - VIEW.width / 2)),
      y: Math.max(0, Math.min(WORLD.height - VIEW.height, y - VIEW.height / 2)),
    };
  }

  /** The place the courier must reach next, or null when the chain is done. */
  objective() {
    return this.world.currentObjective(this.quests);
  }

  /** What the E key does right now, if anything. */
  interactTarget() {
    const objective = this.objective();
    if (!objective) return null;
    const place = objective.place;
    const from = this.mounted ? this.horse : this.player;
    if (Math.hypot(from.x - place.x, from.y - place.y) > INTERACT_RANGE) return null;
    return objective;
  }

  nearHorse() {
    return (
      !this.mounted &&
      Math.hypot(this.player.x - this.horse.x, this.player.y - this.horse.y) < MOUNT_RANGE
    );
  }

  /** One fixed tick: input, movement, stamina, quests and the camera. */
  step(dt) {
    if (this.screen === SCREEN_TITLE) {
      this.time += dt;
      if (this.input.tapped('Enter') || this.input.tapped(' ')) {
        this.screen = SCREEN_PLAY;
      }
      return;
    }
    if (this.screen === SCREEN_DONE) {
      this.time += dt;
      if (this.input.tapped('r')) this.reset();
      return;
    }

    this.time += dt;
    const input = this.input;
    this.prompt = null;

    // Mounting and dismounting. A letter in reach comes first: when the
    // courier stands by a landmark with a letter to pick up or deliver,
    // E does that, and only mounts the horse when there is no errand here.
    if (input.tapped('e')) {
      if (this.mounted) {
        this.mounted = false;
        this.player.x = this.horse.x - 30;
        this.player.y = this.horse.y + 10;
        this.player.facing = this.horse.facing;
      } else if (this.interactTarget()) {
        this.interact(this.interactTarget());
      } else if (this.nearHorse()) {
        this.mounted = true;
        this.waypoint = null;
      }
    }

    // A mouse click drops a waypoint; any held key takes over from it.
    const keyDirection = input.moveDirection();
    if (keyDirection) this.waypoint = null;
    if (input.waypoint) {
      this.waypoint = {
        x: input.waypoint.x + this.camera.x,
        y: input.waypoint.y + this.camera.y,
      };
      input.clearWaypoint();
    }

    // Where the courier is heading this tick.
    let direction = keyDirection;
    if (!direction && this.waypoint) {
      const from = this.mounted ? this.horse : this.player;
      const dx = this.waypoint.x - from.x;
      const dy = this.waypoint.y - from.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 12) {
        this.waypoint = null;
      } else {
        direction = { x: dx / distance, y: dy / distance };
      }
    }

    // Walk, run or ride.
    const running = !this.mounted && (input.down('Shift') || input.down('shift'));
    const speed = this.mounted
      ? HORSE.speed
      : running && this.stamina > 0
        ? PLAYER.runSpeed
        : PLAYER.walkSpeed;
    this.moving = direction !== null;
    if (direction) {
      const radius = this.mounted ? HORSE.radius : PLAYER.radius;
      const from = this.mounted ? this.horse : this.player;
      const moved = this.world.moveCircle(
        from.x, from.y, direction.x * speed * dt, direction.y * speed * dt, radius,
      );
      from.x = moved.x;
      from.y = moved.y;
      from.facing = direction.x !== 0 ? Math.sign(direction.x) : from.facing;
      if (!this.mounted) {
        this.player.x = from.x;
        this.player.y = from.y;
      }
      this.walkPhase += dt * (this.mounted ? 11 : 9);
    }

    // Running drains stamina; walking and standing refill it.
    if (running && this.moving && !this.mounted) {
      this.stamina = Math.max(0, this.stamina - PLAYER.staminaDrain * dt);
    } else {
      this.stamina = Math.min(PLAYER.staminaMax, this.stamina + PLAYER.staminaRegen * dt);
    }

    // What the game wants the player to notice right now.
    const objective = this.objective();
    if (objective) {
      const from = this.mounted ? this.horse : this.player;
      const distance = Math.hypot(from.x - objective.place.x, from.y - objective.place.y);
      if (distance <= INTERACT_RANGE) {
        this.prompt = this.quests.hasLetter
          ? `Press E — deliver the letter to ${objective.quest.receiver}`
          : `Press E — pick up the letter from ${objective.quest.pickupLabel}`;
      } else if (this.nearHorse()) {
        this.prompt = 'Press E — ride the horse';
      }
    } else if (this.nearHorse()) {
      this.prompt = 'Press E — ride the horse';
    }

    // The camera follows whoever is moving.
    const focus = this.mounted ? this.horse : this.player;
    this.camera = this.cameraFor(focus.x, focus.y);
  }

  /** Pick a letter up or hand one over, then advance the chain. */
  interact(objective) {
    if (this.quests.hasLetter) {
      this.quests.delivered += 1;
      this.quests.index += 1;
      this.quests.hasLetter = false;
      if (this.quests.index >= this.world.quests.length) {
        this.screen = SCREEN_DONE;
      }
    } else {
      this.quests.hasLetter = true;
    }
  }

  draw(ctx) {
    const state = {
      screen: this.screen,
      time: this.time,
      player: this.player,
      horse: this.horse,
      mounted: this.mounted,
      stamina: this.stamina,
      walkPhase: this.walkPhase,
      moving: this.moving,
      waypoint: this.waypoint,
      prompt: this.prompt,
      quests: this.quests,
    };
    this.renderer.draw(ctx, state, this.camera);
  }
}

// ---------------------------------------------------------------- boot

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') ?? '1', 10);
  return { shot: params.get('shot'), seed: Number.isFinite(seed) ? seed : 1 };
}

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const { shot, seed } = readParams();
const game = new Game(seed, new Input(canvas));

if (shot) {
  // A staged scene: play the real rules forward, then hold one frame.
  stageShot(shot, game);
  game.draw(ctx);
} else {
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    // Fixed ticks keep the simulation identical at any frame rate.
    let accumulator = dt;
    while (accumulator >= STEP) {
      game.step(STEP);
      accumulator -= STEP;
    }
    game.draw(ctx);
    game.input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
