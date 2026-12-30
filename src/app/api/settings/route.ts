import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { adminOnly } from "@/lib/api";
import { parseSetting } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await sql`SELECT * FROM settings`;
    const settings = Object.fromEntries((rows as { key: string; value: string }[]).map((r) => [r.key, r.value]));
    return NextResponse.json(settings);
  } catch {
    return NextResponse.json({}, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return adminOnly(async () => {
    const { key, value } = parseSetting(await req.json());
    await sql`INSERT INTO settings (key, value) VALUES (${key}, ${value}) ON CONFLICT (key) DO UPDATE SET value = ${value}`;
    return NextResponse.json({ success: true });
  });
}
