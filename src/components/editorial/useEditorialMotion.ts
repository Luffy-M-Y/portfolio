"use client";
import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

/* Jetons de mouvement : aucune durée écrite ailleurs. */
export const MOTION = {
  micro: 0.18,
  entree: 0.8,
  hero: 1.1,
  sortie: 0.45,
  cascade: 0.08,
  easeIn: "power2.in",
  easeOut: "power3.out",
  easeExpo: "expo.out",
};

/* Lenis partagé avec le menu mobile (stop/start). */
export const lenisRef: { current: Lenis | null } = { current: null };

export function useEditorialMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const html = document.documentElement;
    if (html.dataset.motion !== "on") {
      el.querySelector<HTMLElement>(".loader")?.style.setProperty("display", "none");
      return;
    }

    gsap.registerPlugin(ScrollTrigger, SplitText);
    const fine = window.matchMedia("(pointer: fine)").matches;
    const cleanups: (() => void)[] = [];
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s);
    const qa = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<T>(s));

    /* ---------- Lenis ---------- */
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    cleanups.push(() => { gsap.ticker.remove(raf); lenis.destroy(); lenisRef.current = null; });

    const onAnchor = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")!;
      if (id === "#") return;
      const target = id === "#top" ? 0 : document.querySelector<HTMLElement>(id);
      if (target === null) return;
      e.preventDefault();
      lenis.start();
      lenis.scrollTo(target, { duration: 1.4 });
      if (typeof target !== "number") {
        const h = target.querySelector<HTMLElement>("h1,h2");
        if (h) { h.tabIndex = -1; window.setTimeout(() => h.focus({ preventScroll: true }), 1400); }
      }
    };
    el.addEventListener("click", onAnchor);
    cleanups.push(() => el.removeEventListener("click", onAnchor));

    const ctx = gsap.context(() => {
      /* ---------- Bandeau lié à la vitesse ---------- */
      const track = q(".marquee__track");
      if (track) {
        const loop = gsap.to(track, { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
        let dir = 1;
        ScrollTrigger.create({
          onUpdate: (self) => {
            const v = self.getVelocity();
            if (v !== 0) dir = v > 0 ? 1 : -1;
            const boost = gsap.utils.clamp(1, 5, 1 + Math.abs(v) / 600);
            gsap.to(loop, { timeScale: boost * dir, duration: 0.2, overwrite: true });
            gsap.to(loop, { timeScale: dir, duration: 1.2, delay: 0.2, ease: "power2.out" });
          },
        });
      }
    }, el);
    cleanups.push(() => ctx.revert());

    if (fine) cleanups.push(initPointer(el));

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx.add(() => {
        const heroTl = buildHero();
        playIntro(heroTl);
        initReveals();
        initSplitTitles();
        initWords();
        initSkills();
        initParcours();
        initParallax();
      });
      ScrollTrigger.refresh();
    });
    cleanups.push(() => { cancelled = true; });

    /* ===================================================== */
    function playIntro(heroTl: gsap.core.Timeline) {
      const loader = q(".loader");
      if (!loader || sessionStorage.getItem("my-intro")) {
        loader?.style.setProperty("display", "none");
        heroTl.play();
        return;
      }
      sessionStorage.setItem("my-intro", "1");
      lenis.stop();
      const num = loader.querySelector(".loader__num")!;
      const counter = { v: 0 };
      gsap.timeline({ onComplete: () => { loader.style.display = "none"; lenis.start(); } })
        .from(".loader__mark span", { yPercent: 110, duration: MOTION.entree, ease: MOTION.easeExpo, stagger: MOTION.cascade })
        .from(".loader__dash", { scaleX: 0, duration: MOTION.entree, ease: MOTION.easeOut }, "<0.2")
        .to(counter, { v: 100, duration: 1.3, ease: "power2.inOut", onUpdate: () => { num.textContent = String(Math.round(counter.v)); } }, 0)
        .to(".loader__bar", { scaleX: 1, duration: 1.3, ease: "power2.inOut" }, 0)
        .to(".loader__inner", { yPercent: -30, opacity: 0, duration: MOTION.sortie, ease: MOTION.easeIn }, "+=0.1")
        .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.6, ease: "expo.inOut" }, "-=0.15")
        .add(() => { heroTl.play(); }, "-=0.35");
    }

    function buildHero() {
      const tl = gsap.timeline({ paused: true });
      const lines = qa("[data-hero-title] .line");
      gsap.set(lines, { visibility: "visible", yPercent: 105, rotate: 2, transformOrigin: "0% 100%" });
      tl.to(lines, { yPercent: 0, rotate: 0, duration: MOTION.hero, ease: MOTION.easeExpo, stagger: 0.1 })
        .fromTo(".hero__glow", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 2, ease: MOTION.easeOut }, 0)
        .to("[data-hero-fade]", { opacity: 1, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade }, 0.55)
        .from(".hero__cta .btn", { y: 24, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade }, 0.7)
        .from(".header", { yPercent: -100, opacity: 0, duration: MOTION.entree, ease: MOTION.easeOut }, 0.4);
      gsap.to(".hero__title", {
        yPercent: -18, opacity: 0.15, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
      return tl;
    }

    function initReveals() {
      ScrollTrigger.batch(qa("[data-reveal]"), {
        start: "top 88%", once: true,
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade, overwrite: true }),
      });
    }

    function initSplitTitles() {
      qa("[data-split]").forEach((t) => {
        gsap.set(t, { visibility: "visible" });
        SplitText.create(t, {
          type: "lines", mask: "lines", autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, {
            yPercent: 110, duration: MOTION.hero, ease: MOTION.easeExpo, stagger: 0.09,
            scrollTrigger: { trigger: t, start: "top 85%", once: true },
          }),
        });
      });
    }

    function initWords() {
      const w = q("[data-words]");
      if (!w) return;
      gsap.to(w.querySelectorAll(".w"), {
        opacity: 1, ease: "none", stagger: 0.1,
        scrollTrigger: { trigger: w, start: "top 80%", end: "bottom 45%", scrub: true },
      });
    }

    function initSkills() {
      qa(".skill__bar i").forEach((bar) => {
        gsap.from(bar, {
          scaleX: 0, duration: 1.2, ease: MOTION.easeExpo,
          scrollTrigger: { trigger: bar, start: "top 92%", once: true },
        });
      });
    }

    function initParcours() {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        const track = q(".rail__track");
        const pin = q(".parcours__pin");
        if (!track || !pin) return;
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
        gsap.timeline({
          scrollTrigger: { trigger: ".parcours", pin, start: "top top", end: () => "+=" + distance(), scrub: 0.8, invalidateOnRefresh: true },
        })
          .to(track, { x: () => -distance(), ease: "none" }, 0)
          .to(".rail__progress", { scaleX: 1, ease: "none" }, 0);
        gsap.from(".step", {
          opacity: 0, y: 50, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade,
          scrollTrigger: { trigger: ".parcours", start: "top 70%", once: true },
        });
      });
      mm.add("(max-width: 899px)", () => {
        ScrollTrigger.batch(qa(".step"), {
          start: "top 90%", once: true,
          onEnter: (els) => gsap.from(els, { opacity: 0, y: 40, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade }),
        });
      });
    }

    function initParallax() {
      gsap.from(".footer__big", {
        yPercent: 40, ease: "none",
        scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
      });
      gsap.to(".hero__glow", {
        yPercent: 30, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
    }

    return () => { cleanups.reverse().forEach((fn) => fn()); };
  }, [root]);
}

/* Curseur, boutons magnétiques et aperçu flottant (ordinateur uniquement). */
function initPointer(el: HTMLElement) {
  const offs: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    t.addEventListener(type, fn as EventListener, { passive: true });
    offs.push(() => t.removeEventListener(type, fn as EventListener));
  };

  const c = el.querySelector<HTMLElement>(".cursor");
  if (c) {
    const label = c.querySelector<HTMLElement>(".cursor__label")!;
    const xTo = gsap.quickTo(c, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(c, "y", { duration: 0.35, ease: "power3" });
    on(window, "pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
    on(el, "pointerover", (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("a, button");
      if (!t) return;
      const txt = t.dataset.cursor;
      if (txt) { label.textContent = txt; c.classList.add("is-label"); } else c.classList.add("is-hover");
    });
    on(el, "pointerout", (e) => {
      const t = (e.target as HTMLElement).closest("a, button");
      const to = (e.relatedTarget as HTMLElement | null)?.closest("a, button");
      if (t && t !== to) c.classList.remove("is-hover", "is-label");
    });
  }

  el.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((m) => {
    const xTo = gsap.quickTo(m, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const yTo = gsap.quickTo(m, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    on(m, "pointermove", (e) => {
      const r = m.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    on(m, "pointerleave", () => { xTo(0); yTo(0); });
  });

  const box = el.querySelector<HTMLElement>(".preview");
  const list = el.querySelector<HTMLElement>(".works");
  if (box && list) {
    const items = Array.from(box.querySelectorAll<HTMLElement>(".preview__item"));
    const xTo = gsap.quickTo(box, "x", { duration: 0.6, ease: "power3" });
    const yTo = gsap.quickTo(box, "y", { duration: 0.6, ease: "power3" });
    on(list, "pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
    on(list, "pointerenter", (e) => {
      gsap.set(box, { x: e.clientX, y: e.clientY });
      gsap.to(box, { opacity: 1, scale: 1, duration: MOTION.entree * 0.6, ease: MOTION.easeOut, overwrite: "auto" });
    });
    on(list, "pointerleave", () => {
      gsap.to(box, { opacity: 0, scale: 0.6, duration: MOTION.sortie * 0.6, ease: MOTION.easeIn, overwrite: "auto" });
    });
    list.querySelectorAll<HTMLElement>(".work").forEach((w) => {
      on(w, "pointerenter", () => {
        const i = Number(w.dataset.index);
        items.forEach((it, j) => it.classList.toggle("is-active", i === j));
      });
    });
  }

  return () => offs.forEach((fn) => fn());
}
