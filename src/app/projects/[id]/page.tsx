import sql from "@/lib/db";
import { notFound } from "next/navigation";
import type { Project } from "@/components/ProjectCard";
import { parseId } from "@/lib/validate";
import ProjectView from "@/components/scene/ProjectView";

export const revalidate = 0;

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const [project] = await sql`SELECT * FROM projects WHERE id = ${id}` as Project[];
  if (!project) notFound();
  return <ProjectView project={project} />;
}

