"use client";

import { useEffect, useRef } from "react";
import { COLS, ROWS, mosaic, type Slot, type Theme } from "./pixels";

const LIGHT: Theme = { tile: "17,17,16", compute: "#111110", digit: "#f3f0e8", dots: "rgba(17,17,16,0.09)" };
const DARK: Theme = { tile: "251,250,246", compute: "#f1e35a", digit: "#111110" };
const OFFSET = 1.4; // the left side starts a beat after the right, so the two never move in lockstep

type Variant = "hero" | "card" | "band";

export default function PixelRender({ variant }: { variant: Variant }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLParagraphElement[]>([]);

  useEffect(() => {
    const canvas = ref.current!;
    const box = canvas.parentElement!;
    const rel = (el: Element) => {
      const a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect();
      return { l: a.left - b.left, t: a.top - b.top, w: a.width, h: a.height };
    };

    const layouts: Record<Variant, () => { slots: Slot[]; pitch?: number }> = {
      // Either side of the GPU; trails leave from its two ends
      hero: () => {
        const s = rel(box.querySelector(".hero-stage")!);
        const W = canvas.clientWidth, pad = parseFloat(getComputedStyle(box).paddingLeft);
        const room = Math.min(s.l - pad, W - (s.l + s.w) - pad) - 16;
        const tile = Math.min(14, Math.floor(room / COLS));
        const [lL, lR] = labels.current;
        const caption = tile >= 11;
        lL.style.display = lR.style.display = caption ? "" : "none";
        if (tile < 8) return { slots: [], pitch: 14 };
        const y = s.t + s.h * 0.5 - (ROWS * tile) / 2, fy = s.t + s.h * 0.55;
        return {
          pitch: tile,
          slots: [
            { x: s.l + s.w + 8, y, tile, from: [s.l + s.w * 0.86, fy], jobs: [0, 2, 4], label: caption ? lR : undefined },
            { x: s.l - 8 - COLS * tile, y, tile, from: [s.l + s.w * 0.14, fy], jobs: [3, 5, 1], delay: OFFSET, label: caption ? lL : undefined },
          ],
        };
      },
      // Product card: the active product's output, rendered once and held
      card: () => ({ slots: [{ x: 0, y: 0, tile: 8, jobs: [0], loop: false }] }),
      // Closing band: renders up out of the main button, top right
      band: () => {
        const W = canvas.clientWidth;
        if (W < 700) return { slots: [] };
        const tile = 9, b = rel(box.querySelector(".btn")!);
        return { slots: [{ x: W - 40 - COLS * tile, y: 36, tile, from: [b.l + b.w / 2, b.t - 10], jobs: [2, 0, 5, 3, 1, 4] }] };
      },
    };

    const m = mosaic(canvas, variant === "hero" ? LIGHT : DARK, layouts[variant]);
    const pick = (e: Event) => m.show(0, (e as CustomEvent<number>).detail);
    if (variant === "card") addEventListener("product:pick", pick);
    return () => { m.destroy(); removeEventListener("product:pick", pick); };
  }, [variant]);

  return (
    <>
      <canvas ref={ref} className={`px-${variant}`} aria-hidden="true" />
      {variant === "hero" && [0, 1].map((i) => (
        <p key={i} ref={(el) => { if (el) labels.current[i] = el; }} className="px-label" aria-hidden="true" />
      ))}
    </>
  );
}
