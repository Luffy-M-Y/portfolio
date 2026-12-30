import { createHash } from "node:crypto";
import sql from "@/lib/db";

const MAX_ATTEMPTS = 5;

// Vercel fixe lui-même x-forwarded-for : un visiteur ne peut pas le falsifier. L'adresse est hachée avant d'être gardée.
function clientKey(headers: Headers): string {
  const ip = (headers.get("x-forwarded-for")?.split(",")[0] ?? headers.get("x-real-ip") ?? "inconnue").trim();
  // En IPv6, une même connexion dispose de tout un bloc /64.
  const block = ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
  return createHash("sha256").update(`${process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET}:${block}`).digest("hex");
}

/** Compte l'essai AVANT de vérifier le mot de passe, pour que des essais simultanés ne passent pas entre les mailles. */
export async function allowAttempt(headers: Headers): Promise<boolean> {
  await sql`CREATE TABLE IF NOT EXISTS login_attempts (ip_hash CHAR(64) PRIMARY KEY, attempts INT NOT NULL, window_start TIMESTAMPTZ NOT NULL)`;
  await sql`DELETE FROM login_attempts WHERE window_start < NOW() - INTERVAL '15 minutes'`;
  const [row] = await sql`
    INSERT INTO login_attempts (ip_hash, attempts, window_start) VALUES (${clientKey(headers)}, 1, NOW())
    ON CONFLICT (ip_hash) DO UPDATE SET attempts = login_attempts.attempts + 1
    RETURNING attempts
  `;
  return Number(row.attempts) <= MAX_ATTEMPTS;
}

export async function clearAttempts(headers: Headers) {
  await sql`DELETE FROM login_attempts WHERE ip_hash = ${clientKey(headers)}`;
}
