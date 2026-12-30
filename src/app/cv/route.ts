import sql from "@/lib/db";

export const dynamic = "force-dynamic";

const notFound = () => new Response("CV indisponible", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** Cloudinary garde le CV sans extension : on le renvoie ici comme un vrai PDF, avec un nom lisible. */
export async function GET() {
  try {
    const [row] = await sql`SELECT value FROM settings WHERE key = 'cv_url'`;
    const url = typeof row?.value === "string" ? row.value : "";
    if (!url.startsWith("https://res.cloudinary.com/")) return notFound();

    const file = await fetch(url, { cache: "no-store", redirect: "error" });
    if (!file.ok || !file.body) return notFound();
    return new Response(file.body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="CV_Manasse_YAMEOGO.pdf"',
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch (error) {
    console.error("CV :", error);
    return notFound();
  }
}
