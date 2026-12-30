"use client";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { TimelineItem } from "@/app/page";
import { load, send, useAdmin } from "./ui";

const CATEGORIES = ["Formation", "Expérience", "Langues"];
type Draft = { category: string; title: string; subtitle?: string; year?: string };
const EMPTY: Draft = { category: CATEGORIES[0], title: "", subtitle: "", year: "" };

/** Les mots changent selon la catégorie : une langue n'a pas d'établissement. */
const WORDS: Record<string, { title: string; subtitle: string; ex: [string, string] }> = {
  Formation: { title: "Diplôme ou formation", subtitle: "Établissement", ex: ["Licence en Développement Web", "ISCOM"] },
  Expérience: { title: "Poste ou mission", subtitle: "Lieu et tâches", ex: ["Stage développeur web", "Entreprise, ce que vous y avez fait"] },
  Langues: { title: "Langue", subtitle: "Niveau", ex: ["Français", "Courant"] },
};

function Fields({ value, onChange, categories }: { value: Draft; onChange: (v: Draft) => void; categories: string[] }) {
  const w = WORDS[value.category] ?? { title: "Titre", subtitle: "Détails", ex: ["", ""] };
  return (
    <>
      <label className="f"><span>Catégorie</span>
        <select value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
      </label>
      <label className="f f--wide"><span>{w.title}</span><input required maxLength={255} placeholder={w.ex[0]} value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} /></label>
      <label className="f f--wide"><span>{w.subtitle}</span><input maxLength={2000} placeholder={w.ex[1]} value={value.subtitle ?? ""} onChange={(e) => onChange({ ...value, subtitle: e.target.value })} /></label>
      {value.category !== "Langues" && (
        <label className="f"><span>Période</span><input maxLength={20} placeholder="2025" value={value.year ?? ""} onChange={(e) => onChange({ ...value, year: e.target.value })} /></label>
      )}
    </>
  );
}

export default function Timeline({ timeline, setTimeline }: { timeline: TimelineItem[]; setTimeline: (all: TimelineItem[]) => void }) {
  const { notify, ask } = useAdmin();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<TimelineItem | null>(null);
  const [busy, setBusy] = useState(false);
  const categories = Array.from(new Set([...CATEGORIES, ...timeline.map((t) => t.category)]));

  const run = async (job: () => Promise<string | null>, message: string) => {
    setBusy(true);
    const error = await job();
    if (error) notify(error, true);
    else {
      notify(message);
      const all = await load<TimelineItem>("/api/timeline");
      if (all) setTimeline(all);
    }
    setBusy(false);
    return !error;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft && await run(() => send("/api/timeline", "POST", draft), `« ${draft.title} » est ajouté.`)) setDraft(null);
  };
  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing && await run(() => send(`/api/timeline/${editing.id}`, "PUT", editing), `« ${editing.title} » est à jour.`)) setEditing(null);
  };
  const remove = async (t: TimelineItem) => {
    if (await ask({ title: `Supprimer « ${t.title} » ?`, text: "Cette étape disparaît du site tout de suite.", action: "Supprimer" }))
      run(() => send(`/api/timeline/${t.id}`, "DELETE"), `« ${t.title} » est supprimé.`);
  };

  return (
    <>
      <header className="top">
        <div><h1>Parcours</h1><p>Formation, expérience et langues affichées sur le site</p></div>
        {!draft && <button type="button" className="b" onClick={() => setDraft(EMPTY)}><Plus /> Ajouter une étape</button>}
      </header>

      {draft && (
        <form className="panel addbar addbar--step" onSubmit={add}>
          <Fields value={draft} onChange={setDraft} categories={categories} />
          <div className="acts">
            <button className="b" disabled={busy}>Ajouter</button>
            <button type="button" className="b b--line" onClick={() => setDraft(null)}>Annuler</button>
          </div>
        </form>
      )}

      <div className="stack">
        {categories.filter((c) => timeline.some((t) => t.category === c)).map((category, i) => (
          <section key={category} className="panel group" style={{ "--i": i } as React.CSSProperties}>
            <h2>{category}</h2>
            <ul>
              {timeline.filter((t) => t.category === category).map((t) => (
                <li key={t.id}>
                  {editing?.id === t.id ? (
                    <form className="edit edit--step" onSubmit={update}>
                      <Fields value={editing} onChange={(v) => setEditing({ ...editing, ...v })} categories={categories} />
                      <div className="acts">
                        <button className="b" disabled={busy}>Enregistrer</button>
                        <button type="button" className="b b--line" onClick={() => setEditing(null)}>Annuler</button>
                      </div>
                    </form>
                  ) : (
                    <div className="line line--step">
                      <div>
                        <p className="line__name">{t.title}</p>
                        {t.subtitle && <p className="mute">{t.subtitle}</p>}
                      </div>
                      {t.year && <span className="when">{t.year}</span>}
                      <div className="tools">
                        <button type="button" aria-label={`Modifier ${t.title}`} title="Modifier" onClick={() => setEditing(t)}><Pencil /></button>
                        <button type="button" className="is-red" aria-label={`Supprimer ${t.title}`} title="Supprimer" onClick={() => remove(t)}><Trash2 /></button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
