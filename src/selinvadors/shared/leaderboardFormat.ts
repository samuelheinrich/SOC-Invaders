import type { HighscoreRow } from "./highscore";

function fmtDept(d: HighscoreRow["department"]) {
  return d === "security" ? "SEC" : d === "network" ? "NET" : "IT";
}

export function formatLeaderboardRows(
  rows: HighscoreRow[],
  opts?: { limit?: number; withHeader?: boolean; showWave?: boolean; rankStart?: number; nameMax?: number },
) {
  const limit = opts?.limit ?? 20;
  const withHeader = opts?.withHeader ?? true;
  const showWave = opts?.showWave ?? true;
  const rankStart = opts?.rankStart ?? 0;
  const nameMax = opts?.nameMax ?? 20;

  const rankW = 2;
  const scoreW = 7;
  const deptW = 3;
  const levelW = 5;

  const header = withHeader
    ? [
        "#".padStart(rankW, " "),
        "SCORE".padStart(scoreW, " "),
        "DEPT".padEnd(deptW, " "),
        ...(showWave ? ["LEVEL".padStart(levelW, " ")] : []),
        "NAME",
      ].join("  ")
    : "";

  const lines = rows.slice(0, limit).map((r, i) => {
    const rank = String(rankStart + i + 1).padStart(rankW, " ");
    const score = String(r.score).padStart(scoreW, " ");
    const dept = fmtDept(r.department).padEnd(deptW, " ");
    const level = showWave ? String(r.wave).padStart(levelW, " ") : "";
    const name = (r.name ?? "").toString().slice(0, nameMax);

    const cols = [rank, score, dept, ...(showWave ? [level] : []), name];
    return cols.join("  ");
  });

  return withHeader ? [header, ...lines].join("\n") : lines.join("\n");
}
