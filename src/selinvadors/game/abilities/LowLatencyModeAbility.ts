import Phaser from "phaser";
import { Ability } from "./Ability";
import type { Player } from "../entities/Player";
import type { EventFeed } from "../ui/EventFeed";

export class LowLatencyModeAbility extends Ability {
  private durationMs = 15000;

  activate(scene: Phaser.Scene, nowMs: number) {
    const player = scene.children.getByName("player") as Player | null;
    const feed = scene.children.getByName("eventFeed") as EventFeed | null;
    if (!player) return;

    feed?.push("LOW LATENCY MODE: tuning applied (speed + faster fire)", "ok");
    scene.events.emit("sfx", "powerBuff");

    const until = nowMs + this.durationMs;
    this.markActive(nowMs, this.durationMs);
    player.grantSpeedBoost(1.55, until);
    player.setTempMode({
      fireRateMult: 0.62,
      bulletSpeedMult: 1.08,
      until,
    });

    // Optional: micro-shield at the start to feel responsive.
    player.grantInvulnerable(nowMs + 900);

    scene.cameras.main.flash(120, 0, 140, 193);
  }
}
