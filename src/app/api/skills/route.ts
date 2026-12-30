import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly, fail } from "@/lib/api";
import { parseSkill } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await sql`SELECT * FROM skills ORDER BY domain, id`;
    return NextResponse.json(rows);
  } catch {
    return fail("Erreur serveur", 500);
  }
}

export async function POST(req: NextRequest) {
  return adminOnly(async () => {
    const s = parseSkill(await req.json());
    const [row] = await sql`INSERT INTO skills (domain, name, level) VALUES (${s.domain}, ${s.name}, ${s.level}) RETURNING *`;
    return NextResponse.json(row, { status: 201 });
  });
}
