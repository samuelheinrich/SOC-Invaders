import Phaser from "phaser";
import { KEYS } from "../../shared/config";
import type { DepartmentSpec } from "../../shared/departments";
import { BRAND } from "../../shared/brand";
import { Bullet } from "./Bullet";
import { TEX } from "../enemies/EnemyFactory";

type TempMode = {
  shotMode: "single" | "dual" | "triple";
  piercing: boolean;
  fireRateMult: number;
  bulletSpeedMult: number;
  until: number;
};

export class Player extends Phaser.Physics.Arcade.Sprite {
  private spec: DepartmentSpec;
  private bullets: Phaser.Physics.Arcade.Group;
  private lastShotAt = -Infinity;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA: Phaser.Input.Keyboard.Key;
  private keyD: Phaser.Input.Keyboard.Key;
  private keyShoot: Phaser.Input.Keyboard.Key;
  private keyAltLeft: Phaser.Input.Keyboard.Key;
  private keyAltRight: Phaser.Input.Keyboard.Key;
  private keyAltShoot: Phaser.Input.Keyboard.Key;
  private virtualAxis = 0;
  private virtualShootHeld = false;
  private tempMode: TempMode | null = null;
  private invulnerableUntil = -Infinity;
  private speedUntil = -Infinity;
  private speedFactor = 1;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: DepartmentSpec) {
    super(scene, x, y, TEX.player);
    this.name = "player";
    this.spec = spec;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.setTint(spec.color);

    this.bullets = scene.physics.add.group({
      classType: Bullet,
      runChildUpdate: false,
      maxSize: 120,
    });

    this.cursors = scene.input.keyboard!.createCursorKeys();
    this.keyA = scene.input.keyboard!.addKey(KEYS.A);
    this.keyD = scene.input.keyboard!.addKey(KEYS.D);
    this.keyShoot = scene.input.keyboard!.addKey(KEYS.SHOOT);
    this.keyAltLeft = scene.input.keyboard!.addKey(KEYS.I);
    this.keyAltRight = scene.input.keyboard!.addKey(KEYS.P);
    this.keyAltShoot = scene.input.keyboard!.addKey(KEYS.O);
  }

  getBulletGroup() {
    return this.bullets;
  }

  isInvulnerable(now: number) {
    return now < this.invulnerableUntil;
  }

  grantInvulnerable(until: number) {
    this.invulnerableUntil = Math.max(this.invulnerableUntil, until);
    this.setAlpha(0.7);
    this.scene.time.delayedCall(Math.max(10, until - this.scene.time.now), () => {
      if (!this.active) return;
      if (!this.isInvulnerable(this.scene.time.now)) this.setAlpha(1);
    });
  }

  grantSpeedBoost(factor: number, until: number) {
    this.speedFactor = Math.max(this.speedFactor, factor);
    this.speedUntil = Math.max(this.speedUntil, until);
    this.scene.time.delayedCall(Math.max(10, until - this.scene.time.now), () => {
      if (!this.active) return;
      if (this.scene.time.now >= this.speedUntil) {
        this.speedFactor = 1;
      }
    });
  }

  setTempMode(mode: Partial<TempMode> & { until: number }) {
    const prev = this.tempMode;
    this.tempMode = {
      shotMode: mode.shotMode ?? prev?.shotMode ?? "single",
      piercing: mode.piercing ?? prev?.piercing ?? false,
      fireRateMult: mode.fireRateMult ?? prev?.fireRateMult ?? 1,
      bulletSpeedMult: mode.bulletSpeedMult ?? prev?.bulletSpeedMult ?? 1,
      until: Math.max(mode.until, prev?.until ?? -Infinity),
    };
    this.setTintFill(BRAND.text);
    this.scene.time.delayedCall(80, () => this.active && this.setTint(this.spec.color));
  }

  // Used by mobile (touch) controls. Axis is -1..1.
  setVirtualControls(axis: number, shootHeld: boolean) {
    this.virtualAxis = Math.max(-1, Math.min(1, axis));
    this.virtualShootHeld = shootHeld;
  }

  update(now: number) {
    if (!this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body | undefined;
    if (!body) {
      // Defensive: during scene transitions/shutdown Phaser can drop physics bodies
      // while references still exist for a frame. Never hard-crash the game loop.
      return;
    }

    const left = this.cursors.left?.isDown || this.keyA.isDown;
    const right = this.cursors.right?.isDown || this.keyD.isDown;
    const altLeft = this.keyAltLeft.isDown;
    const altRight = this.keyAltRight.isDown;

    let axis = 0;
    const speedFactor = now < this.speedUntil ? this.speedFactor : 1;
    if (left) axis -= 1;
    if (right) axis += 1;
    if (altLeft) axis -= 1;
    if (altRight) axis += 1;
    if (!left && !right && !altLeft && !altRight && axis === 0) axis = this.virtualAxis;

    const vx = axis * this.spec.passive.moveSpeed * speedFactor;

    body.setVelocityX(vx);

    // shooting
    const mode = this.tempMode;
    const fireRate = this.spec.passive.fireRateMs * (mode?.fireRateMult ?? 1);
    const canShoot = now - this.lastShotAt >= fireRate;
    if ((this.keyShoot.isDown || this.keyAltShoot.isDown || this.virtualShootHeld) && canShoot) {
      this.lastShotAt = now;
      this.shoot(now);
    }

    // cleanup bullets
    for (const child of this.bullets.getChildren() as Bullet[]) {
      if (!child.active) continue;
      if (child.y < -20 || child.y > 600) child.destroy();
    }

    if (this.tempMode && now > this.tempMode.until) this.tempMode = null;
  }

  private shoot(now: number) {
    const mode = this.tempMode;
    const shotMode = mode?.shotMode ?? "single";
    const angles =
      shotMode === "triple" ? [-12, 0, 12] : shotMode === "dual" ? [-7, 7] : [0];
    this.scene.events.emit("sfx", "shoot");

    for (const deg of angles) {
      const b = this.bullets.get(this.x, this.y - 16, TEX.bullet) as Bullet | null;
      if (!b) continue;
      b.setActive(true);
      b.setVisible(true);
      b.piercing = !!mode?.piercing;
      b.setDepth(4);
      b.setTexture(TEX.bullet);
      const body = b.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      const rad = Phaser.Math.DegToRad(deg);
      const vx = Math.sin(rad) * 220;
      const vy = -this.spec.passive.bulletSpeed * (mode?.bulletSpeedMult ?? 1);
      body.setVelocity(vx, vy);
    }
  }
}
