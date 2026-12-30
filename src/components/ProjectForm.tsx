"use client";
import { useRef, useState } from "react";
import { Film, ImagePlus, Plus, Upload, X } from "lucide-react";
import { Modal, useAdmin } from "@/app/admin/dashboard/ui";
import { isVideoFile, isYouTube, poster, thumb } from "@/lib/media";
import { uploadFile } from "@/lib/upload";
import type { Project } from "./ProjectCard";

type Props = {
  initial?: Project;
  /** Rend le message d'erreur, ou null si c'est enregistré. */
  onSubmit: (data: Partial<Project>) => Promise<string | null>;
  onClose: () => void;
};

const TECHS = ["Python", "Flask", "HTML5", "CSS3", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Tailwind CSS"];
const IMAGES = "image/jpeg,image/png,image/webp,image/avif,image/gif";
const VIDEOS = "video/mp4,video/webm,video/quicktime,video/x-m4v";
const MAX_VIDEO_MB = 100;

const send = (file: File) => {
  const kind = file.type.startsWith("video/") ? "video" : "image";
  if (kind === "video" && file.size > MAX_VIDEO_MB * 1024 * 1024) return Promise.reject(new Error(`« ${file.name} » dépasse ${MAX_VIDEO_MB} Mo.`));
  return uploadFile(file, kind);
};
const why = (err: unknown) => (err instanceof Error ? err.message : "Envoi échoué. Réessayez.");
const plus = (list: string[], value: string) => (value.trim() && !list.includes(value.trim()) ? [...list, value.trim()] : list);

export default function ProjectForm({ initial, onSubmit, onClose }: Props) {
  const { ask } = useAdmin();
  const [start] = useState(() => ({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    long_description: initial?.long_description ?? "",
    technologies: initial?.technologies ?? [],
    image_url: initial?.image_url ?? "",
    media: initial?.media ?? [],
    github_url: initial?.github_url ?? "",
    demo_url: initial?.demo_url ?? "",
    status: initial?.status ?? "completed",
    type: initial?.type ?? "personal",
  }));
  const [form, setForm] = useState(start);
  const [tech, setTech] = useState("");
  const [video, setVideo] = useState("");
  const [sending, setSending] = useState("");
  const [saving, setSaving] = useState(false);
  const [fileError, setFileError] = useState("");
  const [error, setError] = useState("");
  const asking = useRef(false);

  const set = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));
  const dirty = !!tech.trim() || !!video.trim() || JSON.stringify(form) !== JSON.stringify(start);

  const close = async () => {
    if (saving || asking.current) return;
    if (dirty || sending) {
      asking.current = true;
      const leave = await ask({ title: "Quitter sans enregistrer ?", text: "Les changements faits dans cette fiche seront perdus.", action: "Quitter" });
      asking.current = false;
      if (!leave) return;
    }
    onClose();
  };

  const sendCover = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setFileError("");
    if (!file.type.startsWith("image/")) return setFileError("La couverture doit être une image.");
    setSending("cover");
    try { set({ image_url: await send(file) }); } catch (err) { setFileError(why(err)); }
    setSending("");
  };

  const sendMedia = async (files: FileList | null) => {
    const all = Array.from(files ?? []);
    if (!all.length) return;
    setFileError("");
    setSending(`${all.length} fichier${all.length > 1 ? "s" : ""}`);
    const results = await Promise.allSettled(all.map(send));
    const urls = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const failed = results.find((r) => r.status === "rejected");
    setForm((f) => ({ ...f, media: [...f.media, ...urls] }));
    if (failed) setFileError(why(failed.reason));
    setSending("");
  };

  const addTech = (value: string) => { setForm((f) => ({ ...f, technologies: plus(f.technologies, value) })); setTech(""); };
  const addVideo = () => {
    if (!video.trim()) return;
    if (!isYouTube(video.trim())) return setFileError("Ce lien n’est pas une vidéo YouTube. Il doit commencer par https://youtube.com ou https://youtu.be.");
    setFileError("");
    setForm((f) => ({ ...f, media: plus(f.media, video) }));
    setVideo("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (video.trim() && !isYouTube(video.trim())) return addVideo();
    setSaving(true);
    setError("");
    // Ce qui est tapé sans avoir cliqué sur « Ajouter » compte aussi.
    const problem = await onSubmit({ ...form, technologies: plus(form.technologies, tech), media: plus(form.media, video) });
    if (problem) { setError(problem); setSaving(false); }
  };

  const enter = (run: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); run(); } };
  const drop = (run: (files: FileList) => void) => ({
    onDragOver: (e: React.DragEvent<HTMLElement>) => { e.preventDefault(); e.currentTarget.dataset.over = "1"; },
    onDragLeave: (e: React.DragEvent<HTMLElement>) => { delete e.currentTarget.dataset.over; },
    onDrop: (e: React.DragEvent<HTMLElement>) => { e.preventDefault(); delete e.currentTarget.dataset.over; if (!sending) run(e.dataTransfer.files); },
  });

  return (
    <Modal className="drawer" label={initial ? `Modifier ${initial.title}` : "Nouveau projet"} onClose={close}>
      <form className="sheet" onSubmit={submit}>
        <header className="sheet__top">
          <h2>{initial ? "Modifier le projet" : "Nouveau projet"}</h2>
          <button type="button" className="sheet__x" aria-label="Fermer la fiche" onClick={close}><X /></button>
        </header>

        <div className="sheet__body">
          <section>
            <label className="f"><span>Titre</span><input required maxLength={255} value={form.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <div className="duo">
              <fieldset className="f"><legend>Statut</legend>
                <div className="seg">
                  {[["completed", "Terminé"], ["in-progress", "En cours"]].map(([v, l]) => <label key={v}><input type="radio" name="status" checked={form.status === v} onChange={() => set({ status: v })} /><span>{l}</span></label>)}
                </div>
              </fieldset>
              <fieldset className="f"><legend>Type</legend>
                <div className="seg">
                  {[["personal", "Personnel"], ["academic", "Académique"]].map(([v, l]) => <label key={v}><input type="radio" name="type" checked={form.type === v} onChange={() => set({ type: v })} /><span>{l}</span></label>)}
                </div>
              </fieldset>
            </div>
            <label className="f"><span>Description courte</span>
              <textarea required rows={3} maxLength={5000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
              <small>L’accueil en montre les deux premières lignes.</small>
            </label>
            <label className="f"><span>Description complète <em>facultatif</em></span><textarea rows={6} maxLength={20000} value={form.long_description} onChange={(e) => set({ long_description: e.target.value })} /></label>
          </section>

          <section>
            <h3>Images et vidéos</h3>
            <div className="f"><span>Couverture</span>
              <label className="cover" data-full={form.image_url ? "" : undefined} {...drop(sendCover)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {form.image_url ? <img src={thumb(form.image_url, 1000)} alt="Couverture actuelle" /> : <ImagePlus aria-hidden="true" />}
                <span className="cover__txt">{sending === "cover" ? "Envoi en cours…" : form.image_url ? "Changer l’image" : "Choisir ou déposer une image"}</span>
                <input type="file" accept={IMAGES} className="sr" disabled={!!sending} onChange={(e) => { sendCover(e.target.files); e.target.value = ""; }} />
              </label>
            </div>
            <div className="f"><span>Galerie du projet</span>
              <ul className="media">
                {form.media.map((url, i) => (
                  <li key={url}>
                    {isYouTube(url) ? <span className="media__yt"><Film aria-hidden="true" /> YouTube</span>
                      : isVideoFile(url) ? <><video src={url} poster={poster(url)} muted playsInline preload="none" /><span className="media__tag"><Film aria-hidden="true" /> Vidéo</span></>
                      // eslint-disable-next-line @next/next/no-img-element
                      : <img src={thumb(url)} alt={`Image ${i + 1}`} loading="lazy" />}
                    <button type="button" aria-label={`Retirer le média ${i + 1}`} title="Retirer" onClick={() => set({ media: form.media.filter((m) => m !== url) })}><X /></button>
                  </li>
                ))}
                <li className="media__add">
                  <label {...drop(sendMedia)}>
                    <Upload aria-hidden="true" /><span>{sending && sending !== "cover" ? `Envoi de ${sending}…` : "Ajouter des fichiers"}</span>
                    <input type="file" multiple accept={`${IMAGES},${VIDEOS}`} className="sr" disabled={!!sending} onChange={(e) => { const list = new DataTransfer(); for (const f of e.target.files ?? []) list.items.add(f); e.target.value = ""; sendMedia(list.files); }} />
                  </label>
                </li>
              </ul>
              <small>Images JPG, PNG, WebP, AVIF ou GIF. Vidéos MP4, WebM ou MOV, {MAX_VIDEO_MB} Mo au plus.</small>
            </div>
            <label className="f"><span>Lien YouTube <em>facultatif</em></span>
              <span className="with"><input inputMode="url" placeholder="https://youtu.be/…" value={video} onChange={(e) => setVideo(e.target.value)} onKeyDown={enter(addVideo)} />
                <button type="button" className="b b--line" onClick={addVideo}><Plus /> Ajouter</button></span>
            </label>
            {fileError && <p role="alert" className="bad">{fileError}</p>}
          </section>

          <section>
            <h3>Technologies</h3>
            {form.technologies.length > 0 && (
              <ul className="tags">
                {form.technologies.map((t) => <li key={t}>{t}<button type="button" aria-label={`Retirer ${t}`} onClick={() => set({ technologies: form.technologies.filter((x) => x !== t) })}><X /></button></li>)}
              </ul>
            )}
            <label className="f"><span>Ajouter une technologie</span>
              <span className="with"><input maxLength={60} value={tech} onChange={(e) => setTech(e.target.value)} onKeyDown={enter(() => addTech(tech))} />
                <button type="button" className="b b--line" onClick={() => addTech(tech)}><Plus /> Ajouter</button></span>
            </label>
            <div className="hints">{TECHS.filter((t) => !form.technologies.includes(t)).map((t) => <button key={t} type="button" onClick={() => addTech(t)}>{t}</button>)}</div>
          </section>

          <section>
            <h3>Liens</h3>
            <div className="duo">
              <label className="f"><span>GitHub <em>facultatif</em></span><input type="url" placeholder="https://github.com/…" value={form.github_url} onChange={(e) => set({ github_url: e.target.value })} /></label>
              <label className="f"><span>Site ou démo <em>facultatif</em></span><input type="url" placeholder="https://…" value={form.demo_url} onChange={(e) => set({ demo_url: e.target.value })} /></label>
            </div>
          </section>
        </div>

        <footer className="sheet__foot">
          {error && <p role="alert" className="bad">{error}</p>}
          <div className="acts acts--end">
            <button type="button" className="b b--line" onClick={close}>Annuler</button>
            <button className="b" disabled={saving || !!sending || (!!initial && !dirty)}>{saving ? "Enregistrement…" : sending ? "Envoi en cours…" : initial ? "Enregistrer" : "Publier le projet"}</button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}
