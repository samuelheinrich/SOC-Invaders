import Phaser from "phaser";
import { BRAND } from "../../shared/brand";
import { Enemy, type EnemyKind } from "./Enemy";

export const TEX = {
  player: "tex.player",
  bullet: "tex.bullet",
  packet: "tex.packet",
  boss: "tex.boss",
  enemyBot: "tex.enemy.bot",
  enemyPhisher: "tex.enemy.phisher",
  enemyMalware: "tex.enemy.malware",
  enemyXss: "tex.enemy.xss",
  enemySwitch: "tex.enemy.switch",
  enemyRouter: "tex.enemy.router",
  enemyServer: "tex.enemy.server",
  shield: "tex.shield",
  enemyBullet: "tex.enemy.bullet",
  puShield: "tex.pu.shield",
  puSpeed: "tex.pu.speed",
  puMulti: "tex.pu.multi",
  puExplode: "tex.pu.explode",
  puRapid: "tex.pu.rapid",
  puCooldown: "tex.pu.cooldown",
  puDdos: "tex.pu.ddos",
  puPhish: "tex.pu.phish",
  puTrojan: "tex.pu.trojan",
  puMitm: "tex.pu.mitm",
  puUltimate: "tex.pu.ultimate",
  beam: "tex.fx.beam",
  trojan: "tex.fx.trojan",
} as const;

// Generate small pixel-ish textures at runtime so art can be iterated without external tooling.
export function ensureTextures(scene: Phaser.Scene) {
  const t = scene.textures;
  if (t.exists(TEX.player)) return;

  const mk = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };

  mk(TEX.player, 22, 14, (g) => {
    g.clear();
    g.fillStyle(BRAND.cyan, 1);
    g.fillRect(2, 8, 18, 4);
    g.fillRect(10, 2, 2, 6);
    g.fillRect(6, 6, 10, 2);
    g.lineStyle(1, 0xffffff, 0.25);
    g.strokeRect(2, 8, 18, 4);
  });

  mk(TEX.bullet, 3, 10, (g) => {
    g.clear();
    g.fillStyle(0xe7f6fb, 1);
    g.fillRect(1, 0, 1, 10);
  });

  // "Packet" projectile used by some power-ups (broadcast storm, DDoS, MitM reflect).
  mk(TEX.packet, 6, 6, (g) => {
    g.clear();
    g.fillStyle(0xe7f6fb, 0.85);
    g.fillRect(1, 1, 4, 4);
    g.fillStyle(BRAND.cyan, 0.25);
    g.fillRect(0, 0, 6, 6);
  });

  mk(TEX.enemyBullet, 4, 8, (g) => {
    g.clear();
    g.fillStyle(BRAND.danger, 1);
    g.fillRect(1, 0, 2, 8);
  });

  mk(TEX.boss, 220, 72, (g) => {
    g.clear();
    // hull
    g.fillStyle(0x0a406e, 1);
    g.fillRoundedRect(8, 10, 204, 46, 10);
    g.fillStyle(0x071425, 1);
    g.fillRoundedRect(24, 18, 172, 30, 8);

    // engines / nodes
    g.fillStyle(BRAND.cyan, 0.9);
    g.fillRect(18, 28, 10, 10);
    g.fillRect(192, 28, 10, 10);
    g.fillStyle(BRAND.orange, 0.85);
    g.fillRect(104, 22, 12, 6);
    g.fillRect(96, 36, 28, 6);

    // outline
    g.lineStyle(2, BRAND.cyan, 0.55);
    g.strokeRoundedRect(8, 10, 204, 46, 10);
    g.lineStyle(1, 0xffffff, 0.18);
    g.strokeRoundedRect(24, 18, 172, 30, 8);

    // small antennas
    g.fillStyle(BRAND.cyan, 0.45);
    g.fillRect(60, 6, 3, 8);
    g.fillRect(157, 6, 3, 8);
  });

  const mkEnemy = (key: string, color: number, accents?: number) =>
    mk(key, 18, 12, (g) => {
      g.clear();
      g.fillStyle(color, 1);
      g.fillRect(2, 2, 14, 8);
      g.fillRect(0, 4, 2, 4);
      g.fillRect(16, 4, 2, 4);
      g.fillRect(4, 10, 3, 2);
      g.fillRect(11, 10, 3, 2);
      if (accents != null) {
        g.fillStyle(accents, 1);
        g.fillRect(5, 4, 2, 2);
        g.fillRect(11, 4, 2, 2);
      }
    });

  mkEnemy(TEX.enemyBot, 0x7a92a0, BRAND.blue);
  mkEnemy(TEX.enemyPhisher, 0xffcf5c, 0x071425);
  mkEnemy(TEX.enemyMalware, 0xff3b58, 0x071425);
  mkEnemy(TEX.enemyXss, 0xb05cff, 0x071425);
  mkEnemy(TEX.enemySwitch, 0x008cc1, 0x071425);
  mkEnemy(TEX.enemyRouter, 0x0a406e, 0xe7f6fb);
  mkEnemy(TEX.enemyServer, 0x35d07f, 0x071425);

  // Firewall bar (used by network "FIREWALL ACTIVE" and some pickups).
  mk(TEX.shield, 920, 22, (g) => {
    g.clear();
    // Base: dark chassis with neon border.
    g.fillStyle(0x071425, 0.95);
    g.fillRoundedRect(0, 0, 920, 22, 8);
    g.fillStyle(BRAND.blue, 0.28);
    g.fillRoundedRect(1, 1, 918, 20, 7);

    // "Rule slots" / segments.
    for (let x = 10; x < 910; x += 28) {
      g.fillStyle(BRAND.cyan, 0.14);
      g.fillRect(x, 5, 6, 12);
      g.fillStyle(BRAND.ok, 0.08);
      g.fillRect(x + 8, 7, 10, 8);
    }

    // Neon core line.
    g.fillStyle(BRAND.cyan, 0.18);
    g.fillRect(0, 10, 920, 2);

    // Border glow.
    g.lineStyle(2, BRAND.cyan, 0.7);
    g.strokeRoundedRect(0, 0, 920, 22, 8);
    g.lineStyle(1, 0xffffff, 0.16);
    g.strokeRoundedRect(1, 1, 918, 20, 7);
  });

  const mkPU = (key: string, fill: number, glyph: (g: Phaser.GameObjects.Graphics) => void) =>
    mk(key, 16, 16, (g) => {
      g.clear();
      g.fillStyle(fill, 0.22);
      g.fillRoundedRect(0, 0, 16, 16, 4);
      g.lineStyle(2, fill, 0.55);
      g.strokeRoundedRect(0, 0, 16, 16, 4);
      glyph(g);
    });

  mkPU(TEX.puShield, BRAND.blue, (g) => {
    g.fillStyle(BRAND.cyan, 0.9);
    g.fillCircle(8, 8, 4);
    g.lineStyle(2, BRAND.cyan, 0.85);
    g.strokeCircle(8, 8, 6);
  });
  mkPU(TEX.puSpeed, BRAND.ok, (g) => {
    g.fillStyle(BRAND.ok, 0.9);
    g.fillTriangle(4, 12, 12, 8, 4, 4);
    g.fillTriangle(7, 12, 15, 8, 7, 4);
  });
  mkPU(TEX.puMulti, BRAND.warn, (g) => {
    g.fillStyle(BRAND.warn, 0.9);
    g.fillRect(4, 3, 2, 10);
    g.fillRect(7, 3, 2, 10);
    g.fillRect(10, 3, 2, 10);
  });
  mkPU(TEX.puExplode, BRAND.danger, (g) => {
    g.fillStyle(BRAND.danger, 0.9);
    g.fillCircle(8, 8, 5);
    g.lineStyle(2, 0xffffff, 0.4);
    g.strokeCircle(8, 8, 6);
  });
  mkPU(TEX.puRapid, BRAND.cyan, (g) => {
    g.fillStyle(BRAND.cyan, 0.9);
    g.fillRect(4, 11, 8, 2);
    g.fillRect(4, 8, 10, 2);
    g.fillRect(4, 5, 12, 2);
  });
  mkPU(TEX.puCooldown, 0xb05cff, (g) => {
    g.lineStyle(2, 0xb05cff, 0.85);
    g.strokeCircle(8, 8, 6);
    g.fillStyle(0xb05cff, 0.85);
    g.fillRect(7, 3, 2, 6);
    g.fillRect(7, 8, 5, 2);
  });

  mkPU(TEX.puDdos, BRAND.danger, (g) => {
    g.fillStyle(BRAND.danger, 0.85);
    // Four small "arrows" pointing inward.
    g.fillRect(1, 7, 4, 2);
    g.fillRect(11, 7, 4, 2);
    g.fillRect(7, 1, 2, 4);
    g.fillRect(7, 11, 2, 4);
    g.fillRect(7, 7, 2, 2);
  });

  mkPU(TEX.puPhish, BRAND.warn, (g) => {
    g.lineStyle(2, BRAND.warn, 0.9);
    // Simple hook.
    g.beginPath();
    g.moveTo(8, 3);
    g.lineTo(8, 9);
    g.lineTo(11, 9);
    g.strokePath();
    g.fillStyle(BRAND.warn, 0.9);
    g.fillCircle(11, 9, 2);
  });

  mkPU(TEX.puTrojan, BRAND.ok, (g) => {
    g.fillStyle(BRAND.ok, 0.9);
    // Tiny "horse" silhouette (blocky).
    g.fillRect(4, 8, 8, 4);
    g.fillRect(5, 5, 4, 3);
    g.fillRect(3, 9, 2, 4);
    g.fillRect(11, 9, 2, 4);
  });

  mkPU(TEX.puMitm, BRAND.cyan, (g) => {
    g.lineStyle(2, BRAND.cyan, 0.9);
    // Two nodes + link.
    g.strokeLineShape(new Phaser.Geom.Line(4, 8, 12, 8));
    g.fillStyle(BRAND.cyan, 0.9);
    g.fillCircle(4, 8, 2);
    g.fillCircle(12, 8, 2);
  });

  mkPU(TEX.puUltimate, 0xff3b58, (g) => {
    g.fillStyle(0xff3b58, 0.22);
    g.fillCircle(8, 8, 7);
    g.lineStyle(2, 0xffffff, 0.35);
    g.strokeCircle(8, 8, 7);
    g.fillStyle(0xffffff, 0.8);
    g.fillTriangle(8, 3, 11, 11, 5, 11);
  });

  // Beam texture (scaled in-game).
  mk(TEX.beam, 18, 256, (g) => {
    g.clear();
    // core
    g.fillStyle(0xe7f6fb, 0.85);
    g.fillRect(7, 0, 4, 256);
    // inner glow
    g.fillStyle(0x5dbcda, 0.25);
    g.fillRect(4, 0, 10, 256);
    // outer glow
    g.fillStyle(0x008cc1, 0.12);
    g.fillRect(0, 0, 18, 256);
  });

  mk(TEX.trojan, 14, 14, (g) => {
    g.clear();
    g.fillStyle(0x35d07f, 0.9);
    // blocky horse-ish shape
    g.fillRect(3, 7, 8, 5); // body
    g.fillRect(4, 4, 4, 3); // neck/head
    g.fillRect(2, 9, 2, 5); // leg
    g.fillRect(10, 9, 2, 5); // leg
    g.lineStyle(1, 0xe7f6fb, 0.35);
    g.strokeRect(2, 3, 10, 11);
  });
}

export function enemyTextureForKind(kind: EnemyKind) {
  switch (kind) {
    case "botnet":
      return TEX.enemyBot;
    case "phisher":
      return TEX.enemyPhisher;
    case "malware":
      return TEX.enemyMalware;
    case "xss":
      return TEX.enemyXss;
    case "switch":
      return TEX.enemySwitch;
    case "router":
      return TEX.enemyRouter;
    case "server":
      return TEX.enemyServer;
  }
}

export function makeEnemy(scene: Phaser.Scene, x: number, y: number, kind: EnemyKind): Enemy {
  const texture = enemyTextureForKind(kind);
  const spec = (() => {
    switch (kind) {
      case "botnet":
        return { hp: 1, score: 10 };
      case "phisher":
        return { hp: 1, score: 12 };
      case "malware":
        return { hp: 2, score: 22 };
      case "xss":
        return { hp: 2, score: 30 };
      case "switch":
        return { hp: 2, score: 28 };
      case "router":
        return { hp: 3, score: 40 };
      case "server":
        return { hp: 4, score: 55 };
    }
  })();

  const e = new Enemy(scene, x, y, texture, kind, spec.hp, spec.score);
  scene.add.existing(e);
  scene.physics.add.existing(e);

  e.setImmovable(true);
  e.setCollideWorldBounds(false);
  e.setDepth(3);
  return e;
}
