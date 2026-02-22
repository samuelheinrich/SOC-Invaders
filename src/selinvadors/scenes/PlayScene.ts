import Phaser from "phaser";
import { GAME_H, GAME_W, HUD_H, KEYS } from "../shared/config";
import { BRAND } from "../shared/brand";
import { DEPARTMENTS } from "../shared/departments";
import { registryKeys, type RunState } from "../shared/state";
import {
  DEFAULT_GAME_MODE,
  GAME_MODES,
  parseGameMode,
  type GameModeId,
  type GameModeSpec,
} from "../shared/gameModes";
import { ensureTextures, makeEnemy, TEX } from "../game/enemies/EnemyFactory";
import { Player } from "../game/entities/Player";
import { Enemy, type EnemyKind } from "../game/enemies/Enemy";
import { Boss } from "../game/enemies/Boss";
import { EventFeed } from "../game/ui/EventFeed";
import { PopupCenter } from "../game/ui/PopupCenter";
import { WaveManager } from "../game/waves/WaveManager";
import { ShieldWall } from "../game/entities/ShieldWall";
import { PlayerFirewall } from "../game/entities/PlayerFirewall";
import { PentestBurstAbility } from "../game/abilities/PentestBurstAbility";
import { FirewallActiveAbility } from "../game/abilities/FirewallActiveAbility";
import { PatchRolloutAbility } from "../game/abilities/PatchRolloutAbility";
import type { Ability } from "../game/abilities/Ability";
import { Bullet } from "../game/entities/Bullet";
import { SiemSweepAbility } from "../game/abilities/SiemSweepAbility";
import { EdrQuarantineAbility } from "../game/abilities/EdrQuarantineAbility";
import { QosThrottleAbility } from "../game/abilities/QosThrottleAbility";
import { LowLatencyModeAbility } from "../game/abilities/LowLatencyModeAbility";
import { MaintenanceWindowAbility } from "../game/abilities/MaintenanceWindowAbility";
import { WindowsFirewallAbility } from "../game/abilities/WindowsFirewallAbility";
import type { AudioManager, SfxId } from "../audio/AudioManager";
import { PowerUp, type PowerUpType } from "../game/powerups/PowerUp";
import { MobileControls } from "../game/input/MobileControls";

export class PlayScene extends Phaser.Scene {
  private run!: RunState;
  private gameModeId: GameModeId = DEFAULT_GAME_MODE;
  private gameMode: GameModeSpec = GAME_MODES[DEFAULT_GAME_MODE];
  private maxLives = 3;
  private player!: Player;
  private enemies!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private powerUps!: Phaser.Physics.Arcade.Group;
  private fxBullets!: Phaser.Physics.Arcade.Group;
  private boss: Boss | null = null;
  private bossColliders: Phaser.Physics.Arcade.Collider[] = [];
  private bossUntil = -Infinity;
  private bossNextShotAt = 0;
  private bossNextSpitAt = 0;
  private bossDir = 1;
  private feed!: EventFeed;
  private waveMgr!: WaveManager;
  private wall!: ShieldWall;
  private playerFirewall!: PlayerFirewall;
  private deptId!: keyof typeof DEPARTMENTS;
  private powers!: { key: Phaser.Input.Keyboard.Key; keyLabel: "Q" | "W" | "E"; ability: Ability }[];
  private keyMute!: Phaser.Input.Keyboard.Key;
  private keyPause!: Phaser.Input.Keyboard.Key;
  private keyBack!: Phaser.Input.Keyboard.Key;
  private keyLose!: Phaser.Input.Keyboard.Key;
  private keyHelp!: Phaser.Input.Keyboard.Key;
  private keyExitYes!: Phaser.Input.Keyboard.Key;
  private keyExitNo!: Phaser.Input.Keyboard.Key;
  private keyExitEnter!: Phaser.Input.Keyboard.Key;
  private keyConsole!: Phaser.Input.Keyboard.Key;
  private keyCheatUlt!: Phaser.Input.Keyboard.Key;
  private keyCheatSuperA!: Phaser.Input.Keyboard.Key;
  private keyCheatSuperB!: Phaser.Input.Keyboard.Key;
  private hudScore!: Phaser.GameObjects.Text;
  private hudLives!: Phaser.GameObjects.Text;
  private hudWave!: Phaser.GameObjects.Text;
  private hudBoss!: Phaser.GameObjects.Text;
  private hudPowerLines!: Phaser.GameObjects.Text[];
  private hudMisc!: Phaser.GameObjects.Text;
  private popup!: PopupCenter;
  private hudBigBg!: Phaser.GameObjects.Rectangle;
  private hudBigText!: Phaser.GameObjects.Text;
  private hudBigHideTween: Phaser.Tweens.Tween | null = null;
  private intermissionUntil = -Infinity;
  private intermissionWaveToSpawn: number | null = null;
  private beam!: Phaser.Physics.Arcade.Sprite;
  private beamUntil = -Infinity;
  private ultimateUntil = -Infinity;
  private ultimateTickAt = Infinity;
  private securityUltimatePulse = 0;
  private lastEnemyShotAt = 0;
  private jamEnemyFireUntil = -Infinity;
  private breachCooldownUntil = -Infinity;
  private waveAdvanceLockUntil = -Infinity;
  private autoHealAt = Infinity;
  private enemyBulletSpeedFactor = 1;
  private enemyBulletSpeedFactorUntil = -Infinity;
  private enemyFireIntervalMs = 160;
  private attackType: "none" | "incoming" | "phishing" | "ddos" | "xss" = "none";
  private attackUntil = -Infinity;
  private nextAttackAt = Infinity;
  private attackShootChanceMult = 1;
  private attackBulletSpeedMult = 1;
  private attackFormationSpeedMult = 1;
  private lastSpecialHitAt = new Map<string, number>();
  private audio!: AudioManager;
  private mitmUntil = -Infinity;
  private ddosUntil = -Infinity;
  private ddosTickAt = Infinity;
  private broadcastUntil = -Infinity;
  private broadcastTickAt = Infinity;
  private lastFirewallToastAt = -Infinity;
  private lastPlayerFirewallToastAt = -Infinity;
  private lastCompromiseToastAt = -Infinity;
  private activePowerToast: Phaser.GameObjects.GameObject[] = [];
  private activeHitToast: Phaser.GameObjects.GameObject[] = [];
  private wallAlertState: "stable" | "under" | "critical" | "breached" = "stable";
  private playerFirewallAlertState: "stable" | "under" | "critical" | "breached" = "stable";
  private isMobile = false;
  private mobileControls: MobileControls | null = null;
  private mobilePowerButtons:
    | { keyLabel: "Q" | "W" | "E"; bg: Phaser.GameObjects.Rectangle; t: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Text }[]
    | null = null;
  private cheatShellOpen = false;
  private cheatShellEnabled = false;
  private cheatInput = "";
  private cheatHistory: string[] = [];
  private cheatPrevPaused = false;
  private cheatsUsed = false;
  private godMode = false;
  private cheatOverlayBg: Phaser.GameObjects.Rectangle | null = null;
  private cheatOverlayOut: Phaser.GameObjects.Text | null = null;
  private cheatOverlayIn: Phaser.GameObjects.Text | null = null;
  private cheatCaretOn = true;
  private cheatCaretTimer: Phaser.Time.TimerEvent | null = null;
  private cheatKeydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private cheatSuppressBackUntil = -Infinity;
  private cheatSuperCycle = 0;
  private cheatCwd = "/home/operator";
  private cheatExec = new Set<string>();
  private cheatDirs = new Set<string>();
  private cheatFiles = new Map<string, string>();
  private cheatCmdHistory: string[] = [];
  private cheatCmdIndex = -1;
  private cheatDraftInput = "";
  private randomSwarmEvent: Phaser.Time.TimerEvent | null = null;
  private tcpdumpUntil = -Infinity;
  private tcpdumpOverlay: Phaser.GameObjects.Graphics | null = null;
  private honeypodUntil = -Infinity;
  private honeypod: Phaser.Physics.Arcade.Sprite | null = null;
  private lastHoneypodBlockAt = -Infinity;
  private exitConfirmOpen = false;
  private exitConfirmPrevPaused = false;
  private exitConfirmBg: Phaser.GameObjects.Rectangle | null = null;
  private exitConfirmText: Phaser.GameObjects.Text | null = null;
  private exitConfirmHint: Phaser.GameObjects.Text | null = null;
  private exiting = false;

  // Coalesce pickup log spam (multiple items can be collected quickly).
  private pickupLogCount = 0;
  private pickupLogLast = "";
  private pickupLogLevel: "info" | "warn" | "danger" | "ok" = "ok";
  private pickupLogFlushEv: Phaser.Time.TimerEvent | null = null;
  private waveTitleTween: Phaser.Tweens.Tween | null = null;
  private waveTitleText: Phaser.GameObjects.Text | null = null;
  private puAuraTweens = new WeakMap<PowerUp, Phaser.Tweens.Tween>();

  constructor() {
    super("play");
  }

  private baselineEnemyFireIntervalMs() {
    // Higher waves: more enemy bullets (difficulty), but we avoid overly fast breaches.
    const w = Math.max(1, this.run.wave);
    const base = this.isMobile ? 175 : 160;
    const min = this.isMobile ? 125 : 105;
    const dec = Math.min(base - min, Math.floor((w - 1) * (this.isMobile ? 1.8 : 2.2)));
    const baseInterval = base - dec;
    return Math.max(70, Math.round(baseInterval / this.gameMode.fireIntervalMult));
  }

  private applyAggro(baseSpeed: number, baseCadence: number) {
    this.waveMgr.setAggro(
      baseSpeed * this.gameMode.enemySpeedMult,
      baseCadence * this.gameMode.enemyCadenceMult,
    );
  }

  private statusField(side: "left" | "right") {
    const w = 300;
    const h = 74;
    const margin = 16;
    const x = side === "left" ? margin + w / 2 : GAME_W - margin - w / 2;
    const y = GAME_H - h / 2 - 8;
    return { x, y, w, h, left: x - w / 2, top: y - h / 2 };
  }

  private statusFieldInner(side: "left" | "right", pad = 8) {
    const f = this.statusField(side);
    return {
      ...f,
      left: f.left + pad,
      top: f.top + pad,
      w: Math.max(0, f.w - pad * 2),
      h: Math.max(0, f.h - pad * 2),
      right: f.left + f.w - pad,
      bottom: f.top + f.h - pad,
    };
  }

  private layoutStatusNotices() {
    const right = this.statusFieldInner("right");
    if (this.popup) this.popup.setPosition(right.left + right.w / 2, right.top + 12);
    if (this.hudBigBg) this.hudBigBg.setPosition(right.left + right.w / 2, right.top + right.h / 2 + 10);
    if (this.hudBigText) this.hudBigText.setPosition(right.left + right.w / 2, right.top + right.h / 2 + 10);
  }

  private showHudBig(kind: "super" | "ultimate", label: string) {
    if (!this.hudBigBg || !this.hudBigText) return;
    if (this.hudBigHideTween) this.hudBigHideTween.stop();
    this.layoutStatusNotices();

    const fillAlpha = kind === "ultimate" ? 0.86 : 0.82;
    const fillColor = kind === "ultimate" ? 0x072014 : 0x1d1107;
    this.hudBigBg.setFillStyle(fillColor, fillAlpha * 0.42);
    this.hudBigBg.setVisible(true);
    this.hudBigText.setVisible(true);
    this.hudBigBg.setAlpha(1);
    this.hudBigText.setAlpha(1);

    const prefix = kind === "ultimate" ? "ULTIMATE" : "SUPER";
    this.hudBigText.setText(`${prefix}\n${label}`);

    // Hold longer so it can be read (requested).
    const holdMs = kind === "ultimate" ? 5200 : 4200;
    this.hudBigHideTween = this.tweens.add({
      targets: [this.hudBigBg, this.hudBigText],
      alpha: 0,
      delay: holdMs,
      duration: 480,
      ease: "Sine.easeIn",
      onComplete: () => {
        this.hudBigBg.setVisible(false);
        this.hudBigText.setVisible(false);
      },
    });
  }

  private showWaveTitle(title: string, holdMs = 1200) {
    // Shown in the playfield divider zone (between waves), not too long.
    if (this.waveTitleTween) this.waveTitleTween.stop();
    if (this.waveTitleText) this.waveTitleText.destroy();

    const t = this.add
      .text(GAME_W / 2, HUD_H + 40, title, {
        fontSize: "17px",
        color: "rgba(231,246,251,0.92)",
        backgroundColor: "rgba(7,20,37,0.75)",
        padding: { left: 16, right: 16, top: 9, bottom: 9 },
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.waveTitleText = t;
    this.waveTitleTween = this.tweens.add({
      targets: t,
      alpha: 0,
      y: HUD_H + 32,
      duration: 520,
      delay: holdMs,
      ease: "Sine.easeIn",
      onComplete: () => {
        if (this.waveTitleText === t) this.waveTitleText = null;
        t.destroy();
      },
    });
  }

  private startIntermission(now: number, nextWave: number) {
    const ms = 1500;
    this.intermissionUntil = now + ms;
    this.intermissionWaveToSpawn = nextWave;
    this.waveAdvanceLockUntil = Math.max(this.waveAdvanceLockUntil, now + ms + 200);

    this.clearEnemyBullets();
    this.jamEnemyFire(ms);
    // Prevent security ultimate carry-over from wiping freshly spawned next levels.
    if (this.deptId === "security" && now < this.ultimateUntil) {
      this.ultimateUntil = now;
      this.ultimateTickAt = Infinity;
      this.securityUltimatePulse = 0;
    }

    const isBoss = nextWave % 5 === 0;
    const title = isBoss
      ? `LEVEL ${nextWave}: BOSS MOTHERSHIP`
      : `LEVEL ${nextWave}: ${this.waveMgr.peekSpec(nextWave).title}`;
    this.showWaveTitle(title, 980);

    this.time.delayedCall(ms, () => {
      if (this.exiting) return;
      if (this.run.paused) return;
      const w = this.intermissionWaveToSpawn;
      this.intermissionWaveToSpawn = null;
      if (w == null) return;
      this.spawnWaveNumber(w);
    });
  }

  private spawnWaveNumber(waveNumber: number) {
    const now = this.time.now;
    if (waveNumber % 5 === 0) {
      this.startBossWave(now);
      return;
    }
    this.waveMgr.spawnWave(waveNumber);
    this.attachEnemyDownHandlers();
    this.announceWave();
    this.enemyFireIntervalMs = this.baselineEnemyFireIntervalMs();
  }

  private queuePickupLog(msg: string, level: "info" | "warn" | "danger" | "ok" = "info") {
    this.pickupLogCount += 1;
    this.pickupLogLast = msg;
    // Keep the "highest" severity for the batch.
    const prio = (l: typeof level) => (l === "danger" ? 3 : l === "warn" ? 2 : l === "ok" ? 1 : 0);
    if (prio(level) > prio(this.pickupLogLevel)) this.pickupLogLevel = level;

    if (this.pickupLogFlushEv) return;
    this.pickupLogFlushEv = this.time.addEvent({
      delay: 280,
      callback: () => {
        const n = this.pickupLogCount;
        const last = this.pickupLogLast;
        const lvl = this.pickupLogLevel;
        this.pickupLogCount = 0;
        this.pickupLogLast = "";
        this.pickupLogLevel = "ok";
        this.pickupLogFlushEv = null;

        if (n <= 0) return;
        if (n === 1) this.feed.push(last, lvl);
        else this.feed.push(`Power-ups collected x${n}`, lvl);
      },
    });
  }

  private showFieldToast(
    x: number,
    y: number,
    text: string,
    color: string,
    opts?: { ms?: number; fontSize?: string; bg?: string; dy?: number },
  ) {
    const t = this.add
      .text(x, y, text, {
        fontSize: opts?.fontSize ?? "11px",
        color,
        backgroundColor: opts?.bg ?? "rgba(7,20,37,0.58)",
        padding: { left: 6, right: 6, top: 3, bottom: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(18);
    this.tweens.add({
      targets: t,
      y: y - (opts?.dy ?? 12),
      alpha: 0,
      duration: opts?.ms ?? 560,
      ease: "Sine.easeOut",
      onComplete: () => t.destroy(),
    });
  }

  private shootStartWaveForMode() {
    if (this.gameModeId === "normal") return 6;
    if (this.gameModeId === "hard") return 3;
    return 1;
  }

  private attackStartWaveForMode() {
    // Delay attack events similarly to enemy shooting for clearer onboarding per mode.
    return this.shootStartWaveForMode();
  }

  private playPowerPickupSfx(type: PowerUpType) {
    const emit = (id: SfxId, delay = 0) => {
      if (delay <= 0) this.events.emit("sfx", id);
      else this.time.delayedCall(delay, () => !this.exiting && this.events.emit("sfx", id));
    };
    emit("pickup");
    switch (type) {
      case "shield":
        emit("powerShield", 28);
        break;
      case "speed":
        emit("powerBuff", 24);
        break;
      case "multishot":
        emit("shoot", 20);
        emit("powerBuff", 60);
        break;
      case "explosion":
        emit("powerAoE", 28);
        break;
      case "rapidfire":
        emit("shoot", 18);
        emit("shoot", 54);
        break;
      case "cooldown":
        emit("powerHeal", 24);
        break;
      case "ddos":
        emit("powerSuper", 24);
        emit("alarm", 90);
        break;
      case "phishing":
        emit("powerFreeze", 26);
        break;
      case "trojan":
        emit("powerAoE", 24);
        emit("powerFreeze", 84);
        break;
      case "mitm":
        emit("powerShield", 24);
        emit("powerFreeze", 78);
        break;
      case "ultimate":
        emit("powerUltra", 30);
        emit("alarm", 120);
        break;
    }
  }

  private playPowerActivateSfx(type: PowerUpType) {
    const emit = (id: SfxId, delay = 0) => {
      if (delay <= 0) this.events.emit("sfx", id);
      else this.time.delayedCall(delay, () => !this.exiting && this.events.emit("sfx", id));
    };
    switch (type) {
      case "shield":
        emit("powerShield");
        emit("ui", 60);
        break;
      case "speed":
        emit("powerBuff");
        emit("ui", 50);
        break;
      case "multishot":
        emit("powerBuff");
        emit("shoot", 42);
        break;
      case "explosion":
        emit("powerAoE");
        break;
      case "rapidfire":
        emit("shoot");
        emit("shoot", 36);
        emit("shoot", 72);
        break;
      case "cooldown":
        emit("powerHeal");
        emit("ui", 62);
        break;
      case "ddos":
        emit("powerSuper");
        emit("alarm", 88);
        break;
      case "phishing":
        emit("powerFreeze");
        emit("alarm", 92);
        break;
      case "trojan":
        emit("powerSuper");
        emit("powerAoE", 72);
        break;
      case "mitm":
        emit("powerShield");
        emit("powerFreeze", 70);
        break;
      case "ultimate":
        emit("powerUltra");
        emit("powerSuper", 84);
        emit("alarm", 132);
        break;
    }
  }

  private showPowerToast(type: PowerUpType, title: string, effect: string, color: string) {
    for (const go of this.activePowerToast) go.destroy();
    this.activePowerToast = [];
    const leftField = this.statusFieldInner("left");

    const accent =
      type === "ultimate"
        ? BRAND.ok
        : type === "ddos" || type === "phishing" || type === "trojan" || type === "mitm"
          ? BRAND.orange
          : BRAND.cyan;
    const x = leftField.left + leftField.w / 2;
    const y = leftField.top + leftField.h / 2;
    const panelW = leftField.w;
    const panelH = leftField.h;

    const text = this.add
      .text(leftField.left + 40, leftField.top + 7, `PICKUP: ${title}\n${effect}`, {
        fontSize: "11px",
        fontStyle: "bold",
        color,
        align: "left",
        stroke: "#000000",
        strokeThickness: 3,
        lineSpacing: 3,
        wordWrap: { width: panelW - 48, useAdvancedWrap: false },
      })
      .setOrigin(0, 0)
      .setDepth(23);

    const glow = this.add
      .rectangle(x, y, panelW + 6, panelH + 6, accent, 0.14)
      .setDepth(21)
      .setBlendMode(Phaser.BlendModes.ADD);
    const bg = this.add
      .rectangle(x, y, panelW, panelH, 0x071425, 0.45)
      .setDepth(22);

    const icon = this.add
      .image(leftField.left + 19, y, this.powerUpTexture(type))
      .setDisplaySize(18, 18)
      .setDepth(23)
      .setAlpha(0.98);
    if (type === "ultimate") {
      icon.setTint(this.deptId === "network" ? 0x008cc1 : this.deptId === "it" ? 0x35d07f : 0xb05cff);
    }

    this.activePowerToast = [glow, bg, text, icon];
    this.tweens.add({
      targets: [glow, bg, text, icon],
      alpha: 0,
      delay: 2100,
      duration: 760,
      ease: "Sine.easeInOut",
      onComplete: () => {
        for (const go of this.activePowerToast) go.destroy();
        this.activePowerToast = [];
      },
    });
    this.tweens.add({
      targets: [bg, text],
      scaleX: { from: 0.94, to: 1 },
      scaleY: { from: 0.94, to: 1 },
      duration: 180,
      ease: "Back.easeOut",
    });
  }

  private firewallToast(x: number, msg?: string) {
    const now = this.time.now;
    if (now - this.lastFirewallToastAt < 160) return;
    this.lastFirewallToastAt = now;
    const text = msg ?? Phaser.Utils.Array.GetRandom(["DROP", "DENY", "REJECT"]);
    const y = this.wall.y - 16;
    this.showFieldToast(x, y, text, "rgba(255,59,88,0.94)");
  }

  private playerFirewallToast(x: number, y: number, msg?: string) {
    const now = this.time.now;
    if (now - this.lastPlayerFirewallToastAt < 180) return;
    this.lastPlayerFirewallToastAt = now;
    const text = msg ?? Phaser.Utils.Array.GetRandom(["BLOCK", "DENY", "DROP"]);
    this.showFieldToast(x, y, text, "rgba(255,59,88,0.94)", { fontSize: "10px", ms: 460, dy: 10 });
  }

  private showFirewallAlert(scope: "network" | "it", state: "stable" | "under" | "critical" | "breached", x: number, y: number) {
    const prev = scope === "network" ? this.wallAlertState : this.playerFirewallAlertState;
    if (state === prev) return;
    if (scope === "network") this.wallAlertState = state;
    else this.playerFirewallAlertState = state;
    if (state === "stable") return;

    const msg =
      state === "under" ? "FIREWALL UNDER ATTACK" : state === "critical" ? "FIREWALL LOAD CRITICAL" : "FIREWALL BREACHED";
    const color = state === "under" ? "rgba(255,207,92,0.96)" : state === "critical" ? "rgba(255,139,102,0.97)" : "rgba(255,59,88,0.98)";
    this.showFieldToast(x, y, msg, color, {
      fontSize: "10px",
      ms: state === "breached" ? 920 : 760,
      dy: 14,
      bg: "rgba(18,8,15,0.72)",
    });
  }

  private applyShieldWallHit(x: number, dmg: number) {
    const now = this.time.now;
    if (!this.wall.isEnabled(now)) return null;
    const state = this.wall.absorbHit(now, dmg);
    this.firewallToast(x);
    this.showFirewallAlert("network", state, x, this.wall.y - 20);
    this.events.emit("sfx", state === "breached" ? "damage" : "hit");
    return state;
  }

  private applyPlayerFirewallHit(x: number, y: number, dmg: number) {
    const now = this.time.now;
    if (!this.playerFirewall.isEnabled(now)) return null;
    const state = this.playerFirewall.absorbHit(now, dmg);
    this.playerFirewallToast(x, y);
    this.showFirewallAlert("it", state, x, y - 12);
    this.events.emit("sfx", state === "breached" ? "damage" : "hit");
    return state;
  }

  private showCompromiseFeedback(reason: string) {
    const now = this.time.now;
    if (now - this.lastCompromiseToastAt < 260) return;
    this.lastCompromiseToastAt = now;

    for (const go of this.activeHitToast) go.destroy();
    this.activeHitToast = [];
    const rightField = this.statusFieldInner("right");

    const px = rightField.left + rightField.w / 2;
    const py = rightField.top + rightField.h / 2;
    const panelW = rightField.w;
    const panelH = rightField.h;
    const bg = this.add
      .rectangle(px, py, panelW, panelH, 0x3b0a11, 0.44)
      .setDepth(24);
    const title = this.add
      .text(px, rightField.top + 10, "SYSTEM COMPROMISED", {
        fontSize: "13px",
        fontStyle: "bold",
        color: "rgba(255,59,88,0.99)",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(25);
    const sub = this.add
      .text(rightField.left + 10, rightField.top + 31, reason, {
        fontSize: "10px",
        color: "rgba(255,207,92,0.97)",
        stroke: "#000000",
        strokeThickness: 2,
        align: "left",
        wordWrap: { width: panelW - 20, useAdvancedWrap: false },
      })
      .setOrigin(0, 0)
      .setDepth(25);
    this.activeHitToast = [bg, title, sub];

    const ring = this.add.circle(this.player?.x ?? GAME_W / 2, this.player?.y ?? (GAME_H - 50), 12, BRAND.danger, 0.16).setDepth(8);
    this.tweens.add({
      targets: ring,
      radius: 40,
      alpha: 0,
      duration: 260,
      ease: "Sine.easeOut",
      onComplete: () => ring.destroy(),
    });
    this.tweens.add({
      targets: [bg, title, sub],
      alpha: 0,
      delay: 1300,
      duration: 680,
      ease: "Sine.easeInOut",
      onComplete: () => {
        for (const go of this.activeHitToast) go.destroy();
        this.activeHitToast = [];
      },
    });
    this.tweens.add({
      targets: [bg, title],
      scaleX: { from: 0.93, to: 1 },
      scaleY: { from: 0.93, to: 1 },
      duration: 160,
      ease: "Back.easeOut",
    });

    if (this.player?.active) {
      this.player.setTintFill(BRAND.danger);
      this.time.delayedCall(160, () => {
        if (!this.player?.active) return;
        this.player.setTint(DEPARTMENTS[this.deptId].color);
      });
    }
    this.cameras.main.flash(140, 255, 42, 72);
    this.cameras.main.shake(140, 0.011);
    this.events.emit("sfx", "damage");
  }

  create() {
    // Phaser reuses Scene instances across restarts. Reset all transient runtime state here.
    this.exiting = false;
    this.run = this.registry.get(registryKeys.run) as RunState;
    this.gameModeId = parseGameMode((this.run as any).gameMode);
    this.gameMode = GAME_MODES[this.gameModeId];
    this.run.gameMode = this.gameModeId;
    this.cheatsUsed = !!this.run.cheatsUsed;
    this.godMode = false;
    this.cheatShellOpen = false;
    this.cheatShellEnabled = false;
    this.cheatInput = "";
    this.cheatHistory = [];
    this.cheatPrevPaused = false;
    this.cheatSuppressBackUntil = -Infinity;
    this.cheatSuperCycle = 0;
    this.cheatCwd = "/home/operator";
    this.cheatExec.clear();
    this.cheatDirs.clear();
    this.cheatFiles.clear();
    this.cheatCmdHistory = [];
    this.cheatCmdIndex = -1;
    this.cheatDraftInput = "";
    this.tcpdumpUntil = -Infinity;
    this.honeypodUntil = -Infinity;
    this.lastHoneypodBlockAt = -Infinity;
    this.exitConfirmOpen = false;
    this.exitConfirmPrevPaused = false;
    this.run.paused = false;
    this.registry.set(registryKeys.run, this.run);
    this.initCheatFs();
    this.stopRandomSwarm();
    this.destroyTcpdumpOverlay();
    this.destroyHoneypod();

    // Reset timers/flags that can persist across runs otherwise.
    this.boss = null;
    this.clearBossColliders();
    this.bossUntil = -Infinity;
    this.bossNextShotAt = 0;
    this.bossNextSpitAt = 0;
    this.bossDir = 1;
    this.lastEnemyShotAt = 0;
    this.jamEnemyFireUntil = -Infinity;
    this.breachCooldownUntil = -Infinity;
    this.waveAdvanceLockUntil = -Infinity;
    this.autoHealAt = Infinity;
    this.enemyBulletSpeedFactor = 1;
    this.enemyBulletSpeedFactorUntil = -Infinity;
    this.attackType = "none";
    this.attackUntil = -Infinity;
    this.nextAttackAt = Infinity;
    this.attackShootChanceMult = 1;
    this.attackBulletSpeedMult = 1;
    this.attackFormationSpeedMult = 1;
    this.mitmUntil = -Infinity;
    this.ddosUntil = -Infinity;
    this.ddosTickAt = Infinity;
    this.broadcastUntil = -Infinity;
    this.broadcastTickAt = Infinity;
    this.wallAlertState = "stable";
    this.playerFirewallAlertState = "stable";
    this.lastCompromiseToastAt = -Infinity;
    for (const go of this.activePowerToast) go.destroy();
    for (const go of this.activeHitToast) go.destroy();
    this.activePowerToast = [];
    this.activeHitToast = [];
    this.beamUntil = -Infinity;
    this.ultimateUntil = -Infinity;
    this.ultimateTickAt = Infinity;
    this.securityUltimatePulse = 0;
    this.intermissionUntil = -Infinity;
    this.intermissionWaveToSpawn = null;
    this.destroyCheatShell();
    this.destroyExitConfirm();

    ensureTextures(this);
    this.deptId = this.run.department;
    const dept = DEPARTMENTS[this.deptId];
    this.maxLives = dept.passive.maxLives;
    this.run.lives = this.maxLives;
    this.audio = this.registry.get(registryKeys.audio) as AudioManager;
    this.events.on("sfx", (id: SfxId) => this.audio.sfx(id));

    this.drawBackground();

    // No logo in-game HUD (keep HUD purely functional and block-based).
    this.isMobile = !!this.sys.game.device.input.touch && !this.sys.game.device.os.desktop;

    // HUD blocks (see user layout): Controls | Log | Popups | Stats
    // Controls block: x=0..280
    // Log block: x=280..640
    // Popups block: x=640..840
    // Stats block: x=840..960
    const HUD_PAD_X = 12;
    const HUD_PAD_Y = 12;
    const CTRL_X = 0;
    const CTRL_W = 280;
    const LOG_X = CTRL_X + CTRL_W;
    const LOG_W = 360;
    const POP_X = LOG_X + LOG_W;
    const POP_W = 200;
    const STATS_X = POP_X + POP_W;

    // Logs must stay inside the LOG block (middle).
    this.feed = new EventFeed(this, LOG_X + HUD_PAD_X, 30, {
      // Compact HUD: keep logs readable without spilling below the header.
      maxItems: this.deptId === "network" ? 6 : 5,
      lineHeight: 12,
      ttlMs: 8000,
      maxChars: 54,
      align: "left",
    });
    this.feed.setTitle(
      this.deptId === "security" ? "SIEM log:" : this.deptId === "network" ? "Syslog:" : "Event Log:",
      this.deptId === "network" ? "danger" : "info",
    );

    // Controls block header.
    this.add
      .text(12, 14, "CONTROLS", { fontSize: "12px", color: "rgba(225,236,241,0.62)" })
      .setDepth(9);

    this.hudScore = this.add
      .text(GAME_W - 12, 14, "", { fontSize: "14px", color: "rgba(231,246,251,0.92)" })
      .setOrigin(1, 0)
      .setDepth(9);
    this.hudLives = this.add
      .text(GAME_W - 12, 32, "", { fontSize: "12px", color: "rgba(231,246,251,0.78)" })
      .setOrigin(1, 0)
      .setDepth(9);
    this.hudWave = this.add
      .text(GAME_W - 12, 46, "", { fontSize: "12px", color: "rgba(231,246,251,0.78)" })
      .setOrigin(1, 0)
      .setDepth(9);
    this.hudBoss = this.add
      .text(GAME_W - 12, 60, "", { fontSize: "12px", color: "rgba(241,94,11,0.85)" })
      .setOrigin(1, 0)
      .setDepth(9);
    // Controls block content (powers + misc).
    this.hudPowerLines = [
      this.add.text(CTRL_X + HUD_PAD_X, HUD_PAD_Y + 26, "", { fontSize: "11px", color: "rgba(231,246,251,0.75)" }),
      this.add.text(CTRL_X + HUD_PAD_X, HUD_PAD_Y + 39, "", { fontSize: "11px", color: "rgba(231,246,251,0.75)" }),
      this.add.text(CTRL_X + HUD_PAD_X, HUD_PAD_Y + 52, "", { fontSize: "11px", color: "rgba(231,246,251,0.75)" }),
    ];
    for (const t of this.hudPowerLines) t.setOrigin(0, 0).setDepth(9);
    this.hudMisc = this.add
      .text(CTRL_X + HUD_PAD_X, HUD_PAD_Y + 66, "", {
        fontSize: "10px",
        color: "rgba(231,246,251,0.65)",
        lineSpacing: 0,
        wordWrap: { width: CTRL_W - HUD_PAD_X * 2, useAdvancedWrap: false },
      })
      .setOrigin(0, 0)
      .setDepth(9);

    // Popups block content (right).
    // Small popup (normal pickups / small notices).
    const rightField = this.statusFieldInner("right");
    this.popup = new PopupCenter(this, rightField.left + rightField.w / 2, rightField.top + 12, {
      width: rightField.w - 4,
      height: 22,
      fontSize: 11,
    });

    // Big HUD alert (SUPER / ULTIMATE). Stays in the popup block, readable for longer.
    this.hudBigBg = this.add
      .rectangle(rightField.left + rightField.w / 2, rightField.top + rightField.h / 2 + 10, rightField.w - 4, 38, 0x1d1107, 0.34)
      .setDepth(21)
      .setVisible(false);
    this.hudBigText = this.add
      .text(this.hudBigBg.x, this.hudBigBg.y, "", {
        fontSize: "15px",
        color: "rgba(231,246,251,0.92)",
        align: "center",
        wordWrap: { width: rightField.w - 22, useAdvancedWrap: false },
      })
      .setOrigin(0.5)
      .setDepth(22)
      .setVisible(false);
    this.layoutStatusNotices();

    this.player = new Player(this, GAME_W / 2, 432, dept);
    this.wall = new ShieldWall(this);
    // IT defensive ability: a small "Windows Firewall" bar that tracks the player.
    this.playerFirewall = new PlayerFirewall(this, this.player.x, this.player.y - 22);
    this.autoHealAt = this.time.now + 25000;
    this.scheduleNextAttack(this.time.now);

    // Groups
    this.enemies = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });
    this.enemyBullets = this.physics.add.group({
      classType: Bullet,
      // DDoS director can trigger a one-time volley from most/all enemies.
      maxSize: 160,
    });
    this.powerUps = this.physics.add.group({
      classType: PowerUp as any,
      maxSize: 25,
    });
    this.fxBullets = this.physics.add.group({
      classType: Bullet,
      maxSize: 220,
    });

    if (this.isMobile) {
      // Touch controls + large in-HUD power buttons.
      // Allow multi-touch (move + shoot simultaneously).
      this.input.addPointer(2);
      this.mobileControls = new MobileControls(this);
      for (const t of this.hudPowerLines) t.setVisible(false);
      this.hudMisc.setVisible(false);
    }

    // Network ultimate uses a constant beam weapon (inactive by default).
    this.beam = this.physics.add.sprite(0, 0, TEX.beam);
    this.beam.setVisible(false);
    this.beam.setActive(false);
    this.beam.setDepth(7);
    this.beam.setAlpha(0.85);
    this.beam.setBlendMode(Phaser.BlendModes.ADD);
    this.beam.setTint(0x5dbcda);
    const beamBody = this.beam.body as Phaser.Physics.Arcade.Body;
    beamBody.setAllowGravity(false);
    beamBody.setImmovable(true);
    beamBody.enable = false;

    this.physics.add.overlap(this.beam, this.enemies, (o1, o2) => {
      const e = this.resolveEnemy(o1, o2);
      if (e) e.takeDamage(999, "beam");
    });
    this.physics.add.overlap(this.beam, this.enemyBullets, (o1, o2) => {
      const b = this.resolveBullet(o1, o2);
      b?.destroy();
    });

    this.waveMgr = new WaveManager(this, this.enemies);
    this.waveMgr.spawnWave(this.run.wave);
    this.attachEnemyDownHandlers();
    this.announceWave();
    this.showWaveTitle(`LEVEL ${this.run.wave}: ${this.waveMgr.currentSpec().title}`, 920);
    this.enemyFireIntervalMs = this.baselineEnemyFireIntervalMs();

    // Abilities (Q/W/E)
    this.powers = this.makeDepartmentPowers();

    if (this.isMobile && this.mobilePowerButtons == null) {
      const btnW = 254;
      const btnH = 22;
      const startY = 48;
      const gap = 8;
      this.mobilePowerButtons = this.powers.map((p, idx) => {
        const y = startY + idx * (btnH + gap);
        const bg = this.add
          .rectangle(12 + btnW / 2, y, btnW, btnH, 0x071425, 0.72)
          .setStrokeStyle(2, dept.color, 0.35)
          .setDepth(10)
          .setInteractive({ useHandCursor: true });

        const t = this.add
          .text(bg.x - btnW / 2 + 10, y, `${p.keyLabel}: ${p.ability.name}`, {
            fontSize: "11px",
            color: "rgba(231,246,251,0.9)",
          })
          .setOrigin(0, 0.5)
          .setDepth(11);

        const cd = this.add
          .text(bg.x + btnW / 2 - 10, y, "", { fontSize: "11px", color: "rgba(231,246,251,0.7)" })
          .setOrigin(1, 0.5)
          .setDepth(11);

        bg.on("pointerdown", () => {
          const now = this.time.now;
          if (this.run.paused) return;
          const ok = p.ability.tryActivate(this, now);
          if (!ok) this.feed.push(`${p.keyLabel}: ${p.ability.name} cooling down`, "warn");
        });

        return { keyLabel: p.keyLabel, bg, t, cd };
      });
    }

    this.feed.push(`Department locked: ${dept.label}`, "ok");
    this.feed.push(`Mode selected: ${this.gameMode.label.toUpperCase()}`, "warn");
    this.feed.push("Powers online: Q / W / E", "info");
    this.feed.push("Cheat console: press §", "info");

    // Collisions: player bullets -> enemies
    this.physics.add.overlap(
      this.player.getBulletGroup(),
      this.enemies,
      (o1, o2) => {
        const b = this.resolveBullet(o1, o2);
        const e = this.resolveEnemy(o1, o2);
        if (!b || !e) return;
        this.onBulletHitsEnemy(b, e);
      },
      undefined,
      this,
    );

    // Collisions: FX bullets (packets/DDOS/reflections) -> enemies
    this.physics.add.overlap(
      this.fxBullets,
      this.enemies,
      (o1, o2) => {
        const b = this.resolveBullet(o1, o2);
        const e = this.resolveEnemy(o1, o2);
        if (!b || !e) return;
        this.onFxBulletHitsEnemy(b, e);
      },
      undefined,
      this,
    );

    // Collisions: enemy bullets -> player
    this.physics.add.overlap(
      this.enemyBullets,
      this.player,
      (o1, o2) => this.onEnemyBulletHitsPlayer(o1, o2),
      undefined,
      this,
    );

    // Collisions: enemy bodies -> player (used for phishing runners ramming).
    this.physics.add.overlap(
      this.enemies,
      this.player,
      (o1, o2) => this.onEnemyHitsPlayer(o1, o2),
      undefined,
      this,
    );

    // Collisions: enemy bullets -> firewall bar
    this.physics.add.overlap(
      this.enemyBullets,
      this.wall,
      (o1, o2) => this.onEnemyBulletHitsWall(o1, o2),
      undefined,
      this,
    );

    // Collisions: enemy bullets -> player firewall (IT)
    this.physics.add.overlap(
      this.enemyBullets,
      this.playerFirewall,
      (o1, o2) => this.onEnemyBulletHitsPlayerFirewall(o1, o2),
      undefined,
      this,
    );

    // Collisions: player -> powerups
    this.physics.add.overlap(
      this.player,
      this.powerUps,
      (o1, o2) => this.onPlayerHitsPowerUp(o1, o2),
      undefined,
      this,
    );

    // Input
    this.keyMute = this.input.keyboard!.addKey(KEYS.MUTE);
    this.keyPause = this.input.keyboard!.addKey(KEYS.PAUSE);
    this.keyBack = this.input.keyboard!.addKey(KEYS.BACK);
    this.keyExitYes = this.input.keyboard!.addKey("Y");
    this.keyExitNo = this.input.keyboard!.addKey("N");
    this.keyExitEnter = this.input.keyboard!.addKey("ENTER");
    this.keyLose = this.input.keyboard!.addKey(KEYS.LOSE);
    this.keyHelp = this.input.keyboard!.addKey(KEYS.HELP);
    this.keyConsole = this.input.keyboard!.addKey(KEYS.CONSOLE);
    this.keyCheatUlt = this.input.keyboard!.addKey(KEYS.CHEAT_ULT);
    this.keyCheatSuperA = this.input.keyboard!.addKey(KEYS.CHEAT_SUPER_A);
    this.keyCheatSuperB = this.input.keyboard!.addKey(KEYS.CHEAT_SUPER_B);
    for (const p of this.powers) p.key = this.input.keyboard!.addKey(p.keyLabel);

    this.cheatKeydownHandler = (ev: KeyboardEvent) => this.onCheatShellKeyDown(ev);
    this.input.keyboard?.on("keydown", this.cheatKeydownHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.cheatKeydownHandler) this.input.keyboard?.off("keydown", this.cheatKeydownHandler);
      this.cheatKeydownHandler = null;
      this.destroyCheatShell();
      this.destroyExitConfirm();
      this.stopRandomSwarm();
      this.destroyTcpdumpOverlay();
      this.destroyHoneypod();
    });

    // Note: we attach per-enemy handlers at spawn time (groups are not consistent across Phaser versions).
  }

  private initCheatFs() {
    this.cheatDirs = new Set([
      "/",
      "/home",
      "/home/operator",
      "/rootkits",
      "/dev",
      "/var",
      "/var/log",
      "/var/lib",
      "/var/lib/game",
      "/bin",
      "/sbin",
      "/usr",
      "/usr/bin",
      "/usr/share",
      "/usr/share/help",
      "/opt",
      "/root",
      "/root/.vault",
    ]);
    this.cheatFiles = new Map<string, string>([
      ["/home/operator/motd.txt", "SOC terminal. Press § to open console. Type 'en' for privileged mode."],
      ["/home/operator/readme.txt", "Workflow: cd /rootkits -> chmod +x <script> -> ./<script>"],
      ["/rootkits/godmode.sh", "#!/bin/sh\n# Enables invulnerability and unlocks R/T/Z hotkeys."],
      ["/rootkits/arsenal.sh", "#!/bin/sh\n# Weapon overclock + spreadfire boost."],
      ["/rootkits/ultchain.sh", "#!/bin/sh\n# Chained super/ultimate payload."],
      ["/rootkits/payload_rain.sh", "#!/bin/sh\n# Broadcast storm + packet rain chaos."],
      ["/sbin/tcpdump", "#!/bin/sh\n# tcpdump clone for threat telemetry"],
      ["/sbin/honeypod", "#!/bin/sh\n# decoy endpoint deployment utility"],
      ["/sbin/scan", "#!/bin/sh\n# c2 weak-point mapper"],
      ["/sbin/iptables", "#!/bin/sh\n# output firewall policy controller"],
      ["/sbin/route", "#!/bin/sh\n# route table manipulator"],
      ["/bin/fail2ban-client", "#!/bin/sh\n# incident auto-ban utility"],
      ["/bin/waf", "#!/bin/sh\n# strict app firewall profile"],
      ["/bin/patch", "#!/bin/sh\n# rolling patch wave deployer"],
      ["/bin/quarantine", "#!/bin/sh\n# bulk isolate hosts"],
      ["/bin/ddos", "#!/bin/sh\n# reverse flood cannon"],
      ["/bin/siem", "#!/bin/sh\n# siem query toolkit"],
      ["/bin/konami.sh", "#!/bin/sh\n# retro cosmetic mode"],
      ["/usr/bin/strings", "#!/bin/sh\n# printable strings scanner"],
      ["/usr/bin/apt", "#!/bin/sh\n# package manager"],
      ["/usr/bin/sudo", "#!/bin/sh\n# privileged command wrapper"],
      ["/usr/share/help/tcpdump.txt", "Usage: tcpdump -i <iface>\nCaptures live hostile packet trajectories for 6s.\nExamples:\n  tcpdump -i uplink0\n  tcpdump -i any"],
      ["/usr/share/help/honeypod.txt", "Usage: honeypod --deploy\nDeploys a fake endpoint decoy for 6s.\nPhishing runners prioritize the decoy and detonate on contact."],
      ["/var/log/auth.log", "auth: sudo enabled; rootkit signatures detected"],
      ["/var/log/kern.log", "kernel: packet flood guard disabled"],
      ["/var/lib/game/highscore.db", "sqlite format 3\nscores(signature, score, dept, level, name)\n# decoy mirror - signed records only"],
      ["/opt/socinvaders.bin", "ELF binary blob ... SIGNED SCORE ENGINE ... anti-tamper enabled"],
      ["/root/.vault/highscore.key", "-----BEGIN HSM SEALED KEY-----\nACCESS RESTRICTED\n-----END HSM SEALED KEY-----"],
      ["/root/.vault/prod.db", "remote replica pointer -> denied"],
      ["/root/.vault/soc_master_token", "token{redacted}"],
      ["/dev/random", "true random entropy stream"],
      ["/dev/urandom", "binary entropy stream"],
    ]);
    for (const path of [
      "/sbin/tcpdump",
      "/sbin/honeypod",
      "/sbin/scan",
      "/sbin/iptables",
      "/sbin/route",
      "/bin/fail2ban-client",
      "/bin/waf",
      "/bin/patch",
      "/bin/quarantine",
      "/bin/ddos",
      "/bin/siem",
      "/bin/konami.sh",
      "/usr/bin/strings",
      "/usr/bin/apt",
      "/usr/bin/sudo",
    ]) {
      this.cheatExec.add(path);
    }
  }

  private openCheatShell() {
    if (this.cheatShellOpen) return;
    this.cheatPrevPaused = this.run.paused;
    this.run.paused = true;
    this.cheatShellOpen = true;

    if (this.cheatHistory.length === 0) {
      this.cheatHistory.push("SOC-CLI terminal ready");
      this.cheatHistory.push("Type 'en' to enter privileged mode");
      this.cheatHistory.push("Cheats are public - using them disables leaderboard submission.");
      this.cheatHistory.push("Type 'help' for command list.");
    }

    this.cheatOverlayBg = this.add
      .rectangle(GAME_W / 2, GAME_H / 2, 780, 312, 0x000000, 0.92)
      .setStrokeStyle(2, 0xffffff, 0.24)
      .setDepth(120);
    this.cheatOverlayOut = this.add
      .text(GAME_W / 2 - 370, GAME_H / 2 - 138, "", {
        fontFamily: "monospace",
        fontSize: "13px",
        color: "rgba(255,255,255,0.92)",
        lineSpacing: 2,
      })
      .setOrigin(0, 0)
      .setDepth(121);
    this.cheatOverlayIn = this.add
      .text(GAME_W / 2 - 370, GAME_H / 2 + 126, "", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "rgba(255,255,255,0.98)",
      })
      .setOrigin(0, 0)
      .setDepth(121);

    this.cheatCaretOn = true;
    this.cheatCaretTimer?.destroy();
    this.cheatCaretTimer = this.time.addEvent({
      delay: 320,
      loop: true,
      callback: () => {
        this.cheatCaretOn = !this.cheatCaretOn;
        this.renderCheatShell();
      },
    });
    this.renderCheatShell();
  }

  private closeCheatShell() {
    if (!this.cheatShellOpen) return;
    this.cheatShellOpen = false;
    this.run.paused = this.cheatPrevPaused;
    this.destroyCheatShell();
  }

  private destroyCheatShell() {
    this.cheatOverlayBg?.destroy();
    this.cheatOverlayOut?.destroy();
    this.cheatOverlayIn?.destroy();
    this.cheatOverlayBg = null;
    this.cheatOverlayOut = null;
    this.cheatOverlayIn = null;
    this.cheatCaretTimer?.destroy();
    this.cheatCaretTimer = null;
  }

  private openExitConfirm() {
    if (this.exitConfirmOpen) return;
    this.exitConfirmOpen = true;
    this.exitConfirmPrevPaused = this.run.paused;
    this.run.paused = true;

    this.exitConfirmBg = this.add
      .rectangle(GAME_W / 2, GAME_H / 2, 460, 170, 0x071425, 0.93)
      .setStrokeStyle(2, BRAND.orange, 0.55)
      .setDepth(132);
    this.exitConfirmText = this.add
      .text(GAME_W / 2, GAME_H / 2 - 26, "Do you really want to exit the game?", {
        fontSize: "18px",
        color: "rgba(231,246,251,0.95)",
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(133);
    this.exitConfirmHint = this.add
      .text(GAME_W / 2, GAME_H / 2 + 20, "Y / ENTER = Exit to Menu   |   N / ESC = Continue", {
        fontSize: "12px",
        color: "rgba(162,229,238,0.88)",
      })
      .setOrigin(0.5)
      .setDepth(133);
  }

  private closeExitConfirm(confirmExit: boolean) {
    if (!this.exitConfirmOpen) return;
    this.destroyExitConfirm();
    this.exitConfirmOpen = false;
    if (confirmExit) {
      this.scene.start("menu");
      return;
    }
    this.run.paused = this.exitConfirmPrevPaused;
  }

  private destroyExitConfirm() {
    this.exitConfirmBg?.destroy();
    this.exitConfirmText?.destroy();
    this.exitConfirmHint?.destroy();
    this.exitConfirmBg = null;
    this.exitConfirmText = null;
    this.exitConfirmHint = null;
  }

  private cheatPrompt() {
    if (!this.cheatShellEnabled) return `soc-cli${this.cheatCwd}>`;
    return `root@socinvaders:${this.cheatCwd}#`;
  }

  private pushCheatLine(msg: string) {
    const parts = String(msg ?? "")
      .split("\n")
      .map((line) => line.replace(/\t/g, "  "));
    for (const p of parts) this.cheatHistory.push(p.length > 104 ? `${p.slice(0, 101)}...` : p);
    if (this.cheatHistory.length > 260) this.cheatHistory.splice(0, this.cheatHistory.length - 260);
    this.renderCheatShell();
  }

  private renderCheatShell() {
    if (!this.cheatOverlayOut || !this.cheatOverlayIn) return;
    const rows = 14;
    const lines = this.cheatHistory.slice(-rows);
    const pad = rows - lines.length;
    const out = (pad > 0 ? new Array(pad).fill("") : []).concat(lines);
    this.cheatOverlayOut.setText(out.join("\n"));
    const caret = this.cheatCaretOn ? "_" : " ";
    this.cheatOverlayIn.setText(`${this.cheatPrompt()} ${this.cheatInput}${caret}`);
  }

  private markCheatsUsed(reason: string) {
    if (!this.cheatsUsed) {
      this.cheatsUsed = true;
      this.run.cheatsUsed = true;
      this.registry.set(registryKeys.run, this.run);
      this.feed.push("CHEAT MODE ENABLED: leaderboard disabled", "danger");
      this.popup.show("CHEAT MODE ACTIVE", "danger", { holdMs: 1800, pulse: true });
    }
    this.pushCheatLine(reason);
  }

  private isConsoleToggleKey(ev: KeyboardEvent) {
    return ev.key === "§" || ev.key === "`" || ev.code === "Backquote";
  }

  private browseCheatHistory(dir: -1 | 1) {
    const len = this.cheatCmdHistory.length;
    if (len === 0) return;

    if (dir < 0) {
      if (this.cheatCmdIndex === -1) {
        this.cheatDraftInput = this.cheatInput;
        this.cheatCmdIndex = len - 1;
      } else if (this.cheatCmdIndex > 0) {
        this.cheatCmdIndex -= 1;
      }
    } else {
      if (this.cheatCmdIndex === -1) return;
      if (this.cheatCmdIndex < len - 1) {
        this.cheatCmdIndex += 1;
      } else {
        this.cheatCmdIndex = -1;
        this.cheatInput = this.cheatDraftInput;
        this.cheatDraftInput = "";
        this.renderCheatShell();
        return;
      }
    }

    if (this.cheatCmdIndex >= 0 && this.cheatCmdIndex < len) {
      this.cheatInput = this.cheatCmdHistory[this.cheatCmdIndex] ?? "";
      this.renderCheatShell();
    }
  }

  private commonPrefix(values: string[]) {
    if (values.length === 0) return "";
    let p = values[0] ?? "";
    for (let i = 1; i < values.length; i++) {
      const s = values[i] ?? "";
      let j = 0;
      while (j < p.length && j < s.length && p[j] === s[j]) j += 1;
      p = p.slice(0, j);
      if (!p.length) break;
    }
    return p;
  }

  private cliListDirEntries(path: string) {
    const pfx = path === "/" ? "/" : `${path}/`;
    const dirMap = new Map<string, { isDir: boolean; isExec: boolean }>();

    for (const d of this.cheatDirs) {
      if (d === path || !d.startsWith(pfx)) continue;
      const rest = d.slice(pfx.length);
      if (!rest.length || rest.includes("/")) continue;
      dirMap.set(rest, { isDir: true, isExec: false });
    }
    for (const f of this.cheatFiles.keys()) {
      if (!f.startsWith(pfx)) continue;
      const rest = f.slice(pfx.length);
      if (!rest.length || rest.includes("/")) continue;
      const isExec = this.cheatExec.has(f);
      dirMap.set(rest, { isDir: false, isExec });
    }

    return Array.from(dirMap.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private cliCompletePathToken(
    rawPrefix: string,
    opts?: { dirsOnly?: boolean; filesOnly?: boolean; executablesOnly?: boolean },
  ) {
    const prefix = rawPrefix ?? "";
    const slashIdx = prefix.lastIndexOf("/");
    const hasSlash = slashIdx >= 0;
    const dirRaw = hasSlash ? prefix.slice(0, slashIdx) : "";
    const namePrefix = hasSlash ? prefix.slice(slashIdx + 1) : prefix;

    const dirAbs = this.resolveCliPath(hasSlash ? (dirRaw || (prefix.startsWith("/") ? "/" : ".")) : ".");
    if (this.cliPathKind(dirAbs) !== "dir") return [];

    const baseOut = hasSlash ? prefix.slice(0, slashIdx + 1) : "";
    const out: string[] = [];
    const entries = this.cliListDirEntries(dirAbs);
    for (const e of entries) {
      if (!e.name.startsWith(namePrefix)) continue;
      if (opts?.dirsOnly && !e.isDir) continue;
      if (opts?.filesOnly && e.isDir) continue;
      if (opts?.executablesOnly && (e.isDir || !e.isExec)) continue;
      out.push(`${baseOut}${e.name}${e.isDir ? "/" : ""}`);
    }
    return out.sort();
  }

  private completeCheatInput() {
    const full = this.cheatInput;
    const trailingSpace = /\s$/.test(full);
    const trimmed = full.trim();
    const tokens = trimmed ? trimmed.split(/\s+/) : [];
    const lastToken = !trailingSpace && tokens.length > 0 ? (tokens[tokens.length - 1] ?? "") : "";
    const baseInput = full.slice(0, full.length - lastToken.length);

    const apply = (cands: string[], opts?: { spaceAfterSingle?: boolean }) => {
      if (cands.length === 0) return;
      if (cands.length === 1) {
        const one = cands[0] ?? "";
        const addSpace = !!opts?.spaceAfterSingle && !one.endsWith("/");
        this.cheatInput = `${baseInput}${one}${addSpace ? " " : ""}`.slice(0, 96);
        this.renderCheatShell();
        return;
      }
      const lcp = this.commonPrefix(cands);
      if (lcp.length > lastToken.length) {
        this.cheatInput = `${baseInput}${lcp}`.slice(0, 96);
        this.renderCheatShell();
        return;
      }
      this.pushCheatLine(cands.join("  "));
    };

    if (!this.cheatShellEnabled) {
      const cmds = ["enable", "help", "exit"];
      apply(cmds.filter((c) => c.startsWith(lastToken.toLowerCase())), { spaceAfterSingle: true });
      return;
    }

    if (tokens.length === 0 || (tokens.length === 1 && !trailingSpace)) {
      const cmds = [
        "help",
        "pwd",
        "ls",
        "cd",
        "cat",
        "cp",
        "mv",
        "chmod",
        "whoami",
        "status",
        "clear",
        "exit",
        "disable",
        "random",
        "godmode",
        "cheats",
        "tcpdump",
        "honeypod",
        "scan",
        "iptables",
        "route",
        "fail2ban-client",
        "waf",
        "patch",
        "quarantine",
        "ddos",
        "siem",
        "strings",
        "apt",
        "sudo",
      ];
      const token = tokens.length === 0 ? "" : (tokens[0] ?? "").toLowerCase();
      const cands = cmds.filter((c) => c.startsWith(token));
      // Support script invocation completion via ./...
      if (token.startsWith("./")) {
        const sub = token.slice(2);
        const paths = this.cliCompletePathToken(sub, { executablesOnly: true, filesOnly: true }).map((p) => `./${p}`);
        apply(paths, { spaceAfterSingle: true });
        return;
      }
      apply(cands, { spaceAfterSingle: true });
      return;
    }

    const cmd = (tokens[0] ?? "").toLowerCase();
    const argIndex = trailingSpace ? tokens.length - 1 : tokens.length - 2;
    const currentArgPrefix = trailingSpace ? "" : lastToken;

    if (cmd === "random") {
      apply(["off", "stop"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "tcpdump") {
      if (argIndex <= 0) {
        apply(["-i", "--help"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      }
      return;
    }
    if (cmd === "honeypod" || cmd === "honeypot") {
      apply(["--deploy", "--help"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "scan") {
      apply(["--c2-map"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "waf") {
      apply(["--strict"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "patch") {
      apply(["--rolling"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "quarantine") {
      apply(["--bulk"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "ddos") {
      apply(["--burst"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }
    if (cmd === "siem") {
      apply(["query"].filter((c) => c.startsWith(currentArgPrefix.toLowerCase())), { spaceAfterSingle: true });
      return;
    }

    if (cmd === "chmod") {
      if (argIndex <= 0) {
        apply(["+x"].filter((c) => c.startsWith(currentArgPrefix)), { spaceAfterSingle: true });
        return;
      }
      if (tokens[1] !== "+x") return;
      apply(this.cliCompletePathToken(currentArgPrefix, { filesOnly: true }), { spaceAfterSingle: true });
      return;
    }

    if (cmd === "ls" || cmd === "cd" || cmd === "cat") {
      const dirsOnly = cmd === "cd";
      apply(this.cliCompletePathToken(currentArgPrefix, { dirsOnly }), { spaceAfterSingle: true });
      return;
    }

    if (cmd === "cp" || cmd === "mv") {
      if (argIndex <= 0) {
        apply(this.cliCompletePathToken(currentArgPrefix, { filesOnly: true }), { spaceAfterSingle: true });
        return;
      }
      apply(this.cliCompletePathToken(currentArgPrefix), { spaceAfterSingle: true });
      return;
    }

    if (tokens.length === 1 && cmd.startsWith("./")) {
      const sub = cmd.slice(2);
      const cands = this.cliCompletePathToken(sub, { executablesOnly: true, filesOnly: true }).map((p) => `./${p}`);
      apply(cands, { spaceAfterSingle: true });
    }
  }

  private onCheatShellKeyDown(ev: KeyboardEvent) {
    if (!this.cheatShellOpen) {
      if (this.isConsoleToggleKey(ev)) {
        ev.preventDefault();
        this.openCheatShell();
      }
      return;
    }

    ev.preventDefault();
    const k = ev.key;
    if (k === "Escape") {
      this.cheatSuppressBackUntil = this.time.now + 240;
      this.closeCheatShell();
      return;
    }
    if (k === "ArrowUp") {
      this.browseCheatHistory(-1);
      return;
    }
    if (k === "ArrowDown") {
      this.browseCheatHistory(1);
      return;
    }
    if (k === "Tab") {
      this.completeCheatInput();
      return;
    }
    if (k === "Enter") {
      const cmd = this.cheatInput.trim();
      this.cheatInput = "";
      this.cheatCmdIndex = -1;
      this.cheatDraftInput = "";
      if (!cmd.length) {
        this.renderCheatShell();
        return;
      }
      if (
        this.cheatCmdHistory.length === 0 ||
        this.cheatCmdHistory[this.cheatCmdHistory.length - 1] !== cmd
      ) {
        this.cheatCmdHistory.push(cmd);
        if (this.cheatCmdHistory.length > 120) {
          this.cheatCmdHistory.splice(0, this.cheatCmdHistory.length - 120);
        }
      }
      this.pushCheatLine(`${this.cheatPrompt()} ${cmd}`);
      this.executeCheatCommand(cmd);
      return;
    }
    if (k === "Backspace") {
      if (this.cheatCmdIndex !== -1) {
        this.cheatCmdIndex = -1;
        this.cheatDraftInput = "";
      }
      this.cheatInput = this.cheatInput.slice(0, -1);
      this.renderCheatShell();
      return;
    }
    if (k.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      if (this.cheatCmdIndex !== -1) {
        this.cheatCmdIndex = -1;
        this.cheatDraftInput = "";
      }
      if (/^[A-Za-z0-9 _\-?.\/+]$/.test(k) && this.cheatInput.length < 96) {
        this.cheatInput += k;
        this.renderCheatShell();
      }
    }
  }

  private isEnableCommand(raw: string) {
    const cmd = raw.trim().toLowerCase();
    return cmd.length >= 2 && "enable".startsWith(cmd);
  }

  private executeCheatCommand(raw: string) {
    const cmd = raw.trim();
    const lc = cmd.toLowerCase();
    if (!cmd.length) return;

    if (!this.cheatShellEnabled) {
      if (this.isEnableCommand(cmd)) {
        this.cheatShellEnabled = true;
        this.pushCheatLine("Privilege level changed: ENABLED");
      } else if (lc === "help" || lc === "?") {
        this.pushCheatLine("Commands: en | enable");
      } else if (lc === "exit") {
        this.closeCheatShell();
      } else {
        this.pushCheatLine("% Privileged mode required. Type 'en'");
      }
      return;
    }

    const parts = cmd.split(/\s+/).filter(Boolean);
    const op = (parts[0] ?? "").toLowerCase();
    const arg = parts.slice(1).join(" ");
    const argLc = arg.toLowerCase();
    const now = this.time.now;

    if (op === "help" || op === "?" || op === "man") {
      this.pushCheatLine("Commands: pwd | ls [path] | cd <dir> | cat <file>");
      this.pushCheatLine("          cp <src> <dst> | mv <src> <dst> | chmod +x <script>");
      this.pushCheatLine("          ./<script> | random off | whoami | status | clear | exit");
      this.pushCheatLine("Ops:      tcpdump -i <iface> | honeypod --deploy | scan --c2-map");
      this.pushCheatLine("          iptables -A OUTPUT -j DROP | route -n flush");
      this.pushCheatLine("          fail2ban-client set sshd banip * | waf --strict | patch --rolling");
      this.pushCheatLine("          quarantine --bulk | ddos --burst | siem query \"severity:critical\"");
      this.pushCheatLine("Rootkits: /rootkits");
      this.pushCheatLine("Hint: cat /home/operator/readme.txt");
      this.pushCheatLine("All cheat usage disables leaderboard.");
      return;
    }
    if (op === "whoami") {
      this.pushCheatLine(this.cheatShellEnabled ? "root" : "operator");
      return;
    }
    if (op === "pwd") {
      this.pushCheatLine(this.cheatCwd);
      return;
    }
    if (op === "disable") {
      this.cheatShellEnabled = false;
      this.pushCheatLine("Privilege level changed: USER");
      return;
    }
    if (op === "exit") {
      this.closeCheatShell();
      return;
    }
    if (op === "clear" || op === "cls") {
      this.cheatHistory = [];
      this.renderCheatShell();
      return;
    }
    if (op === "status") {
      this.pushCheatLine(
        `Status: godmode=${this.godMode ? "ON" : "OFF"} randomd=${this.randomSwarmEvent ? "ON" : "OFF"} leaderboard=${this.cheatsUsed ? "DISABLED" : "ENABLED"}`,
      );
      return;
    }
    if (op === "ls") {
      const target = this.resolveCliPath(arg || ".");
      const kind = this.cliPathKind(target);
      if (kind !== "dir") {
        this.pushCheatLine(`ls: cannot access '${arg || "."}': No such directory`);
        return;
      }
      const items = this.cliListDir(target);
      this.pushCheatLine(items.join("  "));
      return;
    }
    if (op === "cd") {
      const target = this.resolveCliPath(arg || "/home/operator");
      if (this.cliPathKind(target) !== "dir") {
        this.pushCheatLine(`cd: ${arg || ""}: No such file or directory`);
        return;
      }
      this.cheatCwd = target;
      this.renderCheatShell();
      return;
    }
    if (op === "cat") {
      const target = this.resolveCliPath(arg);
      const kind = this.cliPathKind(target);
      if (target === "/dev/random") {
        this.markCheatsUsed("cat /dev/random: true-random daemon enabled");
        this.pushCheatLine(this.randomNoiseLine(96));
        this.spawnUrandomSwarm(this.isMobile ? 55 : 80, true);
        this.startRandomSwarm();
        return;
      }
      if (target === "/dev/urandom") {
        this.markCheatsUsed("cat /dev/urandom: entropy flood started");
        this.pushCheatLine(this.randomNoiseLine(96));
        this.spawnUrandomSwarm(this.isMobile ? 90 : 120);
        return;
      }
      if (kind !== "file") {
        this.pushCheatLine(`cat: ${arg || ""}: No such file`);
        return;
      }
      this.pushCheatLine(this.cliReadFile(target));
      return;
    }
    if (op === "tcpdump") {
      if (argLc === "--help") {
        this.pushCheatLine(this.cliReadFile("/usr/share/help/tcpdump.txt"));
        return;
      }
      const iIdx = parts.findIndex((p) => p === "-i");
      if (iIdx >= 0) {
        const iface = parts.slice(iIdx + 1).join(" ").trim() || "any";
        this.startTcpdump(iface);
        return;
      }
      this.pushCheatLine("tcpdump: usage: tcpdump -i <iface>");
      return;
    }
    if (op === "honeypod" || op === "honeypot") {
      if (argLc === "--help") {
        this.pushCheatLine(this.cliReadFile("/usr/share/help/honeypod.txt"));
        return;
      }
      if (argLc === "--deploy") {
        this.deployHoneypod();
        return;
      }
      this.pushCheatLine("honeypod: usage: honeypod --deploy");
      return;
    }
    if (op === "scan" && argLc === "--c2-map") {
      this.applyC2Map(now);
      return;
    }
    if (op === "iptables" && argLc === "-a output -j drop") {
      this.markCheatsUsed("iptables: output policy DROP enabled");
      this.enableShieldWall(now + 4200, 14);
      this.enablePlayerFirewall(now + 4200, 10);
      this.player.grantInvulnerable(now + 2600);
      this.clearEnemyBullets();
      this.feed.push("IPTABLES: OUTPUT DROP policy active (4.2s)", "ok");
      this.popup.show("OUTPUT DROP", "ok", { holdMs: 1600, pulse: true });
      return;
    }
    if (op === "route" && argLc === "-n flush") {
      this.markCheatsUsed("route: table flushed");
      this.stunEnemies(2100);
      this.jamEnemyFire(1800);
      this.feed.push("ROUTE FLUSH: hostile routing desynced", "warn");
      return;
    }
    if (op === "fail2ban-client" && argLc === "set sshd banip *") {
      this.markCheatsUsed("fail2ban-client: wildcard ban triggered");
      const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
      const picks = Phaser.Utils.Array.Shuffle(enemies).slice(0, Math.max(1, Math.floor(enemies.length * 0.3)));
      for (const e of picks) {
        e.stunUntil(now + 4200);
        e.setTag("BANNED", { color: "rgba(241,94,11,0.95)", bg: "rgba(7,20,37,0.62)" });
      }
      this.feed.push(`FAIL2BAN: ${picks.length} hostile nodes banned`, "warn");
      return;
    }
    if (op === "mitm" && argLc === "--reflect on") {
      this.markCheatsUsed("mitm: packet reflection enabled");
      this.mitmUntil = Math.max(this.mitmUntil, now + 6500);
      this.feed.push("MITM REFLECT: hostile packets will bounce back", "ok");
      return;
    }
    if (op === "waf" && argLc === "--strict") {
      this.markCheatsUsed("waf: strict profile loaded");
      for (const e of this.enemies.getChildren() as Enemy[]) {
        if (!e.active) continue;
        if (e.kind === "xss" || e.kind === "malware") e.stunUntil(now + 3800);
      }
      this.jamEnemyFire(1200);
      this.feed.push("WAF STRICT: web payload classes suppressed", "ok");
      return;
    }
    if (op === "patch" && argLc === "--rolling") {
      this.markCheatsUsed("patch: rolling update deployed");
      this.doPatchRollout(now);
      return;
    }
    if (op === "quarantine" && argLc === "--bulk") {
      this.markCheatsUsed("quarantine: bulk isolate started");
      const pool = Phaser.Utils.Array.Shuffle(
        (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && !e.quarantined),
      ).slice(0, 6);
      for (const e of pool) this.quarantineEnemy(e);
      this.feed.push(`QUARANTINE: ${pool.length} hosts isolated`, "warn");
      return;
    }
    if (op === "ddos" && argLc === "--burst") {
      this.markCheatsUsed("ddos: reverse burst fired");
      this.startDdosBarrage(now);
      this.showHudBig("super", "REVERSE DDOS");
      return;
    }
    if (op === "siem" && argLc.startsWith("query") && argLc.includes("severity:critical")) {
      this.markCheatsUsed('siem: query "severity:critical"');
      this.doSiemSweep(now);
      return;
    }
    if (/^echo\s+.+>\s*\/var\/lib\/game\/highscore\.db$/i.test(cmd)) {
      this.markCheatsUsed("tamper alert: fake highscore db write attempt");
      this.feed.push("INTEGRITY ALERT: signed scoreboard rejects local tampering", "danger");
      this.popup.show("TAMPER DETECTED", "danger", { holdMs: 2200, pulse: true });
      return;
    }
    if (op === "strings" && cmd.includes("|") && argLc.includes("score")) {
      this.pushCheatLine("signed_score_key");
      this.pushCheatLine("score_hmac_seed");
      this.pushCheatLine("remote_verify_endpoint");
      this.pushCheatLine("decoy_local_db_path");
      return;
    }
    if (lc === "sudo rm -rf /") {
      this.markCheatsUsed("kernel panic simulation triggered");
      this.popup.show("KERNEL PANIC", "danger", { holdMs: 1800, pulse: true });
      this.cameras.main.flash(120, 255, 59, 88);
      this.cameras.main.shake(210, 0.01);
      this.pushCheatLine("rm: cannot remove '/': Operation denied by immutable snapshot");
      return;
    }
    if (op === "apt" && argLc === "install wallhack") {
      this.pushCheatLine("E: Unable to locate package wallhack");
      return;
    }
    if (op === "random" && (argLc === "off" || argLc === "stop")) {
      this.stopRandomSwarm();
      this.pushCheatLine("randomd stopped");
      return;
    }
    if (op === "cp" || op === "mv") {
      if (parts.length < 3) {
        this.pushCheatLine(`${op}: usage: ${op} <source> <destination>`);
        return;
      }
      const src = this.resolveCliPath(parts[1]);
      const srcKind = this.cliPathKind(src);
      if (srcKind !== "file") {
        this.pushCheatLine(`${op}: cannot stat '${parts[1]}': No such file`);
        return;
      }
      const dst = this.resolveMoveCopyTarget(parts[2], src);
      if (!dst) {
        this.pushCheatLine(`${op}: invalid destination '${parts[2]}'`);
        return;
      }
      const parent = this.parentPath(dst);
      if (this.cliPathKind(parent) !== "dir") {
        this.pushCheatLine(`${op}: destination path '${parts[2]}' does not exist`);
        return;
      }
      const content = this.cheatFiles.get(src);
      if (content == null) {
        this.pushCheatLine(`${op}: read error on '${parts[1]}'`);
        return;
      }
      this.cheatFiles.set(dst, content);
      if (this.cheatExec.has(src)) this.cheatExec.add(dst);
      if (op === "mv") {
        this.cheatFiles.delete(src);
        this.cheatExec.delete(src);
        if (this.cheatCwd === src) this.cheatCwd = parent;
      }
      this.pushCheatLine(`${op}: '${src}' -> '${dst}'`);
      return;
    }
    if (op === "chmod") {
      if (parts[1] !== "+x" || parts.length < 3) {
        this.pushCheatLine("chmod: usage: chmod +x <script>");
        return;
      }
      const target = this.resolveCliPath(parts.slice(2).join(" "));
      if (this.cliPathKind(target) !== "file") {
        this.pushCheatLine(`chmod: cannot access '${parts.slice(2).join(" ")}'`);
        return;
      }
      if (!target.startsWith("/rootkits/")) {
        this.pushCheatLine(`chmod: changing permissions of '${parts.slice(2).join(" ")}': Operation not permitted`);
        return;
      }
      this.cheatExec.add(target);
      this.pushCheatLine(`chmod: '${target}' marked executable`);
      return;
    }
    if (cmd.startsWith("./")) {
      const target = this.resolveCliPath(cmd.slice(2));
      if (this.cliPathKind(target) !== "file") {
        this.pushCheatLine(`${cmd}: No such file`);
        return;
      }
      if (!this.cheatExec.has(target)) {
        this.pushCheatLine(`${cmd}: Permission denied (run chmod +x first)`);
        return;
      }
      this.runCheatScript(target);
      return;
    }
    if (lc === "godmode") {
      this.pushCheatLine("godmode shortcut deprecated. Use /rootkits/godmode.sh");
      return;
    }
    if (lc === "no godmode" || lc === "godmode off") {
      this.godMode = false;
      this.pushCheatLine("GODMODE disabled");
      return;
    }
    if (lc === "cheats" || lc === "show cheats") {
      this.pushCheatLine("Use: ls /rootkits");
      return;
    }

    this.pushCheatLine(`${parts[0]}: command not found`);
  }

  private resolveCliPath(input: string) {
    const raw = (input || ".").trim();
    if (!raw.length || raw === ".") return this.cheatCwd;
    const baseParts = (raw.startsWith("/") ? [] : this.cheatCwd.split("/").filter(Boolean));
    const rel = (raw.startsWith("/") ? raw.slice(1) : raw).split("/");
    for (const p of rel) {
      if (!p || p === ".") continue;
      if (p === "..") baseParts.pop();
      else baseParts.push(p);
    }
    return "/" + baseParts.join("/");
  }

  private cliPathKind(path: string): "dir" | "file" | null {
    if (this.cheatDirs.has(path)) return "dir";
    if (this.cheatFiles.has(path)) return "file";
    return null;
  }

  private cliListDir(path: string) {
    const pfx = path === "/" ? "/" : `${path}/`;
    const dirs = new Set<string>();
    const files: string[] = [];

    for (const d of this.cheatDirs) {
      if (d === path || !d.startsWith(pfx)) continue;
      const rest = d.slice(pfx.length);
      if (!rest.length || rest.includes("/")) continue;
      dirs.add(`${rest}/`);
    }
    for (const f of this.cheatFiles.keys()) {
      if (!f.startsWith(pfx)) continue;
      const rest = f.slice(pfx.length);
      if (!rest.length || rest.includes("/")) continue;
      files.push(this.cheatExec.has(f) ? `${rest}*` : rest);
    }

    return [...Array.from(dirs).sort(), ...files.sort()];
  }

  private cliReadFile(path: string) {
    return this.cheatFiles.get(path) ?? "binary data";
  }

  private parentPath(path: string) {
    if (path === "/") return "/";
    const parts = path.split("/").filter(Boolean);
    parts.pop();
    return "/" + parts.join("/");
  }

  private basename(path: string) {
    if (path === "/") return "/";
    const parts = path.split("/").filter(Boolean);
    return parts[parts.length - 1] ?? "";
  }

  private resolveMoveCopyTarget(dstRaw: string, srcPath: string) {
    const dst = this.resolveCliPath(dstRaw);
    if (this.cliPathKind(dst) === "dir") {
      const b = this.basename(srcPath);
      return `${dst === "/" ? "" : dst}/${b}`;
    }
    return dst;
  }

  private runCheatScript(path: string) {
    const script = this.basename(path).toLowerCase();
    if (script === "godmode.sh") {
      this.godMode = true;
      this.markCheatsUsed("[rootkits] godmode.sh -> GODMODE enabled");
      this.pushCheatLine("Hotkeys: R=ULTIMATE, T=DDOS, Z=PHISH/TROJAN");
      return;
    }
    if (script === "arsenal.sh") {
      const now = this.time.now;
      this.markCheatsUsed("[rootkits] arsenal.sh -> weapon overclock online");
      this.player.setTempMode({
        shotMode: "triple",
        piercing: true,
        fireRateMult: 0.45,
        bulletSpeedMult: 1.22,
        until: now + 16000,
      });
      this.startDdosBarrage(now);
      this.showHudBig("super", "ARSENAL OVERCLOCK");
      return;
    }
    if (script === "ultchain.sh") {
      const now = this.time.now;
      this.markCheatsUsed("[rootkits] ultchain.sh -> chained ultra payload");
      this.activateUltimate(now);
      this.startDdosBarrage(now);
      this.startPhishingHook(now);
      this.showHudBig("ultimate", "ULTCHAIN");
      return;
    }
    if (script === "payload_rain.sh") {
      const now = this.time.now;
      this.markCheatsUsed("[rootkits] payload_rain.sh -> packet rain deployed");
      this.startBroadcastStorm(now);
      this.startDdosBarrage(now);
      this.clearEnemyBullets();
      this.showHudBig("super", "PAYLOAD RAIN");
      return;
    }
    if (script === "konami.sh") {
      this.runKonamiFx();
      return;
    }
    this.pushCheatLine("script: not implemented");
  }

  private randomNoiseLine(len: number) {
    const alphabet = "abcdef0123456789[]{}<>!@#$%^&*()_+-=/|";
    let out = "";
    for (let i = 0; i < len; i++) out += alphabet.charAt(Phaser.Math.Between(0, alphabet.length - 1));
    return out;
  }

  private spawnUrandomSwarm(count: number, persistent = false) {
    const kinds: EnemyKind[] = ["botnet", "phisher", "malware", "xss", "switch", "router", "server"];
    const c = Phaser.Math.Clamp(count, 20, 180);
    for (let i = 0; i < c; i++) {
      this.time.delayedCall(i * 8, () => {
        if (this.exiting) return;
        const kind = Phaser.Utils.Array.GetRandom(kinds);
        const x = Phaser.Math.Between(54, GAME_W - 54);
        const y = Phaser.Math.Between(HUD_H + 20, HUD_H + 96);
        const e = makeEnemy(this, x, y, kind);
        e.setInFormation(false);
        this.enemies.add(e, true);
        if (!(e as any).__downHooked) {
          (e as any).__downHooked = true;
          e.on("down", (enemy: Enemy) => this.onEnemyDown(enemy));
        }
        const body = e.body as Phaser.Physics.Arcade.Body | null;
        if (body) {
          body.setVelocity(Phaser.Math.Between(-150, 150), Phaser.Math.Between(120, 240));
          body.setAllowGravity(false);
          body.setCollideWorldBounds(true);
          body.setBounce(1, 1);
        }
        if (!persistent) {
          this.time.delayedCall(3400, () => {
            if (e.active) e.takeDamage(999, "urandom-decay");
          });
        }
      });
    }
    this.feed.push(`URANDOM: ${c} rogue entities spawned`, "danger");
  }

  private spawnRandomRogueEnemy() {
    if (this.exiting) return;
    const kinds: EnemyKind[] = ["botnet", "phisher", "malware", "xss", "switch", "router", "server"];
    const kind = Phaser.Utils.Array.GetRandom(kinds);
    const x = Phaser.Math.Between(48, GAME_W - 48);
    const y = Phaser.Math.Between(HUD_H + 16, HUD_H + 86);
    const e = makeEnemy(this, x, y, kind);
    e.setInFormation(false);
    this.enemies.add(e, true);
    if (!(e as any).__downHooked) {
      (e as any).__downHooked = true;
      e.on("down", (enemy: Enemy) => this.onEnemyDown(enemy));
    }
    const body = e.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.setVelocity(Phaser.Math.Between(-180, 180), Phaser.Math.Between(70, 170));
      body.setAllowGravity(false);
      body.setCollideWorldBounds(true);
      body.setBounce(1, 1);
    }
  }

  private startRandomSwarm() {
    if (this.randomSwarmEvent) {
      this.randomSwarmEvent.destroy();
      this.randomSwarmEvent = null;
    }
    this.randomSwarmEvent = this.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        if (this.exiting) return;
        if (this.run.paused) return;
        const alive = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active).length;
        if (alive > 140) return;
        const n = Phaser.Math.Between(1, 3);
        for (let i = 0; i < n; i++) this.spawnRandomRogueEnemy();
      },
    });
  }

  private stopRandomSwarm() {
    this.randomSwarmEvent?.destroy();
    this.randomSwarmEvent = null;
  }

  private startTcpdump(iface: string) {
    const now = this.time.now;
    this.markCheatsUsed(`tcpdump: capture started on ${iface}`);
    this.tcpdumpUntil = Math.max(this.tcpdumpUntil, now + 6000);
    if (!this.tcpdumpOverlay || !this.tcpdumpOverlay.scene) {
      this.tcpdumpOverlay = this.add.graphics().setDepth(19);
    }
    this.feed.push(`TCPDUMP: trajectory capture on ${iface}`, "warn");
    this.popup.show("TCPDUMP TRACE", "warn", { holdMs: 1800, pulse: true });
  }

  private updateTcpdumpOverlay(now: number) {
    const g = this.tcpdumpOverlay;
    if (!g) return;
    if (now >= this.tcpdumpUntil) {
      g.clear();
      return;
    }

    g.clear();
    g.lineStyle(1, BRAND.cyan, 0.55);
    g.fillStyle(BRAND.cyan, 0.38);

    const bullets = this.enemyBullets.getChildren() as Bullet[];
    let drawn = 0;
    for (const b of bullets) {
      if (!b.active) continue;
      if (b.y < HUD_H || b.y > GAME_H + 10) continue;
      const body = b.body as Phaser.Physics.Arcade.Body | null;
      if (!body) continue;
      const vx = body.velocity.x;
      const vy = body.velocity.y;
      const mag = Math.max(1, Math.hypot(vx, vy));
      const len = 14;
      const x2 = b.x + (vx / mag) * len;
      const y2 = b.y + (vy / mag) * len;
      g.lineBetween(b.x, b.y, x2, y2);
      g.fillCircle(b.x, b.y, 1.3);
      drawn += 1;
      if (drawn > 120) break;
    }
  }

  private destroyTcpdumpOverlay() {
    this.tcpdumpOverlay?.destroy();
    this.tcpdumpOverlay = null;
    this.tcpdumpUntil = -Infinity;
  }

  private isHoneypodActive(now: number) {
    return !!this.honeypod && this.honeypod.active && now < this.honeypodUntil;
  }

  private deployHoneypod() {
    const now = this.time.now;
    this.markCheatsUsed("honeypod: decoy endpoint deployed");
    this.honeypodUntil = now + 6000;

    if (!this.honeypod || !this.honeypod.scene || !this.honeypod.active) {
      const p = this.physics.add.sprite(this.player.x, this.player.y - 84, TEX.puMitm);
      p.setDepth(8);
      p.setAlpha(0.94);
      p.setTint(BRAND.ok);
      p.setScale(1.15);
      p.setBlendMode(Phaser.BlendModes.ADD);
      const body = p.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      body.setVelocity(0, 0);
      this.honeypod = p;
    } else {
      this.honeypod.setPosition(this.player.x, this.player.y - 84);
      this.honeypod.setVisible(true);
      this.honeypod.setActive(true);
    }

    this.feed.push("HONEYPOD: decoy endpoint active", "ok");
    this.popup.show("HONEYPOD DEPLOYED", "ok", { holdMs: 1600, pulse: true });
    this.events.emit("sfx", "powerShield");
  }

  private updateHoneypod(now: number) {
    if (!this.honeypod || !this.honeypod.active) return;
    if (now >= this.honeypodUntil) {
      this.destroyHoneypod();
      return;
    }
    if (!this.player || !this.player.active) return;

    const phase = now * 0.006;
    const targetX = this.player.x + Math.sin(phase) * 26;
    const targetY = this.player.y - 82 + Math.cos(phase * 1.3) * 4;
    this.honeypod.x += (targetX - this.honeypod.x) * 0.18;
    this.honeypod.y += (targetY - this.honeypod.y) * 0.18;
    this.honeypod.setAlpha(0.72 + 0.24 * (0.5 + 0.5 * Math.sin(phase * 1.7)));

    for (const bullet of this.enemyBullets.getChildren() as Bullet[]) {
      if (!bullet.active) continue;
      if (Phaser.Math.Distance.Between(bullet.x, bullet.y, this.honeypod.x, this.honeypod.y) > 16) continue;
      bullet.destroy();
      if (now - this.lastHoneypodBlockAt > 420) {
        this.lastHoneypodBlockAt = now;
        this.feed.push("HONEYPOD: packet sink engaged", "ok");
      }
    }
  }

  private destroyHoneypod() {
    this.honeypod?.destroy();
    this.honeypod = null;
    this.honeypodUntil = -Infinity;
  }

  private runKonamiFx() {
    const now = this.time.now;
    this.markCheatsUsed("[bin] konami.sh -> retro mode pulse");
    this.popup.show("KONAMI MODE", "warn", { holdMs: 1800, pulse: true });
    this.events.emit("sfx", "powerSuper");
    this.cameras.main.flash(120, 176, 92, 255);
    this.player.grantInvulnerable(now + 2400);
  }

  private applyC2Map(now: number) {
    this.markCheatsUsed("scan --c2-map: weak-points indexed");
    const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
    for (const e of enemies) {
      if (Math.random() < 0.6) {
        (e as any).c2WeakUntil = now + 5000;
        e.setTag("C2-WEAK", { color: "rgba(162,229,238,0.98)", bg: "rgba(7,20,37,0.62)" });
      }
    }
    this.feed.push("SCAN: C2 weak-point map active (5s)", "warn");
    this.popup.show("C2 MAP ONLINE", "warn", { holdMs: 1800, pulse: true });
  }

  private applyGodModePassive(now: number) {
    if (this.run.lives < this.maxLives) this.run.lives = this.maxLives;
    this.player.grantInvulnerable(now + 260);

    if (this.deptId === "security") {
      this.player.grantSpeedBoost(1.35, now + 260);
      this.player.setTempMode({
        shotMode: "triple",
        piercing: true,
        fireRateMult: 0.52,
        bulletSpeedMult: 1.16,
        until: now + 260,
      });
    } else if (this.deptId === "network") {
      this.enableShieldWall(now + 280, 16);
      this.player.grantSpeedBoost(1.42, now + 260);
      this.player.setTempMode({
        shotMode: "dual",
        fireRateMult: 0.56,
        bulletSpeedMult: 1.14,
        until: now + 260,
      });
    } else {
      this.enablePlayerFirewall(now + 280, 12);
      this.player.grantSpeedBoost(1.34, now + 260);
      this.player.setTempMode({
        shotMode: "triple",
        fireRateMult: 0.58,
        bulletSpeedMult: 1.14,
        until: now + 260,
      });
    }

    // Keep Q/W/E permanently ready while GODMODE is active.
    for (const p of this.powers) {
      const a: any = p.ability as any;
      if (typeof a.lastUseAt === "number") a.lastUseAt = -1e12;
      if (typeof a.activeUntil === "number") a.activeUntil = Math.max(a.activeUntil, now + 260);
    }
  }

  update() {
    const now = this.time.now;
    if (this.exiting) return;

    if (!this.cheatShellOpen && !this.exitConfirmOpen && Phaser.Input.Keyboard.JustDown(this.keyConsole)) {
      this.openCheatShell();
      return;
    }
    if (this.cheatShellOpen) {
      this.renderHud(now);
      return;
    }
    if (this.exitConfirmOpen) {
      if (Phaser.Input.Keyboard.JustDown(this.keyExitYes) || Phaser.Input.Keyboard.JustDown(this.keyExitEnter)) {
        this.closeExitConfirm(true);
        return;
      }
      if (Phaser.Input.Keyboard.JustDown(this.keyExitNo) || Phaser.Input.Keyboard.JustDown(this.keyBack)) {
        this.closeExitConfirm(false);
        return;
      }
      this.renderHud(now);
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyPause)) {
      this.run.paused = !this.run.paused;
      this.feed.push(this.run.paused ? "PAUSED: incident response on hold" : "RESUMED: incident response active");
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyHelp)) {
      // Help overlays the current game without resetting state.
      this.audio.unlock();
      this.audio.sfx("ui");
      this.scene.launch("help", { returnTo: "play" });
      this.scene.pause();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyBack)) {
      if (now < this.cheatSuppressBackUntil) return;
      this.openExitConfirm();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyLose)) {
      this.run.lives = 0;
      this.finishRun(this.makeDefeatSummary("surrender"));
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyMute)) {
      const muted = this.audio.toggleMute();
      this.feed.push(muted ? "AUDIO MUTED" : "AUDIO UNMUTED", muted ? "warn" : "ok");
      if (!muted) this.audio.sfx("ui");
    }
    if (this.run.paused) return;
    if (this.godMode) {
      this.applyGodModePassive(now);
      if (Phaser.Input.Keyboard.JustDown(this.keyCheatUlt)) {
        this.activateUltimate(now);
        this.feed.push("CHEAT: ULTIMATE injected", "danger");
      }
      if (Phaser.Input.Keyboard.JustDown(this.keyCheatSuperA)) {
        this.startDdosBarrage(now);
        this.showHudBig("super", "DDOS ATTACK");
        this.events.emit("sfx", "powerSuper");
        this.feed.push("CHEAT: DDOS ATTACK injected", "danger");
      }
      if (Phaser.Input.Keyboard.JustDown(this.keyCheatSuperB)) {
        this.cheatSuperCycle = (this.cheatSuperCycle + 1) % 2;
        if (this.cheatSuperCycle === 0) {
          this.startPhishingHook(now);
          this.showHudBig("super", "PHISHING ATTACK");
          this.feed.push("CHEAT: PHISHING ATTACK injected", "danger");
        } else {
          this.deployTrojan(now);
          this.showHudBig("super", "TROJAN ATTACK");
          this.feed.push("CHEAT: TROJAN ATTACK injected", "danger");
        }
        this.events.emit("sfx", "powerSuper");
      }
    }

    if (this.mobileControls) {
      this.player.setVirtualControls(this.mobileControls.axis, this.mobileControls.shootHeld);
    }

    this.player.update(now);
    this.playerFirewall.follow(now, this.player.x, this.player.y - 22);
    const inIntermission = now < this.intermissionUntil;
    if (!inIntermission) this.waveMgr.update(now);
    this.wall.update(now);
    this.feed.update();
    this.updatePowerUpAuras();
    // No in-run life gain (keeps the game from getting trivial).
    // this.maybeAutoHeal(now);
    if (now > this.enemyBulletSpeedFactorUntil) this.enemyBulletSpeedFactor = 1;
    if (!inIntermission) {
      this.updatePowerFx(now);
      this.updateBeam(now);
      this.updateUltimate(now);
      this.updateBoss(now);
      if (!this.boss) this.updateAttackDirector(now);
      this.updatePhishingRunners(now);
      this.updateHoneypod(now);
      this.updateTcpdumpOverlay(now);
    }

    for (const p of this.powers) {
      if (!Phaser.Input.Keyboard.JustDown(p.key)) continue;
      const ok = p.ability.tryActivate(this, now);
      if (!ok) this.feed.push(`${p.keyLabel}: ${p.ability.name} cooling down`, "warn");
    }

    if (!inIntermission && !this.boss) this.enemyFire(now);
    this.cleanupEnemyBullets();
    this.cleanupPowerUps();
    this.cleanupFxBullets();

    if (!inIntermission && !this.boss && now >= this.waveAdvanceLockUntil && (this.enemies.getChildren() as Enemy[]).length === 0) {
      this.advanceWave(now);
      // avoid processing breach/hud for a frame where a new wave is being spawned
      return;
    }

    // Lose condition: enemies reach player zone (unless firewall blocks them).
    for (const e of this.enemies.getChildren() as Enemy[]) {
      if (!e.active) continue;
      if (!e.inFormation) continue;
      const enemyBottom = e.y + e.displayHeight / 2;
      const wallTop = this.wall.y - this.wall.displayHeight / 2;
      if (this.wall.isEnabled(now) && enemyBottom >= wallTop) {
        // Firewall can absorb a limited amount of hostile body impacts.
        const state = this.applyShieldWallHit(e.x, 3);
        if (state && state !== "breached") {
          // Small visual "deny" burst.
          for (let i = 0; i < 5; i++) {
            this.spawnFxPacket(e.x, wallTop - 6, Phaser.Math.Between(-110, 110), Phaser.Math.Between(-420, -260), {
              tint: BRAND.danger,
              piercing: false,
            });
          }
          e.destroy();
          continue;
        }
      }
      const breachLine = this.player ? this.player.y - 42 : 420;
      if (enemyBottom >= breachLine) {
        // Breach should cost a life, not instantly end the game (unless lives hit 0).
        this.onBreach(now);
        return;
      }
    }

    this.renderHud(now);
  }

  private drawBackground() {
    const g = this.add.graphics();
    g.fillStyle(BRAND.bg0, 1);
    g.fillRect(0, 0, GAME_W, GAME_H);

    // HUD blocks.
    const CTRL_W = 280;
    const LOG_W = 360;
    const POP_W = 200;
    const STATS_W = GAME_W - (CTRL_W + LOG_W + POP_W);
    const xs = [0, CTRL_W, CTRL_W + LOG_W, CTRL_W + LOG_W + POP_W, GAME_W];

    // Transparent HUD design: separators only, no solid background blocks.
    g.lineStyle(1, BRAND.cyan, 0.16);
    for (const x of xs) g.lineBetween(x, 0, x, HUD_H);

    g.lineStyle(1, BRAND.cyan, 0.08);
    for (let x = 0; x <= GAME_W; x += 24) g.lineBetween(x, 0, x, GAME_H);
    for (let y = 0; y <= GAME_H; y += 24) g.lineBetween(0, y, GAME_W, y);

    // Console-like tactical overlay in playfield.
    g.fillStyle(0x03140b, 0.12);
    g.fillRect(0, HUD_H + 2, GAME_W, GAME_H - HUD_H - 2);

    g.lineStyle(1, BRAND.ok, 0.045);
    for (let y = HUD_H + 4; y <= GAME_H; y += 8) g.lineBetween(0, y, GAME_W, y);

    g.lineStyle(1, BRAND.ok, 0.03);
    for (let x = 12; x <= GAME_W; x += 80) {
      const y0 = HUD_H + Phaser.Math.Between(16, Math.max(24, GAME_H - HUD_H - 88));
      const y1 = Math.min(GAME_H - 10, y0 + Phaser.Math.Between(36, 110));
      g.lineBetween(x, y0, x, y1);
    }

    g.fillStyle(BRAND.ok, 0.055);
    for (let i = 0; i < 22; i++) {
      const w = Phaser.Math.Between(26, 74);
      const h = Phaser.Math.Between(2, 6);
      const x = Phaser.Math.Between(0, GAME_W - w);
      const y = Phaser.Math.Between(HUD_H + 6, GAME_H - 14);
      g.fillRect(x, y, w, h);
    }

    // Subtle terminal panes near the lower sides (status fields).
    const leftStatus = this.statusField("left");
    const rightStatus = this.statusField("right");
    g.fillStyle(0x062117, 0.14);
    g.fillRoundedRect(leftStatus.left, leftStatus.top, leftStatus.w, leftStatus.h, 9);
    g.fillRoundedRect(rightStatus.left, rightStatus.top, rightStatus.w, rightStatus.h, 9);

    // HUD divider line.
    g.lineStyle(1, BRAND.cyan, 0.26);
    g.lineBetween(0, HUD_H, GAME_W, HUD_H);
    g.setDepth(0);
  }

  private onBulletHitsEnemy(b: Bullet, e: Enemy) {
    if (e.quarantined) {
      e.takeDamage(999, "quarantine-exec");
      this.feed.push("Quarantined host eliminated", "ok");
      this.events.emit("sfx", "hit");
      if (!b.piercing) b.destroy();
      return;
    }
    const isSecurity = this.deptId === "security";
    const crit = isSecurity && Math.random() < 0.2;
    const weak = (((e as any).c2WeakUntil as number | undefined) ?? -Infinity) > this.time.now;
    const dmg = (crit ? 2 : 1) + (weak ? 1 : 0);
    e.takeDamage(dmg, crit ? "0day" : "bullet");
    if (crit) this.feed.push("0-day exploited: critical hit", "ok");
    if (crit) this.popup.show("0-DAY EXPLOITED", "ok");
    this.events.emit("sfx", "hit");

    // Special-hit flavor text (rate-limited per enemy kind).
    const now = this.time.now;
    const k = `${e.kind}`;
    const last = this.lastSpecialHitAt.get(k) ?? -Infinity;
    if (now - last > 900 && e.active && e.hp > 0) {
      if (e.kind === "switch") this.feed.push("Switch unstable: packet loss detected", "warn");
      if (e.kind === "router") this.feed.push("Router reloading... hold tight", "warn");
      if (e.kind === "xss") this.feed.push("XSS payload observed: sanitizing input", "warn");
      if (e.kind === "server") this.feed.push("Server Update in progress...", "info");
      this.lastSpecialHitAt.set(k, now);
    }

    if (!b.piercing) b.destroy();
  }

  private onEnemyDown(e: Enemy) {
    this.run.score += e.scoreValue;
    const now = this.time.now;
    this.events.emit("sfx", "explode");

    // Cyber-touch events based on "special" enemies.
    switch (e.kind) {
      case "switch":
        this.feed.push("Switch crashed: STP reconverging...", "warn");
        this.jamEnemyFireUntil = Math.max(this.jamEnemyFireUntil, now + 2200);
        break;
      case "router":
        this.feed.push("Router reloading: routes flapping detected", "warn");
        this.stunEnemies(650);
        break;
      case "xss":
        this.feed.push("Cross Site Scripting blocked: payload sanitized", "ok");
        break;
      case "server":
        this.feed.push("Server update completed: services restored", "ok");
        break;
      case "malware":
        this.feed.push("Malware quarantined", "ok");
        break;
      case "phisher":
        this.feed.push("Phishing attempt dismantled", "ok");
        break;
      case "botnet":
        // keep quiet to avoid spam
        break;
    }

    // Small explosion spark
    const p = this.add.circle(e.x, e.y, 3, BRAND.warn, 0.6).setDepth(6);
    this.tweens.add({
      targets: p,
      alpha: 0,
      radius: 18,
      duration: 220,
      onComplete: () => p.destroy(),
    });

    this.maybeDropPowerUp(e.x, e.y);
  }

  private enemyFire(now: number) {
    if (this.run.wave < this.shootStartWaveForMode()) return;
    const spec = this.waveMgr.currentSpec();
    if (now - this.lastEnemyShotAt < this.enemyFireIntervalMs) return;
    this.lastEnemyShotAt = now;

    if (now < this.jamEnemyFireUntil) return;
    const shootChance = Math.min(
      0.95,
      spec.enemyShootChance * this.attackShootChanceMult * this.gameMode.shootChanceMult,
    );
    if (Math.random() > shootChance) return;

    const enemiesAll = this.enemies
      .getChildren()
      .filter((c) => {
        const e = c as Enemy;
        return e.active && e.inFormation && !e.quarantined;
      }) as Enemy[];
    if (enemiesAll.length === 0) return;

    const preferred =
      this.attackType === "phishing"
        ? enemiesAll.filter((e) => e.kind === "phisher")
        : this.attackType === "xss"
          ? enemiesAll.filter((e) => e.kind === "xss")
          : enemiesAll;
    const pool = preferred.length > 0 ? preferred : enemiesAll;
    const shooter = Phaser.Utils.Array.GetRandom(pool);
    if (shooter.isStunned(now)) return;

    const fireOne = (x: number, y: number, vx: number, vy: number) => {
      this.spawnEnemyBullet(x, y, vx, vy);
    };

    const baseV =
      (this.deptId === "network" ? 240 : 280) *
      this.enemyBulletSpeedFactor *
      this.attackBulletSpeedMult *
      this.gameMode.bulletSpeedMult;

    if (this.attackType === "phishing") {
      // small credential-lure volley
      fireOne(shooter.x - 3, shooter.y + 12, -40, baseV);
      fireOne(shooter.x + 3, shooter.y + 12, 40, baseV);
    } else if (this.attackType === "xss") {
      // Diagonal payload injection during XSS event.
      const diag = Math.max(68, Math.min(128, Math.round(baseV * 0.33)));
      this.markXssAttackLabel(shooter);
      fireOne(shooter.x - 3, shooter.y + 12, -diag, baseV);
      fireOne(shooter.x + 3, shooter.y + 12, diag, baseV);
    } else {
      fireOne(shooter.x, shooter.y + 12, 0, baseV);
    }

    if (this.attackType === "ddos" && Math.random() < 0.55) {
      const extra = Phaser.Utils.Array.Shuffle(enemiesAll).slice(0, 2);
      for (const s of extra) {
        if (s === shooter) continue;
        if (s.isStunned(now)) continue;
        fireOne(s.x, s.y + 12, 0, baseV);
      }
    } else if (this.attackType === "xss" && Math.random() < 0.45) {
      const extra = Phaser.Utils.Array.Shuffle(enemiesAll).slice(0, 2);
      const diag = Math.max(62, Math.min(120, Math.round(baseV * 0.3)));
      for (const s of extra) {
        if (s === shooter) continue;
        if (s.isStunned(now)) continue;
        this.markXssAttackLabel(s);
        const dir = Math.random() < 0.5 ? -1 : 1;
        fireOne(s.x, s.y + 12, dir * diag, baseV);
      }
    }
  }

  private cleanupEnemyBullets() {
    for (const child of this.enemyBullets.getChildren() as Bullet[]) {
      if (!child.active) continue;
      if (child.y > GAME_H + 20) child.destroy();
    }
  }

  private cleanupPowerUps() {
    for (const child of this.powerUps.getChildren() as PowerUp[]) {
      if (!child.active) {
        this.destroyPowerUpAura(child);
        continue;
      }
      if (child.y > GAME_H + 30) {
        this.destroyPowerUpAura(child);
        child.destroy();
      }
    }
  }

  private cleanupFxBullets() {
    for (const child of this.fxBullets.getChildren() as Bullet[]) {
      if (!child.active) continue;
      if (
        child.x < -40 ||
        child.x > GAME_W + 40 ||
        child.y < HUD_H - 80 ||
        child.y > GAME_H + 60
      ) {
        child.destroy();
      }
    }
  }

  private onFxBulletHitsEnemy(b: Bullet, e: Enemy) {
    const kind = ((b as any).fxKind as string | undefined) ?? "packet";

    if (kind === "quarantine") {
      this.quarantineEnemy(e);
      b.destroy();
      return;
    }

    if (kind === "patch") {
      this.applyPatchToEnemy(e);
      b.destroy();
      return;
    }

    // Default: generic packets (broadcast storm, ddos, mitm reflect, deny bursts).
    e.takeDamage(1, "packet");
    if (!b.piercing) b.destroy();
  }

  private spawnFxPacket(
    x: number,
    y: number,
    vx: number,
    vy: number,
    opts?: { tint?: number; piercing?: boolean; alpha?: number; kind?: "packet" | "quarantine" | "patch" },
  ) {
    const b = this.fxBullets.get(x, y, TEX.packet) as Bullet | null;
    if (!b) return;
    b.setActive(true);
    b.setVisible(true);
    b.setDepth(4);
    b.setTexture(TEX.packet);
    b.piercing = !!opts?.piercing;
    (b as any).fxKind = opts?.kind ?? "packet";
    b.setAlpha(opts?.alpha ?? 1);
    b.clearTint();
    if (opts?.tint != null) b.setTint(opts.tint);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(vx, vy);
  }

  private spawnFxPacketToward(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    speed: number,
    opts?: { tint?: number; piercing?: boolean; alpha?: number; kind?: "packet" | "quarantine" | "patch" },
  ) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.max(0.0001, Math.hypot(dx, dy));
    const vx = (dx / len) * speed;
    const vy = (dy / len) * speed;
    this.spawnFxPacket(fromX, fromY, vx, vy, opts);
  }

  private quarantineEnemy(e: Enemy) {
    if (!e.active) return;
    if (e.quarantined) return;

    e.quarantine();
    const destX = e.x < GAME_W / 2 ? 56 : GAME_W - 56;

    const body = e.body as Phaser.Physics.Arcade.Body | null;
    if (body) body.setVelocity(0, 0);

    this.tweens.add({
      targets: e,
      x: destX,
      duration: 260,
      ease: "Sine.easeOut",
    });

    // Brief extraction FX.
    const p = this.add.circle(e.x, e.y, 5, 0x35d07f, 0.18).setDepth(10);
    this.tweens.add({
      targets: p,
      alpha: 0,
      radius: 26,
      duration: 320,
      ease: "Sine.easeOut",
      onComplete: () => p.destroy(),
    });
  }

  private applyPatchToEnemy(e: Enemy) {
    if (!e.active) return;
    const now = this.time.now;

    e.stunUntil(now + 220);
    e.setTag("PATCH INSTALLED", { color: "rgba(53,208,127,0.95)", bg: "rgba(7,20,37,0.62)" });

    // Small install spark.
    const s = this.add.circle(e.x, e.y, 3, 0x35d07f, 0.55).setDepth(10);
    this.tweens.add({
      targets: s,
      alpha: 0,
      radius: 16,
      duration: 200,
      onComplete: () => s.destroy(),
    });

    this.time.delayedCall(140, () => {
      if (!e.active) return;
      e.takeDamage(999, "patch");
    });
  }

  private stylePowerUp(pu: PowerUp) {
    // Make pickups stand out more (requested): scale + subtle glow aura.
    // Note: Phaser groups can recycle sprites. Clear any prior decoration.
    this.destroyPowerUpAura(pu);

    const isSuper = pu.type === "ddos" || pu.type === "phishing" || pu.type === "trojan" || pu.type === "mitm";
    const isUltimate = pu.type === "ultimate";

    const baseScale = isUltimate ? 1.28 : isSuper ? 1.18 : 1.08;
    pu.setScale(baseScale);
    pu.setAlpha(isUltimate ? 1.0 : 0.98);
    pu.setBlendMode(isUltimate ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);

    const tint =
      pu.type === "ddos"
        ? BRAND.danger
        : pu.type === "phishing"
          ? BRAND.warn
          : pu.type === "trojan"
            ? 0x35d07f
            : pu.type === "mitm"
              ? BRAND.cyan
              : pu.type === "ultimate"
                ? BRAND.ok
                : BRAND.cyan;

    const r0 = isUltimate ? 16 : isSuper ? 14 : 12;
    const aura = this.add.circle(pu.x, pu.y, r0, tint, isUltimate ? 0.22 : isSuper ? 0.18 : 0.14);
    aura.setDepth(7);
    aura.setBlendMode(Phaser.BlendModes.ADD);
    (pu as any).__aura = aura;

    const tw = this.tweens.add({
      targets: [aura, pu],
      alpha: { from: aura.alpha, to: aura.alpha * 0.55 },
      scaleX: { from: baseScale, to: baseScale * (isUltimate ? 1.08 : 1.06) },
      scaleY: { from: baseScale, to: baseScale * (isUltimate ? 1.08 : 1.06) },
      duration: isUltimate ? 520 : 420,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.puAuraTweens.set(pu, tw);
  }

  private destroyPowerUpAura(pu: PowerUp) {
    const tw = this.puAuraTweens.get(pu);
    if (tw) tw.stop();
    const aura = (pu as any).__aura as Phaser.GameObjects.Arc | undefined;
    if (aura) aura.destroy();
    delete (pu as any).__aura;
  }

  private updatePowerUpAuras() {
    for (const pu of this.powerUps.getChildren() as PowerUp[]) {
      const aura = (pu as any).__aura as Phaser.GameObjects.Arc | undefined;
      if (!aura) continue;
      if (!pu.active) {
        aura.destroy();
        delete (pu as any).__aura;
        continue;
      }
      aura.x = pu.x;
      aura.y = pu.y;
    }
  }

  private startBroadcastStorm(now: number) {
    // 2.6s of "packet rain" from above that can hit enemies.
    this.broadcastUntil = Math.max(this.broadcastUntil, now + 2600);
    this.broadcastTickAt = now;
  }

  private startDdosBarrage(now: number) {
    // Short, punchy burst (super-power), but not a full screen wipe.
    this.ddosUntil = Math.max(this.ddosUntil, now + 1700);
    this.ddosTickAt = now;
  }

  private startPhishingHook(now: number) {
    const candidates = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
    if (candidates.length === 0) return;
    const picks = Phaser.Utils.Array.Shuffle(candidates).slice(0, 2);

    picks.forEach((e, idx) => {
      this.time.delayedCall(780 * idx, () => {
        if (!e.active) return;

        const g = this.add.graphics().setDepth(17);
        g.lineStyle(2, BRAND.warn, 0.75);
        g.lineBetween(this.player.x, this.player.y - 10, e.x, e.y);

        // "Reel" the target down/out of formation, then detonate it.
        this.tweens.add({
          targets: e,
          x: this.player.x + Phaser.Math.Between(-30, 30),
          // Keep below the formation but above the breach line (avoid triggering a false "BREACH").
          y: 380,
          duration: 900,
          ease: "Sine.easeInOut",
          onUpdate: () => {
            g.clear();
            g.lineStyle(2, BRAND.warn, 0.75);
            g.lineBetween(this.player.x, this.player.y - 10, e.x, e.y);
          },
          onComplete: () => {
            g.destroy();
            if (!e.active) return;
            this.doExplosion(e.x, e.y, 120, 2);
            e.takeDamage(999, "phish");
          },
        });
      });
    });

    // Keep the effect active ~3s (requested), even after the hook detonations.
    this.jamEnemyFire(3000);
    this.setEnemyBulletSpeedFactor(0.9, 3000);
  }

  private deployTrojan(now: number) {
    const t = this.physics.add.sprite(this.player.x, this.player.y - 18, TEX.trojan);
    t.setDepth(9);
    t.setTint(0x35d07f);
    t.setAlpha(0.95);
    t.setBlendMode(Phaser.BlendModes.ADD);
    const body = t.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(0, -360);

    // Stop at enemy height and burst into "malware shards".
    const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
    const minY = enemies.length ? Math.min(...enemies.map((e) => e.y)) : HUD_H + 110;
    const targetY = Math.max(HUD_H + 60, minY + 22);

    let done = false;
    const burst = () => {
      if (done) return;
      done = true;
      if (!t.active) return;

      body.setVelocity(0, 0);
      // Small core pop + bullet clear.
      this.doExplosion(t.x, t.y, 120, 2);
      this.clearEnemyBullets();
      this.stunEnemies(480);
      this.events.emit("sfx", "powerAoE");

      // Spawn a fan of malware pieces (FX packets tinted green).
      const pieces = 18;
      for (let i = 0; i < pieces; i++) {
        const ang = Phaser.Math.FloatBetween(-Math.PI * 0.95, -Math.PI * 0.05); // mostly upwards
        const sp = Phaser.Math.Between(360, 620);
        const vx = Math.cos(ang) * sp;
        const vy = Math.sin(ang) * sp;
        this.spawnFxPacket(t.x, t.y, vx, vy, { tint: 0x35d07f, piercing: false, alpha: 0.92 });
      }

      // Extra "splinter" visuals.
      for (let i = 0; i < 8; i++) {
        const p = this.add.circle(
          t.x + Phaser.Math.Between(-8, 8),
          t.y + Phaser.Math.Between(-8, 8),
          2,
          0x35d07f,
          0.55,
        ).setDepth(18);
        this.tweens.add({ targets: p, alpha: 0, duration: 380, onComplete: () => p.destroy() });
      }

      t.destroy();
    };

    // Update until we reach the formation height, then burst.
    const stopEv = this.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        if (!t.active) {
          stopEv.remove(false);
          return;
        }
        if (t.y <= targetY) {
          stopEv.remove(false);
          burst();
        }
      },
    });

    // Fallback in case no enemies / missed target.
    this.time.delayedCall(1600, () => burst());

    // Minimal trail (quickly fading dots).
    const trailEv = this.time.addEvent({
      delay: 60,
      loop: true,
      callback: () => {
        if (!t.active) {
          trailEv.remove(false);
          return;
        }
        const p = this.add.circle(t.x, t.y + 10, 2, 0x35d07f, 0.35).setDepth(8);
        this.tweens.add({ targets: p, alpha: 0, duration: 220, onComplete: () => p.destroy() });
      },
    });
  }

  private updatePowerFx(now: number) {
    if (now >= this.broadcastUntil) {
      this.broadcastTickAt = Infinity;
    } else if (now >= this.broadcastTickAt) {
      this.broadcastTickAt = now + 60;
      for (let i = 0; i < 3; i++) {
        const x = Phaser.Math.Between(16, GAME_W - 16);
        const y = HUD_H + 6;
        this.spawnFxPacket(x, y, Phaser.Math.Between(-10, 10), Phaser.Math.Between(240, 420), {
          tint: 0x5dbcda,
          piercing: false,
          alpha: 0.95,
        });
      }
    }

    if (now >= this.ddosUntil) {
      this.ddosTickAt = Infinity;
    } else if (now >= this.ddosTickAt) {
      this.ddosTickAt = now + 145;
      const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
      if (enemies.length === 0) return;

      const picks = Phaser.Utils.Array.Shuffle(enemies).slice(0, 1);
      for (const e of picks) {
        // DDoS: fewer vectors, non-piercing packets (still dramatic, less oppressive).
        this.spawnFxPacketToward(-16, e.y, e.x, e.y, 460, { tint: BRAND.danger, piercing: false, alpha: 0.82 });
        this.spawnFxPacketToward(GAME_W + 16, e.y, e.x, e.y, 460, { tint: BRAND.danger, piercing: false, alpha: 0.82 });
      }
    }
  }

  private maybeDropPowerUp(x: number, y: number) {
    // Mode-aware drop tuning:
    // - Normal: generous
    // - Hard/Ultra: fewer freebies
    const dropChance = this.gameModeId === "normal" ? 0.18 : this.gameModeId === "hard" ? 0.135 : 0.10;
    if (Math.random() > dropChance) return;

    const pool = this.powerUpPoolForDept();
    // Ultimate is intentionally rare. "Special" pickups are uncommon but dramatic.
    const r = Math.random();
    const ultimateChance = this.gameModeId === "normal" ? 0.02 : this.gameModeId === "hard" ? 0.014 : 0.01;
    const specialChance = this.gameModeId === "normal" ? 0.14 : this.gameModeId === "hard" ? 0.10 : 0.075;
    const type: PowerUpType =
      r < ultimateChance
        ? "ultimate"
        : r < specialChance
          ? Phaser.Utils.Array.GetRandom(this.specialPowerUpPoolForDept())
          : Phaser.Utils.Array.GetRandom(pool);
    const tex = this.powerUpTexture(type);

    const pu = this.powerUps.get(x, y, tex) as PowerUp | null;
    if (!pu) return;
    pu.type = type;
    pu.setTexture(tex);
    pu.clearTint();
    if (type === "ultimate") {
      // Dept-specific tint so you can recognize it instantly.
      pu.setTint(this.deptId === "network" ? 0x008cc1 : this.deptId === "it" ? 0x35d07f : 0xb05cff);
    }
    pu.setActive(true);
    pu.setVisible(true);
    pu.setDepth(8);
    this.add.existing(pu);
    this.physics.add.existing(pu);
    const body = pu.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(Phaser.Math.Between(-25, 25), Phaser.Math.Between(70, 110));
    this.stylePowerUp(pu);

    // Slight bob
    this.tweens.add({
      targets: pu,
      angle: { from: -6, to: 6 },
      duration: 420,
      yoyo: true,
      repeat: -1,
    });
  }

  private powerUpPoolForDept(): PowerUpType[] {
    // Requirement: each dept must have shield/speed/multishot/explosion.
    // Plus 2 more to keep runs spicy.
    switch (this.deptId) {
      case "security":
        return ["shield", "speed", "multishot", "explosion", "rapidfire", "cooldown"];
      case "network":
        return ["shield", "speed", "multishot", "explosion", "rapidfire", "cooldown"];
      case "it":
        return ["shield", "speed", "multishot", "explosion", "rapidfire", "cooldown"];
    }
  }

  private specialPowerUpPoolForDept(): PowerUpType[] {
    // These are the "crazy" pickups (rare) with strong visuals/mechanics.
    if (this.deptId === "security") return ["ddos", "phishing", "mitm"];
    if (this.deptId === "network") return ["ddos", "mitm", "trojan"];
    return ["ddos", "trojan", "phishing"];
  }

  private powerUpTexture(type: PowerUpType) {
    switch (type) {
      case "shield":
        return TEX.puShield;
      case "speed":
        return TEX.puSpeed;
      case "multishot":
        return TEX.puMulti;
      case "explosion":
        return TEX.puExplode;
      case "rapidfire":
        return TEX.puRapid;
      case "cooldown":
        return TEX.puCooldown;
      case "ddos":
        return TEX.puDdos;
      case "phishing":
        return TEX.puPhish;
      case "trojan":
        return TEX.puTrojan;
      case "mitm":
        return TEX.puMitm;
      case "ultimate":
        return TEX.puUltimate;
    }
  }

  private onPickup(pu: PowerUp) {
    this.destroyPowerUpAura(pu);
    pu.destroy();
    this.playPowerPickupSfx(pu.type);

    const now = this.time.now;
    const dept = this.deptId;

    // Dept-flavored naming
    const name = (() => {
      switch (pu.type) {
        case "shield":
          return dept === "network" ? "FIREWALL SHIELD" : dept === "it" ? "MAINT SHIELD" : "EDR SHIELD";
        case "speed":
          return dept === "network" ? "SWITCHPORT OVERDRIVE" : dept === "it" ? "REMOTE HANDS" : "IR SPRINT";
        case "multishot":
          return dept === "network" ? "PORT-CHANNEL VOLLEY" : dept === "it" ? "HOTFIX VOLLEY" : "EXPLOIT VOLLEY";
        case "explosion":
          return dept === "network" ? "BROADCAST STORM" : dept === "it" ? "REBOOT BLAST" : "PAYLOAD DETONATION";
        case "rapidfire":
          return dept === "network" ? "QOS OVERDRIVE" : dept === "it" ? "PATCH ACCELERATOR" : "HUNT MODE";
        case "cooldown":
          return dept === "network" ? "NOC HOTKEYS" : dept === "it" ? "AUTOMATION" : "PLAYBOOK";
        case "ddos":
          return "DDOS ATTACK";
        case "phishing":
          return "PHISHING ATTACK";
        case "trojan":
          return "TROJAN ATTACK";
        case "mitm":
          return "MITM";
        case "ultimate":
          return "ULTIMATE";
      }
    })();

    switch (pu.type) {
      case "shield": {
        this.queuePickupLog(`${name}: shield online`, "ok");
        this.popup.show(`${name}: SHIELD`, "ok");
        this.player.grantInvulnerable(now + 4700);
        // Make shield visible in gameplay: for network, also enable the firewall bar.
        if (dept === "network") this.enableShieldWall(now + 4700, 8);
        this.playPowerActivateSfx("shield");
        this.showPowerToast("shield", name, "System hardening active (4.7s)", "rgba(53,208,127,0.95)");
        this.cameras.main.flash(80, 0, 140, 193);
        break;
      }
      case "speed": {
        this.queuePickupLog(`${name}: speed boosted`, "ok");
        this.popup.show(`${name}: SPEED`, "ok");
        this.player.grantSpeedBoost(dept === "network" ? 1.6 : 1.4, now + 5500);
        if (dept === "network") this.setEnemyBulletSpeedFactor(0.85, 5500);
        this.playPowerActivateSfx("speed");
        this.showPowerToast("speed", name, "Mobility + fire response boosted", "rgba(93,188,218,0.95)");
        this.cameras.main.flash(80, 53, 208, 127);
        break;
      }
      case "multishot": {
        this.queuePickupLog(`${name}: multi-shot armed`, "ok");
        this.popup.show(`${name}: MULTI-SHOT`, "ok");
        const shotMode = dept === "security" ? "triple" : "dual";
        this.player.setTempMode({
          shotMode,
          piercing: dept === "security",
          fireRateMult: 0.72,
          bulletSpeedMult: 1.08,
          until: now + 5200,
        });
        this.playPowerActivateSfx("multishot");
        this.showPowerToast("multishot", name, "Weapon output increased", "rgba(162,229,238,0.95)");
        this.cameras.main.flash(80, 93, 188, 218);
        break;
      }
      case "explosion": {
        if (dept === "network") {
          // "Broadcast storm": rain packets that can hit enemies.
          this.queuePickupLog(`${name}: packet flood unleashed`, "warn");
          this.popup.show(`${name}`, "warn", { holdMs: 2400, pulse: true });
          this.startBroadcastStorm(now);
          this.clearEnemyBullets();
          this.jamEnemyFire(1400);
          this.stunEnemies(900);
          this.setEnemyBulletSpeedFactor(0.75, 3000);
          this.playPowerActivateSfx("explosion");
          this.showPowerToast("explosion", name, "Packet rain suppressing threats", "rgba(255,207,92,0.95)");
          this.cameras.main.shake(130, 0.006);
          break;
        }

        this.queuePickupLog(`${name}: detonation triggered`, "warn");
        this.popup.show(`${name}: EXPLOSION`, "warn", { holdMs: 1400, pulse: true });
        this.doExplosion(this.player.x, this.player.y, 240, 2);
        this.clearEnemyBullets();
        // Dept flavor effects
        if (dept === "it") {
          // "Reboot blast": defensive window instead of healing lives.
          this.player.grantInvulnerable(now + 1200);
        } else {
          // Security: enable piercing briefly for follow-up shots.
          this.player.setTempMode({
            piercing: true,
            fireRateMult: 0.85,
            until: now + 3800,
          });
        }
        this.playPowerActivateSfx("explosion");
        this.showPowerToast("explosion", name, "Area purge executed", "rgba(255,207,92,0.95)");
        this.cameras.main.shake(130, 0.006);
        break;
      }
      case "rapidfire": {
        this.queuePickupLog(`${name}: rapid-fire engaged`, "ok");
        this.popup.show(`${name}: RAPID-FIRE`, "ok");
        this.player.setTempMode({
          fireRateMult: 0.55,
          bulletSpeedMult: 1.05,
          until: now + 4200,
        });
        this.playPowerActivateSfx("rapidfire");
        this.showPowerToast("rapidfire", name, "High cadence firing enabled", "rgba(93,188,218,0.95)");
        this.cameras.main.flash(80, 231, 246, 251);
        break;
      }
      case "cooldown": {
        this.queuePickupLog(`${name}: cooldowns reduced`, "ok");
        this.popup.show(`${name}: COOLDOWN -`, "ok");
        this.reducePowerCooldowns();
        this.playPowerActivateSfx("cooldown");
        this.showPowerToast("cooldown", name, "Abilities refreshed", "rgba(176,92,255,0.95)");
        this.cameras.main.flash(80, 176, 92, 255);
        break;
      }
      case "ddos": {
        this.queuePickupLog(`${name}: traffic cannon online`, "danger");
        this.showHudBig("super", name);
        this.playPowerActivateSfx("ddos");
        this.showPowerToast("ddos", name, "Super power armed", "rgba(255,59,88,0.96)");
        this.startDdosBarrage(now);
        this.cameras.main.flash(90, 255, 59, 88);
        break;
      }
      case "phishing": {
        this.queuePickupLog(`${name}: lures deployed`, "warn");
        this.showHudBig("super", name);
        this.playPowerActivateSfx("phishing");
        this.showPowerToast("phishing", name, "Super power armed", "rgba(255,207,92,0.96)");
        this.startPhishingHook(now);
        this.cameras.main.flash(90, 255, 207, 92);
        break;
      }
      case "trojan": {
        this.queuePickupLog(`${name}: payload inserted into hostile rows`, "danger");
        this.showHudBig("super", name);
        this.playPowerActivateSfx("trojan");
        this.showPowerToast("trojan", name, "Super power armed", "rgba(53,208,127,0.96)");
        this.deployTrojan(now);
        this.cameras.main.flash(90, 53, 208, 127);
        break;
      }
      case "mitm": {
        this.queuePickupLog(`${name}: inline interception enabled`, "ok");
        this.showHudBig("super", "MITM: REFLECT");
        this.playPowerActivateSfx("mitm");
        this.showPowerToast("mitm", "MITM REFLECT", "Super power armed", "rgba(93,188,218,0.96)");
        this.mitmUntil = Math.max(this.mitmUntil, now + 9000);
        this.cameras.main.flash(90, 0, 140, 193);
        break;
      }
      case "ultimate": {
        this.queuePickupLog("ULTIMATE acquired", "danger");
        this.playPowerActivateSfx("ultimate");
        this.showPowerToast("ultimate", "ULTIMATE", "Ultimate sequence online", "rgba(255,59,88,0.98)");
        this.activateUltimate(now);
        break;
      }
    }
  }

  private activateUltimate(now: number) {
    const until = now + 2800;
    this.ultimateUntil = until;
    this.ultimateTickAt = now;
    this.securityUltimatePulse = 0;

    if (this.deptId === "network") {
      // NETWORK: Constant beam that tracks the player.
      this.feed.push("100g Link FLAP", "danger");
      this.showHudBig("ultimate", "100g LINK FLAP");
      this.events.emit("sfx", "powerAoE");
      this.beamUntil = until;
      return;
    }

    if (this.deptId === "security") {
      // SECURITY: toned-down damage, stronger visual impact with SIEM laser beams.
      this.feed.push("SIEM Laser Grid: precision containment online", "danger");
      this.showHudBig("ultimate", "SIEM LASER GRID");
      this.events.emit("sfx", "powerFreeze");
      this.player.grantInvulnerable(now + 900);
      this.jamEnemyFire(900);
      return;
    }

    // IT: emergency maintenance window (patch pulses).
    this.feed.push("Wartungsfenster: emergency patch deployment", "warn");
    this.showHudBig("ultimate", "WARTUNGSFENSTER");
    this.events.emit("sfx", "powerAoE");
    this.clearEnemyBullets();
    this.jamEnemyFire(1200);
    this.player.grantInvulnerable(now + 1200);
    this.player.setTempMode({ fireRateMult: 0.62, bulletSpeedMult: 1.06, until });
  }

  private updateBeam(now: number) {
    const body = this.beam.body as Phaser.Physics.Arcade.Body;
    if (now >= this.beamUntil) {
      if (this.beam.active) {
        this.beam.setActive(false);
        this.beam.setVisible(false);
        body.enable = false;
      }
      return;
    }

    this.beam.setActive(true);
    this.beam.setVisible(true);
    body.enable = true;

    const height = Math.max(40, this.player.y - HUD_H - 6);
    this.beam.setDisplaySize(30, height);
    this.beam.setOrigin(0.5, 1.0);
    this.beam.setPosition(this.player.x, this.player.y - 10);
    body.setSize(this.beam.displayWidth, this.beam.displayHeight, true);

    // Flicker for "link flap" vibe.
    this.beam.setAlpha(0.68 + Math.random() * 0.22);
  }

  private updateUltimate(now: number) {
    if (now >= this.ultimateUntil) return;
    if (now < this.ultimateTickAt) return;

    // Tick every 210ms.
    this.ultimateTickAt = now + 210;

    if (this.deptId === "security") {
      this.securityUltimatePulse += 1;
      if (this.securityUltimatePulse % 3 === 0) this.clearEnemyBullets();

      const xMain = Phaser.Math.Clamp(this.player.x + Phaser.Math.Between(-70, 70), 24, GAME_W - 24);
      const xSide = Phaser.Math.Between(24, GAME_W - 24);
      this.spawnSecurityLaserBeam(xMain);
      this.spawnSecurityLaserBeam(xSide);
      if (this.securityUltimatePulse % 2 === 0) {
        this.spawnSecurityLaserBeam(Phaser.Math.Between(24, GAME_W - 24), 0.75);
      }

      this.applySecurityLaserDamage(xMain, now);
      this.applySecurityLaserDamage(xSide, now);
      return;
    }

    if (this.deptId === "it") {
      this.clearEnemyBullets();
      this.stunEnemies(240);
      this.doExplosion(this.player.x, this.player.y - 40, 320, 1);
      return;
    }
  }

  private doExplosion(x: number, y: number, radius: number, damage: number) {
    const ring = this.add.circle(x, y, 10, 0xff3b58, 0.12).setDepth(18);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 360,
      ease: "Sine.easeOut",
      onComplete: () => ring.destroy(),
    });

    const enemies = this.enemies.getChildren() as Enemy[];
    for (const e of enemies) {
      const d = Phaser.Math.Distance.Between(e.x, e.y, x, y);
      if (d <= radius) e.takeDamage(damage, "explosion");
    }
  }

  private spawnSecurityLaserBeam(x: number, intensity = 1) {
    const h = GAME_H - HUD_H - 10;
    const y = HUD_H + 5 + h / 2;
    const outer = this.add
      .rectangle(x, y, 11, h, BRAND.danger, 0.12 * intensity)
      .setDepth(11)
      .setBlendMode(Phaser.BlendModes.ADD);
    const mid = this.add
      .rectangle(x, y, 6, h, 0xb05cff, 0.2 * intensity)
      .setDepth(12)
      .setBlendMode(Phaser.BlendModes.ADD);
    const core = this.add
      .rectangle(x, y, 2, h, 0xe7f6fb, 0.78 * intensity)
      .setDepth(13)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: [outer, mid, core],
      alpha: 0,
      duration: 180,
      ease: "Sine.easeIn",
      onComplete: () => {
        outer.destroy();
        mid.destroy();
        core.destroy();
      },
    });
  }

  private applySecurityLaserDamage(x: number, now: number) {
    const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && e.inFormation && !e.quarantined);
    let hits = 0;
    const maxHits = 5;
    for (const e of enemies) {
      if (hits >= maxHits) break;
      if (Math.abs(e.x - x) > 18) continue;
      if (!e.active) continue;
      if (typeof (e as any).takeDamage !== "function") continue;
      e.takeDamage(1, "laser-grid");
      // Enemy may be destroyed by the hit, so only stun if still alive.
      if (e.active && typeof (e as any).stunUntil === "function") e.stunUntil(now + 180);
      hits += 1;
    }
  }

  private reducePowerCooldowns() {
    // Reduce remaining cooldown by setting lastUseAt further in the past.
    for (const p of this.powers) {
      const a: any = p.ability as any;
      if (typeof a.lastUseAt !== "number") continue;
      a.lastUseAt -= 3500;
    }
  }

  private onEnemyBulletHitsWall(a: any, b: any) {
    const bullet = this.resolveBullet(a, b);
    if (!bullet) return;
    if (!this.wall.isEnabled(this.time.now)) return;
    const x = bullet.x;
    bullet.destroy();
    this.applyShieldWallHit(x, 1);
  }

  private onEnemyBulletHitsPlayerFirewall(a: any, b: any) {
    const bullet = this.resolveBullet(a, b);
    if (!bullet) return;
    const now = this.time.now;
    if (!this.playerFirewall.isEnabled(now)) return;
    const x = bullet.x;
    bullet.destroy();
    this.applyPlayerFirewallHit(x, this.playerFirewall.y - 10, 1);
  }

  private onEnemyBulletHitsPlayer(a: any, b: any) {
    const bullet = this.resolveBullet(a, b);
    if (!bullet) return;
    if (!this.player || !this.player.active) return;
    if (this.godMode) {
      bullet.destroy();
      this.events.emit("sfx", "hit");
      return;
    }

    const now = this.time.now;
    // If the IT player firewall is active, treat near-firewall hits as blocked (avoid overlap order issues).
    if (this.playerFirewall.isEnabled(now)) {
      const halfW = this.playerFirewall.displayWidth / 2;
      const halfH = this.playerFirewall.displayHeight / 2;
      if (
        Math.abs(bullet.x - this.playerFirewall.x) <= halfW &&
        bullet.y >= this.playerFirewall.y - halfH &&
        bullet.y <= this.playerFirewall.y + halfH
      ) {
        const x = bullet.x;
        bullet.destroy();
        this.applyPlayerFirewallHit(x, this.playerFirewall.y - 10, 1);
        return;
      }
    }
    if (now < this.mitmUntil) {
      const x = bullet.x;
      const y = bullet.y;
      bullet.destroy();
      // Reflect as a friendly packet back into the swarm.
      this.spawnFxPacket(x, y, Phaser.Math.Between(-40, 40), -560, { tint: BRAND.cyan, piercing: true });
      this.events.emit("sfx", "hit");
      if (Math.random() < 0.35) this.feed.push("MITM: reflected hostile packet", "ok");
      return;
    }

    bullet.destroy();
    if (this.player.isInvulnerable(now)) {
      this.feed.push("Blocked: reroute invulnerability", "ok");
      return;
    }
    this.run.lives -= 1;
    this.feed.push("HIT: endpoint compromised (life -1)", "danger");
    this.showCompromiseFeedback("Hostile packet impact");
    // Brief post-hit safety window to prevent instant multi-hit drains.
    if (this.run.lives > 0) this.player.grantInvulnerable(now + 1200);
    if (this.run.lives <= 0) this.finishRun(this.makeDefeatSummary("lives"));
  }

  private onEnemyHitsPlayer(a: any, b: any) {
    const e = this.resolveEnemy(a, b);
    if (!e || !e.active) return;
    // Only phishing runners can ram-damage the player. Regular enemies are handled by breach logic.
    const rogue = (e as any).rogue as { type: "phish" } | undefined;
    if (!rogue || rogue.type !== "phish") return;
    if (!this.player || !this.player.active) return;

    const now = this.time.now;
    // Consume the runner on contact.
    e.destroy();
    if (this.godMode) {
      this.feed.push("GODMODE: phishing runner neutralized", "ok");
      this.events.emit("sfx", "hit");
      return;
    }

    if (this.player.isInvulnerable(now)) {
      this.feed.push("Blocked: phishing runner bounced off shield", "ok");
      this.events.emit("sfx", "hit");
      return;
    }

    this.run.lives -= 1;
    this.feed.push("RAMMED: phishing runner hit endpoint (life -1)", "danger");
    this.showCompromiseFeedback("Phishing runner breached endpoint");
    if (this.run.lives > 0) this.player.grantInvulnerable(now + 1200);
    if (this.run.lives <= 0) this.finishRun(this.makeDefeatSummary("lives"));
  }

  private onPlayerHitsPowerUp(a: any, b: any) {
    const pu = this.resolvePowerUp(a, b);
    if (!pu) return;
    this.onPickup(pu);
  }

  private resolveBullet(a: any, b: any): Bullet | null {
    const A = a?.gameObject ?? a;
    const B = b?.gameObject ?? b;
    const isBullet = (o: any): o is Bullet =>
      !!o && typeof o.destroy === "function" && (o.name === "bullet" || typeof o.piercing === "boolean");
    return isBullet(A) ? A : isBullet(B) ? B : null;
  }

  private resolveEnemy(a: any, b: any): Enemy | null {
    const A = a?.gameObject ?? a;
    const B = b?.gameObject ?? b;
    const isEnemy = (o: any): o is Enemy => !!o && typeof o.takeDamage === "function" && o.name === "enemy";
    return isEnemy(A) ? A : isEnemy(B) ? B : null;
  }

  private resolvePowerUp(a: any, b: any): PowerUp | null {
    const A = a?.gameObject ?? a;
    const B = b?.gameObject ?? b;
    // IMPORTANT: Do NOT key off `type`, Phaser game objects also have a `type` string.
    // Only accept actual power-up sprites (we set `name = "powerUp"` in PowerUp ctor).
    const isPowerUp = (o: any): o is PowerUp => !!o && o.name === "powerUp" && typeof o.destroy === "function";
    return isPowerUp(A) ? A : isPowerUp(B) ? B : null;
  }

  private finishRun(defeatSummary?: string) {
    if (this.exiting) return;
    this.exiting = true;
    this.run.paused = true;
    this.stopRandomSwarm();
    this.destroyTcpdumpOverlay();
    this.destroyHoneypod();
    const best = this.registry.get(registryKeys.best) as number;
    if (this.run.score > best) this.registry.set(registryKeys.best, this.run.score);
    this.run.defeatSummary = defeatSummary ?? this.makeDefeatSummary("unknown");
    this.run.scoreSubmitted = false;
    this.registry.set(registryKeys.run, this.run);
    this.scene.start("gameover");
  }

  private onBreach(now: number) {
    if (now < this.breachCooldownUntil) return;
    if (this.godMode) {
      this.feed.push("GODMODE: breach prevented", "ok");
      this.clearEnemyBullets();
      this.stunEnemies(500);
      return;
    }
    this.breachCooldownUntil = now + 1200;

    this.clearEnemyBullets();
    this.stunEnemies(900);
    this.cameras.main.shake(160, 0.008);
    this.events.emit("sfx", "alarm");

    this.run.lives -= 1;
    this.feed.push("BREACH: perimeter hit (life -1)", "danger");
    this.popup.show("BREACH", "danger");
    this.showCompromiseFeedback("Perimeter breached");

    if (this.run.lives <= 0) {
      this.finishRun(this.makeDefeatSummary("breach"));
      return;
    }

    // Push formation up to restore playable space.
    const enemies = this.enemies.getChildren() as Enemy[];
    let minY = Infinity;
    for (const e of enemies) if (e.active) minY = Math.min(minY, e.y);
    if (minY === Infinity) return;
    const targetMinY = HUD_H + 32;
    const dy = targetMinY - minY;
    for (const e of enemies) {
      if (!e.active) continue;
      e.y += dy;
    }
  }

  private makeDefeatSummary(reason: "breach" | "lives" | "surrender" | "unknown") {
    const stolen = Phaser.Math.Between(12, 480);
    const hosts = Phaser.Math.Between(3, 57);
    const services = Phaser.Math.Between(1, 9);
    const malware = Phaser.Math.Between(1, 6);
    const r =
      reason === "breach"
        ? "Perimeter-Breach"
        : reason === "lives"
          ? "Endpoint-Kompromittierung"
          : reason === "surrender"
            ? "Operator Surrender"
            : "Incident Escalation";
    return (
      `You have lost the attack.\n` +
      (reason === "surrender" ? `You gave up incident response under fire.\n` : "") +
      `The hackers managed to infiltrate your network, deploy malware on your servers and exfiltrate ~${stolen} GB of data.\n` +
      `Impact: ${hosts} hosts compromised, ${services} services disrupted, ${malware} malware artifacts detected.\n` +
      `Root cause: ${r}.`
    );
  }

  private renderHud(now: number) {
    this.hudScore.setText(`Score: ${this.run.score}`);
    this.hudLives.setText(`Lives: ${this.run.lives}`);
    this.hudWave.setText(`Level: ${this.run.wave}`);
    this.hudBoss.setText(this.boss ? `Boss: ${this.boss.pct()}%` : "");

    const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
    const cReady = hex(BRAND.ok);
    const cCd = "rgba(231,246,251,0.38)";
    const cActive = hex(BRAND.danger);
    const blinkOn = Math.floor(now / 140) % 2 === 0;

    if (!this.isMobile) {
      for (let i = 0; i < this.hudPowerLines.length; i++) {
        const p = this.powers[i];
        if (!p) continue;
        const cdMs = p.ability.cooldownRemainingMs(now);
        const cd = Math.ceil(cdMs / 1000);
        const active = p.ability.isActive(now);

        const status = active ? "(ACTIVE)" : cdMs === 0 ? "(READY)" : `(CD ${cd}s)`;
        this.hudPowerLines[i].setText(`${p.keyLabel}: ${p.ability.name} ${status}`);
        this.hudPowerLines[i].setColor(active ? cActive : cdMs === 0 ? cReady : cCd);
        this.hudPowerLines[i].setAlpha(active ? (blinkOn ? 1 : 0.35) : 1);
      }

      const audioState = this.audio.muted ? "Muted" : "On";
      const line1 = `Mode: ${this.gameMode.label.toUpperCase()}  |  § Console`;
      let line2 = `M Audio:${audioState}  |  H Help  |  L Lose`;
      if (this.godMode) {
        line2 += "  |  GOD R/T/Z";
      }
      this.hudMisc.setText(`${line1}\n${line2}`);
    }

    if (this.mobilePowerButtons) {
      for (const btn of this.mobilePowerButtons) {
        const p = this.powers.find((x) => x.keyLabel === btn.keyLabel);
        if (!p) continue;
        const cdMs = p.ability.cooldownRemainingMs(now);
        const cd = Math.ceil(cdMs / 1000);
        const active = p.ability.isActive(now);
        btn.cd.setText(active ? "ACTIVE" : cdMs === 0 ? "READY" : `CD ${cd}s`);
        btn.cd.setColor(active ? cActive : cdMs === 0 ? cReady : cCd);
        btn.t.setColor(active ? cActive : cdMs === 0 ? "rgba(231,246,251,0.9)" : "rgba(231,246,251,0.55)");
        btn.t.setAlpha(active ? (blinkOn ? 1 : 0.35) : 1);
        btn.bg.setAlpha(active ? (blinkOn ? 0.95 : 0.45) : cdMs === 0 ? 0.82 : 0.55);
        btn.bg.setStrokeStyle(2, active ? BRAND.danger : cdMs === 0 ? BRAND.ok : BRAND.cyan, active ? 0.65 : cdMs === 0 ? 0.55 : 0.25);
      }
    }
  }

  private attachEnemyDownHandlers() {
    for (const e of this.enemies.getChildren() as Enemy[]) {
      if ((e as any).__downHooked) continue;
      (e as any).__downHooked = true;
      e.on("down", (enemy: Enemy) => this.onEnemyDown(enemy));
    }
  }

  private advanceWave(now: number) {
    this.waveAdvanceLockUntil = now + 900;
    const next = this.run.wave + 1;
    this.run.wave = next;

    this.feed.push("All threats contained. Next incident incoming...", "ok");
    this.events.emit("sfx", "alarm");

    // Short intermission with title (1-2s), then spawn.
    this.startIntermission(now, next);
  }

  private startBossWave(now: number) {
    this.clearBossColliders();
    // Reset attack director for boss (boss itself is the pressure).
    if (this.attackType === "xss") this.clearXssAttackLabels();
    this.attackType = "none";
    this.attackUntil = -Infinity;
    this.nextAttackAt = Infinity;
    this.attackShootChanceMult = 1;
    this.attackBulletSpeedMult = 1;
    this.attackFormationSpeedMult = 1;
    this.enemyFireIntervalMs = this.baselineEnemyFireIntervalMs();
    this.applyAggro(1, 1);

    this.clearEnemyBullets();
    this.enemies.clear(true, true);

    const tier = Math.max(1, Math.floor(this.run.wave / 5));
    const hpMax = 85 + tier * 45;
    this.boss = new Boss(this, GAME_W / 2, HUD_H + 70, TEX.boss, hpMax, tier);
    this.add.existing(this.boss);
    this.physics.add.existing(this.boss);
    this.boss.setDepth(5);
    this.boss.setAlpha(0.98);
    this.boss.setTint(0xffffff);
    const body = this.boss.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);

    this.bossDir = 1;
    this.bossNextShotAt = now + Math.max(120, Math.round(650 / this.gameMode.fireIntervalMult));
    this.bossNextSpitAt = now + Math.max(280, Math.round(800 * this.gameMode.attackIntervalMult));
    this.bossUntil = Infinity;

    this.boss.on("down", (b: Boss) => this.onBossDown(this.time.now, b));

    // Overlaps: bullets & beam can damage boss.
    this.bossColliders.push(
      this.physics.add.overlap(
      this.player.getBulletGroup(),
      this.boss,
      (o1, o2) => this.onBossHit(o1, o2, "bullet"),
      undefined,
      this,
      ),
    );
    this.bossColliders.push(
      this.physics.add.overlap(
      this.fxBullets,
      this.boss,
      (o1, o2) => this.onBossHit(o1, o2, "packet"),
      undefined,
      this,
      ),
    );
    this.bossColliders.push(
      this.physics.add.overlap(
      this.beam,
      this.boss,
      (o1, o2) => this.onBossBeamHit(o1, o2),
      undefined,
      this,
      ),
    );

    this.feed.push(`BOSS LEVEL: Mothership detected (Tier ${tier})`, "danger");
    this.feed.push("Incoming: heavy payload carrier", "warn");
    this.popup.show("MOTHERSHIP INBOUND", "danger", { holdMs: 2600, pulse: true });
    this.events.emit("sfx", "alarm");

    // Banner with boss vibe.
    const banner = this.add
      .text(GAME_W / 2, HUD_H + 18, `BOSS: MOTHERSHIP (TIER ${tier})`, {
        fontSize: "16px",
        color: "rgba(231,246,251,0.92)",
        backgroundColor: "rgba(255,59,88,0.18)",
        padding: { left: 14, right: 14, top: 8, bottom: 8 },
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: banner,
      alpha: 0,
      y: HUD_H + 10,
      duration: 1600,
      delay: 1200,
      ease: "Sine.easeIn",
      onComplete: () => banner.destroy(),
    });
  }

  private resolveBossAndBullet(
    a: any,
    b: any,
  ): { boss: Boss; bullet: Bullet } | null {
    // Phaser can pass bodies in some collision paths; normalize to game objects.
    const A = a?.gameObject ?? a;
    const B = b?.gameObject ?? b;

    const isBoss = (o: any) => !!o && typeof o.takeDamage === "function" && (o.name === "boss" || typeof o.pct === "function");
    const isBullet = (o: any) => !!o && (o.name === "bullet" || typeof o.piercing === "boolean");

    const boss = isBoss(A) ? (A as any as Boss) : isBoss(B) ? (B as any as Boss) : null;
    const bullet = isBullet(A) ? (A as any as Bullet) : isBullet(B) ? (B as any as Bullet) : null;
    if (!boss || !bullet) return null;
    return { boss, bullet };
  }

  private onBossHit(
    a: any,
    b: any,
    kind: "bullet" | "packet",
  ) {
    const hit = this.resolveBossAndBullet(a, b);
    if (!hit) return;
    const { boss, bullet } = hit;

    // Boss can be destroyed during the collision step; guard hard to avoid crashes.
    if (!boss.active || typeof (boss as any).takeDamage !== "function") return;

    const isSecurity = this.deptId === "security";
    const crit = kind === "bullet" && isSecurity && Math.random() < 0.22;
    const dmg = kind === "bullet" ? (crit ? 3 : 1) : 1;

    boss.takeDamage(dmg, crit ? "0day" : kind);
    if (crit) this.feed.push("0-day exploited: boss critical hit", "ok");
    this.events.emit("sfx", "hit");

    if (!bullet.piercing) bullet.destroy();
    if (!boss.active) return;
    if (boss.pct() % 10 === 0 && Math.random() < 0.25) {
      this.popup.show(`MOTHERSHIP ${boss.pct()}%`, "warn", { holdMs: 900, pulse: true });
    }
  }

  private onBossBeamHit(
    a: any,
    b: any,
  ) {
    const A = a?.gameObject ?? a;
    const B = b?.gameObject ?? b;
    const boss = (typeof (A as any).takeDamage === "function" ? A : typeof (B as any).takeDamage === "function" ? B : null) as
      | Boss
      | null;
    if (!boss || !boss.active) return;
    boss.takeDamage(2, "beam");
  }

  private onBossDown(now: number, boss: Boss) {
    this.clearBossColliders();
    // Prevent the "no enemies" check from advancing the wave twice.
    this.waveAdvanceLockUntil = Math.max(this.waveAdvanceLockUntil, now + 2000);

    const bx = boss.x;
    const by = boss.y;

    this.run.score += boss.scoreValue;
    this.feed.push("MOTHERSHIP DOWN: threat neutralized", "ok");
    this.popup.show("MOTHERSHIP DOWN", "ok", { holdMs: 2400, pulse: true });
    this.events.emit("sfx", "explode");
    this.clearEnemyBullets();

    // Big boom
    this.doExplosion(bx, by + 10, 420, 3);
    this.cameras.main.shake(240, 0.01);

    // Spit rewards: lots of power-ups (incl. specials/ultimate).
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(60 * i, () => {
        this.spawnBossPowerUp(bx + Phaser.Math.Between(-90, 90), by + 20);
      });
    }

    this.boss = null;

    this.time.delayedCall(650, () => {
      // After boss, resume normal incidents and attacks.
      this.scheduleNextAttack(this.time.now);
      this.advanceWave(this.time.now);
    });
  }

  private clearBossColliders() {
    for (const c of this.bossColliders) c.destroy();
    this.bossColliders = [];
  }

  private updateBoss(now: number) {
    if (!this.boss) return;

    // Horizontal patrol.
    const b = this.boss;
    const tier = b.tier;
    const speed = (1.6 + tier * 0.25) * this.gameMode.enemySpeedMult;
    b.x += this.bossDir * speed;
    b.y = HUD_H + 72 + Math.sin(now / 520) * 4;
    if (b.x < 140) this.bossDir = 1;
    if (b.x > GAME_W - 140) this.bossDir = -1;

    // Fire pattern.
    if (now >= this.bossNextShotAt) {
      const interval = Math.max(90, Math.round((320 - tier * 18) / this.gameMode.fireIntervalMult));
      this.bossNextShotAt = now + interval;
      this.bossFire(now, b);
    }

    // "Power-up vomit".
    if (now >= this.bossNextSpitAt) {
      const interval = Math.max(300, Math.round((980 - tier * 40) * this.gameMode.attackIntervalMult));
      this.bossNextSpitAt = now + interval;
      const n = Phaser.Math.Clamp(1 + Math.floor(tier / 2), 1, 4);
      for (let i = 0; i < n; i++) this.spawnBossPowerUp(b.x + Phaser.Math.Between(-80, 80), b.y + 18);
      if (Math.random() < 0.15) this.feed.push("Mothership payload: power-ups spilling", "warn");
    }
  }

  private bossFire(now: number, b: Boss) {
    const tier = b.tier;
    const baseV = (260 + tier * 12) * this.gameMode.bulletSpeedMult;
    const volley = tier >= 5 ? [-80, -40, 0, 40, 80] : [-50, 0, 50];

    const fireOne = (dx: number, vx: number) => {
      const bullet = this.enemyBullets.get(b.x + dx, b.y + 34, TEX.enemyBullet) as Bullet | null;
      if (!bullet) return;
      bullet.setActive(true);
      bullet.setVisible(true);
      bullet.setDepth(4);
      bullet.setTexture(TEX.enemyBullet);
      bullet.clearTint();
      bullet.setTint(BRAND.orange);
      const body = bullet.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setVelocity(vx, baseV);
    };

    for (const dx of volley) fireOne(dx, dx * 0.9);

    if (tier >= 3 && Math.random() < 0.35) {
      // Side sweep packets.
      fireOne(-100, -220);
      fireOne(100, 220);
    }

    if (Math.random() < 0.12) this.events.emit("sfx", "alarm");
  }

  private spawnBossPowerUp(x: number, y: number) {
    // Boss rewards are generous and include specials more often.
    const r = Math.random();
    const type: PowerUpType =
      r < 0.10
        ? "ultimate"
        : r < 0.55
          ? Phaser.Utils.Array.GetRandom(this.specialPowerUpPoolForDept())
          : Phaser.Utils.Array.GetRandom(this.powerUpPoolForDept());

    this.spawnPowerUpForced(x, y, type);
  }

  private spawnPowerUpForced(x: number, y: number, type: PowerUpType) {
    const tex = this.powerUpTexture(type);
    const pu = this.powerUps.get(x, y, tex) as PowerUp | null;
    if (!pu) return;
    pu.type = type;
    pu.setTexture(tex);
    pu.clearTint();
    if (type === "ultimate") {
      pu.setTint(this.deptId === "network" ? 0x008cc1 : this.deptId === "it" ? 0x35d07f : 0xb05cff);
    }
    pu.setActive(true);
    pu.setVisible(true);
    pu.setDepth(8);
    this.add.existing(pu);
    this.physics.add.existing(pu);
    const body = pu.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(Phaser.Math.Between(-35, 35), Phaser.Math.Between(90, 150));
    this.stylePowerUp(pu);
  }

  private announceWave() {
    const spec = this.waveMgr.currentSpec();
    this.feed.push(spec.title, "info");
    for (const m of spec.introEvents) this.feed.push(m, "warn");
    this.events.emit("sfx", "alarm");

    // Extra ops noise (rare) to keep the log feeling alive.
    if (Math.random() < 0.35) {
      const extra = Phaser.Utils.Array.GetRandom(["SLA Expried", "ServalX Ticket Pending", "Wartungsfenster"]);
      this.feed.push(extra, extra === "SLA Expried" ? "danger" : "warn");
    }
  }

  private scheduleNextAttack(now: number) {
    // Slightly calmer pacing (especially on mobile).
    const scale = this.gameMode.attackIntervalMult;
    const min = Math.max(2500, Math.round((this.isMobile ? 13000 : 11000) * scale));
    const max = Math.max(min + 500, Math.round((this.isMobile ? 19500 : 17000) * scale));
    this.nextAttackAt = now + Phaser.Math.Between(min, max);
  }

  private updateAttackDirector(now: number) {
    if (this.run.wave < this.attackStartWaveForMode()) return;
    if (this.attackType !== "none" && now >= this.attackUntil) {
      if (this.attackType === "xss") this.clearXssAttackLabels();
      this.attackType = "none";
      this.attackShootChanceMult = 1;
      this.attackBulletSpeedMult = 1;
      this.attackFormationSpeedMult = 1;
      this.enemyFireIntervalMs = this.baselineEnemyFireIntervalMs();
      this.applyAggro(1, 1);
      this.feed.push("ATTACK MITIGATED: stability restored", "ok");
      if (Math.random() < 0.4) this.feed.push("Wartungsfenster", "warn");
      this.scheduleNextAttack(now);
      return;
    }

    if (this.attackType !== "none") return;
    if (now < this.nextAttackAt) return;

    const roll = Math.random();
    const t: "incoming" | "phishing" | "ddos" | "xss" =
      roll < 0.25 ? "incoming" : roll < 0.5 ? "phishing" : roll < 0.75 ? "ddos" : "xss";
    this.startAttack(now, t);
  }

  private startAttack(now: number, t: "incoming" | "phishing" | "ddos" | "xss") {
    this.attackType = t;
    const baseDuration = t === "ddos" ? 6000 : t === "phishing" ? 7600 : t === "xss" ? 6200 : 5600;
    this.attackUntil = now + Math.round(baseDuration * this.gameMode.attackDurationMult);
    this.events.emit("sfx", "alarm");
    const df = this.isMobile ? 0.78 : 0.9;

    if (t === "incoming") {
      this.feed.push("INCOMING ATTACK: hostile traffic spike", "danger");
      if (Math.random() < 0.45) this.feed.push("SLA Expried", "danger");
      this.attackShootChanceMult = 1.8 * df;
      this.attackBulletSpeedMult = 1.12;
      this.attackFormationSpeedMult = 1.12;
      this.enemyFireIntervalMs = Math.max(
        70,
        Math.round((this.isMobile ? 140 : 130) / this.gameMode.fireIntervalMult),
      );
      this.applyAggro(1.1, 1.06);
      this.banner("INCOMING ATTACK");
      // Immediate effect: short spike volley from several nodes.
      this.triggerIncomingSpike(now);
      return;
    }

    if (t === "phishing") {
      this.feed.push("PHISHING ATTACK INCOMING: credential lure campaign", "danger");
      if (Math.random() < 0.55) this.feed.push("ServalX Ticket Pending", "warn");
      this.attackShootChanceMult = 2.25 * df;
      this.attackBulletSpeedMult = 1.08;
      this.attackFormationSpeedMult = 1.04;
      this.enemyFireIntervalMs = Math.max(
        70,
        Math.round((this.isMobile ? 140 : 135) / this.gameMode.fireIntervalMult),
      );
      this.applyAggro(1.03, 1.08);
      this.banner("PHISHING ATTACK");
      // Immediate effect: some enemies break formation and rush the player (ram-only damage).
      this.startPhishingRun(now);
      return;
    }

    if (t === "xss") {
      this.feed.push("XSS ATTACK INCOMING: reflected payload vectors detected", "danger");
      if (Math.random() < 0.5) this.feed.push("Cross Site Scripting attempt escalating", "warn");
      this.attackShootChanceMult = 2.15 * df;
      this.attackBulletSpeedMult = 1.16;
      this.attackFormationSpeedMult = 1.06;
      this.enemyFireIntervalMs = Math.max(
        70,
        Math.round((this.isMobile ? 132 : 118) / this.gameMode.fireIntervalMult),
      );
      this.applyAggro(1.08, 1.1);
      this.banner("XSS ATTACK");
      this.triggerXssVolley(now);
      return;
    }

    // ddos
    this.feed.push("DDOS ATTACK INCOMING: volumetric flood detected", "danger");
    if (Math.random() < 0.55) this.feed.push("SLA Expried", "danger");
    this.attackShootChanceMult = 2.6 * df;
    this.attackBulletSpeedMult = 1.22;
    this.attackFormationSpeedMult = 1.12;
    this.enemyFireIntervalMs = Math.max(70, Math.round((this.isMobile ? 125 : 110) / this.gameMode.fireIntervalMult));
    this.applyAggro(1.12, 1.12);
    this.banner("DDOS ATTACK");
    // Immediate effect: ALL enemies fire one projectile downward.
    this.triggerDdosVolley(now);
  }

  private markXssAttackLabel(e: Enemy) {
    if (!e.active || e.quarantined || !e.inFormation) return;
    (e as any).__xssAttackLabel = true;
    e.setTag("XSS ATTACK", {
      color: "rgba(255,139,102,0.95)",
      bg: "rgba(36,10,7,0.62)",
    });
  }

  private clearXssAttackLabels() {
    for (const e of this.enemies.getChildren() as Enemy[]) {
      if (!e.active) continue;
      if (!(e as any).__xssAttackLabel) continue;
      delete (e as any).__xssAttackLabel;
      if (e.quarantined) continue;
      e.clearTag();
    }
  }

  private banner(text: string) {
    const b = this.add
      .text(GAME_W / 2, HUD_H + 28, text, {
        fontSize: "18px",
        color: "rgba(231,246,251,0.95)",
        backgroundColor: "rgba(255,59,88,0.25)",
        padding: { left: 14, right: 14, top: 8, bottom: 8 },
      })
      .setOrigin(0.5)
      .setDepth(21);
    this.tweens.add({
      targets: b,
      alpha: 0,
      y: HUD_H + 18,
      duration: 900,
      delay: 900,
      ease: "Sine.easeIn",
      onComplete: () => b.destroy(),
    });
  }

  private spawnEnemyBullet(x: number, y: number, vx: number, vy: number) {
    const b = this.enemyBullets.get(x, y, TEX.enemyBullet) as Bullet | null;
    if (!b) return false;
    b.setActive(true);
    b.setVisible(true);
    b.setDepth(4);
    b.setTexture(TEX.enemyBullet);
    b.clearTint();
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(vx, vy);
    return true;
  }

  private triggerDdosVolley(now: number) {
    if (this.run.wave < this.shootStartWaveForMode()) return;
    const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && e.inFormation);
    if (enemies.length === 0) return;

    const baseV =
      (this.deptId === "network" ? 240 : 280) *
      this.enemyBulletSpeedFactor *
      this.attackBulletSpeedMult *
      this.gameMode.bulletSpeedMult;

    let fired = 0;
    for (const e of enemies) {
      const ok = this.spawnEnemyBullet(e.x, e.y + 12, Phaser.Math.Between(-12, 12), baseV);
      if (ok) fired++;
    }
    if (fired > 0) this.feed.push(`DDOS: ${fired} nodes fired simultaneously`, "danger");
  }

  private triggerIncomingSpike(now: number) {
    if (this.run.wave < this.shootStartWaveForMode()) return;
    const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && e.inFormation);
    if (enemies.length === 0) return;
    const picks = Phaser.Utils.Array.Shuffle(enemies).slice(0, this.isMobile ? 6 : 10);

    const baseV =
      (this.deptId === "network" ? 240 : 280) *
      this.enemyBulletSpeedFactor *
      this.attackBulletSpeedMult *
      this.gameMode.bulletSpeedMult;
    for (const e of picks) this.spawnEnemyBullet(e.x, e.y + 12, Phaser.Math.Between(-24, 24), baseV);
  }

  private triggerXssVolley(now: number) {
    if (this.run.wave < this.shootStartWaveForMode()) return;
    const enemies = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && e.inFormation && !e.quarantined);
    if (enemies.length === 0) return;
    const picks = Phaser.Utils.Array.Shuffle(enemies).slice(0, this.isMobile ? 6 : 9);

    const baseV =
      (this.deptId === "network" ? 240 : 280) *
      this.enemyBulletSpeedFactor *
      this.attackBulletSpeedMult *
      this.gameMode.bulletSpeedMult;
    const diag = Math.max(68, Math.min(130, Math.round(baseV * 0.34)));

    for (const e of picks) {
      this.markXssAttackLabel(e);
      this.spawnEnemyBullet(e.x - 3, e.y + 12, -diag, baseV);
      this.spawnEnemyBullet(e.x + 3, e.y + 12, diag, baseV);
    }
  }

  private startPhishingRun(now: number) {
    // Repeated bursts during the attack window.
    const rounds = this.gameModeId === "ultra" ? 6 : this.gameModeId === "hard" ? 5 : 4;
    const every = this.gameModeId === "ultra" ? 980 : this.gameModeId === "hard" ? 1140 : 1350;
    for (let i = 0; i < rounds; i++) {
      this.time.delayedCall(i * every, () => {
        if (this.exiting) return;
        if (this.attackType !== "phishing") return;
        this.launchPhishingRunners();
      });
    }
  }

  private launchPhishingRunners() {
    const enemiesAll = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && e.inFormation && !e.quarantined);
    if (enemiesAll.length === 0) return;

    const phishers = enemiesAll.filter((e) => e.kind === "phisher");
    const pool = phishers.length ? phishers : enemiesAll;
    const count = this.isMobile ? 1 : 2;
    const picks = Phaser.Utils.Array.Shuffle(pool).slice(0, Math.min(count, pool.length));

    for (const e of picks) {
      // mark as rogue (phishing runner)
      e.inFormation = false;
      (e as any).rogue = {
        type: "phish" as const,
        state: "dive" as const,
        homeY: e.y,
        vx: 0,
        vy: 0,
      };
      e.setTint(0xffcf5c);
      e.setTag("PHISHING", { color: "rgba(255,207,92,0.95)", bg: "rgba(7,20,37,0.62)" });

      const body = e.body as Phaser.Physics.Arcade.Body | null;
      if (body) body.setVelocity(0, 0);

      // "Dance" out of line briefly, then rush.
      this.tweens.add({
        targets: e,
        x: e.x + Phaser.Math.Between(-26, 26),
        duration: 220,
        yoyo: true,
        repeat: 1,
        ease: "Sine.easeInOut",
        onComplete: () => {
          if (!e.active) return;
          const target = this.isHoneypodActive(this.time.now) && this.honeypod
            ? { x: this.honeypod.x, y: this.honeypod.y }
            : { x: this.player?.x ?? GAME_W / 2, y: this.player?.y ?? 470 };
          const dx = target.x - e.x;
          const dy = target.y - e.y;
          const len = Math.max(0.001, Math.hypot(dx, dy));
          // Bias downward. Add a bit of randomness so they don't all line up.
          const speed = Phaser.Math.Between(290, 360);
          let vx = (dx / len) * speed + Phaser.Math.Between(-70, 70);
          let vy = Math.abs((dy / len) * speed) + Phaser.Math.Between(140, 220);
          vx = Phaser.Math.Clamp(vx, -360, 360);
          vy = Phaser.Math.Clamp(vy, 220, 440);

          const r = (e as any).rogue;
          if (r) {
            r.vx = vx;
            r.vy = vy;
          }

          const b = e.body as Phaser.Physics.Arcade.Body | null;
          if (b) b.setVelocity(vx, vy);
          this.events.emit("sfx", "alarm");
        },
      });
    }
  }

  private updatePhishingRunners(now: number) {
    const bottomY = GAME_H - 18;
    const leftX = 18;
    const rightX = GAME_W - 18;

    for (const e of this.enemies.getChildren() as Enemy[]) {
      if (!e.active) continue;
      const rogue = (e as any).rogue as
        | { type: "phish"; state: "dive" | "return" | "dvd"; homeY: number; vx: number; vy: number }
        | undefined;
      if (!rogue || rogue.type !== "phish") continue;

      const body = e.body as Phaser.Physics.Arcade.Body | null;
      if (!body) continue;

      // Bounce off side walls.
      if (e.x <= leftX && body.velocity.x < 0) body.setVelocityX(Math.abs(body.velocity.x));
      if (e.x >= rightX && body.velocity.x > 0) body.setVelocityX(-Math.abs(body.velocity.x));

      if (this.isHoneypodActive(now) && this.honeypod) {
        if (Phaser.Math.Distance.Between(e.x, e.y, this.honeypod.x, this.honeypod.y) <= 18) {
          this.doExplosion(e.x, e.y, 90, 1);
          e.destroy();
          if (now - this.lastHoneypodBlockAt > 520) {
            this.lastHoneypodBlockAt = now;
            this.feed.push("HONEYPOD: phishing runner trapped", "ok");
          }
          continue;
        }
      }

      if (rogue.state === "dive") {
        // Bounce at bottom, then return to original row.
        if (e.y >= bottomY && body.velocity.y > 0) {
          body.setVelocityY(-Math.abs(body.velocity.y));
          rogue.state = "return";
        }
      } else if (rogue.state === "return") {
        if (e.y <= rogue.homeY && body.velocity.y < 0) {
          e.y = rogue.homeY;
          // Switch to "DVD logo" mode: horizontal bounce on its line.
          const vx = body.velocity.x !== 0 ? body.velocity.x : Phaser.Math.Between(-220, 220);
          body.setVelocity(vx, 0);
          rogue.state = "dvd";
        }
      } else {
        // dvd: keep on line
        e.y = rogue.homeY;
        if (Math.abs(body.velocity.x) < 80) {
          body.setVelocityX(Phaser.Math.Between(-220, 220));
        }
        body.setVelocityY(0);
      }
    }
  }

  public stunEnemies(ms: number) {
    const until = this.time.now + ms;
    for (const e of this.enemies.getChildren() as Enemy[]) e.stunUntil(until);
  }

  public jamEnemyFire(ms: number) {
    this.jamEnemyFireUntil = Math.max(this.jamEnemyFireUntil, this.time.now + ms);
  }

  public setEnemyBulletSpeedFactor(factor: number, ms: number) {
    this.enemyBulletSpeedFactor = Math.max(0.2, Math.min(1.2, factor));
    this.enemyBulletSpeedFactorUntil = Math.max(this.enemyBulletSpeedFactorUntil, this.time.now + ms);
  }

  public clearEnemyBullets() {
    for (const b of this.enemyBullets.getChildren() as Bullet[]) b.destroy();
  }

  public enableShieldWall(until: number, hitCapacity = 10) {
    if (!this.wall || !this.wall.active) return;
    this.wall.enableFor(until, hitCapacity);
    this.wallAlertState = "stable";
  }

  public enablePlayerFirewall(until: number, hitCapacity = 7) {
    if (!this.playerFirewall || !this.playerFirewall.active) return;
    this.playerFirewall.enableFor(until, hitCapacity);
    this.playerFirewallAlertState = "stable";
  }

  public doSiemSweep(nowMs: number) {
    // SIEM sweep as "threat reset":
    // 1) push the whole formation upwards to regain space
    // 2) purge a few high-risk targets
    this.feed.push("SIEM SWEEP: threat reset in progress", "info");
    this.events.emit("sfx", "powerBuff");

    const bandH = 26;
    const startY = GAME_H - 30;
    const endY = HUD_H + 10;

    const wave = this.add
      .rectangle(GAME_W / 2, startY, GAME_W - 36, bandH, BRAND.cyan, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(8);
    const core = this.add
      .rectangle(GAME_W / 2, startY, GAME_W - 60, 2, BRAND.cyan, 0.25)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(9);

    const active = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && !e.quarantined);
    if (active.length > 0) {
      // Push enemies upward. Stronger push if the swarm is already dangerously low.
      const lowestBottom = Math.max(...active.map((e) => e.y + e.displayHeight / 2));
      const pressure = Phaser.Math.Clamp((lowestBottom - (HUD_H + 180)) / 220, 0, 1);
      const liftPx = Math.round(42 + pressure * 56);
      const minY = HUD_H + 28;

      for (const e of active) {
        const targetY = Math.max(minY, e.y - liftPx);
        this.tweens.add({
          targets: e,
          y: targetY,
          duration: 260,
          ease: "Sine.easeOut",
        });
        e.stunUntil(nowMs + 320);
      }

      // Purge a few of the lowest (most dangerous) enemies.
      const byThreat = [...active].sort((a, b) => b.y - a.y);
      const purgeCount = Phaser.Math.Clamp(Math.floor(active.length * 0.12), 2, 6);
      const purge = byThreat.slice(0, purgeCount);
      for (const e of purge) {
        const tag = this.add
          .text(e.x, e.y - 10, "PURGED", {
            fontSize: "10px",
            color: "rgba(53,208,127,0.95)",
            backgroundColor: "rgba(7,20,37,0.6)",
            padding: { left: 4, right: 4, top: 2, bottom: 2 },
          })
          .setOrigin(0.5, 1)
          .setDepth(10);
        this.tweens.add({
          targets: tag,
          y: tag.y - 10,
          alpha: 0,
          duration: 220,
          onComplete: () => tag.destroy(),
        });
        e.takeDamage(999, "siem-purge");
      }

      this.feed.push(`SIEM reset: formation pushed back, ${purge.length} threats purged`, "ok");
    }

    this.tweens.add({
      targets: [wave, core],
      y: endY,
      duration: 820,
      ease: "Sine.easeInOut",
      onComplete: () => {
        wave.destroy();
        core.destroy();
      },
    });

    this.cameras.main.flash(90, 93, 188, 218);
  }

  public startEdrQuarantine(nowMs: number) {
    // Fire quarantine bolts from the ship. Enemies hit get extracted to the side and frozen.
    this.feed.push("EDR QUARANTINE: isolating targets (extract + contain)", "warn");
    this.events.emit("sfx", "powerFreeze");

    // Briefly reduce enemy fire while the bolts deploy.
    this.jamEnemyFire(1200);

    const shots = 12;
    const interval = 120;
    for (let i = 0; i < shots; i++) {
      this.time.delayedCall(i * interval, () => {
        if (this.exiting) return;
        if (!this.player || !this.player.active) return;
        const targets = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active && e.inFormation && !e.quarantined);
        if (targets.length === 0) return;
        const t = Phaser.Utils.Array.GetRandom(targets);
        // Aim slightly above the target for a more "beam" feel.
        this.spawnFxPacketToward(this.player.x, this.player.y - 10, t.x, t.y - 6, 820, {
          tint: 0x35d07f,
          piercing: false,
          alpha: 0.95,
          kind: "quarantine",
        });
      });
    }

    this.cameras.main.shake(90, 0.0025);
  }

  public doPatchRollout(nowMs: number) {
    // Stable rework: send star-burst "patches" upward. Hit = brief stop + "patch installed" + kill.
    this.feed.push("PATCH ROLLOUT: pushing emergency updates", "info");
    this.events.emit("sfx", "powerAoE");

    const cx = this.player?.x ?? 480;
    const cy = (this.player?.y ?? 470) - 14;

    // 5s scatterfire window to give the ability real punch.
    const until = nowMs + 5000;
    if (this.player) {
      this.player.setTempMode({
        shotMode: "triple",
        fireRateMult: 0.62,
        bulletSpeedMult: 1.05,
        piercing: false,
        until,
      });
    }
    this.feed.push("PATCH ROLLOUT: endpoint hardening enabled (scatterfire 5s)", "ok");

    const speed = 660;
    const degs = [-70, -45, -25, -12, 0, 12, 25, 45, 70];
    for (const d of degs) {
      const a = (-90 + d) * (Math.PI / 180);
      const vx = Math.cos(a) * speed;
      const vy = Math.sin(a) * speed;
      this.spawnFxPacket(cx, cy, vx, vy, {
        tint: 0x35d07f,
        piercing: false,
        alpha: 0.94,
        kind: "patch",
      });
    }

    // Short visual pulse at the ship.
    const ring = this.add.circle(cx, cy, 8, 0x35d07f, 0.14).setDepth(9);
    this.tweens.add({
      targets: ring,
      radius: 120,
      alpha: 0,
      duration: 380,
      ease: "Sine.easeOut",
      onComplete: () => ring.destroy(),
    });

    this.cameras.main.flash(90, 53, 208, 127);
  }

  public healPlayer(amount: number) {
    this.run.lives = Math.min(this.maxLives, this.run.lives + amount);
  }

  private maybeAutoHeal(now: number) {
    // Disabled: no life gain during play (requested for balance).
    void now;
    return;
  }

  private makeDepartmentPowers() {
    const dept = DEPARTMENTS[this.deptId];
    if (this.deptId === "security") {
      return [
        {
          key: null as any,
          keyLabel: "Q" as const,
          ability: new SiemSweepAbility({ name: dept.powers[0].name, cooldownMs: dept.powers[0].cooldownMs }),
        },
        {
          key: null as any,
          keyLabel: "W" as const,
          ability: new PentestBurstAbility({ name: dept.powers[1].name, cooldownMs: dept.powers[1].cooldownMs }),
        },
        {
          key: null as any,
          keyLabel: "E" as const,
          ability: new EdrQuarantineAbility({ name: dept.powers[2].name, cooldownMs: dept.powers[2].cooldownMs }),
        },
      ];
    }

    if (this.deptId === "network") {
      return [
        {
          key: null as any,
          keyLabel: "Q" as const,
          ability: new QosThrottleAbility({ name: dept.powers[0].name, cooldownMs: dept.powers[0].cooldownMs }),
        },
        {
          key: null as any,
          keyLabel: "W" as const,
          ability: new FirewallActiveAbility({ name: dept.powers[1].name, cooldownMs: dept.powers[1].cooldownMs }),
        },
        {
          key: null as any,
          keyLabel: "E" as const,
          ability: new LowLatencyModeAbility({ name: dept.powers[2].name, cooldownMs: dept.powers[2].cooldownMs }),
        },
      ];
    }

    // IT
    return [
      {
        key: null as any,
        keyLabel: "Q" as const,
        ability: new WindowsFirewallAbility({ name: dept.powers[0].name, cooldownMs: dept.powers[0].cooldownMs }),
      },
      {
        key: null as any,
        keyLabel: "W" as const,
        ability: new PatchRolloutAbility({ name: dept.powers[1].name, cooldownMs: dept.powers[1].cooldownMs }),
      },
      {
        key: null as any,
        keyLabel: "E" as const,
        ability: new MaintenanceWindowAbility({ name: dept.powers[2].name, cooldownMs: dept.powers[2].cooldownMs }),
      },
    ];
  }
}
