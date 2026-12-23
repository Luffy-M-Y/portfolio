"use client";
import { useEffect } from "react";
import gsap from "gsap";

type Live = { el: HTMLElement; letters: { el: HTMLElement; x: number; y: number; f: number }[]; seen: boolean };

/* Textes et cadres : apparition au défilement, lettres qui réagissent à la souris, cadres qui pivotent. */
export default function TextMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".pf");
    if (!root || document.documentElement.dataset.motion !== "on") return;
    const qa = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));

    const show = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("is-in"); show.unobserve(x.target); } }), { rootMargin: "0px 0px -12% 0px" });
    qa("[data-in]").forEach((n) => show.observe(n));
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return () => show.disconnect();

    let mx = -9999, my = -9999;
    const live: Live[] = qa(".kin").map((el) => ({ el, seen: false, letters: Array.from(el.querySelectorAll<HTMLElement>(".w .l")).map((l) => ({ el: l, x: 0, y: 0, f: 0 })) })).filter((k) => k.letters.length);
    // Positions au repos : offset ignore les transformations en cours.
    const measure = () => live.forEach((k) => k.letters.forEach((l) => {
      const w = l.el.parentElement!;
      l.x = w.offsetLeft + l.el.offsetLeft + l.el.offsetWidth / 2; l.y = w.offsetTop + l.el.offsetTop + l.el.offsetHeight / 2;
    }));
    measure();
    document.fonts.ready.then(measure);

    const panes = qa(".pane").map((el) => ({ el, seen: false, rx: 0, ry: 0 }));
    const view = new IntersectionObserver((list) => list.forEach((x) => {
      const t = live.find((k) => k.el === x.target) ?? panes.find((p) => p.el === x.target);
      if (t) t.seen = x.isIntersecting;
    }));
    live.forEach((k) => view.observe(k.el)); panes.forEach((p) => view.observe(p.el));

    const tick = () => {
      for (const k of live) {
        if (!k.seen) continue;
        const r = k.el.getBoundingClientRect();
        const close = mx > r.left - 150 && mx < r.right + 150 && my > r.top - 150 && my < r.bottom + 150;
        for (const l of k.letters) {
          const dx = r.left + l.x - mx, dy = r.top + l.y - my;
          const to = close ? Math.max(0, 1 - Math.hypot(dx, dy) / 130) : 0;
          if (to === 0 && l.f === 0) continue;
          l.f += (to - l.f) * 0.16;
          const s = l.el.style;
          if (l.f < 0.004 && to === 0) { l.f = 0; s.translate = s.rotate = ""; s.removeProperty("--f"); continue; }
          s.translate = `0 ${(-l.f * 12).toFixed(2)}px ${(l.f * 60).toFixed(1)}px`;
          s.rotate = `y ${(Math.max(-1, Math.min(1, dx / 60)) * l.f * 60).toFixed(1)}deg`;
          s.setProperty("--f", l.f.toFixed(3));
        }
      }
      if (window.innerWidth < 860 || mx < 0) return;
      const ry = (mx / window.innerWidth - 0.5) * 9, rx = -(my / window.innerHeight - 0.5) * 6;
      for (const p of panes) {
        if (!p.seen || Math.abs(ry - p.ry) + Math.abs(rx - p.rx) < 0.01) continue;
        p.ry += (ry - p.ry) * 0.07; p.rx += (rx - p.rx) * 0.07;
        p.el.style.transform = `perspective(1300px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg)`;
      }
    };
    gsap.ticker.add(tick);
    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; };
    const leave = () => { mx = my = -9999; };
    const size = () => { measure(); if (window.innerWidth < 860) panes.forEach((p) => { p.el.style.transform = ""; }); };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("resize", size);
    return () => {
      show.disconnect(); view.disconnect(); gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); window.removeEventListener("resize", size);
    };
  }, []);
  return null;
}
