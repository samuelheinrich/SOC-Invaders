import Phaser from "phaser";
import { GAME_H, GAME_W, KEYS } from "../shared/config";
import { BRAND } from "../shared/brand";
import { DEPARTMENTS } from "../shared/departments";
import { DEPARTMENT_CORE_STATS, type DepartmentCoreStats } from "../shared/departmentStats";
import { ensureTextures, TEX } from "../game/enemies/EnemyFactory";

type HelpData = { returnTo?: "menu" | "play" };
type HelpSectionId = "departments" | "controls" | "pickups" | "superultra" | "about";
type NavButton = {
  id: HelpSectionId;
  rect: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
};

export class HelpScene extends Phaser.Scene {
  private returnTo: "menu" | "play" = "menu";
  private content!: Phaser.GameObjects.Container;
  private navButtons: NavButton[] = [];
  private activeSection: HelpSectionId = "departments";
  private viewX = 0;
  private viewY = 0;
  private viewW = 0;
  private viewH = 0;
  private scroll = 0;
  private maxScroll = 0;
  private dragging = false;
  private dragStartY = 0;
  private dragStartScroll = 0;
  private keyBack!: Phaser.Input.Keyboard.Key;
  private keyHelp!: Phaser.Input.Keyboard.Key;

  constructor() {
    super("help");
  }

  create(data?: HelpData) {
    // Help can be opened from menu (before PlayScene). Ensure runtime textures exist.
    ensureTextures(this);

    this.returnTo = data?.returnTo ?? "menu";

    const g = this.add.graphics();
    this.drawBackground(g);

    // Panel geometry.
    const panelW = Math.min(920, GAME_W - 40);
    const panelH = Math.min(512, GAME_H - 34);
    const px = GAME_W / 2;
    const py = GAME_H / 2;

    this.add
      .rectangle(px, py, panelW, panelH, 0x071425, 0.86)
      .setStrokeStyle(2, BRAND.cyan, 0.35)
      .setDepth(5);

    // Header
    this.add
      .text(px, py - panelH / 2 + 20, "HELP CENTER", {
        fontSize: "20px",
        color: "rgba(231,246,251,0.92)",
      })
      .setOrigin(0.5)
      .setDepth(6);

    const hint = this.add
      .text(
        px,
        py - panelH / 2 + 44,
        this.returnTo === "play" ? "ESC / H closes Help and resumes the match" : "ESC / H closes Help",
        {
          fontSize: "12px",
          color: "rgba(231,246,251,0.6)",
        },
      )
      .setOrigin(0.5)
      .setDepth(6);
    hint.setAlpha(0.9);

    // Navigation tabs.
    const navY = py - panelH / 2 + 72;
    this.createSectionTabs(px, panelW, navY);

    // Scroll viewport.
    this.viewX = px - panelW / 2 + 22;
    this.viewY = navY + 20;
    this.viewW = panelW - 44;
    this.viewH = panelH - (this.viewY - (py - panelH / 2)) - 16;

    const maskG = this.add.graphics().setDepth(6);
    maskG.fillStyle(0xffffff, 1);
    maskG.fillRect(this.viewX, this.viewY, this.viewW, this.viewH);
    const mask = maskG.createGeometryMask();
    maskG.setVisible(false);

    this.content = this.add.container(this.viewX, this.viewY).setDepth(7);
    this.content.setMask(mask);

    this.setSection("departments");

    // Input: close
    this.keyBack = this.input.keyboard!.addKey(KEYS.BACK);
    this.keyHelp = this.input.keyboard!.addKey(KEYS.HELP);

    // Scroll: mouse wheel.
    this.input.on("wheel", (_p: any, _go: any, _dx: number, dy: number) => {
      this.scrollBy(dy * 0.6);
    });

    // Scroll: drag inside viewport (works on mobile).
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (!this.pointInView(p.x, p.y)) return;
      this.dragging = true;
      this.dragStartY = p.y;
      this.dragStartScroll = this.scroll;
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!this.dragging) return;
      const delta = this.dragStartY - p.y;
      this.setScroll(this.dragStartScroll + delta);
    });
    this.input.on("pointerup", () => (this.dragging = false));
    this.input.on("pointerupoutside", () => (this.dragging = false));

    // Make sure help stays on top when launched from PlayScene.
    this.scene.bringToTop();
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.keyBack) || Phaser.Input.Keyboard.JustDown(this.keyHelp)) {
      this.close();
    }
  }

  private close() {
    if (this.returnTo === "play") {
      this.scene.stop();
      this.scene.resume("play");
      return;
    }
    this.scene.start("menu");
  }

  private setScroll(v: number) {
    this.scroll = Phaser.Math.Clamp(v, 0, this.maxScroll);
    this.content.y = this.viewY - this.scroll;
  }

  private scrollBy(delta: number) {
    this.setScroll(this.scroll + delta);
  }

  private pointInView(x: number, y: number) {
    return x >= this.viewX && x <= this.viewX + this.viewW && y >= this.viewY && y <= this.viewY + this.viewH;
  }

  private createSectionTabs(px: number, panelW: number, y: number) {
    const defs: { id: HelpSectionId; label: string }[] = [
      { id: "departments", label: "Departments" },
      { id: "controls", label: "Controls" },
      { id: "pickups", label: "Pickups" },
      { id: "superultra", label: "Super & Ultra Powerups" },
      { id: "about", label: "About" },
    ];

    const totalW = panelW - 44;
    const gap = 8;
    const w = Math.floor((totalW - gap * (defs.length - 1)) / defs.length);
    const h = 24;
    const startX = px - totalW / 2 + w / 2;

    this.navButtons = defs.map((d, i) => {
      const x = startX + i * (w + gap);
      const rect = this.add
        .rectangle(x, y, w, h, 0x071425, 0.74)
        .setStrokeStyle(2, BRAND.cyan, 0.3)
        .setDepth(6)
        .setInteractive({ useHandCursor: true });
      const text = this.add
        .text(x, y, d.label, {
          fontSize: "11px",
          color: "rgba(231,246,251,0.82)",
        })
        .setOrigin(0.5)
        .setDepth(7);
      rect.on("pointerdown", () => this.setSection(d.id));
      rect.on("pointerover", () => {
        if (this.activeSection === d.id) return;
        rect.setFillStyle(0x0d2138, 0.9);
      });
      rect.on("pointerout", () => {
        if (this.activeSection === d.id) return;
        rect.setFillStyle(0x071425, 0.74);
      });
      return { id: d.id, rect, text };
    });
    this.refreshTabs();
  }

  private refreshTabs() {
    for (const b of this.navButtons) {
      const active = b.id === this.activeSection;
      b.rect.setFillStyle(active ? 0x11314d : 0x071425, active ? 0.92 : 0.74);
      b.rect.setStrokeStyle(2, active ? BRAND.orange : BRAND.cyan, active ? 0.62 : 0.3);
      b.text.setColor(active ? "rgba(241,94,11,0.95)" : "rgba(231,246,251,0.82)");
    }
  }

  private setSection(id: HelpSectionId) {
    this.activeSection = id;
    this.refreshTabs();
    this.rebuildSectionContent();
    this.setScroll(0);
  }

  private rebuildSectionContent() {
    this.content.removeAll(true);
    let y = 0;

    const addTitle = (t: string) => {
      const tx = this.add.text(0, y, t, {
        fontSize: "16px",
        color: "rgba(241,94,11,0.94)",
      });
      tx.setOrigin(0, 0);
      this.content.add(tx);
      y += tx.height + 10;
    };

    const addLine = (t: string, color = "rgba(231,246,251,0.86)") => {
      const tx = this.add.text(0, y, t, {
        fontSize: "12px",
        color,
        wordWrap: { width: this.viewW - 14, useAdvancedWrap: false },
      });
      tx.setOrigin(0, 0);
      this.content.add(tx);
      y += tx.height + 7;
    };

    const addDivider = () => {
      const d = this.add.rectangle(this.viewW / 2, y + 4, this.viewW - 8, 1, BRAND.cyan, 0.16).setOrigin(0.5, 0);
      this.content.add(d);
      y += 12;
    };

    const addCoreStats = (stats: DepartmentCoreStats, accent: number) => {
      const rows: { label: string; value: number; color: number }[] = [
        { label: "Attack", value: stats.attack, color: 0xff8f66 },
        { label: "Defense", value: stats.defense, color: BRAND.cyan },
        { label: "Mobility", value: stats.mobility, color: BRAND.ok },
      ];
      const labelW = 58;
      const valueW = 24;
      const barX = labelW + 10;
      const barW = this.viewW - labelW - valueW - 24;
      const barH = 7;

      const card = this.add
        .rectangle(this.viewW / 2, y + 26, this.viewW - 12, 52, 0x071425, 0.55)
        .setStrokeStyle(1, accent, 0.36)
        .setOrigin(0.5, 0.5);
      this.content.add(card);

      rows.forEach((row, idx) => {
        const ry = y + 6 + idx * 14;
        const label = this.add.text(8, ry, row.label, {
          fontSize: "11px",
          color: "rgba(231,246,251,0.82)",
        });
        label.setOrigin(0, 0);
        this.content.add(label);

        const bg = this.add.rectangle(barX + barW / 2, ry + barH / 2 + 1, barW, barH, 0x0b2035, 0.82).setOrigin(0.5);
        this.content.add(bg);

        const fillW = Math.max(1, Math.round((barW * row.value) / 10));
        const fill = this.add.rectangle(barX + fillW / 2, ry + barH / 2 + 1, fillW, barH, row.color, 0.92).setOrigin(0.5);
        this.content.add(fill);

        const value = this.add.text(this.viewW - 10, ry, `${row.value}/10`, {
          fontSize: "11px",
          color: "rgba(231,246,251,0.74)",
        });
        value.setOrigin(1, 0);
        this.content.add(value);
      });

      y += 60;
    };

    const addIconLine = (
      texture: string,
      title: string,
      desc: string,
      opts?: { titleColor?: string; iconTint?: number },
    ) => {
      const iconSize = 18;
      const gap = 10;
      const icon = this.add.image(0, y + 1, texture).setOrigin(0, 0);
      icon.setDisplaySize(iconSize, iconSize);
      if (opts?.iconTint != null) icon.setTint(opts.iconTint);

      const t = this.add.text(iconSize + gap, y, `${title}: ${desc}`, {
        fontSize: "12px",
        color: opts?.titleColor ?? "rgba(231,246,251,0.86)",
        wordWrap: { width: this.viewW - (iconSize + gap) - 14, useAdvancedWrap: false },
      });
      t.setOrigin(0, 0);

      this.content.add(icon);
      this.content.add(t);
      y += Math.max(iconSize, t.height) + 8;
    };

    if (this.activeSection === "departments") {
      addTitle("Departments");
      addLine("Choose one defence team. Each team changes your play style.");
      addDivider();

      addIconLine(TEX.puMulti, "Security (SOC / Pentest)", "Fast containment and precision strikes.", {
        iconTint: BRAND.cyan,
      });
      addCoreStats(DEPARTMENT_CORE_STATS.security, BRAND.cyan);
      addLine(`Powers: ${DEPARTMENTS.security.powers.map((p) => p.name).join(" | ")}`, "rgba(162,229,238,0.9)");
      addDivider();

      addIconLine(TEX.puShield, "Network (Routing / Switching)", "Control traffic and hold the perimeter.", {
        iconTint: BRAND.blue,
      });
      addCoreStats(DEPARTMENT_CORE_STATS.network, BRAND.blue);
      addLine(`Powers: ${DEPARTMENTS.network.powers.map((p) => p.name).join(" | ")}`, "rgba(162,229,238,0.9)");
      addDivider();

      addIconLine(TEX.puSpeed, "IT (Server / Client)", "Stability, patching, and resilient uptime.", {
        iconTint: BRAND.ok,
      });
      addCoreStats(DEPARTMENT_CORE_STATS.it, BRAND.ok);
      addLine(`Powers: ${DEPARTMENTS.it.powers.map((p) => p.name).join(" | ")}`, "rgba(162,229,238,0.9)");
    } else if (this.activeSection === "controls") {
      addTitle("Controls");
      addLine("Move: [A] [D] or [←] [→]");
      addLine("Fire: [SPACE] (mobile: hold on the right side)");
      addLine("Power keys: [Q] [W] [E]");
      addLine("Pause: [K]   Audio: [M]   Give up: [L]");
      addLine("Help: [H]   Home: [ESC]");
      addLine("Cheat Console: [§] (key next to 1)");
      addDivider();
      addLine("Cheat Console (public commands):", "rgba(241,94,11,0.92)");
      addLine("1) Open console with [§]");
      addLine("2) Enter: en   (or ena / enable)");
      addLine("3) cd /rootkits");
      addLine("4) chmod +x godmode.sh");
      addLine("5) ./godmode.sh");
      addLine("Useful commands: ls, pwd, cd, cat, cp, mv, chmod +x, ./script, status, clear");
      addLine("Hack ops: tcpdump -i any | honeypod --deploy | scan --c2-map | patch --rolling");
      addLine("Shell shortcut: [TAB] auto-completes commands and paths.");
      addLine("Godmode hotkeys: [R] Ultimate  |  [T] DDOS  |  [Z] Phishing/Trojan");
      addLine("Important: any cheat usage disqualifies the run from leaderboard.", "rgba(255,91,120,0.95)");
      addDivider();
      addLine("Game Modes (select on title screen):", "rgba(241,94,11,0.92)");
      addLine(
        "NORMAL: enemy fire starts at Level 6, friendlier power-up drop rate.",
        "rgba(162,229,238,0.92)",
      );
      addLine(
        "HARD: enemy fire starts at Level 3, more shots, fewer free drops.",
        "rgba(255,207,92,0.92)",
      );
      addLine(
        "ULTRA: enemy fire starts at Level 1, highest shot pressure, rarest drops.",
        "rgba(255,91,120,0.92)",
      );
      addDivider();
      addLine("Mobile quick guide:");
      addLine("1. Swipe left/right to move.");
      addLine("2. Hold to auto-fire.");
      addLine("3. Tap HUD power buttons to activate abilities.");
    } else if (this.activeSection === "pickups") {
      addTitle("Pickups");
      addLine("Pickups activate on touch. Grab them before enemies do.");
      addLine("Every pickup now shows a field toast and a distinct pickup + activation sound.");
      addLine("Firewall effects have integrity: they can absorb only a limited number of hits.");
      addDivider();
      addIconLine(TEX.puShield, "Shield", "Short invulnerability window.");
      addIconLine(TEX.puSpeed, "Speed", "Faster movement and response.");
      addIconLine(TEX.puMulti, "Multi-shot", "More projectiles per shot.");
      addIconLine(TEX.puExplode, "Explosion", "Area blast and pressure reset.");
      addIconLine(TEX.puRapid, "Rapid-fire", "Higher fire rate for a short burst.");
      addIconLine(TEX.puCooldown, "Cooldown", "Reduces Q/W/E cooldown timers.");
    } else if (this.activeSection === "superultra") {
      addTitle("Super & Ultra Powerups");
      addLine("Rare drops. Big impact. Time them well.");
      addDivider();
      addIconLine(TEX.puDdos, "DDOS ATTACK", "Heavy packet pressure from multiple angles.", { iconTint: BRAND.danger });
      addIconLine(TEX.puPhish, "PHISHING ATTACK", "Hooks targets and breaks formation.", { iconTint: BRAND.warn });
      addIconLine(TEX.puTrojan, "TROJAN ATTACK", "Payload breaches rows, then detonates.", { iconTint: 0x35d07f });
      addIconLine(TEX.puMitm, "MITM REFLECT", "Turns hostile fire back on attackers.", { iconTint: BRAND.cyan });
      addDivider();
      addIconLine(
        TEX.puUltimate,
        "ULTIMATE",
        "Department-specific endgame power: beam, storm, or emergency recovery chain.",
        { iconTint: BRAND.ok },
      );
    } else {
      addTitle("About SOC-Invaders");
      addIconLine(TEX.player, "Blue Team", "You are the last active defender on the console.", { iconTint: BRAND.cyan });
      addIconLine(TEX.enemyBot, "Threat Swarm", "Botnets, phishers, malware and rogue fleets keep escalating.", {
        iconTint: BRAND.danger,
      });
      addDivider();
      addLine("SOC-Invaders is the endless cyber war between defenders and attackers.");
      addLine("Every level is a new incident. Every second is triage.");
      addLine("You detect. You contain. You counter-attack.");
      addLine("There is no final peace. Only the next alert.");
      addLine("Stay sharp. Hold the line.");
      addDivider();
      addLine("Created by Samuel Heinrich", "rgba(162,229,238,0.95)");
      addLine("Contact: info@samuel-heinrich.ch");
      addLine("GitHub: https://github.com/samuelheinrich/socinvaders");
    }

    const contentH = y;
    this.maxScroll = Math.max(0, contentH - this.viewH);
    this.setScroll(Math.min(this.scroll, this.maxScroll));
  }

  private drawBackground(g: Phaser.GameObjects.Graphics) {
    g.clear();
    g.fillStyle(BRAND.bg0, 1);
    g.fillRect(0, 0, GAME_W, GAME_H);

    // Subtle grid.
    g.lineStyle(1, BRAND.cyan, 0.06);
    for (let x = 0; x <= GAME_W; x += 24) g.lineBetween(x, 0, x, GAME_H);
    for (let y = 0; y <= GAME_H; y += 24) g.lineBetween(0, y, GAME_W, y);

    // Header glow.
    g.fillStyle(BRAND.blue, 0.10);
    g.fillRect(0, 0, GAME_W, 220);

    g.fillStyle(BRAND.orange, 0.08);
    g.fillCircle(150, 120, 120);
  }
}
