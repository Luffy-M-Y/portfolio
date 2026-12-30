import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly, fail } from "@/lib/api";
import { parseProject } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projects = await sql`SELECT * FROM projects ORDER BY created_at DESC`;
    return NextResponse.json(projects);
  } catch {
    return fail("Erreur serveur", 500);
  }
}

export async function POST(req: NextRequest) {
  return adminOnly(async () => {
    const p = parseProject(await req.json());
    const [project] = await sql`
      INSERT INTO projects (title, description, long_description, technologies, image_url, media, github_url, demo_url, status, type)
      VALUES (${p.title}, ${p.description}, ${p.long_description}, ${p.technologies}, ${p.image_url}, ${p.media}, ${p.github_url}, ${p.demo_url}, ${p.status}, ${p.type})
      RETURNING *
    `;
    return NextResponse.json(project, { status: 201 });
  });
}
