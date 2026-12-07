// Harbor Lights Soccer — keyboard and mouse.
// WASD / arrows move, Space shoots (hold to charge), X or a click passes,
// Shift sprints, Tab or Q switches player, Enter starts, R restarts.

export class Input {
  constructor(canvas) {
    this.keys = new Set(); // keys held down right now (movement, sprint, charging)
    this.pressed = new Set(); // keys tapped since the last frame (one-shot actions)
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = null; // { x, y } consumed once by the game loop
    this.spaceHeld = 0; // seconds Space has been held, for the shot charge
    this.spaceReleased = false; // a charged shot waiting to be taken
    this.spaceCharge = 0;
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(event.key.toLowerCase());
      this.pressed.add(event.key.toLowerCase());
      if (event.key === ' ') this.spaceReleased = false;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
      if (event.key === ' ') {
        this.spaceReleased = true;
        this.spaceCharge = this.spaceHeld;
        this.spaceHeld = 0;
      }
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clicked = {
        x: ((event.clientX - rect.left) / rect.width) * canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * canvas.height,
        button: event.button,
      };
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.spaceHeld = 0;
    });
  }

  isDown(...names) {
    return names.some((name) => this.keys.has(name));
  }

  /** Movement direction from WASD or the arrow keys, normalised. */
  moveDirection() {
    let x = 0;
    let y = 0;
    if (this.isDown('a', 'arrowleft')) x -= 1;
    if (this.isDown('d', 'arrowright')) x += 1;
    if (this.isDown('w', 'arrowup')) y -= 1;
    if (this.isDown('s', 'arrowdown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  sprinting() {
    return this.isDown('shift');
  }

  /** True once when Space is released after being held; charge is 0..1. */
  takeShot() {
    if (!this.spaceReleased) return null;
    this.spaceReleased = false;
    return Math.min(1, 0.25 + this.spaceCharge * 1.4);
  }

  takeClick() {
    const click = this.clicked;
    this.clicked = null;
    return click;
  }

  takePassKey() {
    if (this.pressed.has('x')) {
      this.pressed.delete('x');
      return true;
    }
    return false;
  }

  takeSwitchKey() {
    if (this.pressed.has('tab') || this.pressed.has('q')) {
      this.pressed.delete('tab');
      this.pressed.delete('q');
      return true;
    }
    return false;
  }

  takeTackleKey() {
    if (this.pressed.has('z')) {
      this.pressed.delete('z');
      return true;
    }
    return false;
  }

  takeStartKey() {
    if (this.pressed.has('enter')) {
      this.pressed.delete('enter');
      return true;
    }
    return false;
  }

  takeRestartKey() {
    if (this.pressed.has('r')) {
      this.pressed.delete('r');
      return true;
    }
    return false;
  }

  /** Drop one-shot presses the frame did not use, so a tap during play cannot fire later. */
  clearPressed() {
    this.pressed.clear();
  }

  /** Called every frame so a held Space builds its charge. */
  update(dt) {
    if (this.keys.has(' ')) this.spaceHeld += dt;
  }
}
