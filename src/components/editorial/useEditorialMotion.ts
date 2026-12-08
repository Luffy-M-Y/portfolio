"use client";
import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import Lenis from "lenis";

/* Jetons de mouvement : aucune durée écrite ailleurs. */
export const MOTION = {
  micro: 0.18,
  entree: 0.8,
  hero: 1.1,
  sortie: 0.45,
  cascade: 0.08,
  slide: 0.9,
  autoplay: 4.5,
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
    if (document.documentElement.dataset.motion !== "on") {
      el.querySelector<HTMLElement>(".loader")?.style.setProperty("display", "none");
      return;
    }
    gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin);
    const cleanups: (() => void)[] = [];
    const fine = window.matchMedia("(pointer: fine)").matches;
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s);
    const qa = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<T>(s));

    /* ---------- Lenis ---------- */
    const lenis = new Lenis({ duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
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
      lenis.scrollTo(target, { duration: 1.3 });
      if (typeof target !== "number") {
        const h = target.querySelector<HTMLElement>("h1,h2");
        if (h) { h.tabIndex = -1; window.setTimeout(() => h.focus({ preventScroll: true }), 1300); }
      }
    };
    el.addEventListener("click", onAnchor);
    cleanups.push(() => el.removeEventListener("click", onAnchor));

    const ctx = gsap.context(() => {}, el);
    cleanups.push(() => ctx.revert());
    if (fine) cleanups.push(initPointer(el));

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx.add(() => {
        const heroTl = buildHero();
        playIntro(heroTl);
        initRotator();
        initDeck();
        initReveals();
        initNavPill();
        initTimeline();
        initTilt();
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
        .from(".loader__name span", { yPercent: 110, duration: MOTION.entree, ease: MOTION.easeExpo, stagger: 0.05 })
        .to(counter, { v: 100, duration: 1.2, ease: "power2.inOut", onUpdate: () => { num.textContent = String(Math.round(counter.v)); } }, 0)
        .to(".loader__bar", { scaleX: 1, duration: 1.2, ease: "power2.inOut" }, 0)
        .to(".loader__name span", { yPercent: -110, duration: MOTION.sortie, ease: MOTION.easeIn, stagger: 0.03 }, "+=0.05")
        .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.7, ease: "expo.inOut" }, "-=0.2")
        .add(() => { heroTl.play(); }, "-=0.45");
    }

    function buildHero() {
      const tl = gsap.timeline({ paused: true });
      tl.to("[data-hero-row] > span", { yPercent: 0, y: 0, duration: MOTION.hero, ease: MOTION.easeExpo, stagger: 0.09 })
        .to("[data-hero-fade]", { opacity: 1, y: 0, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade }, 0.35)
        .from(".deck", { y: 80, opacity: 0, duration: MOTION.hero, ease: MOTION.easeExpo }, 0.3)
        .from(".deck__chip", { scale: 0, opacity: 0, duration: MOTION.entree, ease: "back.out(1.7)", stagger: 0.12 }, 0.9)
        .from(".header > *", { y: -30, opacity: 0, duration: MOTION.entree, ease: MOTION.easeOut, stagger: 0.06 }, 0.2);
      gsap.to(".hero__inner", {
        yPercent: -8, opacity: 0.4, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
      return tl;
    }

    /* Mot qui change en continu dans le titre */
    function initRotator() {
      const words = qa(".rotator > span");
      if (words.length < 2) return;
      gsap.set(words, { y: 0, yPercent: 0 });
      gsap.set(words.slice(1), { yPercent: 110 });
      let i = 0;
      const loop: gsap.core.Tween = gsap.delayedCall(2.4, () => {
        const cur = words[i];
        i = (i + 1) % words.length;
        gsap.to(cur, { yPercent: -110, duration: 0.6, ease: "power3.inOut" });
        gsap.fromTo(words[i], { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: "power3.inOut" });
        loop.restart(true);
      });
    }

    /* Pile de cartes : flotte, suit la souris, et fait tourner les projets */
    function initDeck() {
      const stage = q(".deck__stage");
      const cards = qa(".deck__card");
      if (!stage || cards.length === 0) return;
      const layout = (order: HTMLElement[], animate: boolean) => {
        order.forEach((c, pos) => {
          const vars = { x: pos * 26, y: pos * -22, rotation: pos * 4 - 2, scale: 1 - pos * 0.06, zIndex: 10 - pos, opacity: pos > 2 ? 0 : 1 };
          if (animate) gsap.to(c, { ...vars, duration: MOTION.slide, ease: "power3.inOut" });
          else gsap.set(c, vars);
        });
      };
      let order = [...cards];
      layout(order, false);
      gsap.to(stage, { y: -14, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap.to(".deck__chip--a", { y: -12, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap.to(".deck__chip--b", { y: 12, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.4 });
      if (cards.length > 1) {
        const cycle: gsap.core.Tween = gsap.delayedCall(3.4, () => {
          const top = order[0];
          gsap.to(top, {
            x: -90, y: 50, rotation: -14, opacity: 0, duration: 0.5, ease: "power2.in",
            onComplete: () => { order = [...order.slice(1), top]; gsap.set(top, { zIndex: 0 }); layout(order, true); },
          });
          cycle.restart(true);
        });
      }
      if (fine) {
        const deck = q(".deck")!;
        const rx = gsap.quickTo(stage, "rotationX", { duration: 0.8, ease: "power3" });
        const ry = gsap.quickTo(stage, "rotationY", { duration: 0.8, ease: "power3" });
        const move = (e: PointerEvent) => {
          const r = deck.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 14);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 14);
        };
        const leave = () => { rx(0); ry(0); };
        deck.addEventListener("pointermove", move);
        deck.addEventListener("pointerleave", leave);
        cleanups.push(() => { deck.removeEventListener("pointermove", move); deck.removeEventListener("pointerleave", leave); });
      }
    }

    function initReveals() {
      ScrollTrigger.batch(qa("[data-reveal]"), {
        start: "top 90%", once: true,
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade, overwrite: true }),
      });
    }

    /* Pastille noire qui glisse sous le lien de la section visible */
    function initNavPill() {
      const pill = q(".nav__pill");
      if (!pill) return;
      const links = qa<HTMLAnchorElement>(".nav a");
      const moveTo = (a: HTMLAnchorElement | null) => {
        links.forEach((l) => l.classList.toggle("is-active", l === a));
        if (!a) { gsap.to(pill, { opacity: 0, duration: 0.3 }); return; }
        gsap.to(pill, { x: a.offsetLeft, width: a.offsetWidth, opacity: 1, duration: 0.5, ease: "power3.out" });
      };
      links.forEach((a) => {
        const sec = document.querySelector(a.getAttribute("href")!);
        if (!sec) return;
        ScrollTrigger.create({ trigger: sec, start: "top 50%", end: "bottom 50%", onToggle: (self) => { if (self.isActive) moveTo(a); } });
      });
      ScrollTrigger.create({ trigger: ".hero", start: "top top", end: "bottom 50%", onToggle: (s) => { if (s.isActive) moveTo(null); } });
    }

    function initTimeline() {
      const line = q(".timeline__line i");
      if (!line) return;
      gsap.to(line, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 60%", scrub: true } });
    }

    /* Légère inclinaison 3D des tuiles au survol */
    function initTilt() {
      if (!fine) return;
      qa(".tile, .skillcard").forEach((t) => {
        const rx = gsap.quickTo(t, "rotationX", { duration: 0.6, ease: "power3" });
        const ry = gsap.quickTo(t, "rotationY", { duration: 0.6, ease: "power3" });
        gsap.set(t, { transformPerspective: 900 });
        const move = (e: PointerEvent) => {
          const r = t.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 6);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
        };
        const leave = () => { rx(0); ry(0); };
        t.addEventListener("pointermove", move);
        t.addEventListener("pointerleave", leave);
        cleanups.push(() => { t.removeEventListener("pointermove", move); t.removeEventListener("pointerleave", leave); });
      });
    }

    return () => { cleanups.reverse().forEach((fn) => fn()); };
  }, [root]);
}

/* =========================================================
   Carrousel infini : glisser, inertie, boutons, clavier, lecture auto.
   onChange reçoit l'index du projet au centre.
   ========================================================= */
export function useCarousel(root: RefObject<HTMLElement | null>, count: number, onChange: (i: number) => void) {
  useEffect(() => {
    const el = root.current;
    if (!el || count === 0) return;
    if (document.documentElement.dataset.motion !== "on") return;
    gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin);

    const viewport = el.querySelector<HTMLElement>(".carousel__viewport")!;
    const slides = Array.from(el.querySelectorAll<HTMLElement>(".slide"));
    const imgs = slides.map((s) => s.querySelector<HTMLElement>(".slide__media .media__bg"));
    const bar = el.querySelector<HTMLElement>(".carousel__progress i");
    const N = slides.length;
    const state = { offset: 0 };
    let S = 0, W = 0, slideW = 0, active = -1;
    let dragging = false, moved = false;

    const measure = () => {
      W = viewport.clientWidth;
      slideW = Math.min(440, Math.max(260, W < 700 ? W * 0.8 : W * 0.3));
      S = slideW + (W < 700 ? 16 : 28);
      el.style.setProperty("--slide-w", slideW + "px");
      const h = Math.max(...slides.map((s) => s.offsetHeight), 300);
      el.style.setProperty("--carousel-h", h + 70 + "px");
    };

    const render = () => {
      const total = N * S;
      const wrap = gsap.utils.wrap(-total / 2, total / 2);
      const cx = (W - slideW) / 2;
      let best = 0, bestD = Infinity;
      slides.forEach((s, i) => {
        const rel = wrap(i * S + state.offset);
        const d = rel / S;
        const ad = Math.min(Math.abs(d), 3);
        gsap.set(s, {
          x: cx + rel, y: 16 + ad * 18, scale: 1 - ad * 0.07, rotation: d * 2,
          zIndex: 100 - Math.round(ad * 10), opacity: 1 - Math.max(0, ad - 1.6) * 0.6,
        });
        const img = imgs[i];
        if (img) gsap.set(img, { xPercent: gsap.utils.clamp(-8, 8, -d * 8) });
        if (Math.abs(rel) < bestD) { bestD = Math.abs(rel); best = i; }
      });
      if (best !== active) {
        active = best;
        slides.forEach((s, i) => {
          const on = i === best;
          s.classList.toggle("is-active", on);
          const link = s.querySelector("a");
          if (link && !s.dataset.clone) link.tabIndex = on ? 0 : -1;
        });
        onChange(best % count);
      }
    };

    const snapTo = (v: number) => Math.round(v / S) * S;
    let tween: gsap.core.Tween | null = null;

    /* Lecture automatique avec barre de progression */
    let paused = false, inView = false;
    const auto = gsap.timeline({ paused: true });
    if (bar) auto.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: MOTION.autoplay, ease: "none" });
    else auto.to({}, { duration: MOTION.autoplay });
    const restartAuto = () => { auto.restart(); if (paused || !inView || dragging) auto.pause(); };
    const goBy = (step: number) => {
      tween?.kill();
      tween = gsap.to(state, { offset: snapTo(state.offset) - step * S, duration: MOTION.slide, ease: "power3.inOut", onUpdate: render });
      restartAuto();
    };
    auto.eventCallback("onComplete", () => goBy(1));
    const goToSlide = (i: number) => {
      const total = N * S;
      const rel = gsap.utils.wrap(-total / 2, total / 2)(i * S + state.offset);
      goBy(Math.round(rel / S));
    };
    const setPaused = (p: boolean) => { paused = p; if (p) auto.pause(); else if (inView && !dragging) auto.play(); };

    /* Glisser avec inertie */
    const proxy = document.createElement("div");
    const drag = Draggable.create(proxy, {
      type: "x", trigger: viewport, inertia: true, minimumMovement: 6, allowContextMenu: true,
      onPress() { tween?.kill(); gsap.set(proxy, { x: state.offset }); this.update(); auto.pause(); moved = false; },
      onDragStart() { dragging = true; moved = true; viewport.classList.add("is-dragging"); },
      onDrag() { state.offset = this.x; render(); },
      onThrowUpdate() { state.offset = this.x; render(); },
      onRelease() { viewport.classList.remove("is-dragging"); if (!this.isThrowing) { dragging = false; restartAuto(); } },
      onThrowComplete() { dragging = false; restartAuto(); },
      snap: { x: (v: number) => snapTo(v) },
    })[0];

    /* Un clic sur une carte de côté l'amène au centre ; sur la carte centrale, il ouvre le projet. */
    const onClick = (e: MouseEvent) => {
      const s = (e.target as HTMLElement).closest<HTMLElement>(".slide");
      if (!s) return;
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
      if (!s.classList.contains("is-active")) { e.preventDefault(); goToSlide(slides.indexOf(s)); }
    };
    viewport.addEventListener("click", onClick, true);

    const prev = el.querySelector<HTMLButtonElement>("[data-prev]");
    const next = el.querySelector<HTMLButtonElement>("[data-next]");
    const onPrev = () => goBy(-1), onNext = () => goBy(1);
    prev?.addEventListener("click", onPrev);
    next?.addEventListener("click", onNext);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); goBy(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); goBy(-1); }
    };
    el.addEventListener("keydown", onKey);
    const onEnter = () => setPaused(true), onLeave = () => setPaused(false);
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("focusin", onEnter);
    el.addEventListener("focusout", onLeave);

    const st = ScrollTrigger.create({
      trigger: el, start: "top 85%", end: "bottom 15%",
      onToggle: (self) => { inView = self.isActive; if (inView && !paused) auto.play(); else auto.pause(); },
    });

    const onResize = () => { measure(); state.offset = snapTo(state.offset); render(); };
    measure();
    render();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      viewport.removeEventListener("click", onClick, true);
      prev?.removeEventListener("click", onPrev);
      next?.removeEventListener("click", onNext);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("focusin", onEnter);
      el.removeEventListener("focusout", onLeave);
      st.kill(); auto.kill(); tween?.kill(); drag.kill();
      gsap.set([...slides, ...imgs.filter(Boolean)], { clearProps: "all" });
    };
  }, [root, count, onChange]);
}

/* Curseur et boutons magnétiques (ordinateur uniquement). */
function initPointer(el: HTMLElement) {
  const offs: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    t.addEventListener(type, fn as EventListener, { passive: true });
    offs.push(() => t.removeEventListener(type, fn as EventListener));
  };

  const c = el.querySelector<HTMLElement>(".cursor");
  const dot = el.querySelector<HTMLElement>(".cursor-dot");
  if (c && dot) {
    const label = c.querySelector<HTMLElement>(".cursor__label")!;
    const xTo = gsap.quickTo(c, "x", { duration: 0.5, ease: "power3" });
    const yTo = gsap.quickTo(c, "y", { duration: 0.5, ease: "power3" });
    const dx = gsap.quickTo(dot, "x", { duration: 0.1, ease: "power3" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.1, ease: "power3" });
    on(window, "pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); dx(e.clientX); dy(e.clientY); });
    on(el, "pointerover", (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("a, button, [data-cursor]");
      if (!t) return;
      const txt = t.dataset.cursor;
      if (txt) { label.textContent = txt; c.classList.add("is-label"); c.classList.remove("is-hover"); }
      else c.classList.add("is-hover");
    });
    on(el, "pointerout", (e) => {
      const t = (e.target as HTMLElement).closest("a, button, [data-cursor]");
      const to = (e.relatedTarget as HTMLElement | null)?.closest("a, button, [data-cursor]");
      if (t && t !== to) c.classList.remove("is-hover", "is-label");
    });
  }

  el.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((m) => {
    const xTo = gsap.quickTo(m, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const yTo = gsap.quickTo(m, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    on(m, "pointermove", (e) => {
      const r = m.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.25);
    });
    on(m, "pointerleave", () => { xTo(0); yTo(0); });
  });

  return () => offs.forEach((fn) => fn());
}
