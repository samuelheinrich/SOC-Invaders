import Phaser from "phaser";
import { Ability } from "./Ability";

export class PatchRolloutAbility extends Ability {
  activate(scene: Phaser.Scene, nowMs: number) {
    this.markActive(nowMs, 900);
    (scene as any).doPatchRollout?.(nowMs);
  }
}
