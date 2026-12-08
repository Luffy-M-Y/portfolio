import type { Project } from "@/components/ProjectCard";
import Link from "next/link";

function getYouTubeId(url: string) {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
  return match?.[1] ?? null;
}

function isYouTube(url: string) {
  return url.includes("youtube.com") || url.includes("youtu.be");
}

function isVideoFile(url: string) {
  return url.includes("/video/upload/") || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
}

export default function ProjectView({ project }: { project: Project }) {
  const media: string[] = project.media ?? [];
  const done = project.status === "completed";

  return (
    <div className="ed">
      <header className="header">
        <Link href="/" className="brand" aria-label="M-Y_DIG, accueil"><span className="brand__mark" aria-hidden="true">MY</span><span>M-Y<i>_</i>DIG</span></Link>
        <Link href="/#projets" className="pj__back">
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          Tous les projets
        </Link>
      </header>

      <main className="pj">
        <div className="wrap">
          <div className="pj__badges">
            <span className={`chip${done ? "" : " wip"}`}><i />{done ? "Terminé" : "En cours"}</span>
            <span className="chip">{project.type === "personal" ? "Projet personnel" : "Projet académique"}</span>
          </div>

          <h1 className="pj__title">{project.title}</h1>
          <p className="lead pj__lead">{project.description}</p>

          {(project.github_url || project.demo_url) && (
            <div className="pj__cta">
              {project.demo_url && (
                <a href={project.demo_url} target="_blank" rel="noopener noreferrer" className="btn btn--ink"><span>Voir la démo</span>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg></a>
              )}
              {project.github_url && (
                <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="btn btn--line"><span>Voir le code</span></a>
              )}
            </div>
          )}

          {project.image_url && (
            <div className="pj__cover">
              <img src={project.image_url} alt={project.title} />
            </div>
          )}

          <div className="pj__grid">
            <div className="pj__main">
              {project.long_description && (
                <section className="pj__card">
                  <span className="eyebrow">À propos du projet</span>
                  <p className="pj__body">{project.long_description}</p>
                </section>
              )}
              {media.length > 0 && (
                <section className="pj__card">
                  <span className="eyebrow">Galerie</span>
                  <div className="pj__media">
                    {media.map((url, i) =>
                      isYouTube(url) ? (
                        <div key={i}>
                          <iframe
                            src={`https://www.youtube.com/embed/${getYouTubeId(url)}`}
                            title={`${project.title} — vidéo ${i + 1}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : isVideoFile(url) ? (
                        <div key={i}>
                          <video src={url} controls playsInline preload="metadata" aria-label={`${project.title} — vidéo ${i + 1}`} />
                        </div>
                      ) : (
                        <div key={i}><img src={url} alt={`${project.title} — ${i + 1}`} loading="lazy" /></div>
                      )
                    )}
                  </div>
                </section>
              )}
            </div>

            <aside className="pj__side">
              <div className="pj__card">
                <span className="eyebrow">Technologies</span>
                <div className="tags">{project.technologies.map((t) => (<span key={t} className="tag">{t}</span>))}</div>
              </div>
              {project.created_at && (
                <div className="pj__card">
                  <span className="eyebrow">Date</span>
                  <span className="pj__date">{new Date(project.created_at).toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}</span>
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
