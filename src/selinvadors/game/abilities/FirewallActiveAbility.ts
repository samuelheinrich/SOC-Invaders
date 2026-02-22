import Phaser from "phaser";
import { Ability } from "./Ability";
import type { EventFeed } from "../ui/EventFeed";
import type { ShieldWall } from "../entities/ShieldWall";

export class FirewallActiveAbility extends Ability {
  private durationMs = 7200;
  private hitCapacity = 10;

  activate(scene: Phaser.Scene, nowMs: number) {
    const feed = scene.children.getByName("eventFeed") as EventFeed | null;
    feed?.push("FIREWALL ACTIVE: policy enforced, barrier online", "ok");
    scene.events.emit("sfx", "powerShield");

    this.markActive(nowMs, this.durationMs);
    const enableShieldWall = (scene as any).enableShieldWall as ((until: number, hitCapacity?: number) => void) | undefined;
    if (enableShieldWall) enableShieldWall.call(scene, nowMs + this.durationMs, this.hitCapacity);
    else {
      const wall = scene.children.getByName("shieldWall") as ShieldWall | null;
      wall?.enableFor(nowMs + this.durationMs, this.hitCapacity);
    }

    scene.cameras.main.flash(120, 0, 140, 193);
  }
}
