"use client";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { Skill } from "@/app/page";
import { LevelPicker, LEVELS, load, send, useAdmin } from "./ui";

const DOMAINS = ["Langages", "Frameworks", "Développement Web", "Bases de données", "Outils"];

export default function Skills({ skills, setSkills }: { skills: Skill[]; setSkills: (all: Skill[]) => void }) {
  const { notify, ask } = useAdmin();
  const [draft, setDraft] = useState({ domain: DOMAINS[0], name: "", level: LEVELS[1] });
  const [editing, setEditing] = useState<Skill | null>(null);
  const [busy, setBusy] = useState(false);
  const domains = Array.from(new Set([...DOMAINS, ...skills.map((s) => s.domain)]));

  const run = async (job: () => Promise<string | null>, message: string) => {
    setBusy(true);
    const error = await job();
    if (error) notify(error, true);
    else {
      notify(message);
      const all = await load<Skill>("/api/skills");
      if (all) setSkills(all);
    }
    setBusy(false);
    return !error;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) return;
    if (skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) return notify(`« ${name} » est déjà dans la liste.`, true);
    if (await run(() => send("/api/skills", "POST", draft), `« ${name} » est ajouté.`)) setDraft((d) => ({ ...d, name: "" }));
  };

  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing && await run(() => send(`/api/skills/${editing.id}`, "PUT", editing), `« ${editing.name} » est à jour.`)) setEditing(null);
  };

  const remove = async (s: Skill) => {
    if (await ask({ title: `Supprimer « ${s.name} » ?`, text: "La compétence disparaît du site tout de suite.", action: "Supprimer" }))
      run(() => send(`/api/skills/${s.id}`, "DELETE"), `« ${s.name} » est supprimé.`);
  };

  return (
    <>
      <header className="top"><div><h1>Compétences</h1><p>Cliquez sur une maille pour changer un niveau</p></div></header>

      <form className="panel addbar addbar--skill" onSubmit={add}>
        <label className="f"><span>Nom</span>
          <input required maxLength={100} placeholder="React" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <label className="f"><span>Domaine</span>
          <select value={draft.domain} onChange={(e) => setDraft({ ...draft, domain: e.target.value })}>{domains.map((d) => <option key={d}>{d}</option>)}</select>
        </label>
        <div className="f"><span>Niveau</span><LevelPicker name="la nouvelle compétence" value={draft.level} onChange={(level) => setDraft({ ...draft, level })} /></div>
        <button className="b" disabled={busy}><Plus /> Ajouter</button>
      </form>

      <div className="groups">
        {domains.filter((d) => skills.some((s) => s.domain === d)).map((domain, i) => (
          <section key={domain} className="panel group" style={{ "--i": i } as React.CSSProperties}>
            <h2>{domain}</h2>
            <ul>
              {skills.filter((s) => s.domain === domain).map((s) => (
                <li key={s.id}>
                  {editing?.id === s.id ? (
                    <form className="edit" onSubmit={update}>
                      <label className="f"><span>Nom</span><input required autoFocus maxLength={100} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></label>
                      <label className="f"><span>Domaine</span>
                        <select value={editing.domain} onChange={(e) => setEditing({ ...editing, domain: e.target.value })}>{domains.map((d) => <option key={d}>{d}</option>)}</select>
                      </label>
                      <div className="acts">
                        <button className="b" disabled={busy}>Enregistrer</button>
                        <button type="button" className="b b--line" onClick={() => setEditing(null)}>Annuler</button>
                      </div>
                    </form>
                  ) : (
                    <div className="line">
                      <span className="line__name">{s.name}</span>
                      <LevelPicker name={s.name} value={s.level} disabled={busy}
                        onChange={(level) => run(() => send(`/api/skills/${s.id}`, "PUT", { ...s, level }), `${s.name} : ${level.toLowerCase()}.`)} />
                      <div className="tools">
                        <button type="button" aria-label={`Modifier ${s.name}`} title="Modifier" onClick={() => setEditing(s)}><Pencil /></button>
                        <button type="button" className="is-red" aria-label={`Supprimer ${s.name}`} title="Supprimer" onClick={() => remove(s)}><Trash2 /></button>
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
