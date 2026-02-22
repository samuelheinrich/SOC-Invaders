import Phaser from "phaser";

export type EnemyKind =
  | "botnet"
  | "phisher"
  | "malware"
  | "xss"
  | "switch"
  | "router"
  | "server";

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  kind: EnemyKind;
  hp: number;
  scoreValue: number;
  inFormation = true;
  quarantined = false;
  private tagText: Phaser.GameObjects.Text | null = null;
  private stunnedUntil = -Infinity;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    kind: EnemyKind,
    hp: number,
    scoreValue: number,
  ) {
    super(scene, x, y, texture);
    this.kind = kind;
    this.hp = hp;
    this.scoreValue = scoreValue;
    this.name = "enemy";
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.tagText) {
      this.tagText.x = this.x;
      this.tagText.y = this.y - 16;
      this.tagText.setVisible(this.active);
    }
  }

  isStunned(nowMs: number) {
    return nowMs < this.stunnedUntil;
  }

  stunUntil(ts: number) {
    this.stunnedUntil = Math.max(this.stunnedUntil, ts);
    this.setTint(0x35d07f);
    this.scene.time.delayedCall(220, () => {
      if (!this.active) return;
      if (!this.isStunned(this.scene.time.now)) this.clearTint();
    });
  }

  setInFormation(v: boolean) {
    this.inFormation = v;
  }

  setTag(text: string, opts?: { color?: string; bg?: string }) {
    if (this.tagText) this.tagText.destroy();
    this.tagText = this.scene.add
      .text(this.x, this.y - 16, text, {
        fontSize: "10px",
        color: opts?.color ?? "rgba(231,246,251,0.92)",
        backgroundColor: opts?.bg ?? "rgba(7,20,37,0.55)",
        padding: { left: 6, right: 6, top: 3, bottom: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(8);
  }

  clearTag() {
    if (!this.tagText) return;
    this.tagText.destroy();
    this.tagText = null;
  }

  quarantine() {
    if (this.quarantined) return;
    this.quarantined = true;
    this.inFormation = false;
    // Make it easy to finish off.
    this.hp = 1;
    this.stunUntil(Infinity);
    this.setTint(0x35d07f);
    this.setTag("QUARANTINED", { color: "rgba(53,208,127,0.95)", bg: "rgba(7,20,37,0.62)" });
  }

  takeDamage(amount: number, reason: string) {
    this.hp -= amount;
    if (this.hp <= 0) {
      this.emit("down", this, reason);
      this.clearTag();
      this.destroy();
      return;
    }
    // Hit feedback
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => {
      if (this.active) this.clearTint();
    });
  }

  override destroy(fromScene?: boolean): void {
    this.clearTag();
    super.destroy(fromScene);
  }
}
