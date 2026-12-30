import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import sql, { initDB } from "@/lib/db";
import type { Project } from "@/components/ProjectCard";
import type { Settings, Skill, TimelineItem } from "@/app/page";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!(await auth())?.user) redirect("/admin/login");
  await initDB();
  const [projects, skills, timeline, rows] = await Promise.all([
    sql`SELECT * FROM projects ORDER BY created_at DESC`,
    sql`SELECT * FROM skills ORDER BY domain, id`,
    sql`SELECT * FROM timeline ORDER BY category, sort_order, id`,
    sql`SELECT key, value FROM settings`,
  ]);
  const settings: Settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return (
    <Dashboard
      projects={JSON.parse(JSON.stringify(projects)) as Project[]}
      skills={skills as Skill[]}
      timeline={timeline as TimelineItem[]}
      settings={settings}
    />
  );
}
