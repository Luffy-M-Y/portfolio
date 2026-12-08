import sql from "@/lib/db";
import { notFound } from "next/navigation";
import type { Project } from "@/components/ProjectCard";
import ProjectView from "@/components/editorial/ProjectView";

export const revalidate = 0;

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project] = await sql`SELECT * FROM projects WHERE id = ${id}` as Project[];
  if (!project) notFound();
  return <ProjectView project={project} />;
}

