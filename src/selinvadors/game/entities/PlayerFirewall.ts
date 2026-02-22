import Phaser from "phaser";
import { TEX } from "../enemies/EnemyFactory";
import { BRAND } from "../../shared/brand";

export class PlayerFirewall extends Phaser.GameObjects.Image {
  private enabledUntil = -Infinity;
  private maxHits = 0;
  private hitsLeft = 0;
  private glowOuter: Phaser.GameObjects.Rectangle;
  private glowInner: Phaser.GameObjects.Rectangle;
  private pulseTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TEX.shield);
    this.name = "playerFirewall";
    this.setDepth(3);
    this.setAlpha(0);
    this.setDisplaySize(150, 18);
    scene.add.existing(this);

    // Use a static body: we move it by updating from the game object (no reset jitter / offsets).
    scene.physics.add.existing(this, true);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(this.displayWidth, this.displayHeight);
    body.updateFromGameObject();
    body.enable = false;

    const w = this.displayWidth;
    const h = this.displayHeight;
    this.glowOuter = scene.add
      .rectangle(this.x, this.y, w + 26, h + 16, BRAND.cyan, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(this.depth - 0.1)
      .setVisible(false);
    this.glowInner = scene.add
      .rectangle(this.x, this.y, w + 8, h + 6, BRAND.ok, 0.07)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(this.depth - 0.05)
      .setVisible(false);
  }

  enableFor(until: number, hitCapacity = 9) {
    this.enabledUntil = Math.max(this.enabledUntil, until);
    this.maxHits = Math.max(1, hitCapacity);
    this.hitsLeft = this.maxHits;
    this.setAlpha(1);
    const body = this.body as Phaser.Physics.Arcade.StaticBody | null;
    if (body) body.enable = true;

    this.glowOuter.setVisible(true);
    this.glowInner.setVisible(true);

    if (!this.pulseTween) {
      this.pulseTween = this.scene.tweens.add({
        targets: [this.glowOuter, this.glowInner],
        alpha: (t: any) => (t === this.glowOuter ? 0.16 : 0.12),
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  isEnabled(now: number) {
    return now < this.enabledUntil && this.hitsLeft > 0;
  }

  remainingHits() {
    return this.hitsLeft;
  }

  maxHitCapacity() {
    return this.maxHits;
  }

  absorbHit(now: number, dmg = 1): "stable" | "under" | "critical" | "breached" {
    if (!this.isEnabled(now)) return "breached";
    this.hitsLeft = Math.max(0, this.hitsLeft - Math.max(1, dmg));
    if (this.hitsLeft <= 0) {
      this.enabledUntil = now;
      const body = this.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = false;
      return "breached";
    }
    const pct = this.maxHits > 0 ? this.hitsLeft / this.maxHits : 1;
    if (pct <= 0.28) return "critical";
    if (pct <= 0.62) return "under";
    return "stable";
  }

  follow(now: number, x: number, y: number) {
    const active = this.isEnabled(now);
    if (!active) {
      this.setAlpha(0);
      const body = this.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = false;
      this.glowOuter.setVisible(false);
      this.glowInner.setVisible(false);
      return;
    }

    this.setPosition(x, y);
    const pct = this.maxHits > 0 ? this.hitsLeft / this.maxHits : 1;
    this.setAlpha(0.35 + pct * 0.65);
    this.glowOuter.setAlpha(0.05 + pct * 0.16);
    this.glowInner.setAlpha(0.04 + pct * 0.13);
    this.glowOuter.setPosition(x, y);
    this.glowInner.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.StaticBody | null;
    if (body) body.updateFromGameObject();
  }

  override destroy(fromScene?: boolean): void {
    if (this.pulseTween) this.pulseTween.stop();
    this.glowOuter.destroy();
    this.glowInner.destroy();
    super.destroy(fromScene);
  }
}
