"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import type { Project } from "@/components/ProjectCard";
import type { Skill, TimelineItem, Settings } from "./page";
import { useEditorialMotion, lenisRef, MOTION } from "@/components/editorial/useEditorialMotion";

const LEVEL_PCT: Record<string, number> = { "Avancé": 1, "Intermédiaire": 0.66, "Débutant": 0.33 };
const DEFAULT_EMAIL = "manassey05@gmail.com";

const Arrow = () => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
);

export default function HomeClient({ projects, skills, timeline, settings }: { projects: Project[]; skills: Skill[]; timeline: TimelineItem[]; settings: Settings }) {
  const root = useRef<HTMLDivElement>(null);
  useEditorialMotion(root);

  const email = settings.email || DEFAULT_EMAIL;
  const github = settings.github_url || "https://github.com/Luffy-M-Y";
  const available = (settings.available ?? "true") === "true";
  const bio = settings.bio || "J’apprends, je construis, je casse, je recommence — étudiant en développement web à l’ISCOM, Burkina Faso.";

  const domains = Array.from(new Set(skills.map((s) => s.domain)));
  const stackNames = skills.slice(0, 8).map((s) => s.name);
  const path = timeline.filter((t) => t.category === "Formation" || t.category === "Expérience");
  const langues = timeline.filter((t) => t.category === "Langues");
  const statement = "Je suis en Licence de Développement Web à l’ISCOM. Je ne me contente pas des cours : chaque projet est une occasion de tester quelque chose de réel.";

  return (
    <div className="ed" ref={root}>
      <a className="skip" href="#main">Aller au contenu</a>

      {/* Intro */}
      <div className="loader" aria-hidden="true">
        <div className="loader__inner">
          <span className="loader__mark"><span>M-Y</span><span className="loader__dash" /><span>DIG</span></span>
          <span className="loader__count"><span className="loader__num">0</span>%</span>
        </div>
        <span className="loader__bar" />
      </div>

      <div className="cursor" aria-hidden="true"><span className="cursor__label" /></div>

      <Header available={available} />

      <main id="main">
        {/* Hero */}
        <section className="hero" id="top">
          <div className="hero__glow" aria-hidden="true" />
          <div className="hero__grid" aria-hidden="true" />
          <div className="hero__top">
            <span className="label" data-hero-fade>M-Y_DIG — P. Manassé YAMEOGO</span>
            <span className="label" data-hero-fade>Burkina Faso</span>
          </div>
          <h1 className="hero__title" data-hero-title aria-label="Étudiant en développement web, en construction permanente.">
            <span className="line-mask" aria-hidden="true"><span className="line">Étudiant en</span></span>
            <span className="line-mask" aria-hidden="true"><span className="line">développement web,</span></span>
            <span className="line-mask" aria-hidden="true"><span className="line line--indent"><em>en construction</em></span></span>
            <span className="line-mask" aria-hidden="true"><span className="line">permanente.</span></span>
          </h1>
          <div className="hero__bottom">
            <p className="hero__lead" data-hero-fade>{bio}</p>
            <div className="hero__cta" data-hero-fade>
              <a href="#projets" className="btn btn--light" data-magnetic><span>Voir mes projets</span>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg></a>
              <a href="#contact" className="btn btn--ghost" data-magnetic><span>Me contacter</span></a>
              {settings.cv_url && (
                <a href={settings.cv_url} target="_blank" rel="noopener noreferrer" download className="btn btn--ghost" data-magnetic><span>Télécharger le CV</span></a>
              )}
            </div>
            <div className="scroll-cue" data-hero-fade aria-hidden="true"><span>Défiler</span><i /></div>
          </div>
        </section>

        {/* Bandeau */}
        {stackNames.length > 0 && (
          <div className="marquee" aria-label={`Compétences : ${stackNames.join(", ")}`}>
            <div className="marquee__track" aria-hidden="true">
              {[0, 1].map((g) => (
                <div className="marquee__group" key={g}>
                  {stackNames.map((n) => (<span key={n + g}>{n}</span>))}
                  <b>✦</b>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Profil */}
        <section className="section" id="profil">
          <div className="section__head">
            <span className="label"><i>(01)</i> À propos</span>
          </div>
          <p className="profil__statement" data-words>
            {statement.split(" ").map((w, i) => (<span className="w" key={i}>{w} </span>))}
          </p>
          <div className="profil__cols">
            <div className="profil__text" data-reveal>
              <p>Back-end, front-end, bases de données, déploiement&nbsp;: j&apos;aime comprendre comment les pièces s&apos;assemblent.</p>
              <p>Un étudiant qui construit des choses concrètes, et qui les met en ligne.</p>
            </div>
            <ul className="facts" data-reveal>
              <li><strong>Licence Développement Web</strong><span>ISCOM</span></li>
              <li><strong>Burkina Faso</strong><span>Afrique de l&apos;Ouest</span></li>
              <li><strong>Web &amp; logiciel</strong><span>Spécialité</span></li>
              {langues.map((l) => (<li key={l.id}><strong>{l.title}</strong><span>{l.subtitle}</span></li>))}
            </ul>
          </div>
        </section>

        {/* Projets */}
        <section className="section" id="projets">
          <div className="section__head">
            <span className="label"><i>(02)</i> Projets</span>
            <h2 className="section__title" data-split>Ce que j&apos;ai <em>construit</em></h2>
          </div>
          {projects.length === 0 ? (
            <p className="empty">Les projets arrivent bientôt…</p>
          ) : (
            <ol className="works">
              {projects.map((p, i) => (
                <li className="work" data-index={i} key={p.id} data-reveal>
                  <Link href={`/projects/${p.id}`} className="work__link" data-cursor="Voir">
                    <span className="work__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="work__body">
                      <span className="work__title">{p.title}</span>
                      <span className="work__desc">{p.description}</span>
                      <span className="work__tags">
                      <i className={p.status === "completed" ? "st-done" : "st-wip"}>{p.status === "completed" ? "Terminé" : "En cours"}</i>
                        {p.technologies.slice(0, 4).map((t) => (<i key={t}>{t}</i>))}
                      </span>
                    </span>
                    <span className={`work__thumb${p.image_url ? "" : ` is-art art-${i % 3}`}`} aria-hidden="true">
                      {p.image_url
                        ? <img src={p.image_url} alt="" loading="lazy" />
                        : <span>{p.title.charAt(0)}</span>}
                    </span>
                    <span className="work__arrow" aria-hidden="true"><Arrow /></span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Parcours */}
        {path.length > 0 && (
          <section className="parcours" id="parcours">
            <div className="parcours__pin">
              <div className="parcours__head">
                <span className="label"><i>(03)</i> Parcours</span>
                <h2 className="section__title" data-split>Mon chemin <em>jusqu&apos;ici</em></h2>
              </div>
              <div className="rail">
                <div className="rail__line" aria-hidden="true"><span className="rail__progress" /></div>
                <ol className="rail__track">
                  {path.map((t, i) => (
                    <li key={t.id} className={`step${i === 0 ? " step--now" : ""}`} data-cat={t.category}>
                      <span className="step__cat">{t.category}</span>
                      <h3>{t.title}</h3>
                      {t.subtitle && <p>{t.subtitle}</p>}
                      {t.year && <span className="step__year">{t.year}</span>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
        )}

        {/* Compétences */}
        <section className="section" id="competences">
          <div className="section__head">
            <span className="label"><i>(04)</i> Compétences</span>
            <h2 className="section__title" data-split>Ce que je <em>sais faire</em></h2>
          </div>
          <div className="skills">
            {domains.map((d) => (
              <div className="skills__domain" key={d} data-reveal>
                <h3 className="label">{d}</h3>
                <ul className="skills__list">
                  {skills.filter((s) => s.domain === d).map((s) => (
                    <li className="skill" key={s.id}>
                      <strong>{s.name}</strong>
                      <span className="skill__lvl">{s.level}</span>
                      <span className="skill__bar" aria-hidden="true"><i style={{ transform: `scaleX(${LEVEL_PCT[s.level] ?? 0.33})` }} /></span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section className="section contact" id="contact">
          <span className="label"><i>(05)</i> Contact</span>
          <h2 className="contact__title" data-split>Vous avez un projet&nbsp;? <em>Parlons-en.</em></h2>
          <p className="contact__lead" data-reveal>Que ce soit pour collaborer, poser une question ou juste échanger&nbsp;: je réponds.</p>
          <div className="contact__row">
            <a href={`mailto:${email}`} className="contact__orb" data-magnetic data-cursor="Écrire">
              <span>Écrire<br />un message</span>
            </a>
            <ul className="contact__links">
              <li><a href={`mailto:${email}`} data-hover><span>{email}</span><Arrow /></a></li>
              <li><a href={github} target="_blank" rel="noopener noreferrer" data-hover><span>GitHub</span><Arrow /></a></li>
              {settings.cv_url && (
                <li><a href={settings.cv_url} target="_blank" rel="noopener noreferrer" data-hover><span>Curriculum vitæ</span><Arrow /></a></li>
              )}
            </ul>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__big" aria-hidden="true">M-Y<i>_</i>DIG</div>
        <div className="footer__row">
          <span>© {new Date().getFullYear()} P. Manassé YAMEOGO · M-Y_DIG</span>
          <span>Burkina Faso</span>
          <a href="#top" data-hover><span>Haut de page ↑</span></a>
        </div>
      </footer>

      <div className="grain" aria-hidden="true" />
    </div>
  );
}

const NAV = [
  { href: "#projets", label: "Projets" },
  { href: "#profil", label: "À propos" },
  { href: "#parcours", label: "Parcours" },
  { href: "#competences", label: "Compétences" },
  { href: "#contact", label: "Contact" },
];

function Header({ available }: { available: boolean }) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const m = menu.current;
    if (!m) return;
    const still = document.documentElement.dataset.motion !== "on";
    const links = m.querySelectorAll("a");
    if (open) {
      m.hidden = false;
      lenisRef.current?.stop();
      if (still) return;
      const tl = gsap.timeline()
        .fromTo(m, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.6, ease: "expo.inOut" })
        .from(links, { yPercent: 60, opacity: 0, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade }, "-=0.25");
      return () => { tl.kill(); };
    }
    lenisRef.current?.start();
    if (m.hidden) return;
    if (still) { m.hidden = true; return; }
    const tl = gsap.timeline({ onComplete: () => { m.hidden = true; gsap.set(links, { clearProps: "all" }); } })
      .to(links, { yPercent: -40, opacity: 0, duration: MOTION.sortie * 0.6, ease: MOTION.easeIn, stagger: 0.03 })
      .to(m, { clipPath: "inset(0 0 100% 0)", duration: MOTION.sortie, ease: "expo.in" }, "-=0.1");
    return () => { tl.kill(); };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && open) { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="header">
        <a href="#top" className="brand" aria-label="M-Y_DIG, retour en haut">M-Y<i>_</i>DIG</a>
        <nav className="nav" aria-label="Navigation principale">
          {NAV.map((n) => (<a key={n.href} href={n.href} data-hover><span>{n.label}</span></a>))}
        </nav>
        <div className="header__status"><span className="pulse" />{available ? "Disponible" : "En formation"}</div>
        <button ref={btn} className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setOpen((o) => !o)}>
          <span /><span />
        </button>
      </header>
      <div className="menu" id="menu" ref={menu} hidden>
        <nav className="menu__nav" aria-label="Menu mobile">
          {NAV.map((n, i) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)}><em>{String(i + 1).padStart(2, "0")}</em>{n.label}</a>
          ))}
        </nav>
      </div>
    </>
  );
}
