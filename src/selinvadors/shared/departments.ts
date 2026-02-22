import { BRAND } from "./brand";

export type DepartmentId = "security" | "network" | "it";

export type DepartmentSpec = {
  id: DepartmentId;
  label: string;
  tagline: string;
  color: number;
  passive: {
    fireRateMs: number;
    bulletSpeed: number;
    maxLives: number;
    moveSpeed: number;
  };
  powers: {
    slot: 1 | 2 | 3;
    key: "Q" | "W" | "E";
    name: string;
    description: string;
    cooldownMs: number;
  }[];
};

export const DEPARTMENTS: Record<DepartmentId, DepartmentSpec> = {
  security: {
    id: "security",
    label: "Security (SOC / Pentest)",
    tagline: "Exploit the weakness. Detect. Respond. Contain.",
    color: BRAND.cyan,
    passive: {
      fireRateMs: 160,
      bulletSpeed: 700,
      maxLives: 3,
      moveSpeed: 290,
    },
    powers: [
      {
        slot: 1,
        key: "Q",
        name: "SIEM SWEEP",
        description: "Scan-Welle von unten nach oben: markiert/stunnt statt alles zu wipen.",
        cooldownMs: 14000,
      },
      {
        slot: 2,
        key: "W",
        name: "PENTEST BURST",
        description: "Kurzzeitig 3-fach-Schuss + piercing bullets.",
        cooldownMs: 12000,
      },
      {
        slot: 3,
        key: "E",
        name: "EDR QUARANTINE",
        description: "Quarantine-Shots: trifft Gegner und extrahiert sie zur Seite (\"QUARANTINED\").",
        cooldownMs: 18000,
      },
    ],
  },
  network: {
    id: "network",
    label: "Netzwerk (Routing / Switching)",
    tagline: "Segment. Stabilize. Reroute under fire.",
    color: BRAND.blue,
    passive: {
      fireRateMs: 210,
      bulletSpeed: 650,
      maxLives: 3,
      moveSpeed: 275,
    },
    powers: [
      {
        slot: 1,
        key: "Q",
        name: "LINK AGGREGATION",
        description: "LACP Overdrive: Dual-Shot + faster fire, dazu Traffic Throttle.",
        cooldownMs: 16000,
      },
      {
        slot: 2,
        key: "W",
        name: "FIREWALL ACTIVE",
        description: "Aktiviert die Firewall-Bar: blockt Enemy-Bullets (ganze Breite).",
        cooldownMs: 15000,
      },
      {
        slot: 3,
        key: "E",
        name: "LOW LATENCY MODE",
        description: "15s: move speed + faster fire (low-latency tuning).",
        cooldownMs: 13000,
      },
    ],
  },
  it: {
    id: "it",
    label: "IT (Server / Client)",
    tagline: "Patch fast. Restore faster. Keep services online.",
    color: BRAND.navy,
    passive: {
      fireRateMs: 190,
      bulletSpeed: 680,
      maxLives: 4,
      moveSpeed: 270,
    },
    powers: [
      {
        slot: 1,
        key: "Q",
        name: "WINDOWS FIREWALL",
        description: "Lokale Firewall-Bar vor dem Schiff: blockt Enemy-Bullets (mitfahrend).",
        cooldownMs: 17000,
      },
      {
        slot: 2,
        key: "W",
        name: "PATCH ROLLOUT",
        description: "Stern-Burst Patches nach oben: Treffer = kurzer Stop + \"patch installed\" + kill.",
        cooldownMs: 16000,
      },
      {
        slot: 3,
        key: "E",
        name: "MAINTENANCE WINDOW",
        description: "Freeze: Gegner gestunnt, Enemy-Fire gestoppt.",
        cooldownMs: 22000,
      },
    ],
  },
};
