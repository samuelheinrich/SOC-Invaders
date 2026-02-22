import Phaser from "phaser";

export abstract class Ability {
  readonly name: string;
  readonly cooldownMs: number;
  protected lastUseAt = -Infinity;
  protected activeUntil = -Infinity;

  constructor(opts: { name: string; cooldownMs: number }) {
    this.name = opts.name;
    this.cooldownMs = opts.cooldownMs;
  }

  canActivate(nowMs: number) {
    return nowMs - this.lastUseAt >= this.cooldownMs;
  }

  cooldownRemainingMs(nowMs: number) {
    if (this.canActivate(nowMs)) return 0;
    return Math.max(0, this.cooldownMs - (nowMs - this.lastUseAt));
  }

  isActive(nowMs: number) {
    return nowMs < this.activeUntil;
  }

  protected markActive(nowMs: number, durationMs: number) {
    if (durationMs <= 0) return;
    this.activeUntil = Math.max(this.activeUntil, nowMs + durationMs);
  }

  tryActivate(scene: Phaser.Scene, nowMs: number): boolean {
    if (!this.canActivate(nowMs)) return false;
    this.lastUseAt = nowMs;
    this.activate(scene, nowMs);
    return true;
  }

  abstract activate(scene: Phaser.Scene, nowMs: number): void;
}
