export class Clock {
  simulation = 0;
  animation = 0;
  speed = 1;
  paused = false;
  advance(seconds: number) {
    this.animation += seconds;
    if (!this.paused) this.simulation += seconds * this.speed;
  }
}

export type View = { x: number; y: number; zoom: number };
export type Frame = {
  c: CanvasRenderingContext2D;
  clock: Clock;
  bounds: { left: number; right: number; top: number; bottom: number };
  visible: (x: number, y: number, rx: number, ry: number) => boolean;
};
export interface Scene {
  reset?(): void;
  background: string;
  initialView?: View;
  constrain?(view: View): void;
  update(seconds: number): void;
  draw(frame: Frame): void;
}
export class Cache<T> {
  private entries = new Map<string, T>();
  get(key: string, create: () => T) {
    if (!this.entries.has(key)) this.entries.set(key, create());
    return this.entries.get(key)!;
  }
  clear() {
    this.entries.clear();
  }
}
export class Engine {
  clock = new Clock();
  scene: Scene;
  x = 0;
  y = 0;
  zoom = 1;
  constructor(scene: Scene) {
    this.scene = scene;
    this.home();
  }
  home() {
    const { x, y, zoom } = this.scene.initialView ?? { x: 0, y: 0, zoom: 1 };
    this.x = x;
    this.y = y;
    this.zoom = zoom;
  }
  reset() {
    this.clock.simulation = 0;
    this.scene.reset?.();
  }
  skip(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0)
      throw new RangeError("Expected non-negative seconds");
    this.clock.simulation += seconds;
    this.scene.update(seconds);
  }
  scale(f: number, x = 0, y = 0) {
    const z = Math.max(0.35, Math.min(2, this.zoom * f));
    this.x += x * (1 / this.zoom - 1 / z);
    this.y += y * (1 / this.zoom - 1 / z);
    this.zoom = z;
  }
  canPan = (_event: PointerEvent) => true;
  start(canvas: HTMLCanvasElement, report: (fps: number) => void = () => {}) {
    const c = canvas.getContext("2d")!;
    let panId: number | undefined;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      panId = this.canPan(e) ? e.pointerId : undefined;
    };
    canvas.onpointermove = (e) => {
      if (panId === e.pointerId && canvas.hasPointerCapture(e.pointerId)) {
        this.x -= e.movementX / this.zoom;
        this.y -= e.movementY / this.zoom;
      }
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      const box = canvas.getBoundingClientRect();
      this.scale(
        Math.exp(-e.deltaY * 0.002),
        e.clientX - box.left - box.width / 2,
        e.clientY - box.top - box.height / 2,
      );
    };
    let last = performance.now(),
      sample = last,
      frames = 0,
      id = 0;
    const draw = (now: number) => {
      const clock = this.clock;
      const before = clock.simulation;
      clock.advance(Math.max(0, Math.min(0.1, (now - last) / 1000)));
      last = now;
      this.scene.update(clock.simulation - before);
      const w = canvas.clientWidth || innerWidth,
        h = canvas.clientHeight || innerHeight,
        d = devicePixelRatio;
      if (
        canvas.width !== Math.round(w * d) ||
        canvas.height !== Math.round(h * d)
      ) {
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
      }
      this.scene.constrain?.(this);
      const z = this.zoom;
      c.save();
      c.setTransform(d, 0, 0, d, 0, 0);
      c.fillStyle = this.scene.background;
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      c.scale(z, z);
      c.translate(-this.x, -this.y);
      const visible = (x: number, y: number, rx: number, ry: number) =>
        Math.abs(x - this.x) < w / (2 * z) + rx &&
        Math.abs(y - this.y) < h / (2 * z) + ry;

      this.scene.draw({
        c,
        clock,
        visible,
        bounds: {
          left: this.x - w / (2 * z),
          right: this.x + w / (2 * z),
          top: this.y - h / (2 * z),
          bottom: this.y + h / (2 * z),
        },
      });
      c.restore();
      frames++;
      if (now - sample >= 500) {
        report(Math.round((frames * 1000) / (now - sample)));
        frames = 0;
        sample = now;
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(id);
      canvas.onpointerdown = canvas.onpointermove = canvas.onwheel = null;
    };
  }
}
