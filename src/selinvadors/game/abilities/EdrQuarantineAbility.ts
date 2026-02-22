import Phaser from "phaser";
import { Ability } from "./Ability";

export class EdrQuarantineAbility extends Ability {
  activate(scene: Phaser.Scene, nowMs: number) {
    // Quarantine volley: extracts enemies out of formation to a side quarantine zone.
    this.markActive(nowMs, 2600);
    (scene as any).startEdrQuarantine?.(nowMs);
  }
}
