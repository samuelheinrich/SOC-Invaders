import Phaser from "phaser";
import { Ability } from "./Ability";
import type { EventFeed } from "../ui/EventFeed";

export class MaintenanceWindowAbility extends Ability {
  private durationMs = 4200;

  activate(scene: Phaser.Scene, nowMs: number) {
    const feed = scene.children.getByName("eventFeed") as EventFeed | null;
    feed?.push("MAINTENANCE WINDOW: services paused, threat movement frozen", "warn");
    scene.events.emit("sfx", "powerFreeze");

    this.markActive(nowMs, this.durationMs);
    (scene as any).jamEnemyFire?.(this.durationMs);
    (scene as any).stunEnemies?.(this.durationMs);

    const veil = scene.add.rectangle(480, 270, 960, 540, 0x35d07f, 0.06).setDepth(19);
    scene.tweens.add({
      targets: veil,
      alpha: 0,
      duration: this.durationMs,
      onComplete: () => veil.destroy(),
    });
  }
}
