import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly, fail } from "@/lib/api";
import { parseId, parseProject } from "@/lib/validate";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const id = parseId((await params).id);
    const [project] = id ? await sql`SELECT * FROM projects WHERE id = ${id}` : [];
    return project ? NextResponse.json(project) : fail("Projet introuvable", 404);
  } catch {
    return fail("Erreur serveur", 500);
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  return adminOnly(async () => {
    const id = parseId((await params).id);
    if (!id) return fail("Projet introuvable", 404);
    const p = parseProject(await req.json());
    const [project] = await sql`
      UPDATE projects SET
        title = ${p.title}, description = ${p.description}, long_description = ${p.long_description},
        technologies = ${p.technologies}, image_url = ${p.image_url}, media = ${p.media},
        github_url = ${p.github_url}, demo_url = ${p.demo_url}, status = ${p.status}, type = ${p.type}, updated_at = NOW()
      WHERE id = ${id} RETURNING *
    `;
    return project ? NextResponse.json(project) : fail("Projet introuvable", 404);
  });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  return adminOnly(async () => {
    const id = parseId((await params).id);
    if (!id) return fail("Projet introuvable", 404);
    await sql`DELETE FROM projects WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  });
}
