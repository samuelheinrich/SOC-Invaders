import Phaser from "phaser";
import { BRAND } from "../../shared/brand";

type FeedItem = { at: number; text: string; color: string };

export class EventFeed extends Phaser.GameObjects.Container {
  private maxItems: number;
  private ttlMs: number;
  private lineHeight: number;
  private maxChars: number;
  private align: "left" | "right";
  private items: FeedItem[] = [];
  private lines: Phaser.GameObjects.Text[] = [];
  private title: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    opts?: { maxItems?: number; ttlMs?: number; lineHeight?: number; maxChars?: number; align?: "left" | "right" },
  ) {
    super(scene, x, y);
    this.name = "eventFeed";
    scene.add.existing(this);
    this.setDepth(10);

    this.maxItems = opts?.maxItems ?? 7;
    this.ttlMs = opts?.ttlMs ?? 8000;
    this.lineHeight = opts?.lineHeight ?? 16;
    this.maxChars = opts?.maxChars ?? 48;
    this.align = opts?.align ?? "left";

    this.title = scene.add.text(0, -18, "", {
      fontSize: "12px",
      color: "rgba(231,246,251,0.55)",
    });
    this.title.setOrigin(this.align === "right" ? 1 : 0, 0);
    this.add(this.title);

    for (let i = 0; i < this.maxItems; i++) {
      const t = scene.add.text(0, i * this.lineHeight, "", {
        fontSize: "12px",
        color: "rgba(231,246,251,0.75)",
      });
      t.setOrigin(this.align === "right" ? 1 : 0, 0);
      this.lines.push(t);
      this.add(t);
    }
  }

  setTitle(text: string, level: "info" | "warn" | "danger" | "ok" = "info") {
    const color =
      level === "danger"
        ? `#${BRAND.danger.toString(16).padStart(6, "0")}`
        : level === "warn"
          ? `#${BRAND.warn.toString(16).padStart(6, "0")}`
          : level === "ok"
            ? `#${BRAND.ok.toString(16).padStart(6, "0")}`
            : "rgba(231,246,251,0.55)";

    this.title.setText(this.trim(text));
    this.title.setColor(color);
  }

  push(msg: string, level: "info" | "warn" | "danger" | "ok" = "info") {
    const color =
      level === "danger"
        ? `#${BRAND.danger.toString(16).padStart(6, "0")}`
        : level === "warn"
          ? `#${BRAND.warn.toString(16).padStart(6, "0")}`
          : level === "ok"
            ? `#${BRAND.ok.toString(16).padStart(6, "0")}`
            : "rgba(231,246,251,0.75)";

    this.items.unshift({ at: this.scene.time.now, text: this.trim(msg), color });
    this.items = this.items.slice(0, this.maxItems);
    this.render();
  }

  update() {
    const now = this.scene.time.now;
    const before = this.items.length;
    this.items = this.items.filter((i) => now - i.at <= this.ttlMs);
    if (this.items.length !== before) this.render();
  }

  private render() {
    for (let i = 0; i < this.maxItems; i++) {
      const item = this.items[i];
      const line = this.lines[i];
      if (!item) {
        line.setText("");
        continue;
      }
      line.setColor(item.color);
      line.setText(item.text);
    }
  }

  private trim(s: string) {
    if (s.length <= this.maxChars) return s;
    return s.slice(0, Math.max(0, this.maxChars - 3)) + "...";
  }
}
