import Phaser from "phaser";
import { Ability } from "./Ability";
import type { EventFeed } from "../ui/EventFeed";
import type { Player } from "../entities/Player";

export class QosThrottleAbility extends Ability {
  private durationMs = 7000;

  activate(scene: Phaser.Scene, nowMs: number) {
    const feed = scene.children.getByName("eventFeed") as EventFeed | null;
    const player = scene.children.getByName("player") as Player | null;
    feed?.push("LINK AGGREGATION: LACP bundling (dual-shot + throttle)", "info");
    scene.events.emit("sfx", "powerBuff");

    this.markActive(nowMs, this.durationMs);
    // Offense: dual-shot + faster fire for network engineers (port-channel overdrive).
    player?.setTempMode({
      shotMode: "dual",
      fireRateMult: 0.72,
      bulletSpeedMult: 1.05,
      until: nowMs + this.durationMs,
    });

    // Defense: shape hostile traffic.
    (scene as any).setEnemyBulletSpeedFactor?.(0.75, this.durationMs);
    (scene as any).jamEnemyFire?.(1800);

    scene.cameras.main.flash(110, 0, 140, 193);
  }
}
