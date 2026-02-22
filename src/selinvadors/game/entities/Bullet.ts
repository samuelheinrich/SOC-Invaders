import Phaser from "phaser";

export class Bullet extends Phaser.Physics.Arcade.Sprite {
  piercing = false;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
    this.name = "bullet";
  }
}

