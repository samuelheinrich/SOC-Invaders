import Phaser from "phaser";

export class Boss extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  hpMax: number;
  tier: number;
  scoreValue: number;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, hpMax: number, tier: number) {
    super(scene, x, y, texture);
    this.name = "boss";
    this.hpMax = hpMax;
    this.hp = hpMax;
    this.tier = tier;
    this.scoreValue = 250 + tier * 120;
  }

  pct() {
    if (this.hpMax <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((this.hp / this.hpMax) * 100)));
  }

  takeDamage(amount: number, reason: string) {
    this.hp -= amount;
    if (this.hp <= 0) {
      this.emit("down", this, reason);
      this.destroy();
      return;
    }
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => this.active && this.clearTint());
  }
}

