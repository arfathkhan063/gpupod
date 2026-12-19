// Tile "render" engine: a product's output drawn as a 16 × 12 mosaic, one tile at a time.
// A trail of tiles runs in from a source point (the GPU, a button), then each tile shows a flickering
// value on a solid square while it is "computed" and settles into its shade. Shared by hero, card and band.
import gsap from "gsap";

// One per product, in the order of products.items. Digits are shade (1 light … 9 dark); "." is empty.
export const ART: { label: string; rows: string[] }[] = [
  { label: "Chat API · rendering a reply", rows: [
    ".88888888888888.", "8333333333333338", "8366666666663338", "8333333333333338",
    "8366666666666638", "8333333333333338", "8366666663333338", "8333333333333338",
    ".88888888888888.", "...888..........", "..88............", ".8..............",
  ] },
  { label: "Large model · loading 70B", rows: [
    "................", "...7777777777...", "...7333333337...", "...7777777777...",
    ".....7....7.....", "..777777777777..", "..733333333337..", "..777777777777..",
    "....7......7....", ".77777777777777.", ".73333333333337.", ".77777777777777.",
  ] },
  { label: "Image studio · rendering", rows: [
    "8888888888888888", "8222222222222228", "8222222222277228", "8222222222777728",
    "8222222222277228", "8222222622222228", "8222226662222228", "8222266666222728",
    "8223666666627778", "8236666666677778", "8366666666667778", "8888888888888888",
  ] },
  { label: "Transcription · listening", rows: [
    "................", ".........7......", "...7.....7......", "...7..7..7...7..",
    ".7.7..7.77..77..", ".7.77.7777.777.7", ".7.77.7777.777.7", ".7.7..7.77..77..",
    "...7..7..7...7..", "...7.....7......", ".........7......", "................",
  ] },
  { label: "Notebook · running cells", rows: [
    "8888888888888888", "8288822222222228", "8888888888888888", "8262266666666228",
    "8262222222222228", "8262266666622228", "8222222222222228", "8262266662222228",
    "8262222222222228", "8262266666666628", "8222222222222228", "8888888888888888",
  ] },
  { label: "Fine-tuning · loss falling", rows: [
    "8...............", "87..............", "8.7.............", "8..7............",
    "8...77..........", "8.....77........", "8.......777.....", "8..........7777.",
    "8...............", "8...............", "8888888888888888", "................",
  ] },
];
export const COLS = 16, ROWS = 12;
const T_TRAIL = 0.7, T_FILL = 2.2, T_HOLD = 2.8, T_OUT = 0.7, T_JOB = T_TRAIL + T_FILL + T_HOLD + T_OUT;
const COMPUTE = 0.32; // seconds a tile shows its value before settling

export type Theme = { tile: string; compute: string; digit: string; dots?: string };
export type Slot = {
  x: number; y: number; tile: number; // mosaic origin and tile size, CSS px in the canvas
  from?: [number, number]; // where the trail starts, CSS px
  jobs: number[]; // ART indexes to cycle through
  delay?: number; // seconds before the first job
  loop?: boolean; // false: render once and hold
  label?: HTMLElement; // caption kept under the mosaic, faded with it
};
type Cell = { c: number; r: number; v: number; at: number; out: number; d: number };
type Run = Slot & { k: number; t0: number; trail: Array<[number, number]>; cells: Cell[] };

export function mosaic(canvas: HTMLCanvasElement, theme: Theme, layout: () => { slots: Slot[]; pitch?: number }) {
  const ctx = canvas.getContext("2d")!;
  const font = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-pixel-square").trim() || "monospace";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let runs: Run[] = [], dots: HTMLCanvasElement | null = null, dpr = 1, clock = 0, visible = true;

  const plan = (s: Run, job: number) => {
    s.k = job;
    s.trail = [];
    if (s.from) {
      // Stepped path, tile by tile, from the source to the nearest bottom corner of the mosaic
      let c = Math.round((s.from[0] - s.x) / s.tile), r = Math.round((s.from[1] - s.y) / s.tile);
      const toC = c < COLS / 2 ? -1 : COLS, toR = ROWS - 2;
      for (let n = 0; n < 80 && (c !== toC || r !== toR); n++) {
        s.trail.push([c, r]);
        if (c !== toC && (r === toR || Math.random() < 0.6)) c += Math.sign(toC - c);
        else r += Math.sign(toR - r);
      }
    }
    s.cells = [];
    ART[job].rows.forEach((row, r) => [...row.padEnd(COLS, ".")].forEach((ch, c) => {
      if (ch === ".") return;
      s.cells.push({ c, r, v: Number(ch), at: T_TRAIL + ((r + Math.random() * 3) / (ROWS + 3)) * T_FILL, out: Math.random() * T_OUT, d: Math.floor(Math.random() * 10) });
    }));
    if (s.label) s.label.textContent = ART[job].label;
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio, 2);
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    const { slots, pitch } = layout();
    const old = runs;
    runs = slots.map((s) => ({ ...s, k: -1, t0: 0, trail: [], cells: [] }));
    runs.forEach((s, i) => plan(s, old[i] && old[i].k >= 0 ? old[i].k : s.jobs[0]));
    runs.forEach((s, i) => { if (old[i]) s.t0 = old[i].t0; });
    dots = null;
    if (pitch && theme.dots) {
      dots = document.createElement("canvas");
      dots.width = canvas.width; dots.height = canvas.height;
      const d = dots.getContext("2d")!;
      d.scale(dpr, dpr);
      d.fillStyle = theme.dots;
      const a = runs[0], sx = a ? ((a.x % pitch) + pitch) % pitch : 0, sy = a ? ((a.y % pitch) + pitch) % pitch : 0;
      for (let x = sx; x < r.width; x += pitch) for (let y = sy; y < r.height; y += pitch) d.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    }
    runs.forEach((s) => {
      if (!s.label) return;
      s.label.style.left = `${s.x}px`; // left/top, not transform, so nothing else fights over it
      s.label.style.top = `${s.y + ROWS * s.tile + 14}px`;
    });
  };

  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (dots) ctx.drawImage(dots, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const s of runs) {
      const t = clock - s.t0;
      const loop = s.loop !== false;
      const clear = loop ? T_TRAIL + T_FILL + T_HOLD : Infinity;
      const sq = (c: number, r: number, fill: string, inset = 1) => {
        ctx.fillStyle = fill;
        ctx.fillRect(s.x + c * s.tile + inset, s.y + r * s.tile + inset, s.tile - inset * 2, s.tile - inset * 2);
      };
      if (s.label) s.label.style.opacity = String(Math.max(0, Math.min(1, (t - T_TRAIL) / 0.4, (clear + 0.3 - t) / 0.3)));
      if (t < 0) continue;

      const head = (Math.min(t, T_TRAIL + 0.6) / T_TRAIL) * s.trail.length;
      s.trail.forEach(([c, r], i) => {
        const age = head - i;
        if (age < 0) return;
        const a = Math.max(0, 0.55 - age * 0.06) * (t > clear ? Math.max(0, 1 - (t - clear) / T_OUT) : 1);
        if (a > 0.01) sq(c, r, `rgba(${theme.tile},${a.toFixed(3)})`);
      });

      ctx.font = `${Math.round(s.tile * 0.72)}px ${font}`;
      for (const k of s.cells) {
        const since = t - k.at;
        if (since < 0) continue;
        let a = 0.12 + (k.v / 9) * 0.78;
        if (t > clear) a *= Math.max(0, 1 - (t - clear - k.out) / 0.25);
        if (a <= 0.01) continue;
        if (since < COMPUTE) {
          sq(k.c, k.r, theme.compute, 0.5);
          if (s.tile >= 9) {
            ctx.fillStyle = theme.digit;
            ctx.fillText(String((k.d + Math.floor(since * 30)) % 10), s.x + k.c * s.tile + s.tile / 2, s.y + k.r * s.tile + s.tile / 2 + 0.5);
          }
        } else sq(k.c, k.r, `rgba(${theme.tile},${(a * Math.min(1, (since - COMPUTE) / 0.2 + 0.6)).toFixed(3)})`);
      }
      if (loop && t > T_JOB) {
        const at = s.jobs.indexOf(s.k);
        plan(s, s.jobs[(at + 1) % s.jobs.length]);
        s.t0 = clock;
      }
    }
  };

  const tick = (_: number, dt: number) => {
    if (!visible || !document.documentElement.classList.contains("ready")) return;
    clock += Math.min(dt, 250) / 1000; // real time, so slow frames don't slow the render
    draw();
  };

  resize();
  runs.forEach((s) => { s.t0 = s.delay ?? 0; });
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(canvas);
  if (reduce) { clock = 99; runs.forEach((s) => { s.t0 = clock - (T_TRAIL + T_FILL + 1); s.loop = false; }); draw(); }
  else gsap.ticker.add(tick);

  return {
    // Start a slot over on another job (the product card follows the hovered row)
    show(slot: number, job: number) {
      const s = runs[slot];
      if (!s || s.k === job) return;
      plan(s, job);
      s.t0 = clock;
      if (reduce) { s.t0 = clock - (T_TRAIL + T_FILL + 1); draw(); }
    },
    destroy() { gsap.ticker.remove(tick); ro.disconnect(); io.disconnect(); },
  };
}
