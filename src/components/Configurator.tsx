"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { APP_URL, hero, products } from "@/content";

const MAX_H = 90 * 24;

export function fmtDuration(h: number) {
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  if (h % 720 === 0) return unit(h / 720, "month");
  if (h % 168 === 0) return unit(h / 168, "week");
  if (h % 24 === 0) return unit(h / 24, "day");
  return unit(h, "hour");
}

const usd = (n: number) => `$${n.toFixed(2)}`;

export default function Configurator() {
  const [pi, setPi] = useState(0);
  const [hours, setHours] = useState(24);
  const p = products.items[pi];
  const sub = p.price * hours;
  const tax = sub * hero.gstRate;
  const total = sub + tax;

  // Tween the total so price changes feel physical
  const totalRef = useRef<HTMLSpanElement>(null);
  const [first] = useState(total); // React renders this once; GSAP owns the text after
  const shown = useRef({ v: total });
  useEffect(() => {
    const el = totalRef.current;
    if (!el) return;
    const tw = gsap.to(shown.current, {
      v: total, duration: 0.6, ease: "power3.out",
      onUpdate: () => { el.textContent = usd(shown.current.v); },
    });
    return () => { tw.kill(); };
  }, [total]);

  const set = (h: number) => setHours(Math.max(1, Math.min(MAX_H, Math.round(h) || 1)));

  return (
    <div className="cfg">
      <div className="cfg-tabs" role="tablist" aria-label="Product">
        {products.items.map((it, i) => (
          <button key={it.name} role="tab" aria-selected={i === pi} className={i === pi ? "on" : ""} onClick={() => setPi(i)} data-cursor="Pick">
            {it.name}
          </button>
        ))}
      </div>

      <div className="cfg-grid">
        <dl className="cfg-spec">
          <div><dt>Model</dt><dd>{p.model}</dd></div>
          <div><dt>Runs on</dt><dd>1 × {p.gpu}</dd></div>
          <div><dt>You get</dt><dd>{p.youGet ?? p.tagline}</dd></div>
        </dl>

        <div className="cfg-time">
          <label htmlFor="cfg-hours" className="cfg-q">Exact hours</label>
          <div className="cfg-step">
            <button type="button" onClick={() => set(hours - 1)} aria-label="One hour less">−</button>
            <input id="cfg-hours" type="number" inputMode="numeric" min={1} max={MAX_H} value={hours} onChange={(e) => set(+e.target.value)} />
            <span className="cfg-unit">hours · {fmtDuration(hours)}</span>
            <button type="button" onClick={() => set(hours + 1)} aria-label="One hour more">+</button>
          </div>
          <p className="cfg-range">1 hour up to 90 days</p>
          <div className="cfg-presets">
            {hero.durationPresets.map((d) => (
              <button key={d.label} type="button" className={d.hours === hours ? "on" : ""} onClick={() => set(d.hours)}>
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cfg-bill">
          <p className="cfg-k">Your rental</p>
          <p className="cfg-title">{p.name} for {fmtDuration(hours)}</p>
          <ul>
            <li>Unlimited requests and tokens</li>
            <li>A GPU no one else uses</li>
          </ul>
          <dl className="cfg-math">
            <div><dt>{usd(p.price)}/h × {hours} h</dt><dd>{usd(sub)}</dd></div>
            <div><dt>IGST 18%</dt><dd>{usd(tax)}</dd></div>
            <div className="sum"><dt>Estimated total</dt><dd><span ref={totalRef}>{usd(first)}</span></dd></div>
          </dl>
          <a className="btn btn-light" href={APP_URL} data-cursor="Go">{p.cta ?? `Rent ${p.name.toLowerCase()}`}</a>
          <p className="cfg-note">{hero.note}</p>
        </div>
      </div>
    </div>
  );
}
