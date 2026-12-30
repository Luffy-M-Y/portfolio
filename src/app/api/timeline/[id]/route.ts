import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly, fail } from "@/lib/api";
import { parseId, parseTimeline } from "@/lib/validate";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Context) {
  return adminOnly(async () => {
    const id = parseId((await params).id);
    if (!id) return fail("Élément introuvable", 404);
    const t = parseTimeline(await req.json());
    const [row] = await sql`UPDATE timeline SET category = ${t.category}, title = ${t.title}, subtitle = ${t.subtitle}, year = ${t.year}, sort_order = ${t.sort_order} WHERE id = ${id} RETURNING *`;
    return row ? NextResponse.json(row) : fail("Élément introuvable", 404);
  });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  return adminOnly(async () => {
    const id = parseId((await params).id);
    if (!id) return fail("Élément introuvable", 404);
    await sql`DELETE FROM timeline WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  });
}
