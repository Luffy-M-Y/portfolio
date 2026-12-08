"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import type { Project } from "@/components/ProjectCard";
import type { Skill, TimelineItem, Settings } from "./page";
import { useEditorialMotion, useCarousel, lenisRef, MOTION } from "@/components/editorial/useEditorialMotion";

const LEVEL_DOTS: Record<string, number> = { "Avancé": 3, "Intermédiaire": 2, "Débutant": 1 };
const DEFAULT_EMAIL = "manassey05@gmail.com";
const WORDS = ["interfaces", "applications", "sites animés", "outils utiles"];
const MIN_SLIDES = 8;

const Arrow = ({ d = "M5 12h14M13 6l6 6-6 6" }: { d?: string }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);

function Media({ p, i }: { p: Project; i: number }) {
  return p.image_url
    ? (
      <>
        <img className="media__bg" src={p.image_url} alt="" aria-hidden="true" loading="lazy" draggable={false} />
        <img className="media__fg" src={p.image_url} alt="" loading="lazy" draggable={false} />
      </>
    )
    : <span className={`art art-${i % 4}`}><b>{p.title.charAt(0)}</b></span>;
}

export default function HomeClient({ projects, skills, timeline, settings }: { projects: Project[]; skills: Skill[]; timeline: TimelineItem[]; settings: Settings }) {
  const root = useRef<HTMLDivElement>(null);
  useEditorialMotion(root);

  const email = settings.email || DEFAULT_EMAIL;
  const github = settings.github_url || "https://github.com/Luffy-M-Y";
  const available = (settings.available ?? "true") === "true";
  const bio = settings.bio || "J’apprends, je construis, je casse, je recommence — étudiant en développement web à l’ISCOM, Burkina Faso.";

  const domains = Array.from(new Set(skills.map((s) => s.domain)));
  const path = timeline.filter((t) => t.category === "Formation" || t.category === "Expérience");
  const langues = timeline.filter((t) => t.category === "Langues");
  const names = skills.map((s) => s.name);
  const half = Math.ceil(names.length / 2);
  const rowA = names.slice(0, half), rowB = names.slice(half).length ? names.slice(half) : names;
  const deck = projects.slice(0, 3);

  return (
    <div className="ed" ref={root}>
      <a className="skip" href="#main">Aller au contenu</a>

      {/* Intro */}
      <div className="loader" aria-hidden="true">
        <div className="loader__name">
          {"M-Y".split("").map((c, i) => (<span key={i}>{c}</span>))}
          <span className="u">_</span>
          {"DIG".split("").map((c, i) => (<span key={"d" + i}>{c}</span>))}
        </div>
        <span className="loader__count"><span className="loader__num">0</span>%</span>
        <span className="loader__bar" />
      </div>

      <div className="cursor" aria-hidden="true"><span className="cursor__label" /></div>
      <div className="cursor-dot" aria-hidden="true" />

      <Header available={available} />

      <main id="main">
        {/* ---------- Hero ---------- */}
        <section className="hero" id="top">
          <div className="blobs" aria-hidden="true"><span className="blob blob--1" /><span className="blob blob--2" /><span className="blob blob--3" /></div>
          <div className="hero__grid" aria-hidden="true" />
          <div className="wrap hero__inner">
            <div>
              <span className="hero__badge" data-hero-fade><b>{available ? "Disponible" : "En formation"}</b>P. Manassé YAMEOGO · Développeur web</span>
              <h1 className="hero__title" aria-label={`Je conçois des ${WORDS[0]} qui ont du caractère.`}>
                <span className="row" data-hero-row aria-hidden="true"><span>Je conçois des</span></span>
                <span className="row" data-hero-row aria-hidden="true">
                  <span className="rotator">{WORDS.map((w) => (<span key={w}>{w}</span>))}</span>
                </span>
                <span className="row" data-hero-row aria-hidden="true"><span>qui ont du caractère.</span></span>
              </h1>
              <p className="lead hero__lead" data-hero-fade>{bio}</p>
              <div className="hero__cta" data-hero-fade>
                <a href="#projets" className="btn btn--ink" data-magnetic><span>Voir mes projets</span><Arrow /></a>
                <a href="#contact" className="btn btn--line" data-magnetic><span>Me contacter</span></a>
              </div>
              <div className="hero__meta" data-hero-fade>
                <div><strong>Licence Dév. Web</strong>ISCOM</div>
                <div><strong>Burkina Faso</strong>Basé à</div>
                <div><strong>{projects.length} projet{projects.length > 1 ? "s" : ""}</strong>En ligne ici</div>
              </div>
            </div>

            <div className="deck" aria-hidden="true">
              <div className="deck__stage">
                {(deck.length ? deck : [null, null, null]).map((p, i) => (
                  <figure className="deck__card" key={p?.id ?? i}>
                    <div className="deck__img">{p ? <Media p={p} i={i} /> : <span className={`art art-${i}`}><b>M-Y</b></span>}</div>
                    <figcaption className="deck__cap">{p ? p.title : "Bientôt"}<span>{p ? (p.status === "completed" ? "Terminé" : "En cours") : "Projet"}</span></figcaption>
                  </figure>
                ))}
              </div>
              <span className="deck__chip deck__chip--a"><i />Front-end & back-end</span>
              <span className="deck__chip deck__chip--b"><i />Animé avec soin</span>
            </div>
          </div>
        </section>

        {/* ---------- Bandeau de compétences ---------- */}
        {names.length > 0 && (
          <div className="marquee" aria-label={`Compétences : ${names.join(", ")}`}>
            {[rowA, rowB].map((row, r) => (
              <div className={`marquee__row${r ? " marquee__row--rev" : ""}`} aria-hidden="true" key={r}>
                {[0, 1].map((g) => (
                  <div className="marquee__group" key={g}>
                    {[...row, ...row].map((n, k) => (<span className="marquee__item" key={n + k}><i />{n}</span>))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* ---------- Projets : carrousel ---------- */}
        <section className="section projects" id="projets">
          <div className="wrap section__head">
            <div>
              <span className="eyebrow" data-reveal>Projets réalisés</span>
              <h2 className="h2" data-reveal>Ce que j&apos;ai <em>construit</em></h2>
            </div>
            <p className="lead" data-reveal>Glissez, utilisez les flèches ou le clavier pour passer d&apos;un projet à l&apos;autre. Cliquez sur la carte centrale pour ouvrir le projet.</p>
          </div>
          {projects.length === 0
            ? <p className="wrap lead">Les projets arrivent bientôt…</p>
            : <Carousel projects={projects} />}
        </section>

        {/* ---------- À propos ---------- */}
        <section className="section" id="profil">
          <div className="wrap">
            <div className="section__head">
              <div>
                <span className="eyebrow" data-reveal>À propos</span>
                <h2 className="h2" data-reveal>Un étudiant qui construit <em>des choses concrètes</em></h2>
              </div>
            </div>
            <div className="bento">
              <article className="tile tile--bio" data-reveal>
                <span className="tile__orb" aria-hidden="true" />
                <span className="tile__label">Qui je suis</span>
                <p className="tile__big">Je suis en Licence de Développement Web à l&apos;ISCOM. <em>Chaque projet est une occasion de tester quelque chose de réel.</em></p>
                <p>Back-end, front-end, bases de données, déploiement&nbsp;: j&apos;aime comprendre comment les pièces s&apos;assemblent.</p>
              </article>
              <article className="tile" data-reveal>
                <span className="tile__label">Formation</span>
                <p className="tile__big">Licence Développement Web</p>
                <p>ISCOM</p>
              </article>
              <article className="tile tile--accent" data-reveal>
                <span className="globe" aria-hidden="true" />
                <span className="tile__label">Basé au</span>
                <p className="tile__big">Burkina Faso</p>
              </article>
              <article className="tile" data-reveal>
                <span className="tile__label">Spécialité</span>
                <p className="tile__big">Web &amp; logiciel</p>
                <p>Du prototype à la mise en ligne.</p>
              </article>
              {langues.length > 0 && (
                <article className="tile" data-reveal>
                  <span className="tile__label">Langues</span>
                  <ul className="langs">
                    {langues.map((l) => (<li key={l.id}><strong>{l.title}</strong><span>{l.subtitle}</span></li>))}
                  </ul>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* ---------- Parcours ---------- */}
        {path.length > 0 && (
          <section className="section" id="parcours" style={{ paddingTop: 0 }}>
            <div className="wrap">
              <div className="section__head">
                <div>
                  <span className="eyebrow" data-reveal>Parcours</span>
                  <h2 className="h2" data-reveal>Mon chemin <em>jusqu&apos;ici</em></h2>
                </div>
              </div>
              <ol className="timeline">
                <span className="timeline__line" aria-hidden="true"><i /></span>
                {path.map((t) => (
                  <li className="tl" key={t.id} data-cat={t.category} data-reveal>
                    <span className="tl__cat">{t.category}</span>
                    <h3>{t.title}</h3>
                    {t.subtitle && <p>{t.subtitle}</p>}
                    {t.year && <span className="tl__year">{t.year}</span>}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* ---------- Compétences ---------- */}
        <section className="section" id="competences" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section__head">
              <div>
                <span className="eyebrow" data-reveal>Compétences</span>
                <h2 className="h2" data-reveal>Ce que je <em>sais faire</em></h2>
              </div>
            </div>
            <div className="skills">
              {domains.map((d) => {
                const list = skills.filter((s) => s.domain === d);
                return (
                  <article className="skillcard" key={d} data-reveal>
                    <h3>{d}<span>{String(list.length).padStart(2, "0")}</span></h3>
                    <ul>
                      {list.map((s) => {
                        const n = LEVEL_DOTS[s.level] ?? 1;
                        return (
                          <li className="skill" key={s.id}>
                            <span>{s.name}</span>
                            <span className="dots" role="img" aria-label={s.level}>
                              {[1, 2, 3].map((k) => (<i key={k} className={k <= n ? "on" : ""} />))}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- Contact ---------- */}
        <section className="section" id="contact" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="cta" data-reveal>
              <span className="cta__glow" aria-hidden="true" />
              <span className="eyebrow">Contact</span>
              <h2 className="cta__title">Un projet en tête&nbsp;? <em>Parlons-en.</em></h2>
              <p>Que ce soit pour collaborer, poser une question ou juste échanger&nbsp;: je réponds.</p>
              <ContactActions email={email} github={github} cv={settings.cv_url} />
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer__row">
          <span className="footer__brand">M-Y<i>_</i>DIG</span>
          <span>© {new Date().getFullYear()} P. Manassé YAMEOGO · Burkina Faso</span>
          <span style={{ display: "flex", gap: 20 }}>
            <a href={github} target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="#top">Haut de page ↑</a>
          </span>
        </div>
      </footer>
    </div>
  );
}

/* ---------- Carrousel ---------- */
function Carousel({ projects }: { projects: Project[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const n = projects.length;
  const reps = Math.max(1, Math.ceil(MIN_SLIDES / n));
  const slides = Array.from({ length: n * reps }, (_, k) => ({ p: projects[k % n], i: k % n, clone: k >= n }));

  const onChange = useCallback((i: number) => {
    if (countRef.current) countRef.current.textContent = String(i + 1).padStart(2, "0");
    if (liveRef.current) liveRef.current.textContent = `Projet ${i + 1} sur ${n} : ${projects[i].title}`;
  }, [n, projects]);
  useCarousel(ref, n, onChange);

  return (
    <div className="carousel" ref={ref} role="region" aria-roledescription="carrousel" aria-label="Projets réalisés" tabIndex={0}>
      <div className="carousel__viewport" data-cursor="Glisser">
        {slides.map(({ p, i, clone }, k) => (
          <article className="slide" key={k} data-clone={clone ? "" : undefined} aria-hidden={clone || undefined}>
            <Link href={`/projects/${p.id}`} className="slide__link" draggable={false} tabIndex={clone ? -1 : 0} data-cursor="Ouvrir">
              <div className="slide__media">
                <span className={`slide__status${p.status === "completed" ? "" : " wip"}`}><i />{p.status === "completed" ? "Terminé" : "En cours"}</span>
                <Media p={p} i={i} />
              </div>
              <div className="slide__body">
                <div className="slide__top">
                  <span className="slide__num">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
                  <span className="slide__go" aria-hidden="true"><Arrow d="M7 17 17 7M8 7h9v9" /></span>
                </div>
                <h3 className="slide__title">{p.title}</h3>
                <p className="slide__desc">{p.description}</p>
                <div className="slide__tags">{p.technologies.slice(0, 4).map((t) => (<span className="tag" key={t}>{t}</span>))}</div>
              </div>
            </Link>
          </article>
        ))}
      </div>
      <div className="wrap carousel__bar">
        <div className="carousel__info">
          <span className="carousel__count"><b ref={countRef}>01</b> / {String(n).padStart(2, "0")}</span>
          <span className="carousel__progress" aria-hidden="true"><i /></span>
          <span className="carousel__hint">Glissez ou utilisez ← →</span>
        </div>
        <div className="carousel__ctrl">
          <button className="ctrl" data-prev aria-label="Projet précédent"><Arrow d="M19 12H5M11 6l-6 6 6 6" /></button>
          <button className="ctrl" data-next aria-label="Projet suivant"><Arrow /></button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite" ref={liveRef} />
    </div>
  );
}

/* ---------- Actions de contact ---------- */
function ContactActions({ email, github, cv }: { email: string; github: string; cv?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setCopied(true); window.setTimeout(() => setCopied(false), 2200); } catch { /* presse-papiers indisponible */ }
  };
  return (
    <div className="cta__actions">
      <a href={`mailto:${email}`} className="btn btn--white" data-magnetic><span>Écrire un email</span><Arrow /></a>
      <button type="button" className="btn btn--glass" onClick={copy}><span>{copied ? "Adresse copiée" : "Copier l'adresse"}</span></button>
      <a href={github} target="_blank" rel="noopener noreferrer" className="btn btn--glass"><span>GitHub</span></a>
      {cv && <a href={cv} target="_blank" rel="noopener noreferrer" className="btn btn--glass"><span>Mon CV</span></a>}
      <span className="copy-ok" aria-live="polite">{copied ? email : ""}</span>
    </div>
  );
}

/* ---------- En-tête ---------- */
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
        .fromTo(m, { clipPath: "circle(0% at 100% 0%)" }, { clipPath: "circle(150% at 100% 0%)", duration: 0.7, ease: "power3.inOut" })
        .from(links, { yPercent: 60, opacity: 0, duration: MOTION.entree, ease: MOTION.easeOut, stagger: MOTION.cascade }, "-=0.35");
      return () => { tl.kill(); };
    }
    lenisRef.current?.start();
    if (m.hidden) return;
    if (still) { m.hidden = true; return; }
    const tl = gsap.timeline({ onComplete: () => { m.hidden = true; gsap.set(links, { clearProps: "all" }); } })
      .to(links, { yPercent: -40, opacity: 0, duration: MOTION.sortie * 0.6, ease: MOTION.easeIn, stagger: 0.03 })
      .to(m, { clipPath: "circle(0% at 100% 0%)", duration: MOTION.sortie, ease: "power3.in" }, "-=0.1");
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
        <a href="#top" className="brand" aria-label="M-Y_DIG, retour en haut"><span className="brand__mark" aria-hidden="true">MY</span><span>M-Y<i>_</i>DIG</span></a>
        <nav className="nav" aria-label="Navigation principale">
          <span className="nav__pill" aria-hidden="true" />
          {NAV.map((n) => (<a key={n.href} href={n.href}>{n.label}</a>))}
        </nav>
        <span className="status"><span className={`pulse${available ? "" : " off"}`} />{available ? "Disponible" : "En formation"}</span>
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
