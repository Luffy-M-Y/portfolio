import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { InvalidInput } from "@/lib/validate";

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Toute écriture passe par ici : session admin obligatoire, entrées refusées en 400, détails d'erreur jamais envoyés. */
export async function adminOnly(run: () => Promise<Response>): Promise<Response> {
  const session = await auth();
  if (!session?.user) return fail("Non autorisé", 401);
  try {
    return await run();
  } catch (error) {
    if (error instanceof InvalidInput) return fail(error.message, 400);
    if (error instanceof SyntaxError) return fail("Requête illisible", 400);
    console.error(error);
    return fail("Erreur serveur", 500);
  }
}
