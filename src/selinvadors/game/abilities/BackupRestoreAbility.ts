import Phaser from "phaser";
import { Ability } from "./Ability";
import type { EventFeed } from "../ui/EventFeed";
import type { Player } from "../entities/Player";

export class BackupRestoreAbility extends Ability {
  activate(scene: Phaser.Scene, nowMs: number) {
    const feed = scene.children.getByName("eventFeed") as EventFeed | null;
    const player = scene.children.getByName("player") as Player | null;
    feed?.push("BACKUP RESTORE: restore point applied (traffic cleared + hotfix rapid-fire)", "ok");
    scene.events.emit("sfx", "powerHeal");

    (scene as any).clearEnemyBullets?.();
    // No life gain during play (balance). Give a short safety window instead.
    player?.grantInvulnerable(nowMs + 1200);

    // Hotfix mode: IT rolls out a temporary performance boost.
    this.markActive(nowMs, 5200);
    player?.setTempMode({
      shotMode: "dual",
      fireRateMult: 0.7,
      bulletSpeedMult: 1.08,
      until: nowMs + 5200,
    });

    scene.cameras.main.flash(120, 53, 208, 127);
  }
}
