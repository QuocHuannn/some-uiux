/** @registry part-of="color-brush" */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/colour-window at dae24ee. */

export interface Point {
  /** 0 to 1 across the frame. */
  x: number;
  /** 0 to 1 down the frame. */
  y: number;
}

export interface Brush {
  /** Paints from the last point to this one; `start` puts the brush down here first. */
  stroke(to: Point, start: boolean): void;
  /** Washes in everything that is left, from the last point outward. */
  fill(instant: boolean): void;
  clear(instant: boolean): void;
  destroy(): void;
}

/** The painted share is counted on a coarse grid, so nothing is ever read back from a canvas. */
const COLS = 36;
const ROWS = 24;
const FILL_MS = 900;
const CLEAR_MS = 280;

/** A small repeatable random source, so every brush has the same hairs. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** A dry round brush: a solid middle and a rim of separate hairs. */
function makeStamp(radius: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = Math.max(4, Math.ceil(radius * 2));
  const g = c.getContext("2d");
  if (!g) return c;
  const r = c.width / 2;
  const rand = seeded(7);
  g.translate(r, r);
  const core = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.78);
  core.addColorStop(0, "rgb(0 0 0 / 0.75)");
  core.addColorStop(0.7, "rgb(0 0 0 / 0.55)");
  core.addColorStop(1, "rgb(0 0 0 / 0)");
  g.fillStyle = core;
  g.fillRect(-r, -r, r * 2, r * 2);
  for (let i = 0; i < 150; i++) {
    const a = rand() * Math.PI * 2;
    const d = r * (0.45 + 0.5 * Math.sqrt(rand()));
    g.globalAlpha = 0.25 + rand() * 0.5;
    g.beginPath();
    g.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(0.5, r * (0.012 + rand() * 0.045)), 0, Math.PI * 2);
    g.fillStyle = "#000";
    g.fill();
  }
  return c;
}

/**
 * The painter. A mask canvas collects the strokes; the visible canvas shows the photo, cropped the way object-fit: cover
 * crops it, cut to that mask. It draws only on frames where something was painted.
 */
export function createBrush(photo: HTMLImageElement, canvas: HTMLCanvasElement, { radius, onShare }: { radius: number; onShare: (share: number) => void }): Brush {
  const out = canvas.getContext("2d");
  const mask = document.createElement("canvas");
  const ink = mask.getContext("2d");
  let stamp: HTMLCanvasElement | null = null;
  let w = 0;
  let h = 0;
  let r = 0;
  let last: Point = { x: 0.5, y: 0.5 };
  let turn = 0;
  let raf = 0;
  let anim = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done = false;
  let cells = new Uint8Array(COLS * ROWS);
  let painted = 0;
  let said = 0;

  const draw = () => {
    raf = 0;
    if (!out || !w || !photo.naturalWidth) return;
    out.globalCompositeOperation = "source-over";
    out.clearRect(0, 0, w, h);
    const k = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
    const iw = photo.naturalWidth * k;
    const ih = photo.naturalHeight * k;
    out.drawImage(photo, (w - iw) / 2, (h - ih) / 2, iw, ih);
    if (done) return;
    out.globalCompositeOperation = "destination-in";
    out.drawImage(mask, 0, 0, w, h);
  };
  const redraw = () => {
    raf ||= requestAnimationFrame(draw);
  };
  const report = (share: number) => {
    // Whole percents only: a stroke is dozens of dabs.
    const s = share >= 1 ? 1 : Math.floor(share * 100) / 100;
    if (s === said) return;
    said = s;
    onShare(s);
  };

  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const nw = Math.round(canvas.clientWidth * dpr);
    const nh = Math.round(canvas.clientHeight * dpr);
    if (!nw || !nh || (nw === w && nh === h)) return;
    // Keep what was painted, stretched to the new size.
    const kept = document.createElement("canvas");
    if (w && painted) {
      kept.width = w;
      kept.height = h;
      kept.getContext("2d")?.drawImage(mask, 0, 0);
    }
    canvas.width = mask.width = w = nw;
    canvas.height = mask.height = h = nh;
    if (kept.width && painted) ink?.drawImage(kept, 0, 0, w, h);
    r = radius * Math.min(w, h);
    stamp = makeStamp(r);
    draw();
  };

  const dab = (x: number, y: number) => {
    if (!ink || !stamp) return;
    ink.save();
    ink.translate(x, y);
    ink.rotate((turn += 2.4));
    ink.drawImage(stamp, -r, -r);
    ink.restore();
    const reach = r * 0.8;
    const cw = w / COLS;
    const ch = h / ROWS;
    for (let j = Math.max(0, Math.floor((y - reach) / ch)); j <= Math.min(ROWS - 1, Math.floor((y + reach) / ch)); j++) {
      for (let i = Math.max(0, Math.floor((x - reach) / cw)); i <= Math.min(COLS - 1, Math.floor((x + reach) / cw)); i++) {
        const c = j * COLS + i;
        if (cells[c] || Math.hypot((i + 0.5) * cw - x, (j + 0.5) * ch - y) > reach) continue;
        cells[c] = 1;
        painted++;
      }
    }
  };

  const finish = () => {
    anim = 0;
    done = true;
    redraw();
    report(1);
  };

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();
  photo.addEventListener("load", redraw);

  return {
    stroke(to, start) {
      if (done || anim || timer || !w) return;
      const from = start ? to : last;
      const dx = (to.x - from.x) * w;
      const dy = (to.y - from.y) * h;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (r * 0.28)));
      for (let i = 1; i <= n; i++) dab(from.x * w + (dx * i) / n, from.y * h + (dy * i) / n);
      last = to;
      redraw();
      // Every cell painted by hand counts as finished too.
      if (painted === cells.length) finish();
      else report(painted / cells.length);
    },
    fill(instant) {
      if (done || anim || timer) return;
      if (instant || !ink) return finish();
      const far = Math.hypot(Math.max(last.x, 1 - last.x) * w, Math.max(last.y, 1 - last.y) * h) * 1.25;
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, now - t0) / FILL_MS);
        const reach = Math.max(1, far * (1 - Math.pow(1 - t, 2.4)));
        const wash = ink.createRadialGradient(last.x * w, last.y * h, reach * 0.72, last.x * w, last.y * h, reach);
        wash.addColorStop(0, "#000");
        wash.addColorStop(1, "rgb(0 0 0 / 0)");
        ink.fillStyle = wash;
        ink.fillRect(0, 0, w, h);
        draw();
        if (t < 1) anim = requestAnimationFrame(step);
        else finish();
      };
      anim = requestAnimationFrame(step);
    },
    clear(instant) {
      cancelAnimationFrame(anim);
      anim = 0;
      clearTimeout(timer);
      const wipe = () => {
        timer = undefined;
        done = false;
        painted = 0;
        cells = new Uint8Array(COLS * ROWS);
        ink?.clearRect(0, 0, w, h);
        draw();
        canvas.removeAttribute("data-clearing");
      };
      report(0);
      if (instant) return wipe();
      // Fade the colour out, then empty the canvas while nobody can see it.
      canvas.setAttribute("data-clearing", "");
      timer = setTimeout(wipe, CLEAR_MS);
    },
    destroy() {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(anim);
      clearTimeout(timer);
      ro.disconnect();
      photo.removeEventListener("load", redraw);
      canvas.removeAttribute("data-clearing");
      out?.clearRect(0, 0, w, h);
    },
  };
}
