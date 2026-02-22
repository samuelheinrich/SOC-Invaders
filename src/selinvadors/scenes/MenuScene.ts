import Phaser from "phaser";
import { ASSETS, GAME_H, GAME_W } from "../shared/config";
import { BRAND } from "../shared/brand";
import { DEPARTMENTS, type DepartmentId } from "../shared/departments";
import { DEPARTMENT_CORE_STATS } from "../shared/departmentStats";
import { registryKeys } from "../shared/state";
import { DEFAULT_GAME_MODE, GAME_MODES, GAME_MODE_ORDER, parseGameMode, type GameModeId } from "../shared/gameModes";
import type { AudioManager } from "../audio/AudioManager";

export class MenuScene extends Phaser.Scene {
  private audio!: AudioManager;
  private selectedMode: GameModeId = DEFAULT_GAME_MODE;

  constructor() {
    super("menu");
  }

  create() {
    this.audio = this.registry.get(registryKeys.audio) as AudioManager;
    this.selectedMode = parseGameMode(localStorage.getItem("socinvadors.mode"));
    const g = this.add.graphics();
    this.drawBackground(g);

    // Fullscreen intro artwork (buttons are part of the image).
    const intro = this.add.image(GAME_W / 2, GAME_H / 2, ASSETS.INTRO_LOGO_V2).setDepth(1);
    const coverScale = Math.max(GAME_W / intro.width, GAME_H / intro.height);
    intro.setScale(coverScale);
    intro.setAlpha(0.985);

    const imgLeft = intro.x - (intro.width * coverScale) / 2;
    const imgTop = intro.y - (intro.height * coverScale) / 2;
    const mapRect = (sx: number, sy: number, sw: number, sh: number) => {
      const w = sw * coverScale;
      const h = sh * coverScale;
      const rawX = imgLeft + (sx + sw / 2) * coverScale;
      const rawY = imgTop + (sy + sh / 2) * coverScale;
      // Keep hotspots fully within the viewport even if artwork is cropped by "cover".
      const x = Phaser.Math.Clamp(rawX, w / 2 + 2, GAME_W - w / 2 - 2);
      const y = Phaser.Math.Clamp(rawY, h / 2 + 2, GAME_H - h / 2 - 2);
      return { x, y, w, h };
    };
    const mapPoint = (sx: number, sy: number, margin = 10) => {
      const rawX = imgLeft + sx * coverScale;
      const rawY = imgTop + sy * coverScale;
      const x = Phaser.Math.Clamp(rawX, margin, GAME_W - margin);
      const y = Phaser.Math.Clamp(rawY, margin, GAME_H - margin);
      return { x, y };
    };

    // Click-zones aligned to the embedded image buttons (SOC / NETWORK / IT).
    const btnDefs: { id: DepartmentId; label: string; color: number; src: [number, number, number, number] }[] = [
      { id: "security", label: "SOC", color: 0xff5136, src: [355, 840, 250, 88] },
      { id: "network", label: "NETWORK", color: 0x5dbcda, src: [664, 840, 296, 88] },
      { id: "it", label: "IT", color: 0x35d07f, src: [980, 840, 294, 88] },
    ];

    const headingPos = mapPoint(770, 792, 20);
    this.add
      .text(headingPos.x, headingPos.y, "CHOOSE YOUR DEFENCE DEPARTMENT", {
        fontSize: "36px",
        color: "#f8df98",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(10);

    const modeLabelPos = { x: GAME_W / 2, y: 156 };
    this.add
      .text(modeLabelPos.x, modeLabelPos.y, "MODE", {
        fontSize: "16px",
        color: "#f8df98",
        stroke: "#000000",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(10);

    const modeBtns: {
      id: GameModeId;
      bg: Phaser.GameObjects.Rectangle;
      t: Phaser.GameObjects.Text;
      color: number;
    }[] = [];
    const modeW = 92;
    const modeH = 24;
    const modeGap = 10;
    const modeTotal = modeW * GAME_MODE_ORDER.length + modeGap * (GAME_MODE_ORDER.length - 1);
    const modeY = modeLabelPos.y + 22;
    let modeX = modeLabelPos.x - modeTotal / 2 + modeW / 2;

    const refreshModes = () => {
      for (const b of modeBtns) {
        const active = b.id === this.selectedMode;
        b.bg.setFillStyle(0x04111e, active ? 0.92 : 0.64);
        b.bg.setStrokeStyle(2, b.color, active ? 0.95 : 0.42);
        b.t.setColor(active ? "#f8df98" : "rgba(231,246,251,0.84)");
        b.t.setScale(active ? 1.03 : 1);
      }
    };

    for (const modeId of GAME_MODE_ORDER) {
      const spec = GAME_MODES[modeId];
      const bg = this.add
        .rectangle(modeX, modeY, modeW, modeH, 0x04111e, 0.64)
        .setStrokeStyle(2, spec.color, 0.42)
        .setDepth(9)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(modeX, modeY, spec.label.toUpperCase(), {
          fontSize: "11px",
          color: "rgba(231,246,251,0.84)",
          stroke: "#000000",
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(10);
      bg.on("pointerdown", () => {
        this.audio.unlock();
        this.audio.sfx("ui");
        this.selectedMode = modeId;
        localStorage.setItem("socinvadors.mode", modeId);
        refreshModes();
      });
      bg.on("pointerover", () => {
        if (this.selectedMode === modeId) return;
        bg.setFillStyle(0x04111e, 0.82);
      });
      bg.on("pointerout", () => {
        if (this.selectedMode === modeId) return;
        bg.setFillStyle(0x04111e, 0.64);
      });
      modeBtns.push({ id: modeId, bg, t, color: spec.color });
      modeX += modeW + modeGap;
    }
    refreshModes();

    for (const def of btnDefs) {
      const r = mapRect(...def.src);
      const stats = DEPARTMENT_CORE_STATS[def.id];
      const hit = this.add
        .rectangle(r.x, r.y, r.w, r.h, def.color, 0.02)
        .setStrokeStyle(2, def.color, 0.15)
        .setDepth(6)
        .setInteractive({ useHandCursor: true });

      const glow = this.add
        .rectangle(r.x, r.y, r.w + 8, r.h + 8, def.color, 0)
        .setDepth(5.8)
        .setBlendMode(Phaser.BlendModes.ADD);
      const label = this.add
        .text(r.x, r.y, def.label, {
          fontSize: def.label.length > 3 ? "30px" : "40px",
          color: "#f8df98",
          stroke: "#000000",
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setDepth(9);

      // Core role profile (title screen only, not HUD): ATTACK / DEFENSE / MOBILITY.
      const panelW = Math.min(r.w - 16, 234);
      const panelH = 44;
      const panelY = Phaser.Math.Clamp(r.y - r.h / 2 - 28, 94, GAME_H - 88);
      const panel = this.add
        .rectangle(r.x, panelY, panelW, panelH, 0x04111e, 0.66)
        .setStrokeStyle(1, def.color, 0.38)
        .setDepth(7.2);
      const rows: { k: "ATK" | "DEF" | "MOB"; v: number; c: number }[] = [
        { k: "ATK", v: stats.attack, c: 0xff8f66 },
        { k: "DEF", v: stats.defense, c: 0x5dbcda },
        { k: "MOB", v: stats.mobility, c: 0x35d07f },
      ];
      const barW = panelW - 70;
      const barH = 6;
      const startY = panelY - panelH / 2 + 7;
      rows.forEach((row, idx) => {
        const y = startY + idx * 12;
        this.add
          .text(r.x - panelW / 2 + 7, y - 1, row.k, {
            fontSize: "9px",
            color: "rgba(231,246,251,0.78)",
          })
          .setOrigin(0, 0)
          .setDepth(8);
        const bx = r.x - panelW / 2 + 34;
        this.add.rectangle(bx + barW / 2, y + barH / 2, barW, barH, 0x0b2035, 0.78).setOrigin(0.5).setDepth(7.4);
        const fillW = Math.max(1, Math.round((barW * row.v) / 10));
        this.add.rectangle(bx + fillW / 2, y + barH / 2, fillW, barH, row.c, 0.9).setOrigin(0.5).setDepth(7.6);
      });

      hit.on("pointerover", () => {
        hit.setFillStyle(def.color, 0.18);
        hit.setStrokeStyle(2, def.color, 0.9);
        glow.setFillStyle(def.color, 0.13);
        label.setScale(1.04);
        panel.setFillStyle(0x04111e, 0.82);
        panel.setStrokeStyle(1, def.color, 0.8);
      });
      hit.on("pointerout", () => {
        hit.setFillStyle(def.color, 0.02);
        hit.setStrokeStyle(2, def.color, 0.15);
        glow.setFillStyle(def.color, 0);
        label.setScale(1);
        panel.setFillStyle(0x04111e, 0.66);
        panel.setStrokeStyle(1, def.color, 0.38);
      });
      hit.on("pointerdown", () => {
        this.audio.unlock();
        this.audio.sfx("ui");
        hit.setFillStyle(def.color, 0.28);
        this.startRun(def.id, this.selectedMode);
      });
    }

    // Compact actions (kept small to avoid blocking artwork).
    const makeChip = (x: number, y: number, label: string, color: number, onClick: () => void) => {
      const bg = this.add
        .rectangle(x, y, 128, 24, 0x04111e, 0.62)
        .setStrokeStyle(2, color, 0.65)
        .setDepth(8)
        .setInteractive({ useHandCursor: true });
      const t = this.add
        .text(x, y, label, { fontSize: "12px", color: `#${color.toString(16).padStart(6, "0")}` })
        .setOrigin(0.5)
        .setDepth(9);
      bg.on("pointerover", () => bg.setFillStyle(0x04111e, 0.82));
      bg.on("pointerout", () => bg.setFillStyle(0x04111e, 0.62));
      bg.on("pointerdown", () => {
        this.audio.unlock();
        this.audio.sfx("ui");
        onClick();
      });
      return { bg, t };
    };

    makeChip(GAME_W - 86, 28, "HIGHSCORES", BRAND.orange, () => this.scene.start("leaderboard"));
    makeChip(GAME_W - 86, 58, "HELP", BRAND.ok, () => this.scene.start("help", { returnTo: "menu" }));

    this.input.keyboard?.on("keydown", (ev: KeyboardEvent) => {
      const key = ev.key.toLowerCase();
      if (key === "h") {
        this.audio.unlock();
        this.audio.sfx("ui");
        this.scene.start("help", { returnTo: "menu" });
      }
    });
  }

  private drawBackground(g: Phaser.GameObjects.Graphics) {
    g.clear();
    g.fillStyle(BRAND.bg0, 1);
    g.fillRect(0, 0, GAME_W, GAME_H);

    // Subtle grid.
    g.lineStyle(1, BRAND.cyan, 0.075);
    for (let x = 0; x <= GAME_W; x += 24) {
      g.lineBetween(x, 0, x, GAME_H);
    }
    for (let y = 0; y <= GAME_H; y += 24) {
      g.lineBetween(0, y, GAME_W, y);
    }

    // Header glow.
    g.fillStyle(BRAND.blue, 0.12);
    g.fillRect(0, 0, GAME_W, 300);

    g.fillStyle(BRAND.orange, 0.10);
    g.fillCircle(150, 160, 140);
  }

  private startRun(dept: DepartmentId, mode: GameModeId) {
    const spec = DEPARTMENTS[dept];
    const lives = spec.passive.maxLives;

    this.registry.set(registryKeys.run, {
      department: dept,
      gameMode: mode,
      score: 0,
      wave: 1,
      lives,
      paused: false,
      cheatsUsed: false,
      scoreSubmitted: false,
    });

    this.scene.start("play");
  }
}
