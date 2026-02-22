export type GameModeId = "normal" | "hard" | "ultra";

export type GameModeSpec = {
  id: GameModeId;
  label: string;
  color: number;
  enemySpeedMult: number;
  enemyCadenceMult: number;
  shootChanceMult: number;
  bulletSpeedMult: number;
  fireIntervalMult: number;
  attackIntervalMult: number;
  attackDurationMult: number;
};

export const DEFAULT_GAME_MODE: GameModeId = "normal";

export const GAME_MODE_ORDER: GameModeId[] = ["normal", "hard", "ultra"];

export const GAME_MODES: Record<GameModeId, GameModeSpec> = {
  normal: {
    id: "normal",
    label: "Normal",
    color: 0x5dbcda,
    enemySpeedMult: 1,
    enemyCadenceMult: 1,
    shootChanceMult: 1,
    bulletSpeedMult: 1,
    fireIntervalMult: 1,
    attackIntervalMult: 1,
    attackDurationMult: 1,
  },
  hard: {
    id: "hard",
    label: "Hard",
    color: 0xffb347,
    enemySpeedMult: 1.1,
    enemyCadenceMult: 1.1,
    shootChanceMult: 1.18,
    bulletSpeedMult: 1.08,
    fireIntervalMult: 1.12,
    attackIntervalMult: 0.9,
    attackDurationMult: 1.08,
  },
  ultra: {
    id: "ultra",
    label: "Ultra",
    color: 0xff3b58,
    enemySpeedMult: 1.22,
    enemyCadenceMult: 1.2,
    shootChanceMult: 1.36,
    bulletSpeedMult: 1.16,
    fireIntervalMult: 1.24,
    attackIntervalMult: 0.78,
    attackDurationMult: 1.16,
  },
};

export function parseGameMode(raw: unknown): GameModeId {
  const v = String(raw ?? "").toLowerCase().trim();
  if (v === "hard") return "hard";
  if (v === "ultra") return "ultra";
  return "normal";
}
