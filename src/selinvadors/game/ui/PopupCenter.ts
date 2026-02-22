import Phaser from "phaser";
import { BRAND } from "../../shared/brand";

export class PopupCenter extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private text: Phaser.GameObjects.Text;
  private badge: Phaser.GameObjects.Text;
  private hideTween: Phaser.Tweens.Tween | null = null;
  private pulseTween: Phaser.Tweens.Tween | null = null;
  private badgeTween: Phaser.Tweens.Tween | null = null;
  private widthPx: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    opts?: { width?: number; height?: number; fontSize?: number },
  ) {
    super(scene, x, y);
    this.name = "popupCenter";
    scene.add.existing(this);
    this.setDepth(22);

    this.widthPx = opts?.width ?? 360;
    const h = opts?.height ?? 30;
    const fontSize = opts?.fontSize ?? 14;

    this.bg = scene.add
      .rectangle(0, 0, this.widthPx, h, 0x071425, 0.3);
    this.text = scene.add.text(0, 0, "", {
      fontSize: `${fontSize}px`,
      color: "rgba(231,246,251,0.95)",
      align: "center",
      wordWrap: { width: this.widthPx - 24, useAdvancedWrap: false },
    });
    this.badge = scene.add.text(-this.widthPx / 2 + 10, -h / 2 + 3, "", {
      fontSize: "10px",
      color: "rgba(241,94,11,0.92)",
    });

    this.bg.setOrigin(0.5);
    this.text.setOrigin(0.5);
    this.badge.setOrigin(0, 0);
    this.badge.setVisible(false);
    this.add([this.bg, this.text, this.badge]);
    this.setAlpha(0);
  }

  show(
    msg: string,
    level: "info" | "warn" | "danger" | "ok" = "info",
    opts?: { holdMs?: number; fadeMs?: number; pulse?: boolean; badge?: string; blinkBadge?: boolean },
  ) {
    const tint =
      level === "danger"
        ? 0x3b0a11
        : level === "warn"
          ? 0x2b1807
          : level === "ok"
            ? 0x0a2b1c
            : 0x071425;
    this.bg.setFillStyle(tint, level === "danger" ? 0.42 : 0.32);

    // Keep popups compact so they don't overlap HUD or playfield.
    const maxChars = Math.max(18, Math.floor(this.widthPx / 10));
    const text = msg.length > maxChars ? msg.slice(0, Math.max(0, maxChars - 3)) + "..." : msg;
    this.text.setText(text);

    if (this.hideTween) this.hideTween.stop();
    if (this.pulseTween) this.pulseTween.stop();
    if (this.badgeTween) this.badgeTween.stop();
    this.setAlpha(1);
    this.setScale(1);

    if (opts?.badge) {
      this.badge.setText(opts.badge);
      this.badge.setVisible(true);
      this.badge.setAlpha(1);
      if (opts.blinkBadge) {
        this.badgeTween = this.scene.tweens.add({
          targets: this.badge,
          alpha: 0.25,
          duration: 120,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    } else {
      this.badge.setVisible(false);
    }

    if (opts?.pulse) {
      // Subtle highlight for "big" moments without blowing up layout.
      this.pulseTween = this.scene.tweens.add({
        targets: this,
        scaleX: 1.02,
        scaleY: 1.02,
        duration: 120,
        yoyo: true,
        repeat: 4,
        ease: "Sine.easeInOut",
      });
    }

    // Fade out.
    this.hideTween = this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: opts?.fadeMs ?? 320,
      delay: opts?.holdMs ?? 950,
      ease: "Sine.easeIn",
      onComplete: () => {
        if (this.badgeTween) {
          this.badgeTween.stop();
          this.badgeTween = null;
        }
      },
    });
  }
}
