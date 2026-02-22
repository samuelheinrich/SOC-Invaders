import Phaser from "phaser";

export type PowerUpType =
  | "shield"
  | "speed"
  | "multishot"
  | "explosion"
  | "rapidfire"
  | "cooldown"
  | "ddos"
  | "phishing"
  | "trojan"
  | "mitm"
  | "ultimate";

export class PowerUp extends Phaser.Physics.Arcade.Sprite {
  type: PowerUpType;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, type: PowerUpType) {
    super(scene, x, y, texture);
    this.type = type;
    this.name = "powerUp";
  }
}
