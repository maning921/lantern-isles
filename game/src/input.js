// Keyboard and mouse input: WASD or arrows to walk, Shift to run, E to
// mount the horse or to pick up and deliver a letter, Enter to start,
// R to play again. A mouse click drops a waypoint the courier walks to.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.waypoint = null;
    this.canvas = canvas;
    this.onKeyDown = (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
    };
    this.onKeyUp = (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    };
    this.onClick = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.waypoint = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('click', this.onClick);
  }

  /** True while the key is held down. */
  down(key) {
    return this.keys.has(key);
  }

  /** True once, on the frame the key went down. */
  tapped(key) {
    return this.pressed.has(key);
  }

  /** The walk direction from the held keys, or null when none are held. */
  moveDirection() {
    let x = 0;
    let y = 0;
    if (this.down('a') || this.down('ArrowLeft')) x -= 1;
    if (this.down('d') || this.down('ArrowRight')) x += 1;
    if (this.down('w') || this.down('ArrowUp')) y -= 1;
    if (this.down('s') || this.down('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  clearWaypoint() {
    this.waypoint = null;
  }

  /** Call at the end of every frame, so taps fire exactly once. */
  endFrame() {
    this.pressed.clear();
  }
}
