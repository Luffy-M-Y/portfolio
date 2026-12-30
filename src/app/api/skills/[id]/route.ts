import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly, fail } from "@/lib/api";
import { parseId, parseSkill } from "@/lib/validate";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Context) {
  return adminOnly(async () => {
    const id = parseId((await params).id);
    if (!id) return fail("Compétence introuvable", 404);
    const s = parseSkill(await req.json());
    const [row] = await sql`UPDATE skills SET domain = ${s.domain}, name = ${s.name}, level = ${s.level} WHERE id = ${id} RETURNING *`;
    return row ? NextResponse.json(row) : fail("Compétence introuvable", 404);
  });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  return adminOnly(async () => {
    const id = parseId((await params).id);
    if (!id) return fail("Compétence introuvable", 404);
    await sql`DELETE FROM skills WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  });
}
