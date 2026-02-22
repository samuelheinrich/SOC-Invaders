import type { DepartmentId } from "./departments";

export type DepartmentCoreStats = {
  attack: number;
  defense: number;
  mobility: number;
};

export const DEPARTMENT_CORE_STATS: Record<DepartmentId, DepartmentCoreStats> = {
  security: {
    attack: 9,
    defense: 6,
    mobility: 6,
  },
  network: {
    attack: 6,
    defense: 9,
    mobility: 7,
  },
  it: {
    attack: 7,
    defense: 8,
    mobility: 5,
  },
};
