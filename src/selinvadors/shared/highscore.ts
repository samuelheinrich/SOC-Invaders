import type { RunState } from "./state";

// Input sanitization while typing:
// - allow letters/numbers/spaces only
// - collapse whitespace to single spaces
// - do NOT trim the end; otherwise the user can't type spaces between words
export function sanitizeCallsignInput(raw: string, maxLen = 20) {
  let s = (raw ?? "").toString();
  s = s.replace(/[^A-Za-z0-9 ]+/g, "");
  s = s.replace(/\s+/g, " ");
  // Prevent leading blanks, but keep trailing space while typing.
  s = s.replace(/^ +/, "");
  if (s.length > maxLen) s = s.slice(0, maxLen);
  return s;
}

// Submit sanitization:
// - trim + normalize
// - ensure non-empty (fallback to ANON)
export function sanitizeCallsignForSubmit(raw: string, maxLen = 20) {
  let s = sanitizeCallsignInput(raw, maxLen);
  s = s.trim().replace(/\s+/g, " ");
  return s.length ? s : "ANON";
}

export async function submitScore(run: RunState, nameRaw?: string) {
  // Server-side scoreboard is optional; fail silently.
  try {
    const name = sanitizeCallsignForSubmit(
      nameRaw ?? localStorage.getItem("socinvadors.callsign") ?? "ANON",
      20,
    );
    const payload = {
      name,
      score: run.score,
      department: run.department,
      wave: run.wave,
    };
    const res = await fetch("/api/submit-score.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    // ignore non-2xx
    if (!res.ok) return false;
    const j = (await res.json().catch(() => null)) as any;
    return !!j?.ok;
  } catch {
    return false;
  }
}

export type HighscoreRow = {
  name: string;
  score: number;
  department: "security" | "network" | "it";
  wave: number;
  created_at: string;
};

export async function fetchLeaderboard(opts?: { limit?: number; department?: HighscoreRow["department"] }) {
  try {
    const limit = opts?.limit ?? 10;
    const dept = opts?.department;
    const qs = new URLSearchParams();
    qs.set("limit", String(limit));
    if (dept) qs.set("department", dept);
    const res = await fetch(`/api/leaderboard.php?${qs.toString()}`, { method: "GET" });
    if (!res.ok) return null;
    const j = (await res.json().catch(() => null)) as any;
    if (!j?.ok || !Array.isArray(j?.rows)) return null;
    return j.rows as HighscoreRow[];
  } catch {
    return null;
  }
}
