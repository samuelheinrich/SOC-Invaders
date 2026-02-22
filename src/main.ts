import "./style.css";
import Phaser from "phaser";
import { BootScene } from "./selinvadors/scenes/BootScene";
import { MenuScene } from "./selinvadors/scenes/MenuScene";
import { PlayScene } from "./selinvadors/scenes/PlayScene";
import { GameOverScene } from "./selinvadors/scenes/GameOverScene";
import { LeaderboardScene } from "./selinvadors/scenes/LeaderboardScene";
import { HelpScene } from "./selinvadors/scenes/HelpScene";
import { GAME_H, GAME_W } from "./selinvadors/shared/config";

// Phaser mounts a canvas into the DOM. Keep the surface "game-like" and easy to port as a website.
new Phaser.Game({
  type: Phaser.AUTO,
  parent: "app",
  width: GAME_W,
  height: GAME_H,
  backgroundColor: "#05070c",
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, LeaderboardScene, HelpScene, PlayScene, GameOverScene],
});
