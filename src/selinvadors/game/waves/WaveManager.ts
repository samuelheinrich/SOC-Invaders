import Phaser from "phaser";
import type { Enemy } from "../enemies/Enemy";
import { makeEnemy } from "../enemies/EnemyFactory";
import { HUD_H } from "../../shared/config";

type WaveSpec = {
  title: string;
  introEvents: string[];
  layout: ("botnet" | "phisher" | "malware" | "xss" | "switch" | "router" | "server")[][];
  enemyShootChance: number; // per tick
};

// Templates for procedural waves. Boss waves are handled by PlayScene (every 5th wave).
const WAVES: WaveSpec[] = [
  {
    title: "INCIDENT 01: Credential Stuffing",
    introEvents: ["BOTNET activity detected", "Brute-force traffic spike on perimeter"],
    layout: [
      ["botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet"],
      ["phisher", "phisher", "phisher", "phisher", "phisher", "phisher", "phisher", "phisher", "phisher", "phisher"],
      ["botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet"],
    ],
    enemyShootChance: 0.0052,
  },
  {
    title: "INCIDENT 02: XSS Campaign",
    introEvents: ["XSS Attack incoming", "Suspicious payloads in web logs"],
    layout: [
      ["xss", "botnet", "xss", "botnet", "xss", "botnet", "xss", "botnet", "xss", "botnet"],
      ["phisher", "phisher", "phisher", "malware", "malware", "phisher", "phisher", "phisher", "phisher", "phisher"],
      ["botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet", "botnet"],
    ],
    enemyShootChance: 0.007,
  },
  {
    title: "INCIDENT 03: Infra Meltdown",
    introEvents: ["Switch stack unstable", "Router reloading", "Server Update in progress"],
    layout: [
      ["switch", "botnet", "switch", "botnet", "router", "botnet", "switch", "botnet", "switch", "botnet"],
      ["malware", "malware", "phisher", "phisher", "server", "phisher", "phisher", "malware", "malware", "phisher"],
      ["botnet", "botnet", "botnet", "xss", "xss", "botnet", "botnet", "botnet", "botnet", "botnet"],
    ],
    enemyShootChance: 0.0105,
  },
  {
    title: "INCIDENT 04: Ransomware Burst",
    introEvents: ["Malware beaconing detected", "Backup integrity check running"],
    layout: [
      ["malware", "malware", "malware", "botnet", "malware", "botnet", "malware", "malware", "malware", "botnet"],
      ["server", "phisher", "phisher", "xss", "xss", "phisher", "phisher", "server", "phisher", "phisher"],
      ["botnet", "botnet", "router", "botnet", "switch", "botnet", "router", "botnet", "switch", "botnet"],
    ],
    enemyShootChance: 0.0125,
  },
  {
    title: "INCIDENT 05: Lateral Movement",
    introEvents: ["East-West traffic anomaly", "Privilege escalation attempt"],
    layout: [
      ["router", "switch", "router", "switch", "router", "switch", "router", "switch", "router", "switch"],
      ["xss", "malware", "xss", "malware", "xss", "malware", "xss", "malware", "xss", "malware"],
      ["server", "botnet", "server", "botnet", "server", "botnet", "server", "botnet", "server", "botnet"],
    ],
    enemyShootChance: 0.014,
  },
];

export class WaveManager {
  private scene: Phaser.Scene;
  private enemies: Phaser.Physics.Arcade.Group;
  private waveIndex = 0;
  private dir = 1;
  private speed = 34;
  private dropY = 14;
  private lastMoveAt = 0;
  private moveEveryMs = 34;
  private speedFactor = 1;
  private cadenceFactor = 1;

  constructor(scene: Phaser.Scene, enemies: Phaser.Physics.Arcade.Group) {
    this.scene = scene;
    this.enemies = enemies;
  }

  currentSpec() {
    return this.specForWaveIndex(this.waveIndex);
  }

  peekSpec(waveNumber: number) {
    const idx = Math.max(0, waveNumber - 1);
    return this.specForWaveIndex(idx);
  }

  setWave(waveNumber: number) {
    // waveNumber is 1-based.
    this.waveIndex = Math.max(0, waveNumber - 1);
    // Ramp movement per wave to keep it always increasing.
    const idx = this.waveIndex;
    // NOTE: keep horizontal pressure rising, but slow down "downward" pressure in higher waves.
    // The game gets harder mainly via enemy fire + mixed layouts, not via fast breaches.
    this.speed = Math.min(124, 32 + idx * 5);
    this.moveEveryMs = Math.max(14, 34 - idx * 1.6);
    this.dropY = Math.min(20, 12 + Math.floor(idx / 10));
    this.dir = 1;
    this.lastMoveAt = 0;
  }

  spawnWave(waveNumber?: number) {
    if (typeof waveNumber === "number") this.setWave(waveNumber);
    this.enemies.clear(true, true);

    const spec = this.currentSpec();
    const startX = 140;
    // Keep enemies below the HUD (avoid text overlap).
    const startY = HUD_H + 32;
    const stepX = 64;
    const stepY = 48;

    for (let row = 0; row < spec.layout.length; row++) {
      for (let col = 0; col < spec.layout[row].length; col++) {
        const kind = spec.layout[row][col];
        const x = startX + col * stepX;
        const y = startY + row * stepY;
        const e = makeEnemy(this.scene, x, y, kind);
        this.enemies.add(e, true);
      }
    }
  }

  nextWave(waveNumber?: number) {
    // Compatibility: PlayScene now drives waveNumber, but keep this working.
    if (typeof waveNumber === "number") {
      this.spawnWave(waveNumber);
      return;
    }
    this.waveIndex++;
    this.setWave(this.waveIndex + 1);
    this.spawnWave();
  }

  update(now: number) {
    const every = Math.max(10, this.moveEveryMs / this.cadenceFactor);
    if (now - this.lastMoveAt < every) return;
    this.lastMoveAt = now;

    const kids = this.enemies.getChildren() as Enemy[];
    if (kids.length === 0) return;

    // Edge detection.
    let minX = Infinity;
    let maxX = -Infinity;
    for (const e of kids) {
      if (!e.active) continue;
      if (!e.inFormation) continue;
      minX = Math.min(minX, e.x);
      maxX = Math.max(maxX, e.x);
    }

    if (minX === Infinity || maxX === -Infinity) return;

    const hitEdge = minX <= 64 || maxX >= 896;
    if (hitEdge) {
      this.dir *= -1;
      for (const e of kids) {
        if (!e.active) continue;
        if (!e.inFormation) continue;
        e.y += this.dropY;
      }
    }

    for (const e of kids) {
      if (!e.active) continue;
      if (!e.inFormation) continue;
      if (e.isStunned(now)) continue;
      e.x += (this.dir * this.speed * this.speedFactor) / 10;
    }
  }

  setAggro(speedFactor: number, cadenceFactor: number) {
    this.speedFactor = Math.max(0.6, Math.min(1.8, speedFactor));
    this.cadenceFactor = Math.max(0.6, Math.min(1.8, cadenceFactor));
  }

  private specForWaveIndex(idx: number): WaveSpec {
    if (idx < WAVES.length) return WAVES[idx];

    const base = WAVES[idx % WAVES.length];
    const tier = idx - (WAVES.length - 1); // 1,2,3,...

    const names = [
      "Credential Stuffing",
      "XSS Campaign",
      "Infra Meltdown",
      "Ransomware Burst",
      "Lateral Movement",
      "Phishing Level",
      "Botnet Resurgence",
      "Route Leak",
      "Patch Tuesday Fallout",
      "Supply Chain Alert",
    ];
    const title = `INCIDENT ${String(idx + 1).padStart(2, "0")}: ${names[idx % names.length]}`;

    const extra = [
      "IOC sweep inconclusive",
      "Brute-force traffic spike on perimeter",
      "East-West traffic anomaly",
      "Privilege escalation attempt",
      "Beaconing detected",
      "SLA Expried",
      "ServalX Ticket Pending",
      "Wartungsfenster",
    ];
    const introEvents = [
      base.introEvents[0] ?? "Threat activity detected",
      extra[(idx + 3) % extra.length],
      extra[(idx + 5) % extra.length],
    ].slice(0, 3);

    const layout = this.upgradeLayout(base.layout, tier, idx);
    // Scale shooting more aggressively to compensate for the slower descent in high waves.
    const enemyShootChance = Math.min(0.052, base.enemyShootChance + tier * 0.0019);

    return { title, introEvents, layout, enemyShootChance };
  }

  private upgradeLayout(layout: WaveSpec["layout"], tier: number, seed: number): WaveSpec["layout"] {
    // Deterministic upgrade: replace some low-tier kinds with nastier ones as waves grow.
    const out: WaveSpec["layout"] = layout.map((row) => row.slice()) as any;
    const rnd = (r: number, c: number) => {
      // cheap deterministic hash -> [0,1)
      const x = (seed + 1) * 2654435761 + (r + 3) * 374761393 + (c + 7) * 668265263;
      const v = (x ^ (x >>> 13)) >>> 0;
      return (v % 1000) / 1000;
    };

    const p1 = Math.min(0.55, 0.08 + tier * 0.045);
    const p2 = Math.min(0.45, 0.04 + tier * 0.035);
    const p3 = Math.min(0.35, 0.02 + tier * 0.025);

    for (let r = 0; r < out.length; r++) {
      for (let c = 0; c < out[r].length; c++) {
        const k = out[r][c];
        const u = rnd(r, c);
        if (k === "botnet" || k === "phisher") {
          if (u < p3 && tier > 8) out[r][c] = "server";
          else if (u < p2 && tier > 4) out[r][c] = "router";
          else if (u < p1) out[r][c] = tier % 2 === 0 ? "malware" : "xss";
        } else if ((k === "xss" || k === "malware") && u < 0.10 + tier * 0.01 && tier > 6) {
          out[r][c] = "switch";
        }
      }
    }

    return out;
  }
}
