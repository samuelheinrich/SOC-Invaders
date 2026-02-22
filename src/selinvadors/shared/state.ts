import type { DepartmentId } from "./departments";
import type { GameModeId } from "./gameModes";

export type RunState = {
  department: DepartmentId;
  gameMode: GameModeId;
  score: number;
  wave: number;
  lives: number;
  paused: boolean;
  defeatSummary?: string;
  scoreSubmitted?: boolean;
  cheatsUsed?: boolean;
};

export const DEFAULT_DEPARTMENT: DepartmentId = "security";

export const registryKeys = {
  run: "socinvadors.run",
  best: "socinvadors.best",
  audio: "socinvadors.audio",
} as const;
