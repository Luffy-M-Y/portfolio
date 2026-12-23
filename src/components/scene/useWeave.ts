"use client";
import { useEffect, useRef, type RefObject } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import Lenis from "lenis";
import type { WeaveScene } from "./WeaveScene";
import { closeWeave } from "./WeaveLink";

/* Jetons de mouvement. */
export const MOTION = { micro: 0.18, entree: 0.8, hero: 1.1, sortie: 0.45, cascade: 0.08, tissage: 2.6, autoplay: 5 };
export const lenisRef: { current: Lenis | null } = { current: null };

type Opts = { projects: { id: number; title: string; image?: string }[]; levels: number[] };

/* Relie la page à la scène 3D : défilement, carrousel, survol des compétences. */
export function useWeave(root: RefObject<HTMLElement | null>, opts: Opts) {
  const router = useRouter();
  const data = useRef(opts);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s);
    const qa = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<T>(s));
    const canvas = q<HTMLCanvasElement>(".scene"), cards = q<HTMLCanvasElement>(".scene--cards");
    if (document.documentElement.dataset.motion !== "on" || !canvas || !cards) { el.setAttribute("data-gl", "off"); return; }

    const offs: (() => void)[] = [];
    const on = <E extends Event>(t: EventTarget, type: string, fn: (e: E) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(type, fn as EventListener, o);
      offs.push(() => t.removeEventListener(type, fn as EventListener, o));
    };
    let scene: WeaveScene | null = null, dead = false;

    /* ---------- Défilement fluide et ancres ---------- */
    const lenis = new Lenis({ duration: 1.1 });
    lenisRef.current = lenis;
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    offs.push(() => { gsap.ticker.remove(tick); lenis.destroy(); lenisRef.current = null; });
    on<MouseEvent>(el, "click", (e) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href");
      if (!id || id === "#") return;
      const target = id === "#top" ? 0 : document.querySelector<HTMLElement>(id);
      if (target === null) return;
      e.preventDefault();
      lenis.start();
      lenis.scrollTo(target, { duration: 1.6 });
      if (typeof target !== "number") {
        const h = target.querySelector<HTMLElement>("h2");
        if (h) { h.tabIndex = -1; window.setTimeout(() => h.focus({ preventScroll: true }), 1600); }
      }
    });

    /* ---------- Étape de la scène selon le défilement ---------- */
    const sections = qa("[data-stage]");
    const links = qa<HTMLAnchorElement>(".nav a");
    const path = q(".path");
    const heroRow = q(".hero__row");
    let current = -1;
    const read = () => {
      const h = window.innerHeight;
      let stage = 0;
      if (heroRow) {
        const y = window.scrollY / h;
        scene?.setHero(y, (heroRow.offsetTop - 14) / h);
        // Le texte d'accueil bascule en arrière et s'efface avant l'arrivée des projets.
        const out = scene ? Math.min(1, Math.max(0, (y - 0.14) / 0.42)) : 0;
        heroRow.style.opacity = out ? String(1 - out) : "";
        heroRow.style.transform = out ? `perspective(1100px) rotateX(${(out * 48).toFixed(1)}deg) translateZ(${(-out * 160).toFixed(0)}px)` : "";
      }
      sections.forEach((s, i) => { if (i) stage += Math.min(1, Math.max(0, (h * 0.88 - s.getBoundingClientRect().top) / (h * 0.6))); });
      scene?.setStage(stage);
      if (path) { const r = path.getBoundingClientRect(); scene?.setClimb(Math.min(1, Math.max(0, (h * 0.8 - r.top) / (r.height + h * 0.4)))); }
      const c = Math.round(stage);
      if (c !== current) {
        current = c;
        links.forEach((a) => { if (a.getAttribute("href") === "#" + sections[c]?.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      }
      return stage;
    };
    on(window, "scroll", read, { passive: true });
    on(window, "resize", read);

    const stopCarousel = carousel();
    offs.push(stopCarousel);

    /* ---------- Compétences ---------- */
    const lift = (e: Event) => {
      const li = (e.target as HTMLElement).closest<HTMLElement>("[data-tower]");
      scene?.highlight(li ? Number(li.dataset.tower) : null);
    };
    const skills = q(".skills");
    if (skills) {
      on(skills, "pointerover", lift); on(skills, "focusin", lift);
      on(skills, "pointerleave", () => scene?.highlight(null)); on(skills, "focusout", () => scene?.highlight(null));
    }

    /* ---------- Scène 3D ---------- */
    (async () => {
      try {
        const [{ WeaveScene }] = await Promise.all([import("./WeaveScene"), document.fonts.ready]);
        if (dead) return;
        const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif";
        let inkLight = false, last = "";
        scene = new WeaveScene(canvas, cards, {
          projects: data.current.projects.map((p) => ({ title: p.title, image: p.image })),
          levels: data.current.levels, font,
          onField: (css, stage) => {
            if (css !== last) { last = css; el.style.setProperty("--field", css); }
            const l = stage > 4.5;
            if (l !== inkLight) { inkLight = l; el.classList.toggle("ink-light", l); }
          },
        });
        el.setAttribute("data-gl", "on");
        const stage = read();
        scene.setStage(stage, true);
        const seen = sessionStorage.getItem("mydig-tissage") || stage > 0.3;
        sessionStorage.setItem("mydig-tissage", "1");
        scene.start();
        gsap.to(scene, { intro: 1, duration: seen ? 1.3 : MOTION.tissage, ease: "power1.inOut" });
        if (process.env.NODE_ENV !== "production") (window as unknown as { __weave: WeaveScene }).__weave = scene;
      } catch {
        el.setAttribute("data-gl", "off"); // Pas de WebGL : la version sans 3D reste complète.
      }
    })();

    /* ---------- Carrousel ---------- */
    function carousel() {
      const zone = q(".works__zone"), box = q(".works"), n = data.current.projects.length;
      if (!zone || !box || !n) return () => {};
      const cards = qa(".work"), bar = q(".works__bar i"), live = q(".works__live");
      let target = 0, active = 0, down = false, moved = false, x0 = 0, t0 = 0, lastX = 0, v = 0, seen = false, hold = false;
      const auto = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: MOTION.autoplay, ease: "none", paused: true, onComplete: () => go(target + 1) });
      const sync = () => { if (seen && !hold && !down) auto.play(); else auto.pause(); };
      const mark = (say = false) => {
        const i = ((Math.round(target) % n) + n) % n;
        if (i !== active || !cards[i].classList.contains("is-on")) {
          active = i;
          cards.forEach((c, k) => { c.classList.toggle("is-on", k === i); c.inert = el!.dataset.gl !== "off" && k !== i; });
        }
        if (say && live) live.textContent = `Projet ${i + 1} sur ${n} : ${data.current.projects[i].title}`;
      };
      const go = (to: number, say = false) => { target = Math.round(to); scene?.setOffset(target); mark(say); auto.restart(); sync(); };
      const width = () => Math.min(window.innerWidth * 0.8, 620);
      mark();
      on<PointerEvent>(zone, "pointerdown", (e) => { if (e.button) return; down = true; moved = false; x0 = lastX = e.clientX; t0 = target; v = 0; sync(); });
      on<PointerEvent>(window, "pointermove", (e) => {
        if (!down) return;
        const dx = e.clientX - x0;
        if (!moved && Math.abs(dx) > 8) { moved = true; zone.setPointerCapture?.(e.pointerId); zone.classList.add("is-drag"); }
        if (!moved) return;
        v = v * 0.6 + (e.clientX - lastX) * 0.4; lastX = e.clientX;
        target = t0 - dx / width();
        scene?.setOffset(target); mark();
      });
      const up = (e: PointerEvent) => {
        if (!down) return;
        down = false; zone.classList.remove("is-drag");
        if (moved) { go(target - (v * 7) / width(), true); return; }
        if (e.type === "pointercancel") { sync(); return; }
        const x = e.clientX / window.innerWidth;
        if (x < 0.27) go(target - 1, true);
        else if (x > 0.73) go(target + 1, true);
        else closeWeave(() => router.push(`/projects/${data.current.projects[active].id}`));
      };
      on<PointerEvent>(window, "pointerup", up); on<PointerEvent>(window, "pointercancel", up);
      let wheel = 0;
      on<WheelEvent>(zone, "wheel", (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        const now = performance.now();
        if (Math.abs(e.deltaX) > 12 && now - wheel > 550) { wheel = now; go(target + Math.sign(e.deltaX), true); }
      }, { passive: false });
      const prev = q("[data-prev]"), next = q("[data-next]");
      if (prev) on(prev, "click", () => go(target - 1, true));
      if (next) on(next, "click", () => go(target + 1, true));
      on<KeyboardEvent>(box, "keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(target + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(target - 1, true); }
      });
      const info = q(".works__info")!;
      on(info, "pointerenter", () => { hold = true; sync(); }); on(info, "pointerleave", () => { hold = false; sync(); });
      on(box, "focusin", () => { hold = true; sync(); }); on(box, "focusout", () => { hold = false; sync(); });
      const view = new IntersectionObserver(([x]) => { seen = x.intersectionRatio > 0.55; sync(); }, { threshold: [0, 0.55, 0.9] });
      view.observe(box);
      return () => { view.disconnect(); auto.kill(); cards.forEach((c) => { c.inert = false; }); };
    }

    return () => { dead = true; offs.reverse().forEach((f) => f()); scene?.dispose(); };
  }, [root, router]);
}
