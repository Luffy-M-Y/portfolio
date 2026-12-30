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
  if (!res.ok || !data?.secure_url) throw new Error(`Envoi de « ${file.name} » refusé par Cloudinary.`);
  return data.secure_url;
}
