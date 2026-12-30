"use client";
import { useState } from "react";
import { ExternalLink, FileText, Trash2, Upload } from "lucide-react";
import type { Settings } from "@/app/page";
import { uploadFile } from "@/lib/upload";
import { send, useAdmin } from "./ui";

export type Form = { bio: string; email: string; github_url: string; available: string };

type Props = { settings: Settings; setSettings: (s: Settings) => void; draft: Form | null; setDraft: (f: Form | null) => void };

/** Le brouillon vit dans le dashboard : changer d'onglet ne perd pas la saisie. */
export default function SettingsPanel({ settings, setSettings, draft, setDraft: setForm }: Props) {
  const { notify, ask } = useAdmin();
  const saved: Form = { bio: settings.bio ?? "", email: settings.email ?? "", github_url: settings.github_url ?? "", available: settings.available ?? "true" };
  const form = draft ?? saved;
  const [saving, setSaving] = useState(false);
  const [cvBusy, setCvBusy] = useState(false);
  const changed = (Object.keys(form) as (keyof Form)[]).filter((k) => form[k] !== saved[k]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const done: Partial<Form> = {};
    let error: string | null = null;
    for (const key of changed) {
      error = await send("/api/settings", "POST", { key, value: form[key] });
      if (error) break;
      done[key] = form[key];
    }
    setSettings({ ...settings, ...done });
    setSaving(false);
    if (!error) setForm(null);
    notify(error ?? "Les réglages sont à jour sur le site.", !!error);
  };

  const setCv = async (value: string, message: string) => {
    const error = await send("/api/settings", "POST", { key: "cv_url", value });
    if (error) return notify(error, true);
    setSettings({ ...settings, cv_url: value });
    notify(message);
  };

  const pickCv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target, file = input.files?.[0];
    if (!file) return;
    if (!/\.pdf$/i.test(file.name)) { input.value = ""; return notify("Le CV doit être un fichier PDF.", true); }
    setCvBusy(true);
    try {
      await setCv(await uploadFile(file, "cv"), "Votre nouveau CV est en ligne.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Envoi échoué. Réessayez.", true);
    }
    setCvBusy(false);
    input.value = "";
  };

  const removeCv = async () => {
    if (await ask({ title: "Retirer le CV ?", text: "Le bouton « Mon CV » disparaît du site jusqu’au prochain envoi.", action: "Retirer" })) setCv("", "Le CV est retiré du site.");
  };

  return (
    <>
      <header className="top"><div><h1>Réglages</h1><p>Ce que les visiteurs lisent et utilisent pour vous joindre</p></div></header>

      <div className="settings">
        <form className="panel form" onSubmit={save}>
          <h2>Présentation et contact</h2>
          <label className="f"><span>Phrase d’accueil</span>
            <textarea rows={4} maxLength={5000} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            {!form.bio && <small>Vide : le site affiche sa phrase d’origine.</small>}
          </label>
          <label className="f"><span>E-mail de contact</span><input type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="f"><span>Lien GitHub</span><input type="url" placeholder="https://github.com/…" value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} /></label>
          <fieldset className="f">
            <legend>Mention en haut du site</legend>
            <div className="seg">
              {[["true", "Disponible"], ["false", "En formation"]].map(([value, label]) => (
                <label key={value}><input type="radio" name="available" checked={form.available === value} onChange={() => setForm({ ...form, available: value })} /><span>{label}</span></label>
              ))}
            </div>
          </fieldset>
          <div className="acts">
            <button className="b" disabled={saving || !changed.length}>{saving ? "Enregistrement…" : "Enregistrer"}</button>
            {changed.length > 0 && !saving && <button type="button" className="b b--line" onClick={() => setForm(null)}>Annuler les changements</button>}
          </div>
        </form>

        <section className="panel form">
          <h2>CV</h2>
          {settings.cv_url ? (
            <div className="cv"><FileText aria-hidden="true" /><div><p className="line__name">CV_Manasse_YAMEOGO.pdf</p><p className="mute">Visible sur le site</p></div></div>
          ) : <p className="mute">Pas de CV en ligne : le bouton « Mon CV » est caché sur le site.</p>}
          <div className="acts">
            <label className="b" data-busy={cvBusy || undefined}><Upload /> {cvBusy ? "Envoi…" : settings.cv_url ? "Remplacer" : "Choisir un PDF"}
              <input type="file" accept=".pdf,application/pdf" className="sr" disabled={cvBusy} onChange={pickCv} /></label>
            {settings.cv_url && <a className="b b--line" href="/cv" target="_blank" rel="noopener"><ExternalLink /> Ouvrir</a>}
            {settings.cv_url && <button type="button" className="b b--line b--danger" onClick={removeCv}><Trash2 /> Retirer</button>}
          </div>
        </section>
      </div>
    </>
  );
}
