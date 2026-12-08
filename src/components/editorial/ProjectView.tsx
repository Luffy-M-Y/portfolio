import type { Project } from "@/components/ProjectCard";
import Link from "next/link";

function getYouTubeId(url: string) {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
  return match?.[1] ?? null;
}

function isYouTube(url: string) {
  return url.includes("youtube.com") || url.includes("youtu.be");
}

export default function ProjectView({ project }: { project: Project }) {
  const media: string[] = project.media ?? [];
  const done = project.status === "completed";

  return (
    <div className="ed">
      <header className="header">
        <Link href="/" className="brand" aria-label="M-Y_DIG, accueil">M-Y<i>_</i>DIG</Link>
        <Link href="/#projets" className="back" data-hover>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          <span>Tous les projets</span>
        </Link>
      </header>

      <main className="pj">
        <div className="pj__badges">
          <span className="chip" style={{ color: done ? "var(--done)" : "var(--wip)" }}>{done ? "Terminé" : "En cours"}</span>
          <span className="chip">{project.type === "personal" ? "Personnel" : "Académique"}</span>
        </div>

        <h1 className="pj__title">{project.title}</h1>
        <p className="pj__lead">{project.description}</p>

        {(project.github_url || project.demo_url) && (
          <div className="pj__cta">
            {project.demo_url && (
              <a href={project.demo_url} target="_blank" rel="noopener noreferrer" className="btn btn--light"><span>Voir la démo</span></a>
            )}
            {project.github_url && (
              <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="btn btn--ghost"><span>Voir le code</span></a>
            )}
          </div>
        )}

        {project.image_url && (
          <div className="pj__cover">
            <img src={project.image_url} alt={project.title} />
          </div>
        )}

        <div className="pj__grid">
          <div>
            {project.long_description && (
              <section>
                <span className="label"><i>(01)</i> À propos du projet</span>
                <p className="pj__body">{project.long_description}</p>
              </section>
            )}

            {media.length > 0 && (
              <section style={{ marginTop: project.long_description ? 64 : 0 }}>
                <span className="label"><i>(02)</i> Galerie</span>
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
                    ) : (
                      <div key={i}>
                        <img src={url} alt={`${project.title} — ${i + 1}`} loading="lazy" />
                      </div>
                    )
                  )}
                </div>
              </section>
            )}
          </div>

          <aside className="pj__side">
            <div>
              <span className="label">Technologies</span>
              <div className="pj__badges" style={{ margin: 0 }}>
                {project.technologies.map((tech) => (<span key={tech} className="chip">{tech}</span>))}
              </div>
            </div>
            {project.created_at && (
              <div>
                <span className="label">Date</span>
                <span className="pj__date">
                  {new Date(project.created_at).toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}
                </span>
              </div>
            )}
          </aside>
        </div>
      </main>
      <div className="grain" aria-hidden="true" />
    </div>
  );
}
