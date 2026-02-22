import Phaser from "phaser";
import { ASSETS } from "../shared/config";
import { registryKeys, DEFAULT_DEPARTMENT } from "../shared/state";
import { DEFAULT_GAME_MODE } from "../shared/gameModes";
import { AudioManager } from "../audio/AudioManager";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload() {
    this.load.image(ASSETS.INTRO_LOGO, "assets/intro-logo-soc.png");
    this.load.image(ASSETS.INTRO_LOGO_V2, "assets/intro-logo-soc-v2.png");
    // Prefer PNG for widest mobile compatibility (Safari/older devices).
    this.load.image(ASSETS.OUTRO_LOGO, "assets/outro-logo-soc.png");
    this.load.image(ASSETS.GAME_OVER, "assets/game-over.png");
  }

  create() {
    // Init registry defaults.
    if (!this.registry.has(registryKeys.best)) this.registry.set(registryKeys.best, 0);
    if (!this.registry.has(registryKeys.audio)) this.registry.set(registryKeys.audio, new AudioManager());
    this.registry.set(registryKeys.run, {
      department: DEFAULT_DEPARTMENT,
      gameMode: DEFAULT_GAME_MODE,
      score: 0,
      wave: 1,
      lives: 3,
      paused: false,
      cheatsUsed: false,
      scoreSubmitted: false,
    });

    this.scene.start("menu");
  }
}
