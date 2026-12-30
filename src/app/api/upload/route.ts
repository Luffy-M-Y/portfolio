import { NextRequest, NextResponse } from "next/server";
import { adminOnly } from "@/lib/api";
import { signUpload } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  return adminOnly(async () => {
    const body = await req.json();
    return NextResponse.json(signUpload(body?.kind), { headers: { "Cache-Control": "no-store" } });
  });
}
