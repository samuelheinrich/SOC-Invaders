import Phaser from "phaser";
import { GAME_H, GAME_W } from "../shared/config";
import { BRAND } from "../shared/brand";
import { fetchLeaderboard } from "../shared/highscore";
import { formatLeaderboardRows } from "../shared/leaderboardFormat";

type LeaderboardData = { fromGameOver?: boolean };
type LeaderboardFilter = "all" | "security" | "network" | "it";
type FilterBtn = {
  filter: LeaderboardFilter;
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
};

export class LeaderboardScene extends Phaser.Scene {
  private activeFilter: LeaderboardFilter = "all";
  private fromGameOver = false;
  private subtitleText!: Phaser.GameObjects.Text;
  private leftList!: Phaser.GameObjects.Text;
  private rightList!: Phaser.GameObjects.Text;
  private filterButtons: FilterBtn[] = [];

  constructor() {
    super("leaderboard");
  }

  create(data?: LeaderboardData) {
    this.filterButtons = [];
    this.fromGameOver = !!data?.fromGameOver;
    const panelX = 70;
    const panelY = 60;
    const panelW = GAME_W - 140;
    const panelH = GAME_H - 120;

    const g = this.add.graphics();
    g.fillStyle(BRAND.bg0, 1);
    g.fillRect(0, 0, GAME_W, GAME_H);

    g.fillStyle(BRAND.blue, 0.14);
    g.fillRoundedRect(panelX, panelY, panelW, panelH, 18);
    g.lineStyle(2, BRAND.cyan, 0.45);
    g.strokeRoundedRect(panelX, panelY, panelW, panelH, 18);
    g.fillStyle(BRAND.orange, 0.055);
    g.fillRoundedRect(panelX + 2, panelY + 2, panelW - 4, 82, 16);

    this.add
      .text(GAME_W / 2, 105, "HIGHSCORES", {
        fontSize: "34px",
        color: "rgba(241,94,11,0.92)",
      })
      .setOrigin(0.5)
      .setShadow(0, 2, "rgba(0,0,0,0.8)", 6, true, true);

    this.subtitleText = this.add
      .text(GAME_W / 2, 146, "", {
        fontSize: "12px",
        color: "rgba(162,229,238,0.75)",
      })
      .setOrigin(0.5);

    this.createFilterButtons(GAME_W / 2, 171);

    const listTop = 190;
    const listBottom = panelY + panelH - 24;
    const listH = Math.max(80, listBottom - listTop);
    const leftX = panelX + 34;
    const colGap = 30;
    const colW = Math.floor((panelW - 68 - colGap) / 2);
    const rightX = leftX + colW + colGap;

    this.leftList = this.add
      .text(leftX, listTop, "Loading...", {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "rgba(231,246,251,0.75)",
        align: "left",
        lineSpacing: 2,
      })
      .setOrigin(0, 0);
    this.rightList = this.add
      .text(rightX, listTop, "", {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "rgba(231,246,251,0.75)",
        align: "left",
        lineSpacing: 2,
      })
      .setOrigin(0, 0);

    // Hard clip for the score list area (prevents any overflow out of panel).
    const maskG = this.add.graphics();
    maskG.fillStyle(0xffffff, 1);
    maskG.fillRect(leftX - 4, listTop - 4, colW * 2 + colGap + 8, listH + 8);
    const mask = maskG.createGeometryMask();
    maskG.setVisible(false);
    this.leftList.setMask(mask);
    this.rightList.setMask(mask);

    this.updateFilterUi();
    void this.loadLeaderboard();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.filterButtons = [];
    });

    if (this.fromGameOver) this.input.keyboard?.once("keydown", () => this.scene.start("menu"));
    else this.input.keyboard?.once("keydown-ESC", () => this.scene.start("menu"));
  }

  private createFilterButtons(centerX: number, y: number) {
    const defs: { filter: LeaderboardFilter; label: string; color: number }[] = [
      { filter: "all", label: "GLOBAL", color: BRAND.orange },
      { filter: "security", label: "SOC", color: 0xff5136 },
      { filter: "network", label: "NETWORK", color: 0x5dbcda },
      { filter: "it", label: "IT", color: 0x35d07f },
    ];

    const w = 104;
    const h = 24;
    const gap = 10;
    const totalW = defs.length * w + (defs.length - 1) * gap;
    const startX = centerX - totalW / 2 + w / 2;

    for (let i = 0; i < defs.length; i++) {
      const d = defs[i];
      const x = startX + i * (w + gap);
      const bg = this.add
        .rectangle(x, y, w, h, 0x04111e, 0.65)
        .setDepth(5)
        .setStrokeStyle(2, d.color, 0.35)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x, y, d.label, {
          fontSize: "12px",
          color: "rgba(231,246,251,0.82)",
        })
        .setOrigin(0.5)
        .setDepth(6);

      bg.on("pointerover", () => {
        if (this.activeFilter === d.filter) return;
        bg.setFillStyle(0x04111e, 0.82);
      });
      bg.on("pointerout", () => {
        if (this.activeFilter === d.filter) return;
        bg.setFillStyle(0x04111e, 0.65);
      });
      bg.on("pointerdown", () => {
        if (this.activeFilter === d.filter) return;
        this.activeFilter = d.filter;
        this.updateFilterUi();
        void this.loadLeaderboard();
      });

      this.filterButtons.push({ filter: d.filter, bg, label });
    }
  }

  private updateFilterUi() {
    if (!this.subtitleText?.scene) return;
    const fLabel =
      this.activeFilter === "all"
        ? "global"
        : this.activeFilter === "security"
          ? "SOC"
          : this.activeFilter === "network"
            ? "Network"
            : "IT";

    this.subtitleText.setText(
      this.fromGameOver
        ? `Top 20 (${fLabel})  |  Press any key for Home`
        : `Top 20 (${fLabel})  |  ESC to go back`,
    );

    for (const b of this.filterButtons) {
      if (!b.bg.scene || !b.label.scene || !b.bg.active || !b.label.active) continue;
      const isActive = b.filter === this.activeFilter;
      const activeColor =
        b.filter === "all"
          ? BRAND.orange
          : b.filter === "security"
            ? 0xff5136
            : b.filter === "network"
              ? 0x5dbcda
              : 0x35d07f;
      b.bg.setFillStyle(0x04111e, isActive ? 0.92 : 0.65);
      b.bg.setStrokeStyle(2, activeColor, isActive ? 0.9 : 0.35);
      b.label.setColor(isActive ? `#${activeColor.toString(16).padStart(6, "0")}` : "rgba(231,246,251,0.82)");
    }
  }

  private async loadLeaderboard() {
    if (!this.leftList?.scene || !this.rightList?.scene) return;
    this.leftList.setText("Loading...");
    this.rightList.setText("");

    const dept = this.activeFilter === "all" ? undefined : this.activeFilter;
    const rows = await fetchLeaderboard({ limit: 20, department: dept });
    if (!this.sys.isActive() || !this.leftList?.scene || !this.rightList?.scene) return;

    if (!rows || rows.length === 0) {
      const msg =
        this.activeFilter === "all"
          ? "No scores yet (or backend offline)."
          : `No scores for ${this.activeFilter.toUpperCase()} yet.`;
      this.leftList.setText(msg);
      this.rightList.setText("");
      return;
    }

    const leftRows = rows.slice(0, 10);
    const rightRows = rows.slice(10, 20);
    this.leftList.setText(
      formatLeaderboardRows(leftRows, { limit: 10, withHeader: true, showWave: true, rankStart: 0, nameMax: 16 }),
    );
    this.rightList.setText(
      rightRows.length
        ? formatLeaderboardRows(rightRows, { limit: 10, withHeader: true, showWave: true, rankStart: 10, nameMax: 16 })
        : "",
    );
  }
}
