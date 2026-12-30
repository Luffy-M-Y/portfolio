import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly, fail } from "@/lib/api";
import { parseTimeline } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await sql`SELECT * FROM timeline ORDER BY category, sort_order, id`;
    return NextResponse.json(rows);
  } catch {
    return fail("Erreur serveur", 500);
  }
}

export async function POST(req: NextRequest) {
  return adminOnly(async () => {
    const t = parseTimeline(await req.json());
    const [row] = await sql`INSERT INTO timeline (category, title, subtitle, year, sort_order) VALUES (${t.category}, ${t.title}, ${t.subtitle}, ${t.year}, ${t.sort_order}) RETURNING *`;
    return NextResponse.json(row, { status: 201 });
  });
}
