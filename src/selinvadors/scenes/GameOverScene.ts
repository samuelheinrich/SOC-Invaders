import Phaser from "phaser";
import { ASSETS, GAME_H, GAME_W } from "../shared/config";
import { BRAND } from "../shared/brand";
import { registryKeys, type RunState } from "../shared/state";
import { DEPARTMENTS } from "../shared/departments";
import { sanitizeCallsignForSubmit, sanitizeCallsignInput, submitScore } from "../shared/highscore";

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("gameover");
  }

  create() {
    const run = this.registry.get(registryKeys.run) as RunState;
    const best = this.registry.get(registryKeys.best) as number;
    const dept = DEPARTMENTS[run.department];
    const summary = run.defeatSummary ?? "You have lost the attack.";
    run.scoreSubmitted = !!run.scoreSubmitted;
    if (run.cheatsUsed) run.scoreSubmitted = false;
    this.registry.set(registryKeys.run, run);

    const bg = this.add.graphics();
    bg.fillStyle(0x05070c, 1);
    bg.fillRect(0, 0, GAME_W, GAME_H);

    const showReport = () => this.renderReport(run, best, dept.label, summary);

    if (!this.textures.exists(ASSETS.GAME_OVER)) {
      showReport();
      return;
    }

    const splash = this.add.image(GAME_W / 2, GAME_H / 2, ASSETS.GAME_OVER).setDepth(2).setAlpha(1);
    const cover = Math.max(GAME_W / splash.width, GAME_H / splash.height);
    splash.setScale(cover);

    const vignette = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x000000, 0.18).setDepth(3);
    const hint = this.add
      .text(GAME_W / 2, GAME_H - 24, "Stand by... skip available in 2s", {
        fontSize: "13px",
        color: "rgba(231,246,251,0.85)",
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(4);

    let done = false;
    let skipEnabled = false;
    const onSkipKey = () => {
      if (!skipEnabled) return;
      proceed();
    };
    const onSkipPointer = () => {
      if (!skipEnabled) return;
      proceed();
    };
    // Splash timing policy:
    // - min 2s shown (ignore earlier input)
    // - max 10s shown (auto continue)
    const unlockTimer = this.time.delayedCall(2000, () => {
      skipEnabled = true;
      hint.setText("Press any key or click");
      this.input.keyboard?.on("keydown", onSkipKey);
      this.input.on("pointerdown", onSkipPointer);
    });
    const timer = this.time.delayedCall(10000, () => proceed());

    const proceed = () => {
      if (done) return;
      done = true;
      unlockTimer.remove(false);
      timer.remove(false);
      this.input.keyboard?.off("keydown", onSkipKey);
      this.input.off("pointerdown", onSkipPointer);

      this.tweens.add({
        targets: [splash, vignette, hint],
        alpha: 0,
        duration: 260,
        ease: "Sine.easeIn",
        onComplete: () => {
          splash.destroy();
          vignette.destroy();
          hint.destroy();
          showReport();
        },
      });
    };
  }

  private renderReport(run: RunState, best: number, deptLabel: string, summary: string) {
    const px = 48;
    const py = 28;
    const pw = GAME_W - px * 2;
    const ph = GAME_H - py * 2;
    const panel = this.add.graphics();

    panel.fillStyle(BRAND.blue, 0.14);
    panel.fillRoundedRect(px, py, pw, ph, 18);
    panel.fillStyle(BRAND.orange, 0.055);
    panel.fillRoundedRect(px + 2, py + 2, pw - 4, 82, 16);
    panel.lineStyle(2, BRAND.cyan, 0.45);
    panel.strokeRoundedRect(px, py, pw, ph, 18);
    panel.lineStyle(2, BRAND.orange, 0.22);
    panel.strokeRoundedRect(px + 6, py + 6, pw - 12, ph - 12, 16);

    let y = py + 22;
    this.add
      .text(GAME_W / 2, y, "INCIDENT REPORT", {
        fontSize: "32px",
        color: "rgba(241,94,11,0.92)",
      })
      .setOrigin(0.5)
      .setShadow(0, 2, "rgba(0,0,0,0.8)", 6, true, true);
    y += 40;

    this.add
      .text(GAME_W / 2, y, `Department: ${deptLabel}`, {
        fontSize: "16px",
        color: "rgba(162,229,238,0.86)",
      })
      .setOrigin(0.5);
    y += 36;

    this.add
      .text(GAME_W / 2, y, `Score: ${run.score}`, {
        fontSize: "22px",
        color: "#E7F6FB",
      })
      .setOrigin(0.5);
    y += 28;

    this.add
      .text(GAME_W / 2, y, `Best: ${best}`, {
        fontSize: "14px",
        color: "rgba(231,246,251,0.74)",
      })
      .setOrigin(0.5);
    y += 26;

    this.add
      .text(GAME_W / 2, y, "You have lost the attack. Incident summary generated:", {
        fontSize: "13px",
        color: "rgba(231,246,251,0.78)",
      })
      .setOrigin(0.5);
    y += 24;

    const tableX = px + 100;
    const rows = this.buildIncidentRows(summary);
    const keyW = 24;
    const tableText = rows.map((r) => `${(r.label + ":").padEnd(keyW, " ")}\t${r.value}`).join("\n");
    this.add
      .text(tableX, y, tableText, {
        fontFamily: "monospace",
        fontSize: "15px",
        color: "rgba(231,246,251,0.86)",
        lineSpacing: 6,
        align: "left",
      })
      .setOrigin(0, 0);

    const footerH = 88;
    const footerY = py + ph - footerH + 12;
    const footer = this.add.graphics();
    footer.lineStyle(2, BRAND.cyan, 0.18);
    footer.lineBetween(px + 18, footerY - 8, px + pw - 18, footerY - 8);

    const wrapW = pw - 140;
    this.add
      .text(GAME_W / 2 - wrapW / 2, footerY, "CALLSIGN:", {
        fontSize: "12px",
        color: "rgba(162,229,238,0.78)",
      })
      .setOrigin(0, 0);

    const stored = localStorage.getItem("socinvadors.callsign") ?? "";
    let callsign = sanitizeCallsignInput(stored === "ANON" ? "" : stored, 20);

    const boxX = GAME_W / 2 - wrapW / 2 + 92;
    const boxW = 270;
    const boxH = 26;
    const callsignBox = this.add
      .rectangle(boxX + boxW / 2, footerY + 11, boxW, boxH, 0x071425, 0.6)
      .setStrokeStyle(2, BRAND.cyan, 0.35);

    const callsignText = this.add
      .text(boxX + 10, footerY + 11, "", {
        fontSize: "13px",
        color: "rgba(231,246,251,0.9)",
      })
      .setOrigin(0, 0.5);

    let caretOn = true;
    const renderCallsign = () => {
      callsignText.setText(`${callsign}${caretOn ? "|" : " "}`);
      callsignBox.setStrokeStyle(2, BRAND.cyan, caretOn ? 0.58 : 0.28);
    };
    renderCallsign();
    this.time.addEvent({
      delay: 380,
      loop: true,
      callback: () => {
        caretOn = !caretOn;
        renderCallsign();
      },
    });

    const statusText = this.add
      .text(
        GAME_W / 2 + wrapW / 2,
        footerY + 1,
        run.cheatsUsed
          ? "CHEATS USED - LEADERBOARD DISABLED (ENTER FOR HIGHSCORES)"
          : run.scoreSubmitted
            ? "SUBMITTED - ENTER FOR HIGHSCORES"
            : "ENTER TO SUBMIT",
        {
          fontSize: "11px",
          color: run.cheatsUsed
            ? "rgba(255,59,88,0.95)"
            : run.scoreSubmitted
              ? "rgba(53,208,127,0.85)"
              : "rgba(241,94,11,0.88)",
        },
      )
      .setOrigin(1, 0);

    const submit = async () => {
      if (run.cheatsUsed) return false;
      if (run.scoreSubmitted) return run.scoreSubmitted;
      const ok = run.score > 0 ? await submitScore(run, sanitizeCallsignForSubmit(callsign, 20)) : false;
      run.scoreSubmitted = ok || run.scoreSubmitted;
      this.registry.set(registryKeys.run, run);
      statusText.setText(ok ? "SUBMITTED" : "SUBMIT FAILED");
      statusText.setColor(ok ? "rgba(53,208,127,0.85)" : "rgba(255,59,88,0.92)");
      return ok;
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      const k = ev.key;
      if (k === "Escape") {
        this.scene.start("menu");
        return;
      }
      if (k === "Enter") {
        if (run.cheatsUsed) {
          this.scene.start("leaderboard", { fromGameOver: true });
          return;
        }
        if (!run.scoreSubmitted) {
          void (async () => {
            await submit();
            this.scene.start("leaderboard", { fromGameOver: true });
          })();
        } else {
          this.scene.start("leaderboard", { fromGameOver: true });
        }
        return;
      }
      if (k === "Backspace") {
        callsign = sanitizeCallsignInput(callsign.slice(0, -1), 20);
        renderCallsign();
        if (callsign.length) localStorage.setItem("socinvadors.callsign", callsign);
        else localStorage.removeItem("socinvadors.callsign");
        return;
      }
      if (k.length === 1) {
        const next = sanitizeCallsignInput(callsign + k, 20);
        if (next !== callsign) {
          callsign = next;
          renderCallsign();
          if (callsign.length) localStorage.setItem("socinvadors.callsign", callsign);
          else localStorage.removeItem("socinvadors.callsign");
        }
      }
    };

    this.input.keyboard?.on("keydown", onKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off("keydown", onKeyDown);
    });
  }

  private buildIncidentRows(summary: string) {
    const exfil = Math.abs(this.matchInt(summary, /~?(-?\d+)\s*GB/i, 0));
    const hosts = this.matchInt(summary, /Impact:\s*(\d+)\s*hosts/i, 0);
    const services = this.matchInt(summary, /hosts\s*compromised,\s*(\d+)\s*services/i, 0);
    const malware = this.matchInt(summary, /services\s*disrupted,\s*(\d+)\s*malware/i, 0);
    const root = this.matchText(summary, /Root cause:\s*([^\n.]+)/i, "Incident Escalation");

    return [
      { label: "Server Compromised", value: hosts > 0 || services > 0 ? "YES" : "NO" },
      { label: "Data Exfiltrated", value: `${exfil} GB` },
      { label: "Hosts Compromised", value: String(hosts) },
      { label: "Services Disrupted", value: String(services) },
      { label: "Malware Artefacts", value: String(malware) },
      { label: "Root Cause", value: root },
    ];
  }

  private matchInt(text: string, re: RegExp, fallback: number) {
    const m = text.match(re);
    if (!m || !m[1]) return fallback;
    const n = Number.parseInt(m[1], 10);
    return Number.isFinite(n) ? n : fallback;
  }

  private matchText(text: string, re: RegExp, fallback: string) {
    const m = text.match(re);
    const v = m?.[1]?.trim() ?? "";
    return v.length ? v : fallback;
  }
}
