"use client";
import { useState } from "react";
import { ExternalLink, ImageOff, Images, Pencil, Plus, Trash2 } from "lucide-react";
import ProjectForm from "@/components/ProjectForm";
import type { Project } from "@/components/ProjectCard";
import { thumb } from "@/lib/media";
import { load, send, useAdmin } from "./ui";

const missing = (p: Project) => [
  !p.image_url && "image de couverture",
  !p.media?.length && "images du projet",
  !p.technologies?.length && "technologies",
].filter(Boolean).join(", ");

export default function Projects({ projects, setProjects }: { projects: Project[]; setProjects: (all: Project[]) => void }) {
  const { notify, ask } = useAdmin();
  const [editing, setEditing] = useState<Project | "new" | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const done = projects.filter((p) => p.status === "completed").length;

  const refresh = async () => { const all = await load<Project>("/api/projects"); if (all) setProjects(all); };

  const save = async (data: Partial<Project>) => {
    const old = editing !== "new" ? editing : null;
    const error = old ? await send(`/api/projects/${old.id}`, "PUT", data) : await send("/api/projects", "POST", data);
    if (error) return error;
    setEditing(null);
    notify(old ? `« ${data.title} » est à jour sur le site.` : `« ${data.title} » est sur le site.`);
    refresh();
    return null;
  };

  const remove = async (p: Project) => {
    if (!(await ask({ title: `Supprimer « ${p.title} » ?`, text: "Le projet disparaît du site tout de suite. Cette action est définitive.", action: "Supprimer" }))) return;
    setBusy(p.id);
    const error = await send(`/api/projects/${p.id}`, "DELETE");
    setBusy(null);
    if (error) return notify(error, true);
    notify(`« ${p.title} » est supprimé.`);
    refresh();
  };

  return (
    <>
      <header className="top">
        <div>
          <h1>Projets</h1>
          <p>{projects.length ? `${projects.length} sur le site, ${done} terminé${done > 1 ? "s" : ""}` : "Aucun projet sur le site"}</p>
        </div>
        <button type="button" className="b" onClick={() => setEditing("new")}><Plus /> Ajouter un projet</button>
      </header>

      {projects.length === 0 ? (
        <div className="panel empty">
          <h2>Votre premier projet</h2>
          <p>Il apparaîtra sur la page d’accueil dès l’enregistrement.</p>
          <button type="button" className="b" onClick={() => setEditing("new")}><Plus /> Ajouter un projet</button>
        </div>
      ) : (
        <ul className="panel rows">
          {projects.map((p, i) => {
            const lack = missing(p);
            return (
              <li key={p.id} className="proj" style={{ "--i": i } as React.CSSProperties} data-busy={busy === p.id || undefined}>
                <button type="button" className="proj__img" tabIndex={-1} aria-hidden="true" onClick={() => setEditing(p)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image_url ? <img src={thumb(p.image_url)} alt="" loading="lazy" /> : <ImageOff />}
                </button>
                <div className="proj__txt">
                  <h2><button type="button" onClick={() => setEditing(p)}>{p.title}</button></h2>
                  <p className="proj__desc">{p.description}</p>
                  {lack ? <p className="warn">À compléter : {lack}</p> : <p className="mute">{p.technologies.join(", ")}</p>}
                </div>
                <div className="proj__meta">
                  <span className="state" data-state={p.status}>{p.status === "completed" ? "Terminé" : "En cours"}</span>
                  <span className="mute" title="Images et vidéos"><Images aria-hidden="true" /> {p.media?.length ?? 0}<span className="sr"> images ou vidéos</span></span>
                </div>
                <div className="tools">
                  <a href={`/projects/${p.id}`} target="_blank" rel="noopener" aria-label={`Voir ${p.title} sur le site`} title="Voir sur le site"><ExternalLink /></a>
                  <button type="button" aria-label={`Modifier ${p.title}`} title="Modifier" onClick={() => setEditing(p)}><Pencil /></button>
                  <button type="button" className="is-red" aria-label={`Supprimer ${p.title}`} title="Supprimer" disabled={busy === p.id} onClick={() => remove(p)}><Trash2 /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && <ProjectForm initial={editing === "new" ? undefined : editing} onSubmit={save} onClose={() => setEditing(null)} />}
    </>
  );
}
