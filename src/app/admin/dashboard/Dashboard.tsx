"use client";
import { useState, useSyncExternalStore } from "react";
import { signOut } from "next-auth/react";
import { ExternalLink, FolderKanban, LogOut, Route, SlidersHorizontal, Layers } from "lucide-react";
import type { Project } from "@/components/ProjectCard";
import type { Settings, Skill, TimelineItem } from "@/app/page";
import { AdminProvider } from "./ui";
import Projects from "./Projects";
import Skills from "./Skills";
import Timeline from "./Timeline";
import SettingsPanel, { type Form } from "./SettingsPanel";

type Data = { projects: Project[]; skills: Skill[]; timeline: TimelineItem[]; settings: Settings };

const TABS = [
  { id: "projets", label: "Projets", icon: FolderKanban },
  { id: "competences", label: "Compétences", icon: Layers },
  { id: "parcours", label: "Parcours", icon: Route },
  { id: "reglages", label: "Réglages", icon: SlidersHorizontal },
] as const;

const onHash = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

export default function Dashboard(initial: Data) {
  const [projects, setProjects] = useState(initial.projects);
  const [skills, setSkills] = useState(initial.skills);
  const [timeline, setTimeline] = useState(initial.timeline);
  const [settings, setSettings] = useState(initial.settings);
  const [draft, setDraft] = useState<Form | null>(null);

  // L'onglet est dans l'adresse : on le garde en rechargeant, et « précédent » marche.
  const hash = useSyncExternalStore(onHash, () => window.location.hash, () => "");
  const tab = TABS.find((t) => hash === `#/${t.id}`)?.id ?? "projets";
  const counts: Record<string, number | undefined> = { projets: projects.length, competences: skills.length, parcours: timeline.length };

  return (
    <AdminProvider>
      <div className="shell">
        <aside className="side">
          <a className="side__brand" href="#/projets" aria-label="M-Y_DIG, admin">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={44} height={44} />
            <span>M-Y_DIG</span>
          </a>
          <nav className="side__nav" aria-label="Sections">
            {TABS.map(({ id, label, icon: Icon }) => (
              <a key={id} href={`#/${id}`} aria-current={tab === id ? "page" : undefined}>
                <Icon /> <span>{label}</span>
                {counts[id] !== undefined && <b>{counts[id]}</b>}
              </a>
            ))}
          </nav>
          <div className="side__foot">
            <a href="/" target="_blank" rel="noopener" title="Voir le site"><ExternalLink /> <span>Voir le site</span></a>
            <button type="button" title="Se déconnecter" onClick={() => signOut({ callbackUrl: "/admin/login" })}><LogOut /> <span>Se déconnecter</span></button>
          </div>
          <span className="tissu" aria-hidden="true"><i /></span>
        </aside>
        <main className="main" key={tab}>
          {tab === "projets" && <Projects projects={projects} setProjects={setProjects} />}
          {tab === "competences" && <Skills skills={skills} setSkills={setSkills} />}
          {tab === "parcours" && <Timeline timeline={timeline} setTimeline={setTimeline} />}
          {tab === "reglages" && <SettingsPanel settings={settings} setSettings={setSettings} draft={draft} setDraft={setDraft} />}
        </main>
      </div>
    </AdminProvider>
  );
}
