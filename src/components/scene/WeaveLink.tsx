"use client";
import { useEffect, type ComponentProps, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";

const ID = "trame";
const COLORS = ["#2433d6", "#ffffff", "#141a5c", "#ffc21a", "#2433d6", "#f03a2e", "#8fb4ff", "#141a5c", "#2433d6", "#ffffff", "#12a06a", "#2433d6"];
const moving = () => document.documentElement.dataset.motion === "on";

/* Les fils se croisent et recouvrent l'écran, puis la page suivante s'ouvre. */
export function closeWeave(then: () => void) {
  if (!moving() || document.getElementById(ID)) { then(); return; }
  const el = document.createElement("div");
  el.id = ID;
  el.setAttribute("aria-hidden", "true");
  const n = window.innerWidth < 860 ? 7 : 12;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    s.style.background = COLORS[i % COLORS.length];
    el.appendChild(s);
  }
  document.body.appendChild(el);
  gsap.fromTo(el.children, { yPercent: (i: number) => (i % 2 ? 101 : -101) }, { yPercent: 0, duration: 0.55, ease: "power3.inOut", stagger: { each: 0.025, from: "center" }, onComplete: then });
  // Filet de sécurité : jamais d'écran bloqué si la page suivante tarde trop.
  window.setTimeout(openWeave, 7000);
}

export function openWeave() {
  const el = document.getElementById(ID);
  if (!el || el.dataset.open) return false;
  el.dataset.open = "1";
  gsap.to(el.children, { yPercent: (i: number) => (i % 2 ? -101 : 101), duration: 0.7, ease: "power3.inOut", stagger: { each: 0.03, from: "edges" }, onComplete: () => el.remove() });
  return true;
}

export function WeaveGate() {
  useEffect(() => {
    if (!openWeave() || window.location.hash) return;
    // Arrivée par un lien : la page s'ouvre tout en haut, sans défilement résiduel.
    const top = () => window.scrollTo({ top: 0, behavior: "instant" });
    top();
    const raf = requestAnimationFrame(top);
    return () => cancelAnimationFrame(raf);
  }, []);
  return null;
}

export default function WeaveLink({ href, children, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string }) {
  const router = useRouter();
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || !moving()) return;
    e.preventDefault();
    closeWeave(() => router.push(href));
  };
  return <Link href={href} onClick={go} {...rest}>{children}</Link>;
}
