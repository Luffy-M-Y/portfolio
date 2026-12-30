"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/components/ProjectCard";
import type { Skill, TimelineItem, Settings } from "./page";
import { useWeave, lenisRef } from "@/components/scene/useWeave";
import Letters from "@/components/scene/Letters";
import TextMotion from "@/components/scene/TextMotion";
import WeaveLink, { WeaveGate } from "@/components/scene/WeaveLink";

const LEVELS: Record<string, number> = { "Avancé": 3, "Intermédiaire": 2, "Débutant": 1 };
const METIER = ["sites web", "logiciels", "applications"];
const DEFAULT_EMAIL = "manassey05@gmail.com";

const Icon = ({ d }: { d: string }) => (<svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>);
const RIGHT = "M5 12h14M13 6l6 6-6 6", LEFT = "M19 12H5M11 6l-6 6 6 6", OUT = "M7 17 17 7M8 7h9v9";

export default function HomeClient({ projects, skills, timeline, settings }: { projects: Project[]; skills: Skill[]; timeline: TimelineItem[]; settings: Settings }) {
  const root = useRef<HTMLDivElement>(null);
  useWeave(root, {
    projects: projects.map((p) => ({ id: p.id, title: p.title, image: p.image_url || undefined })),
    levels: skills.map((s) => LEVELS[s.level] ?? 1),
  });

  const email = settings.email || DEFAULT_EMAIL;
  const github = settings.github_url || "https://github.com/Luffy-M-Y";
  const available = (settings.available ?? "true") === "true";
  const bio = settings.bio || "J’apprends, je construis, je casse, je recommence. Étudiant en développement web à l’ISCOM, au Burkina Faso.";
  const domains = Array.from(new Set(skills.map((s) => s.domain)));
  const path = [...timeline.filter((t) => t.category === "Formation"), ...timeline.filter((t) => t.category === "Expérience")];
  const langues = timeline.filter((t) => t.category === "Langues");
  const n = projects.length;

  return (
    <div className="pf" ref={root}>
      <a className="skip" href="#projets">Aller aux projets</a>
      <WeaveGate />
      <canvas className="scene" aria-hidden="true" />
      <canvas className="scene scene--cards" aria-hidden="true" />
      <TextMotion />
      <Header available={available} />

      <main>
        <section className="hero" id="top" data-stage>
          <div className="cloth-flat" aria-hidden="true" />
          <div className="wrap hero__row">
            <h1 className="kin" data-in>
              <span className="still">Manassé Yameogo tisse des sites web, des logiciels et des applications.</span>
              <span className="move" aria-hidden="true">
                <Letters text="Manassé Yameogo tisse des" />
                <span className="prism"><span>{METIER.map((m) => (<b key={m}>{m}</b>))}</span></span>
              </span>
            </h1>
            <div className="hero__side" data-in>
              <p>{bio}</p>
              <div className="acts">
                <a href="#projets" className="btn">Voir mes projets <Icon d="M12 5v14M6 13l6 6 6-6" /></a>
                <a href="#contact" className="btn btn--line">Me contacter</a>
              </div>
            </div>
          </div>
        </section>

        <section className="works" id="projets" data-stage aria-label="Projets" tabIndex={-1}>
          <h2 className="sr-only">Mes projets</h2>
          {n === 0 ? <p className="wrap works__none">Les projets arrivent bientôt.</p> : (
            <>
              <div className="works__zone" aria-hidden="true" />
              <div className="works__info">
                <div className="wrap works__grid">
                  <div className="works__list">
                    {projects.map((p, i) => (
                      <article className={`work${i === 0 ? " is-on" : ""}`} key={p.id}>
                        {p.image_url && <img className="work__img" src={p.image_url} alt="" loading="lazy" />}
                        <div className="work__main">
                          <h3 className="kin"><Letters text={p.title} /></h3>
                          <p className="work__desc">{p.description}</p>
                        </div>
                        <div className="work__side">
                          <p className="work__tech">{p.status === "completed" ? "Terminé" : "En cours"}, {p.technologies.slice(0, 4).join(", ")}</p>
                          <WeaveLink href={`/projects/${p.id}`} className="btn">Ouvrir le projet <Icon d={OUT} /></WeaveLink>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="works__ctrl">
                    <button type="button" data-prev aria-label="Projet précédent"><Icon d={LEFT} /></button>
                    <span className="works__bar" aria-hidden="true"><i /></span>
                    <button type="button" data-next aria-label="Projet suivant"><Icon d={RIGHT} /></button>
                  </div>
                </div>
              </div>
              <p className="sr-only works__live" aria-live="polite" />
            </>
          )}
        </section>

        <section className="part" id="profil" data-stage>
          <div className="wrap"><div className="pane">
            <h2 className="kin" data-in><Letters text="Je construis depuis le Burkina Faso" /></h2>
            <p className="big kin kin--words" data-in><Letters by="word" text="Je suis en Licence de Développement Web à l’ISCOM. Chaque projet est une occasion de tester quelque chose de réel, du prototype à la mise en ligne." /></p>
            <p data-in>Back-end, front-end, bases de données, déploiement&nbsp;: j&apos;aime comprendre comment les pièces s&apos;assemblent. Le tissu qui traverse cette page s&apos;inspire du Faso Dan Fani, le pagne tissé d&apos;ici.</p>
            {langues.length > 0 && (
              <dl className="facts" data-in>
                {langues.map((l) => (<div key={l.id}><dt>{l.title}</dt><dd>{l.subtitle}</dd></div>))}
              </dl>
            )}
          </div></div>
        </section>

        <section className="part" id="parcours" data-stage>
          <div className="wrap"><div className="pane">
            <h2 className="kin" data-in><Letters text="Mon parcours" /></h2>
            <ol className="path">
              {path.map((t) => (
                <li key={t.id} data-in="flip">
                  <h3>{t.title}</h3>
                  {t.subtitle && <p>{t.subtitle}</p>}
                  <p className="path__when">{t.year || t.category}</p>
                </li>
              ))}
            </ol>
          </div></div>
        </section>

        <section className="part" id="competences" data-stage>
          <div className="wrap"><div className="pane">
            <h2 className="kin" data-in><Letters text="Mes compétences" /></h2>
            <p className="only-gl" data-in>Chaque compétence a sa tour&nbsp;: plus elle est haute, plus je suis à l&apos;aise.<span className="only-hover"> Survolez un nom pour soulever la sienne.</span></p>
            <div className="skills">
              {domains.map((d) => (
                <div className="skills__row" key={d} data-in="flip">
                  <h3>{d}</h3>
                  <ul>
                    {skills.map((s, k) => s.domain === d && (
                      <li key={s.id} data-tower={k}><span>{s.name}</span><small>{s.level}</small><i className="mailles" data-n={LEVELS[s.level] ?? 1} aria-hidden="true"><b /><b /><b /></i></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div></div>
        </section>

        <section className="part part--end" id="contact" data-stage>
          <div className="wrap"><div className="pane">
            <h2 className="kin" data-in><Letters text="Parlons de votre projet" /></h2>
            <p className="big kin kin--words" data-in><Letters by="word" text="Pour collaborer, poser une question ou simplement échanger, écrivez-moi. Je réponds." /></p>
            <Contact email={email} github={github} cv={settings.cv_url} />
          </div></div>
          <footer className="wrap foot">
            <span>© {new Date().getFullYear()} P. Manassé Yameogo</span>
            <a href="#top">Revenir en haut</a>
          </footer>
        </section>
      </main>
    </div>
  );
}

function Contact({ email, github, cv }: { email: string; github: string; cv?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setCopied(true); window.setTimeout(() => setCopied(false), 2200); } catch { /* presse-papiers indisponible */ }
  };
  return (
    <div data-in>
      <a className="mail kin" data-in href={`mailto:${email}`}><Letters text={email} /></a>
      <div className="acts">
        <button type="button" className="btn" onClick={copy} aria-live="polite">{copied ? "Adresse copiée" : "Copier l'adresse"}</button>
        <a href={github} target="_blank" rel="noopener noreferrer" className="btn btn--line">GitHub <Icon d={OUT} /></a>
        {cv && <a href="/cv" target="_blank" rel="noopener noreferrer" className="btn btn--line">Mon CV <Icon d={OUT} /></a>}
      </div>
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
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    lenisRef.current?.stop();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); lenisRef.current?.start(); };
  }, [open]);

  return (
    <header className={`head${open ? " is-open" : ""}`}>
      <div className="wrap head__row">
        <a href="#top" className="brand" onClick={() => setOpen(false)}>M-Y_DIG</a>
        <nav className="nav" id="menu" aria-label="Navigation principale">
          {NAV.map((l) => (<a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>))}
        </nav>
        <span className="dispo">{available ? "Disponible" : "En formation"}</span>
        <button ref={btn} type="button" className="burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>{open ? "Fermer" : "Menu"}</button>
      </div>
    </header>
  );
}
