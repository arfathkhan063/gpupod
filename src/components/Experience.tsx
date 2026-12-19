"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import Lenis from "lenis";
import { gpu } from "./gpu-state";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(s) as unknown as T[]);

export default function Experience() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(pointer: fine)").matches;
    const off: Array<() => void> = [];
    const on = <K extends keyof DocumentEventMap>(t: K, fn: (e: DocumentEventMap[K]) => void, target: Document | Window = document) => {
      target.addEventListener(t, fn as EventListener, { passive: true });
      off.push(() => target.removeEventListener(t, fn as EventListener));
    };

    // Smooth scroll, driven by GSAP's ticker so ScrollTrigger and Lenis share one clock
    let lenis: Lenis | null = null;
    const raf = (t: number) => lenis?.raf(t * 1000);
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    // In-page links go through Lenis
    const onAnchor = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href");
      const el = id && id.length > 1 ? document.querySelector<HTMLElement>(id) : id === "#" ? document.body : null;
      if (!a || !el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { duration: 1.4 });
      else el.scrollIntoView();
    };
    document.addEventListener("click", onAnchor);
    off.push(() => document.removeEventListener("click", onAnchor));

    const nav = document.querySelector<HTMLElement>(".nav")!;
    const darks = $$("[data-dark]");
    const navTheme = () => {
      nav.classList.toggle("scrolled", scrollY > 40);
      nav.classList.toggle("dark", darks.some((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= 32 && r.bottom >= 32;
      }));
    };

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: navTheme });
      navTheme();

      // Hero headline: widest line measured to a share of the viewport (Poster Director's fitWidth)
      const fitHero = () => {
        const t = document.querySelector<HTMLElement>(".hero-title");
        if (!t) return;
        t.style.fontSize = "";
        const base = parseFloat(getComputedStyle(t).fontSize);
        const widest = Math.max(...$$(".hero-line", t).map((l) => l.offsetWidth));
        const share = innerWidth < 600 ? 0.86 : innerWidth < 900 ? 0.66 : 0.42;
        t.style.fontSize = Math.min((base * innerWidth * share) / widest, 84).toFixed(1) + "px";
      };
      fitHero();
      document.fonts.ready.then(fitHero);
      on("resize", fitHero, window);
      const root = document.documentElement;
      if (reduce) { root.classList.add("ready"); return; }

      // Intro: built now, played the moment the GPU has its first frame, so model and type land together
      const intro = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
      intro
        .from(".nav > *", { y: -24, autoAlpha: 0, duration: 1, stagger: 0.08 })
        .from(".hero .pill", { scaleX: 0, duration: 1.1, stagger: 0.08, transformOrigin: "0% 50%" }, 0.15)
        .from(".hero-shadow", { scale: 0.4, autoAlpha: 0, duration: 1.4 }, 0.1)
        .from(".hero-hint", { y: 8, autoAlpha: 0, duration: 1 }, 1.1)
        .from(".hero-foot > *", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.5)
        .from(".hero-logos > *", { y: 16, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.8);
      $$(".hero .pill > span").forEach((s, i) => {
        intro.from(s, { duration: 0.9, autoAlpha: 0, scrambleText: { text: s.textContent ?? "", chars: "upperCase", speed: 0.6, revealDelay: 0.2 } }, 0.25 + i * 0.08);
      });
      let played = false;
      const go = () => {
        if (played) return;
        played = true;
        root.classList.add("ready");
        intro.play();
      };
      if (gpu.ready) go();
      else {
        addEventListener("gpu:ready", go, { once: true });
        off.push(() => removeEventListener("gpu:ready", go));
        gsap.delayedCall(3.5, go); // no WebGL: don't hold the page
      }

      // GPU: hero → turns and slides left over the dark section → leaves upward.
      // One timeline, one scrub: separate scrubbed tweens on the same values fought each other and jumped.
      // Durations match scroll distance: 170vh to the end of the hold (1.7), then 55vh to leave (0.55).
      const canvas = document.getElementById("gpu-canvas");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: ".hero", start: "top top", endTrigger: ".intro", end: "bottom 45%", scrub: 0.8 },
        // Stop rendering only once the smoothed motion has really finished, so the model never pops
        onUpdate: () => {
          const on = tl.progress() < 0.999 ? 1 : 0;
          if (on === gpu.on) return;
          gpu.on = on;
          canvas?.style.setProperty("visibility", on ? "visible" : "hidden");
        },
      });
      tl.to(gpu, { x: -1.8, y: -0.15, rx: 0.1, ry: Math.PI * 2 - 0.95, rz: -0.08, s: 1.05, spin: 3.5, glow: 1, duration: 1 })
        .to(gpu, { ry: "+=0.7", rx: 0.42, rz: 0.05, duration: 0.7 })
        .to(gpu, { y: 3.6, rx: 1.1, s: 0.8, ease: "power1.in", duration: 0.55 });

      // Hero sinks back as the dark panel rises over it
      // Explicit start values: reading them live would catch the pre-load hidden state
      gsap.fromTo(".hero-inner, .hero-foot, .hero-stage, .hero-logos", { yPercent: 0, opacity: 1 }, {
        yPercent: 30, opacity: 0.2, ease: "none", immediateRender: false,
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
      gsap.fromTo(".intro", { clipPath: "inset(0% 3% 0% 3% round 28px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
        scrollTrigger: { trigger: ".intro", start: "top bottom", end: "top top", scrub: true },
      });

      // Statement fills word by word while the section is held
      const statement = SplitText.create(".intro-statement", { type: "words" });
      gsap.fromTo(statement.words, { opacity: 0.12 }, {
        opacity: 1, stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: ".intro", start: "top 40%", end: "bottom bottom", scrub: true },
      });
      gsap.from(".intro-feats > *", {
        y: 40, autoAlpha: 0, stagger: 0.12, ease: "power2.out",
        scrollTrigger: { trigger: ".intro", start: "top top", end: "bottom bottom", scrub: true },
      });

      // Headings: masked line reveal
      $$("[data-split]").forEach((el) => {
        SplitText.create(el, {
          type: "lines", mask: "lines", linesClass: "ln", autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, {
            yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.09,
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          }),
        });
      });

      // Generic staggered fade-up
      $$("[data-fade]").forEach((el) => {
        gsap.from(el.children, {
          y: 36, autoAlpha: 0, duration: 1, ease: "power3.out", stagger: 0.08,
          scrollTrigger: { trigger: el, start: "top 86%", once: true },
        });
      });

      // Compare: strike the per-token column as it arrives
      const vs = document.querySelector(".vs");
      if (vs) ScrollTrigger.create({ trigger: vs, start: "top 70%", once: true, onEnter: () => vs.classList.add("in") });

      // Horizontal "Who rents what" on wide screens
      mm.add("(min-width: 900px)", () => {
        const track = document.querySelector<HTMLElement>(".uses-track")!;
        const n = track.children.length;
        const count = document.querySelector<HTMLElement>(".uses-n");
        gsap.to(track, {
          x: () => -(track.scrollWidth - track.parentElement!.clientWidth),
          ease: "none",
          scrollTrigger: {
            trigger: ".uses", start: "top top", end: "bottom bottom", scrub: 0.8, invalidateOnRefresh: true,
            onUpdate: (st) => { if (count) count.textContent = String(Math.round(st.progress * (n - 1)) + 1).padStart(2, "0"); },
          },
        });
      });

      // GPU memory bars
      gsap.from(".g-bar i", {
        scaleX: 0, duration: 1.4, ease: "expo.out", stagger: 0.07, transformOrigin: "0% 50%",
        scrollTrigger: { trigger: ".gpus-list", start: "top 80%", once: true },
      });

    });

    // Hover scramble on nav pills and GPU prices
    const scramble = (el: HTMLElement) => {
      const text = el.dataset.text ?? el.textContent ?? "";
      el.dataset.text = text;
      gsap.to(el, { duration: 0.6, overwrite: true, scrambleText: { text, chars: "upperCase", speed: 0.9 } });
    };
    const onOver = (e: PointerEvent) => {
      const t = (e.target as Element).closest<HTMLElement>("[data-scramble], .gpus-list a");
      if (!t || reduce || (e.relatedTarget && t.contains(e.relatedTarget as Node))) return;
      scramble(t.matches("[data-scramble]") ? t.querySelector<HTMLElement>("span") ?? t : t.querySelector<HTMLElement>(".g-price")!);
    };
    on("pointerover", onOver);

    // Products: the hovered or focused row drives the sticky card
    const rows = $$(".plist [data-i]");
    const cards = $$(".pcard");
    const pick = (e: Event) => {
      const a = (e.target as Element).closest<HTMLElement>(".plist [data-i]");
      if (!a || a.classList.contains("on")) return;
      const i = Number(a.dataset.i);
      rows.forEach((r, j) => r.classList.toggle("on", j === i));
      cards.forEach((c, j) => c.classList.toggle("on", j === i));
      dispatchEvent(new CustomEvent("product:pick", { detail: i })); // the card's pixel render follows
    };
    on("pointerover", pick);
    on("focusin", pick);

    // Cursor and magnetic buttons
    if (fine && !reduce) {
      document.documentElement.classList.add("has-cursor");
      const cur = document.querySelector<HTMLElement>(".cursor")!;
      gsap.set(cur, { xPercent: -50, yPercent: -50 });
      const xTo = gsap.quickTo(cur, "x", { duration: 0.35, ease: "power3" });
      const yTo = gsap.quickTo(cur, "y", { duration: 0.35, ease: "power3" });
      on("pointermove", (e: PointerEvent) => { xTo(e.clientX); yTo(e.clientY); cur.classList.add("live"); });
      on("pointerover", (e: PointerEvent) => {
        const el = e.target as Element;
        cur.classList.toggle("ring", !!el.closest(".hero-stage"));
        cur.classList.toggle("hover", !!el.closest("a, button, summary, input, label"));
      });
      on("pointerleave", () => cur.classList.remove("live"));

      $$(".btn").forEach((b) => {
        const bx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3" });
        const by = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3" });
        const move = (e: PointerEvent) => {
          const r = b.getBoundingClientRect();
          bx((e.clientX - r.left - r.width / 2) * 0.3);
          by((e.clientY - r.top - r.height / 2) * 0.4);
        };
        const leave = () => { bx(0); by(0); };
        b.addEventListener("pointermove", move);
        b.addEventListener("pointerleave", leave);
        off.push(() => { b.removeEventListener("pointermove", move); b.removeEventListener("pointerleave", leave); });
      });
    }

    // Hero: drag the GPU to spin it (it coasts, then settles); hovering lifts it and spins the fans up
    const stage = document.querySelector<HTMLElement>(".hero-stage");
    if (stage) {
      let lx = 0, ly = 0;
      const clamp = gsap.utils.clamp(-0.3, 0.3);
      const down = (e: PointerEvent) => {
        gpu.dragging = true; gpu.velX = gpu.velY = 0;
        lx = e.clientX; ly = e.clientY;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add("grab");
        gsap.to(".hero-hint", { autoAlpha: 0, duration: 0.4, overwrite: true });
      };
      const move = (e: PointerEvent) => {
        if (!gpu.dragging) return;
        const dx = (e.clientX - lx) * 0.012, dy = (e.clientY - ly) * 0.006;
        lx = e.clientX; ly = e.clientY;
        gpu.dragY += dx; gpu.dragX = gsap.utils.clamp(-0.6, 0.6, gpu.dragX + dy);
        gpu.velY = clamp(dx); gpu.velX = clamp(dy);
      };
      const up = () => { gpu.dragging = false; stage.classList.remove("grab"); };
      const enter = () => { gpu.hover = 1; };
      const leave = () => { gpu.hover = 0; };
      const pairs: Array<[string, EventListener]> = [
        ["pointerdown", down as EventListener], ["pointermove", move as EventListener],
        ["pointerup", up], ["pointercancel", up], ["pointerenter", enter], ["pointerleave", leave],
      ];
      pairs.forEach(([t, f]) => stage.addEventListener(t, f));
      off.push(() => pairs.forEach(([t, f]) => stage.removeEventListener(t, f)));
    }

    document.fonts.ready.then(() => ScrollTrigger.refresh());

    return () => {
      off.forEach((f) => f());
      mm.revert();
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis?.destroy();
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
<div className="cursor" aria-hidden="true" />
  );
}
