(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  class InputController {
    constructor() {
      this.down = new Set();
      this.justPressed = new Set();
      this.justReleased = new Set();
      this.prevPad = {};
      this.attackHoldTime = 0;
      this.attackReleasedCharge = false;
      this._bound = false;
    }

    bind() {
      if (this._bound) return;
      this._bound = true;

      window.addEventListener("keydown", (e) => {
        if (G.audio) G.audio.unlock();
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.down.has(e.code)) this.justPressed.add(e.code);
        this.down.add(e.code);
        if (e.code === "Escape") G.events.emit("toggle_pause");
        if (e.code === "KeyR") G.events.emit("reset_game");
      });

      window.addEventListener("keyup", (e) => {
        this.down.delete(e.code);
        this.justReleased.add(e.code);
      });

      window.addEventListener("pointerdown", () => {
        if (G.audio) G.audio.unlock();
      });
    }

    poll(dt) {
      const pad = navigator.getGamepads ? navigator.getGamepads()[0] : null;
      const padBtn = (i) => !!(pad && pad.buttons[i] && pad.buttons[i].pressed);
      const padJust = (i) => padBtn(i) && !this.prevPad[i];
      const axisX = pad && Math.abs(pad.axes[0] || 0) > 0.25 ? pad.axes[0] : 0;

      const left = this.down.has("ArrowLeft") || this.down.has("KeyA") || padBtn(14) || axisX < -0.25;
      const right = this.down.has("ArrowRight") || this.down.has("KeyD") || padBtn(15) || axisX > 0.25;
      const moveX = (right ? 1 : 0) - (left ? 1 : 0);

      const jumpHeld = this.down.has("Space") || this.down.has("ArrowUp") || this.down.has("KeyW") || padBtn(0);
      const jumpJust = this.justPressed.has("Space") || this.justPressed.has("ArrowUp") || this.justPressed.has("KeyW") || padJust(0);
      const jumpReleased = this.justReleased.has("Space") || this.justReleased.has("ArrowUp") || this.justReleased.has("KeyW");

      const dodgeJust = this.justPressed.has("ShiftLeft") || this.justPressed.has("ShiftRight") || this.justPressed.has("KeyC") || padJust(1);
      const attackHeld = this.down.has("KeyJ") || this.down.has("KeyX") || padBtn(2);
      const attackJust = this.justPressed.has("KeyJ") || this.justPressed.has("KeyX") || padJust(2);
      const chargeJust = this.justPressed.has("KeyL") || this.justPressed.has("KeyV");
      const powerCastJust = this.justPressed.has("KeyK") || this.justPressed.has("KeyF") || padJust(3);
      const powerPrev = this.justPressed.has("KeyQ") || padJust(4);
      const powerNext = this.justPressed.has("KeyE") || this.justPressed.has("Tab") || padJust(5);
      const potionJust = this.justPressed.has("KeyH") || this.justPressed.has("Digit1");

      let chargedRelease = false;
      if (attackHeld) {
        this.attackHoldTime += dt;
      } else {
        if (this.attackHoldTime >= 0.42) chargedRelease = true;
        this.attackHoldTime = 0;
      }

      if (pad) {
        [0, 1, 2, 3, 4, 5, 14, 15].forEach((i) => {
          this.prevPad[i] = padBtn(i);
        });
      }

      return {
        moveX,
        jumpHeld,
        jumpJust,
        jumpReleased,
        dodgeJust,
        attackJust,
        attackHoldRatio: Math.min(1, this.attackHoldTime / 0.42),
        chargeCastJust: chargeJust || chargedRelease,
        powerCastJust,
        powerPrev,
        powerNext,
        potionJust
      };
    }

    endFrame() {
      this.justPressed.clear();
      this.justReleased.clear();
    }
  }

  G.input = new InputController();
})();
