"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Illustrative shapes only, no prices: per-token cost grows with traffic, a rental is flat.
const X0 = 56, X1 = 584, Y0 = 300, YH = 252;
const tok = (u: number) => 0.06 + 0.94 * u ** 1.6;
const RENT = 0.4;
const BREAK = ((RENT - 0.06) / 0.94) ** (1 / 1.6);
const px = (u: number) => X0 + u * (X1 - X0);
const py = (c: number) => Y0 - c * YH;
const samples = (a: number, b: number) => Array.from({ length: 41 }, (_, i) => a + ((b - a) * i) / 40);
const line = (us: number[], f: (u: number) => number) => us.map((u, i) => `${i ? "L" : "M"}${px(u).toFixed(1)} ${py(f(u)).toFixed(1)}`).join("");
const TOK = line(samples(0, 1), tok);
// Gap between the two lines, either side of break-even
const SAVE = line(samples(BREAK, 1), tok) + `L${px(1)} ${py(RENT)}L${px(BREAK)} ${py(RENT)}Z`;
const LOSE = line(samples(0, BREAK), tok) + `L${px(BREAK)} ${py(RENT)}L${px(0)} ${py(RENT)}Z`;

export default function CostCurve() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const q = <T extends Element>(s: string) => el.querySelector(s) as T;
    const cross = q<SVGLineElement>(".cc-x"), dTok = q<SVGCircleElement>(".cc-dt"), dRent = q<SVGCircleElement>(".cc-dr");
    const clip = q<SVGRectElement>(".cc-clip"), say = q<HTMLElement>(".cc-say"), range = q<HTMLInputElement>("input");
    const bTok = q<HTMLElement>(".cc-bt"), bRent = q<HTMLElement>(".cc-br"), svg = q<SVGSVGElement>("svg");
    const state = { u: 0 };
    let touched = false;

    const draw = () => {
      const u = state.u, x = px(u);
      cross.setAttribute("x1", String(x)); cross.setAttribute("x2", String(x));
      dTok.setAttribute("cx", String(x)); dTok.setAttribute("cy", String(py(tok(u))));
      dRent.setAttribute("cx", String(x)); dRent.setAttribute("cy", String(py(RENT)));
      clip.setAttribute("width", String(Math.max(0, x - X0)));
      bTok.style.transform = `scaleX(${tok(u)})`;
      bRent.style.transform = `scaleX(${RENT})`;
      const busy = u > BREAK;
      el.classList.toggle("busy", busy);
      const msg = busy ? "Busy app: renting costs less" : "Light traffic: per token costs less";
      if (say.textContent !== msg) say.textContent = msg;
      range.value = String(Math.round(u * 100));
    };
    const to = gsap.quickTo(state, "u", { duration: 0.6, ease: "power3", onUpdate: draw });
    draw();

    const ctx = gsap.context(() => {
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 75%", once: true }, defaults: { ease: "expo.out" } })
        .fromTo(".cc-tok", { strokeDasharray: 900, strokeDashoffset: 900 }, { strokeDashoffset: 0, duration: 1.6 })
        .fromTo(".cc-rent", { strokeDasharray: 540, strokeDashoffset: 540 }, { strokeDashoffset: 0, duration: 1.4 }, 0.15)
        .from(".cc-lbl, .cc-break", { autoAlpha: 0, y: 6, stagger: 0.05, duration: 0.8 }, 0.5)
        // Sweep the traffic once so the gap visibly opens, unless the visitor got there first
        .to(state, { u: 0.86, duration: 2.4, ease: "power2.inOut", onUpdate: () => { if (!touched) draw(); } }, 0.7);
    }, el);

    const pick = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect();
      const u = gsap.utils.clamp(0, 1, ((e.clientX - r.left) / r.width * 600 - X0) / (X1 - X0));
      touched = true; to(u);
    };
    const slide = () => { touched = true; to(Number(range.value) / 100); };
    svg.addEventListener("pointermove", pick);
    svg.addEventListener("pointerdown", pick);
    range.addEventListener("input", slide);
    return () => {
      ctx.revert();
      svg.removeEventListener("pointermove", pick);
      svg.removeEventListener("pointerdown", pick);
      range.removeEventListener("input", slide);
    };
  }, []);

  return (
    <figure className="cc" ref={root}>
      <div className="cc-read" aria-live="polite">
        <p className="cc-say">Light traffic: per token costs less</p>
        <div className="cc-bars" aria-hidden="true">
          <span><em>Per token</em><i><b className="cc-bt" /></i></span>
          <span><em>Rented</em><i><b className="cc-br" /></i></span>
        </div>
      </div>
      <svg viewBox="0 0 600 340" role="img" aria-label="Per-token cost climbs with traffic; a rented product's cost stays flat, so past the break-even point renting costs less">
        <defs>
          <clipPath id="cc-clip"><rect className="cc-clip" x={X0} y="0" width="0" height="340" /></clipPath>
          <pattern id="cc-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" />
          </pattern>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((c) => <line key={c} className="cc-grid" x1={X0} x2={X1} y1={py(c)} y2={py(c)} />)}
        <path className="cc-axis" d={`M${X0} ${py(1.04)}V${Y0}H${X1}`} />
        <g clipPath="url(#cc-clip)">
          <path className="cc-lose" d={LOSE} />
          <path className="cc-save" d={SAVE} />
        </g>
        <g className="cc-break">
          <line x1={px(BREAK)} x2={px(BREAK)} y1={py(RENT) - 4} y2={Y0} />
          <text x={px(BREAK)} y={Y0 + 20} textAnchor="middle">Break-even</text>
        </g>
        <path className="cc-tok" d={TOK} />
        <path className="cc-rent" d={`M${X0} ${py(RENT)}H${X1}`} />
        <text className="cc-lbl" x={X1} y={py(1) - 10} textAnchor="end">Pay per token</text>
        <text className="cc-lbl b" x={X1} y={py(RENT) + 22} textAnchor="end">Rented</text>
        <text className="cc-lbl ax" x={X0} y={Y0 + 20}>Few requests</text>
        <text className="cc-lbl ax" x={X1} y={Y0 + 20} textAnchor="end">Many requests</text>
        <text className="cc-lbl ax" x="20" y={py(0.5)} transform={`rotate(-90 20 ${py(0.5)})`} textAnchor="middle">Cost per hour</text>
        <line className="cc-x" y1={py(1.04)} y2={Y0} />
        <circle className="cc-dt" r="6" />
        <circle className="cc-dr" r="6" />
      </svg>
      <label className="cc-range">
        <span>Traffic</span>
        <input type="range" min="0" max="100" defaultValue="0" aria-label="Traffic, illustrative" />
      </label>
      <figcaption>Illustrative shape, not prices. Move across the chart: a rental is priced by the hours it runs, not by traffic.</figcaption>
    </figure>
  );
}
