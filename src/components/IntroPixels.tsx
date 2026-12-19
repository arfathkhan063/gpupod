"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

// One photo run through render passes on a loop, each pass swept in row by row like a frame being drawn.
// Every pass is built once per size into its own bitmap; a frame is just two drawImage calls and a clip.
const PASSES = ["Tiles", "Wireframe", "Halftone", "Shaded", "1-bit", "Dither", "Edges", "Stripes"] as const;
const HOLD = 1.6, WIPE = 0.9; // seconds
const RT = 24; // reveal tile: the next pass lands in squares this size, like a GPU's tiled rendering
type Tile = { x: number; y: number; at: number; lit: boolean };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function buildPasses(img: HTMLImageElement, w: number, h: number) {
  const src = document.createElement("canvas");
  src.width = w; src.height = h;
  const s = src.getContext("2d", { willReadFrequently: true })!;
  s.drawImage(img, 0, 0, w, h);
  const px = s.getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = px[i * 4] / 255; // the photo is greyscale
  const at = (x: number, y: number) => L[Math.min(h - 1, Math.max(0, y | 0)) * w + Math.min(w - 1, Math.max(0, x | 0))];
  const avg = (x0: number, y0: number, n: number) => {
    let t = 0, k = 0;
    for (let y = y0; y < y0 + n; y += 2) for (let x = x0; x < x0 + n; x += 2) { t += at(x, y); k++; }
    return t / k;
  };

  const make = (paint: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    paint(cv.getContext("2d")!);
    return cv;
  };
  const pixels = (fn: (x: number, y: number) => number) => make((c) => {
    const out = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = fn(x, y);
      if (v <= 0) continue;
      const i = (y * w + x) * 4;
      out.data[i] = out.data[i + 1] = out.data[i + 2] = 251;
      out.data[i + 3] = Math.min(255, v * 255);
    }
    c.putImageData(out, 0, 0);
  });
  const T = Math.max(8, Math.round(w / 52)); // tile size scales with the panel

  // Reveal order: scattered, but loosely spreading out from the brightest part (the flower head)
  const tiles: Tile[] = [];
  let hx = 0, hy = 0, hv = -1;
  for (let y = 0; y < h; y += RT) for (let x = 0; x < w; x += RT) { const v = avg(x, y, RT); if (v > hv) { hv = v; hx = x; hy = y; } }
  const far = Math.hypot(w, h);
  for (let y = 0; y < h; y += RT) for (let x = 0; x < w; x += RT) {
    tiles.push({ x, y, lit: avg(x, y, RT) > 0.05, at: 0.55 * (Math.hypot(x - hx, y - hy) / far) + 0.45 * Math.random() });
  }

  const passes = [
    // Tiles: each square takes its average grey
    make((c) => {
      for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) {
        const v = avg(x, y, T);
        if (v < 0.05) continue;
        const g = Math.round(40 + v * 215);
        c.fillStyle = `rgb(${g},${g},${g - 4})`;
        c.fillRect(x + 1, y + 1, T - 2, T - 2);
      }
    }),
    // Wireframe: the outline of every tile the subject covers
    make((c) => {
      c.strokeStyle = "rgba(251,250,246,0.55)";
      c.lineWidth = 1;
      for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) if (avg(x, y, T) > 0.06) c.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
    }),
    // Halftone: dot size follows brightness
    make((c) => {
      const d = Math.max(5, Math.round(T / 2));
      c.fillStyle = "#fbfaf6";
      for (let y = 0; y < h; y += d) for (let x = 0; x < w; x += d) {
        const v = at(x + d / 2, y + d / 2);
        if (v < 0.06) continue;
        c.beginPath(); c.arc(x + d / 2, y + d / 2, (d / 2) * Math.sqrt(v), 0, Math.PI * 2); c.fill();
      }
    }),
    // Shaded: the finished frame, as light on transparent so the photo's black never shows as a box
    pixels((x, y) => Math.max(0, (at(x, y) - 0.1) / 0.9)), // black point: the photo's near-black goes fully clear
    // 1-bit: chunky pixels, on or off
    make((c) => {
      const d = Math.max(4, Math.round(T / 2.2));
      c.fillStyle = "#fbfaf6";
      for (let y = 0; y < h; y += d) for (let x = 0; x < w; x += d) if (avg(x, y, d) > 0.32) c.fillRect(x, y, d - 1, d - 1);
    }),
    // Dither: ordered 4 × 4 Bayer on 2 px dots
    pixels((x, y) => {
      const bx = x >> 1, by = y >> 1;
      return at(bx * 2, by * 2) * 1.15 > (BAYER[(by & 3) * 4 + (bx & 3)] + 0.5) / 16 ? 1 : 0;
    }),
    // Edges: Sobel outline
    pixels((x, y) => {
      const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
      const gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      const m = Math.hypot(gx, gy);
      return m > 0.35 ? Math.min(1, m) : 0;
    }),
    // Stripes: horizontal bands bent by brightness (op-art)
    pixels((x, y) => {
      const v = at(x, y);
      return v > 0.05 && (y + v * 22) % 7 < 3.5 ? 0.9 : 0;
    }),
  ];
  return { passes, tiles };
}

export default function IntroPixels() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
    const img = new Image();
    img.src = "/render/flower.webp";
    let passes: HTMLCanvasElement[] = [];
    let tiles: Tile[] = [];
    let box = { x: 0, y: 0, w: 0, h: 0 }, dpr = 1, clock = 0, visible = false, ready = false;

    const size = () => {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      dpr = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (!ready || W < 40 || H < 40) return;
      // Contain the photo, aligned to the bottom right; leave a line for the caption
      const ar = img.naturalWidth / img.naturalHeight;
      const h = Math.min(H - 22, W / ar), w = Math.round(h * ar);
      box = { x: Math.round(W - w), y: 0, w, h: Math.round(h) };
      ({ passes, tiles } = buildPasses(img, box.w, box.h));
      draw();
    };

    const draw = () => {
      if (!passes.length) return;
      const cycle = HOLD + WIPE, n = PASSES.length;
      const i = Math.floor(clock / cycle) % n, t = clock % cycle;
      const wipe = reduce ? 1 : Math.min(1, Math.max(0, (t - HOLD) / WIPE));
      const e = wipe < 0.5 ? 2 * wipe * wipe : 1 - (-2 * wipe + 2) ** 2 / 2; // ease in-out
      const cur = reduce ? 3 : i, next = (i + 1) % n;
      const { x, y, w, h } = box;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(passes[cur], x, y, w, h);
      let showing = cur;
      if (e > 0) {
        // The next pass lands tile by tile; a tile that just landed shows a faint outline for a moment
        let done = 0;
        for (const tl of tiles) {
          if (tl.at > e) continue;
          done++;
          const tw = Math.min(RT, w - tl.x), th = Math.min(RT, h - tl.y);
          ctx.clearRect(x + tl.x, y + tl.y, tw, th);
          ctx.drawImage(passes[next], tl.x, tl.y, tw, th, x + tl.x, y + tl.y, tw, th);
          const fresh = 1 - (e - tl.at) / 0.12;
          if (tl.lit && fresh > 0 && e < 1) {
            ctx.strokeStyle = `rgba(251,250,246,${(0.35 * fresh).toFixed(3)})`;
            ctx.strokeRect(x + tl.x + 0.5, y + tl.y + 0.5, tw - 1, th - 1);
          }
        }
        if (done > tiles.length / 2) showing = next;
      }
      ctx.font = `11px ${mono}`;
      ctx.textBaseline = "top";
      ctx.fillStyle = "#9a978f";
      ctx.fillText(`Pass ${String(showing + 1).padStart(2, "0")}/${String(n).padStart(2, "0")}  ·  ${PASSES[showing]}`, x, y + h + 8);
    };

    const tick = (_: number, dt: number) => {
      if (!visible || !passes.length) return;
      clock += Math.min(dt, 250) / 1000;
      draw();
    };

    img.decode().then(() => { ready = true; size(); }).catch(() => {});
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(canvas);
    if (!reduce) gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); io.disconnect(); };
  }, []);

  return <canvas ref={ref} className="intro-px" role="img" aria-label="A flower photo redrawn through a GPU's render passes: tiles, wireframe, halftone, shaded, 1-bit, dither, edges and stripes" />;
}
