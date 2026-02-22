import Phaser from "phaser";
import { GAME_W, HUD_H } from "../../shared/config";

// Touch scheme:
// - Below HUD: left side = swipe to move (axis), right side = hold to fire.
export class MobileControls {
  axis = 0;
  shootHeld = false;

  private movePointerId: number | null = null;
  private shootPointerId: number | null = null;
  private startX = 0;
  private startAxis = 0;

  constructor(scene: Phaser.Scene) {
    const input = scene.input;

    input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => this.onDown(p));
    input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer) => this.onUp(p));
    input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, (p: Phaser.Input.Pointer) => this.onUp(p));
    input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => this.onMove(p));
  }

  private onDown(p: Phaser.Input.Pointer) {
    // Only act on the play area (avoid HUD buttons).
    if (p.y <= HUD_H) return;

    const splitX = GAME_W * 0.55;

    if (p.x < splitX) {
      if (this.movePointerId != null) return;
      this.movePointerId = p.id;
      this.startX = p.x;
      this.startAxis = this.axis;
      return;
    }

    if (this.shootPointerId != null) return;
    this.shootPointerId = p.id;
    this.shootHeld = true;
  }

  private onUp(p: Phaser.Input.Pointer) {
    if (this.movePointerId === p.id) {
      this.movePointerId = null;
      this.axis = 0;
    }
    if (this.shootPointerId === p.id) {
      this.shootPointerId = null;
      this.shootHeld = false;
    }
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (this.movePointerId !== p.id) return;
    const dx = p.x - this.startX;
    const scaled = dx / 70; // drag distance to full speed
    const dead = 0.12;
    const a = Phaser.Math.Clamp(this.startAxis + scaled, -1, 1);
    this.axis = Math.abs(a) < dead ? 0 : a;
  }
}

