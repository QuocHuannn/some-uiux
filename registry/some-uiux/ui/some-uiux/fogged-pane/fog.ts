/** @registry part-of="fogged-pane" */
/** The water on the pane: what is wiped, what runs, and the sheet of fog it is taken out of. Canvas only, no React. */

export interface FogDoodle {
  /** SVG path data, drawn as with a fingertip. */
  path: string;
  /** Size of the drawing's own coordinates. */
  width: number;
  height: number;
}

export interface FogLook {
  color: string;
  density: number;
  brush: number;
  /** Seconds until a wipe is gone, 0 for never. */
  refog: number;
  drops: boolean;
  doodle?: FogDoodle | null;
}

interface Drop {
  x: number;
  y: number;
  r: number;
  /** px/s; 0 is a bead that only sits there. */
  v: number;
  /** Seconds it still holds before it slips on. */
  hold: number;
  /** Seconds it lives. */
  life: number;
}

/* Adapted from sumithprabhu/antics (MIT, Copyright (c) 2026 antics contributors) packages/antics/src/components/wipe-foggy-pane/index.tsx at eaecc2e.
   Rewritten for some-uiux: what is wiped lives in a grid of cells that count down, so the cost is the same however much is
   wiped; the glass blurs the pictures under it; drops have a body and stick, slip and shrink; drawings come back with the fog. */

const FADE = 2.2;
const MAX_CELLS = 60_000;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Repeatable noise, so the same pane always mists over the same way. */
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const surface = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** One drop of water seen from the front: it turns the light upside down, so it is dark on top and bright below. */
function drawBead(): HTMLCanvasElement {
  const el = surface(48, 48);
  const c = el.getContext("2d")!;
  c.translate(24, 24);
  let g = c.createRadialGradient(0, 3, 12, 0, 4, 21);
  g.addColorStop(0, "rgb(0 0 0 / .3)");
  g.addColorStop(1, "rgb(0 0 0 / 0)");
  c.fillStyle = g;
  c.fillRect(-24, -24, 48, 48);
  c.beginPath();
  c.arc(0, 0, 16, 0, 7);
  g = c.createLinearGradient(0, -16, 0, 16);
  g.addColorStop(0, "rgb(0 0 0 / .42)");
  g.addColorStop(0.5, "rgb(140 150 160 / .22)");
  g.addColorStop(1, "rgb(255 255 255 / .8)");
  c.fillStyle = g;
  c.fill();
  c.beginPath();
  c.ellipse(-5.5, -7, 4, 2.6, -0.6, 0, 7);
  c.fillStyle = "rgb(255 255 255 / .92)";
  c.fill();
  return el;
}

/** Draws the pictures under the glass where they are, small, so that scaling them up again blurs them. */
function blurred(root: HTMLElement, w: number, h: number): HTMLCanvasElement | null {
  const box = root.getBoundingClientRect();
  const kx = w / (box.width || 1);
  const ky = h / (box.height || 1);
  const small = surface(w / 9, h / 9);
  const c = small.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  c.scale(small.width / w, small.height / h);
  let any = false;
  for (const img of root.querySelectorAll("img")) {
    if (!img.complete || !img.naturalWidth) continue;
    const r = img.getBoundingClientRect();
    const [x, y, iw, ih] = [(r.left - box.left) * kx, (r.top - box.top) * ky, r.width * kx, r.height * ky];
    if (iw < 24 || ih < 24) continue;
    const { objectFit, objectPosition } = getComputedStyle(img);
    const [nw, nh] = [img.naturalWidth, img.naturalHeight];
    const [kw, kh] = [iw / nw, ih / nh];
    const k = { cover: Math.max(kw, kh), contain: Math.min(kw, kh), none: 1, "scale-down": Math.min(1, kw, kh) }[objectFit];
    const [dw, dh] = k ? [nw * k, nh * k] : [iw, ih];
    const [ox = "50%", oy = "50%"] = objectPosition.split(" ");
    const at = (v: string, room: number) => (v.endsWith("%") ? (parseFloat(v) / 100) * room : parseFloat(v) || 0);
    c.save();
    c.beginPath();
    c.rect(x, y, iw, ih);
    c.clip();
    c.drawImage(img, x + at(ox, iw - dw), y + at(oy, ih - dh), dw, dh);
    c.restore();
    any = true;
  }
  return any ? small : null;
}

export class Fog {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private cell = 3;
  private cols = 0;
  private rows = 0;
  /** Seconds each cell stays clear. */
  private left = new Float32Array(0);
  /** What the finger drew: it shows whenever the fog does. */
  private mark = new Float32Array(0);
  private mask: HTMLCanvasElement | null = null;
  private pixels: ImageData | null = null;
  private sheet: HTMLCanvasElement | null = null;
  private bead: HTMLCanvasElement | null = null;
  private drops: Drop[] = [];
  private rest: Drop[] = [];
  private mist = 0;
  private cleared = false;
  private sweep = -1;
  /** Seconds the mist still takes to come back over a pane that was cleared. */
  private back = 0;
  private last: { x: number; y: number } | null = null;
  private carry = 0;
  private skip = 0;
  look: FogLook;
  still = false;

  constructor(
    private canvas: HTMLCanvasElement,
    look: FogLook,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.look = look;
  }

  get ready() {
    return this.w > 0;
  }

  /** Whether it is laid out for this size already. */
  fits(w: number, h: number, dpr: number) {
    return w === this.w && h === this.h && dpr === this.dpr;
  }

  /** Lays the fog out for this size and what is under it. Wipes and drops stay unless the size changed. */
  fit(root: HTMLElement, w: number, h: number, dpr: number) {
    if (w < 8 || h < 8) return;
    const moved = w !== this.w || h !== this.h;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    if (moved) {
      this.cell = Math.max(2, Math.sqrt((w * h) / MAX_CELLS));
      this.cols = Math.ceil(w / this.cell);
      this.rows = Math.ceil(h / this.cell);
      this.left = new Float32Array(this.cols * this.rows);
      this.drops = [];
      this.last = null;
      this.mask = surface(this.cols, this.rows);
      this.pixels = this.mask.getContext("2d")!.createImageData(this.cols, this.rows);
    }
    // Another `refog` counts for what is wiped already too.
    const { hold } = this;
    if (this.cleared && this.sweep < 0) this.left.fill(hold);
    else for (let i = 0; i < this.left.length; i++) this.left[i] = Math.min(this.left[i]!, hold);
    this.draft();
    this.paintSheet(root);
    if (this.still) this.mist = 1;
  }

  private get hold() {
    return this.look.refog > 0 ? this.look.refog : FADE * 4;
  }

  /** Seconds from clear to misted at the end of that; shorter than the whole, or a quick `refog` would never be clear. */
  private get fade() {
    return this.look.refog > 0 ? Math.min(FADE, this.look.refog * 0.6) : FADE;
  }

  /** The drawing, as cells, with a few runs of water from its lowest places. */
  private draft() {
    const { cols, rows, cell } = this;
    this.mark = new Float32Array(cols * rows);
    this.rest = [];
    const d = this.look.doodle;
    if (!d) return;
    const pad = surface(cols, rows);
    const c = pad.getContext("2d", { willReadFrequently: true })!;
    const k = Math.min((this.w * 0.62) / d.width, (this.h * 0.58) / d.height);
    c.setTransform(k / cell, 0, 0, k / cell, (this.w - d.width * k) / 2 / cell, (this.h - d.height * k) / 2.2 / cell);
    c.lineWidth = Math.max(9, Math.min(17, this.look.brush * 0.62)) / k;
    c.lineCap = c.lineJoin = "round";
    c.stroke(new Path2D(d.path));
    const px = c.getImageData(0, 0, cols, rows).data;
    for (let i = 0; i < this.mark.length; i++) this.mark[i] = (px[i * 4 + 3]! / 255) * 0.94;
    if (!this.look.drops) return;
    // Where the strokes end below, seen column by column.
    const feet: { x: number; y: number }[] = [];
    for (let x = 1; x < cols - 1; x++) {
      for (let y = rows - 2; y > 0; y--) {
        if (this.mark[y * cols + x]! < 0.5) continue;
        feet.push({ x, y });
        break;
      }
    }
    const gap = cols / 9;
    let from = -gap;
    for (const f of feet) {
      if (f.x - from < gap * (0.7 + noise(f.x))) continue;
      if (noise(f.x * 3.3) < 0.35) continue;
      from = f.x;
      const run = Math.min(rows - f.y - 6, Math.round((14 + noise(f.x * 1.7) * 52) / cell));
      if (run < 4) continue;
      for (let i = 0; i < run; i++) {
        const x = f.x + Math.round(Math.sin(i * 0.31 + f.x) * 0.5);
        const at = (f.y + i) * cols + x;
        this.mark[at] = Math.max(this.mark[at]!, 0.86);
        this.mark[at + 1] = Math.max(this.mark[at + 1]!, 0.6);
      }
      this.rest.push({ x: (f.x + 0.8) * cell, y: (f.y + run) * cell, r: 2.6 + noise(f.x) * 1.5, v: 0, hold: 0, life: 1 });
    }
  }

  private paintSheet(root: HTMLElement) {
    const { w, h, dpr } = this;
    this.bead ??= drawBead();
    const sheet = (this.sheet = surface(w * dpr, h * dpr));
    const c = sheet.getContext("2d")!;
    c.scale(dpr, dpr);
    c.imageSmoothingQuality = "high";
    const under = blurred(root, w, h);
    c.fillStyle = this.look.color;
    c.globalAlpha = 0.9;
    c.fillRect(0, 0, w, h);
    if (under) {
      c.globalAlpha = 1;
      c.drawImage(under, 0, 0, w, h);
      c.globalAlpha = this.look.density;
      c.fillRect(0, 0, w, h);
    }
    // Uneven, as breath on a window is, and heavier towards the sill.
    for (let i = 0; i < 9; i++) {
      const r = Math.max(w, h) * (0.22 + noise(i) * 0.3);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, i % 3 ? "rgb(255 255 255 / .13)" : "rgb(20 30 40 / .09)");
      g.addColorStop(1, i % 3 ? "rgb(255 255 255 / 0)" : "rgb(20 30 40 / 0)");
      c.globalAlpha = 1;
      c.setTransform(dpr, 0, 0, dpr, noise(i * 2.1) * w * dpr, noise(i * 3.7) * h * dpr);
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sill = c.createLinearGradient(0, h * 0.55, 0, h);
    sill.addColorStop(0, "rgb(255 255 255 / 0)");
    sill.addColorStop(1, "rgb(255 255 255 / .14)");
    c.fillStyle = sill;
    c.fillRect(0, 0, w, h);
    // The mist itself: thousands of tiny drops, lit from above, and here and there one that has grown.
    const many = Math.min(5200, (w * h) / 46);
    for (const [colour, off] of [["rgb(15 25 35 / .13)", 0.5], ["rgb(255 255 255 / .3)", 0]] as const) {
      c.beginPath();
      for (let i = 0; i < many; i++) {
        const x = noise(i) * w;
        const y = noise(i + 0.37) * h + off;
        const r = 0.35 + noise(i + 0.71) ** 3 * 0.75;
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, 7);
      }
      c.fillStyle = colour;
      c.fill();
    }
    c.globalAlpha = 0.42;
    for (let i = 0; i < (w * h) / 2600; i++) {
      const s = 1.4 + noise(i * 5.3) ** 2 * 3.4;
      c.drawImage(this.bead, noise(i * 7.7) * w - s, noise(i * 9.1) * h - s, s * 2, s * 2);
    }
  }

  /** Rubs one round spot clear. */
  private rub(x: number, y: number, r: number, strength = 1) {
    const { cell, cols, rows, left, hold } = this;
    const [x0, x1] = [Math.max(0, Math.floor((x - r) / cell)), Math.min(cols - 1, Math.ceil((x + r) / cell))];
    const [y0, y1] = [Math.max(0, Math.floor((y - r) / cell)), Math.min(rows - 1, Math.ceil((y + r) / cell))];
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const d = Math.hypot((i + 0.5) * cell - x, (j + 0.5) * cell - y) / r;
        if (d >= 1) continue;
        const v = hold * strength * (1 - smooth(0.68, 1, d));
        const at = j * cols + i;
        if (v > left[at]!) left[at] = v;
      }
    }
  }

  /** The fingertip is at `x`, `y`; false when it did not move. */
  wipe(x: number, y: number) {
    if (this.cleared || !this.ready) return false;
    const { brush } = this.look;
    const from = this.last ?? { x, y };
    const far = Math.hypot(x - from.x, y - from.y);
    if (this.last && far < 1) return false;
    this.last = { x, y };
    const n = Math.max(1, Math.ceil(far / (brush * 0.3)));
    for (let i = 1; i <= n; i++) this.rub(from.x + ((x - from.x) * i) / n, from.y + ((y - from.y) * i) / n, brush);
    if (this.still || !this.look.drops) return true;
    // The water pushed aside gathers at the lower edge of the stroke, and now and then lets go.
    this.carry += far;
    while (this.carry > 26) {
      this.carry -= 26;
      const along = Math.random();
      const px = from.x + (x - from.x) * along + (Math.random() - 0.5) * brush * 1.4;
      const py = from.y + (y - from.y) * along + brush * (0.86 + Math.random() * 0.2);
      if (py > this.h - 6 || px < 3 || px > this.w - 3) continue;
      const runs = this.drops.filter((d) => d.v > 0).length;
      const run = Math.random() < 0.3 && runs < 12;
      if (!run && this.drops.length > 90) continue;
      this.drops.push(run ? { x: px, y: py, r: 2.8 + Math.random() * 1.8, v: 1, hold: 0.15 + Math.random() * 0.7, life: this.hold } : { x: px, y: py, r: 0.9 + Math.random() * 1.3, v: 0, hold: 0, life: this.hold * (0.5 + Math.random() * 0.5) });
    }
    return true;
  }

  lift() {
    this.last = null;
  }

  /** Wipes the whole pane with the side of a hand, or lets it mist over again. */
  setCleared(on: boolean, still: boolean) {
    if (on === this.cleared) return;
    this.cleared = on;
    this.last = null;
    if (on) {
      if (still || !this.ready) this.left.fill(this.hold);
      else this.sweep = 0;
      return;
    }
    this.sweep = -1;
    this.back = this.fade;
    if (still) this.left.fill(0);
    // In patches, not all at once.
    else for (let i = 0; i < this.left.length; i++) this.left[i] = this.back * (0.35 + 0.65 * smooth(0, 1, 0.5 + 0.5 * Math.sin((i % this.cols) * 0.07 + 1) * Math.cos(Math.floor(i / this.cols) * 0.09)));
  }

  /** Moves everything on by `dt` seconds; false once nothing is left to move. */
  step(dt: number): boolean {
    if (!this.ready) return false;
    let busy = false;
    if (this.mist < 1) {
      this.mist = this.still ? 1 : Math.min(1, this.mist + dt / 1.1);
      busy = this.mist < 1;
    }
    if (this.sweep >= 0) {
      // Three broad passes from the top down, there and back.
      const rows = 3;
      const r = (this.h / rows) * 0.72;
      const to = Math.min(1, this.sweep + dt / 0.72);
      const n = Math.ceil(((to - this.sweep) * rows * this.w) / (r * 0.35)) + 1;
      for (let i = 0; i <= n; i++) {
        const t = (this.sweep + ((to - this.sweep) * i) / n) * rows;
        const row = Math.min(rows - 1, Math.floor(t));
        const along = smooth(0, 1, t - row);
        this.rub((row % 2 ? 1 - along : along) * this.w, (row + 0.5 + (along - 0.5) * 0.24) * (this.h / rows), r);
      }
      this.sweep = to < 1 ? to : -1;
      if (this.sweep < 0) {
        this.left.fill(this.hold);
        this.drops = [];
      }
      busy = true;
    }
    const never = this.look.refog <= 0 || this.still;
    this.back = Math.max(0, this.back - dt);
    const { fade } = this;
    let live = 0;
    if (!this.cleared) {
      for (let i = 0; i < this.left.length; i++) {
        const v = this.left[i]!;
        if (v <= 0) continue;
        // Single wipes may be there to stay, but a pane that was cleared still mists over again.
        if (never && (this.back <= 0 || v >= fade)) continue;
        this.left[i] = v - dt;
        live++;
      }
    }
    let moving = false;
    this.drops = this.drops.filter((d) => {
      if (this.cleared && this.sweep < 0) return false;
      if (!never) d.life -= dt;
      if (d.v > 0) {
        moving = true;
        if (d.hold > 0) d.hold -= dt;
        else {
          d.v = Math.min(150, d.v + (60 + d.r * 34) * dt);
          const was = d.y;
          d.y += d.v * dt;
          d.x += Math.sin(d.y * 0.09 + d.r * 20) * 7 * dt;
          for (let y = was; y <= d.y; y += this.cell) this.rub(d.x, y, Math.max(this.cell * 1.3, d.r * 1.25), 0.72);
          d.r -= (d.y - was) * 0.015;
          // It catches on the glass, and slips on.
          if (Math.random() < dt * 1.5) {
            d.hold = 0.12 + Math.random() * 0.5;
            d.v = 8;
          }
          if (d.r < 1.7) d.v = 0;
        }
      }
      return d.y < this.h + 6 && d.life > 0;
    });
    // Only the slow return of the mist: every second frame is enough.
    this.skip = live && !busy && !moving && !this.last ? (this.skip + 1) % 2 : 0;
    if (!this.skip) this.draw();
    return busy || moving || live > 0 || (!never && this.drops.length > 0);
  }

  draw() {
    const { ctx, w, h, dpr, cols, rows, left, mark, mask, pixels, sheet, bead, fade } = this;
    if (!mask || !pixels || !sheet || !bead) return;
    const out = pixels.data;
    for (let i = 0; i < left.length; i++) out[i * 4 + 3] = Math.max(smooth(0, fade, left[i]!), mark[i]!) * 255;
    mask.getContext("2d")!.putImageData(pixels, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = smooth(0, 1, this.mist);
    ctx.drawImage(sheet, 0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-out";
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(mask, 0, 0, cols * this.cell, rows * this.cell);
    ctx.globalCompositeOperation = "source-over";
    const put = (d: Drop, a: number) => {
      const long = d.v > 0 && d.hold <= 0 ? 1.2 + Math.min(0.5, d.v / 260) : 1.12;
      ctx.globalAlpha = a;
      ctx.drawImage(bead, d.x - d.r * 1.5, d.y - d.r * 1.5 * long, d.r * 3, d.r * 3 * long);
    };
    // The drawing's own drops go with the fog around them.
    for (const d of this.rest) {
      const at = Math.min(rows - 1, Math.floor(d.y / this.cell)) * cols + Math.min(cols - 1, Math.floor(d.x / this.cell));
      put(d, smooth(0, 1, this.mist) * (1 - smooth(0, fade, left[at]!)));
    }
    for (const d of this.drops) put(d, Math.min(1, d.life / 0.6));
    ctx.globalAlpha = 1;
  }
}
