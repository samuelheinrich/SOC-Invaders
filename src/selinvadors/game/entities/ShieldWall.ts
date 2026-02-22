import Phaser from "phaser";
import { GAME_W } from "../../shared/config";
import { TEX } from "../enemies/EnemyFactory";
import { BRAND } from "../../shared/brand";

export class ShieldWall extends Phaser.GameObjects.Image {
  private enabledUntil = -Infinity;
  private maxHits = 0;
  private hitsLeft = 0;
  private glowOuter: Phaser.GameObjects.Rectangle;
  private glowInner: Phaser.GameObjects.Rectangle;
  private scan: Phaser.GameObjects.Rectangle;
  private pulseTween: Phaser.Tweens.Tween | null = null;
  private scanTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene, GAME_W / 2, 410, TEX.shield);
    this.name = "shieldWall";
    this.setDepth(2);
    this.setAlpha(0);
    // Ensure it spans the play area (visual + collision).
    this.setDisplaySize(GAME_W - 24, 22);
    scene.add.existing(this);

    // Make it collide with enemy bullets using a static physics body.
    scene.physics.add.existing(this, true);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(this.displayWidth, this.displayHeight);
    body.updateFromGameObject();
    // Firewall should only "exist" physically while enabled.
    body.enable = false;

    // Neon glow layers (visual only).
    const w = this.displayWidth;
    const h = this.displayHeight;
    this.glowOuter = scene.add
      .rectangle(this.x, this.y, w + 34, h + 22, BRAND.cyan, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(this.depth - 0.1)
      .setVisible(false);
    this.glowInner = scene.add
      .rectangle(this.x, this.y, w + 10, h + 8, BRAND.ok, 0.07)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(this.depth - 0.05)
      .setVisible(false);
    this.scan = scene.add
      .rectangle(this.x - w / 2 - 90, this.y, 160, h - 4, BRAND.cyan, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(this.depth + 0.05)
      .setVisible(false);
  }

  enableFor(until: number, hitCapacity = 14) {
    this.enabledUntil = Math.max(this.enabledUntil, until);
    this.maxHits = Math.max(1, hitCapacity);
    this.hitsLeft = this.maxHits;
    this.setAlpha(1);
    const body = this.body as Phaser.Physics.Arcade.StaticBody | null;
    if (body) body.enable = true;

    this.glowOuter.setVisible(true);
    this.glowInner.setVisible(true);
    this.scan.setVisible(true);

    // Pulse glow (neon firewall feel).
    if (!this.pulseTween) {
      this.pulseTween = this.scene.tweens.add({
        targets: [this.glowOuter, this.glowInner],
        alpha: (t: any, _k: any, _v: any, _i: number) => (t === this.glowOuter ? 0.16 : 0.12),
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    // Scan highlight.
    if (!this.scanTween) {
      const w = this.displayWidth;
      this.scanTween = this.scene.tweens.add({
        targets: this.scan,
        x: this.x + w / 2 + 90,
        duration: 820,
        repeat: -1,
        ease: "Sine.easeInOut",
        onRepeat: () => {
          if (!this.active) return;
          this.scan.x = this.x - w / 2 - 90;
        },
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

  update(now: number) {
    if (!this.isEnabled(now)) {
      this.setAlpha(0);
      const body = this.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = false;
      this.glowOuter.setVisible(false);
      this.glowInner.setVisible(false);
      this.scan.setVisible(false);
      return;
    }
    const pct = this.maxHits > 0 ? this.hitsLeft / this.maxHits : 1;
    this.setAlpha(0.38 + pct * 0.62);
    this.glowOuter.setAlpha(0.06 + pct * 0.16);
    this.glowInner.setAlpha(0.05 + pct * 0.12);
    this.scan.setAlpha(0.03 + pct * 0.11);
    // Keep visuals aligned (in case of camera scaling / resize changes).
    this.glowOuter.setPosition(this.x, this.y);
    this.glowInner.setPosition(this.x, this.y);
    this.scan.setY(this.y);
  }

  override destroy(fromScene?: boolean): void {
    if (this.pulseTween) this.pulseTween.stop();
    if (this.scanTween) this.scanTween.stop();
    this.glowOuter.destroy();
    this.glowInner.destroy();
    this.scan.destroy();
    super.destroy(fromScene);
  }
}
