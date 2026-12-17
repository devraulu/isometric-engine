import type { Scene, Frame } from "./engine/index.ts";
export class Stars implements Scene {
  background = "#101830";
  x = 0;
  y = 0;
  keys = new Set<string>();
  stars = Array.from({ length: 8 }, (_, i) => ({
    x: Math.cos((i * Math.PI) / 4) * 135,
    y: Math.sin((i * Math.PI) / 4) * 135,
  }));
  update(dt: number) {
    if (!dt) return;
    const axis = (a: string, b: string) =>
      Number(this.keys.has(a)) - Number(this.keys.has(b));
    const dx = axis("ArrowRight", "ArrowLeft"),
      dy = axis("ArrowDown", "ArrowUp");
    const step = (dt * 145) / Math.max(1, Math.hypot(dx, dy));
    this.x = Math.max(-150, Math.min(150, this.x + dx * step));
    this.y = Math.max(-150, Math.min(150, this.y + dy * step));
    this.stars = this.stars.filter(
      (p) => Math.hypot(this.x - p.x, this.y - p.y) > 18,
    );
  }
  draw({ c, clock }: Frame) {
    c.fillStyle = "#263658";
    c.beginPath();
    c.arc(0, 0, 216, 0, 7);
    c.fill();
    c.textAlign = "center";
    c.font = "bold 24px system-ui";
    c.fillStyle = "#ffda73";
    for (const p of this.stars)
      c.fillText("★", p.x, p.y + 7 + Math.sin(clock.animation * 3) * 2);
    c.fillStyle = "#7af5da";
    c.beginPath();
    c.arc(this.x, this.y, 10, 0, 7);
    c.fill();
    c.fillText(
      this.stars.length
        ? 8 - this.stars.length + " / 8"
        : "All stars collected!",
      0,
      197,
    );
  }
}
