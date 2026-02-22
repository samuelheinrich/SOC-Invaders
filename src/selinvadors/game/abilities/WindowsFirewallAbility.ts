import Phaser from "phaser";
import { Ability } from "./Ability";
import type { EventFeed } from "../ui/EventFeed";

export class WindowsFirewallAbility extends Ability {
  private durationMs = 5600;
  private hitCapacity = 7;

  activate(scene: Phaser.Scene, nowMs: number) {
    const feed = scene.children.getByName("eventFeed") as EventFeed | null;
    feed?.push("WINDOWS FIREWALL ACTIVE: local policy enforced", "ok");
    scene.events.emit("sfx", "powerShield");
    this.markActive(nowMs, this.durationMs);

    (scene as any).enablePlayerFirewall?.(nowMs + this.durationMs, this.hitCapacity);
    scene.cameras.main.flash(110, 53, 208, 127);
  }
}
