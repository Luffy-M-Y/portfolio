/** Traduit le refus de Cloudinary en une phrase qui dit quoi faire. */
function reason(message: string): string {
  if (/invalid signature/i.test(message)) return "CLOUDINARY_API_SECRET n'est pas le bon secret dans Vercel.";
  if (/api[_ ]key/i.test(message)) return "CLOUDINARY_API_KEY n'est pas la bonne clé dans Vercel.";
  if (/file size too large/i.test(message)) return "fichier trop lourd pour Cloudinary.";
  if (/format|invalid image|unsupported/i.test(message)) return "format non accepté (images : JPG, PNG, WebP, AVIF, GIF ; vidéos : MP4, WebM, MOV).";
  return `refusé par Cloudinary${message ? ` (${message.slice(0, 120)})` : ""}.`;
}

/** Envoi d'un fichier depuis l'admin : signature demandée au serveur, puis envoi direct à Cloudinary. */
export async function uploadFile(file: File, kind: "image" | "video" | "cv"): Promise<string> {
  const sign = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
  });
  if (sign.status === 401) throw new Error("Session expirée : reconnectez-vous.");
  if (!sign.ok) throw new Error("Envoi impossible pour le moment.");
  const { url, fields } = (await sign.json()) as { url: string; fields: Record<string, string> };

  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  form.append("file", file);
  const res = await fetch(url, { method: "POST", body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.secure_url) throw new Error(`« ${file.name} » : ${reason(String(data?.error?.message ?? ""))}`);
  return data.secure_url;
}
