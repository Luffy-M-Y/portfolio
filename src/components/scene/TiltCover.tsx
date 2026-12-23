"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

/* La couverture se redresse en défilant et suit légèrement la souris. */
export default function TiltCover({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.dataset.motion !== "on") return;
    let mx = 0, my = 0;
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.7, ease: "power3" }), ry = gsap.quickTo(el, "rotationY", { duration: 0.7, ease: "power3" });
    const apply = () => {
      const p = Math.min(1, Math.max(0, el.getBoundingClientRect().top / window.innerHeight));
      rx(p * 34 - my * 5); ry(mx * 7);
    };
    const move = (e: PointerEvent) => { mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2; apply(); };
    gsap.set(el, { rotationX: 40, y: 90 });
    gsap.to(el, { y: 0, duration: 1.1, ease: "expo.out", delay: 0.35 });
    apply();
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("scroll", apply); window.removeEventListener("pointermove", move); gsap.killTweensOf(el); gsap.set(el, { clearProps: "all" }); };
  }, []);
  return <div className="pj__cover" ref={ref}><img src={src} alt={alt} /></div>;
}
