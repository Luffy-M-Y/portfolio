import type { Project } from "@/components/ProjectCard";
import WeaveLink, { WeaveGate } from "./WeaveLink";
import TiltCover from "./TiltCover";
import Letters from "./Letters";
import TextMotion from "./TextMotion";

function getYouTubeId(url: string) {
  return url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1] ?? null;
}
const isVideoFile = (url: string) => url.includes("/video/upload/") || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
const BANDS = ["#ffc62b", "#d3f0e2", "#ff9a7d", "#2c3be0"];

/* L'introduction garde les premières phrases ; le texte complet est plus bas. */
function intro(text: string) {
  if (text.length <= 220) return text;
  let out = "";
  for (const s of text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? []) {
    if (out && (out + s).length > 220) break;
    out += s;
  }
  return out.trim() || text;
}

export default function ProjectView({ project }: { project: Project }) {
  const media: string[] = project.media ?? [];
  const added = project.created_at ? new Date(project.created_at) : null;
  return (
    <div className="pf pj" style={{ ["--band" as string]: BANDS[project.id % BANDS.length] }}>
      <WeaveGate />
      <TextMotion />
      <header className="head">
        <div className="wrap head__row">
          <WeaveLink href="/" className="brand" aria-label="M-Y_DIG, accueil">M-Y_DIG</WeaveLink>
          <WeaveLink href="/#projets" className="pj__back">
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Tous les projets
          </WeaveLink>
        </div>
      </header>

      <main>
        <div className="wrap pj__top pj__intro">
          <h1 className="kin" data-in><Letters text={project.title} /></h1>
          <div>
            <p className="big">{intro(project.description)}</p>
            {(project.demo_url || project.github_url) && (
              <div className="acts">
                {project.demo_url && <a href={project.demo_url} target="_blank" rel="noopener noreferrer" className="btn">Voir la démo <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg></a>}
                {project.github_url && <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="btn btn--line">Voir le code</a>}
              </div>
            )}
          </div>
        </div>

        {project.image_url
          ? <div className="pj__stage"><div className="wrap"><TiltCover src={project.image_url} alt={`Aperçu de ${project.title}`} /></div></div>
          : <div style={{ height: 60 }} />}
        <div className="selvage" aria-hidden="true" />

        <div className="wrap pj__body">
          <section className="pj__text">
            <h2 className="kin" data-in><Letters text="Le projet" /></h2>
            <p>{project.long_description || project.description}</p>
          </section>
          <dl className="pj__facts">
            <div><dt>Statut</dt><dd>{project.status === "completed" ? "Terminé" : "En cours"}</dd></div>
            <div><dt>Cadre</dt><dd>{project.type === "personal" ? "Projet personnel" : "Projet académique"}</dd></div>
            {project.technologies.length > 0 && <div><dt>Technologies</dt><dd>{project.technologies.join(", ")}</dd></div>}
            {added && !isNaN(added.getTime()) && <div><dt>Ajouté en</dt><dd>{added.toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}</dd></div>}
          </dl>
        </div>

        {media.length > 0 && (
          <section className="wrap" aria-label="Images et vidéos">
            <div className="pj__media">
              {media.map((url, i) => {
                const yt = getYouTubeId(url);
                return (
                  <div key={i} data-in="flip">
                    {yt ? <iframe src={`https://www.youtube.com/embed/${yt}`} title={`${project.title}, vidéo ${i + 1}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                      : isVideoFile(url) ? <video src={url} controls playsInline preload="metadata" aria-label={`${project.title}, vidéo ${i + 1}`} />
                      : <img src={url} alt={`${project.title}, image ${i + 1}`} loading="lazy" />}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
