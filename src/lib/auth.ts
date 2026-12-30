import { createHash } from "node:crypto";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { allowAttempt, clearAttempts } from "@/lib/rate-limit";

class TooManyAttempts extends CredentialsSignin {
  code = "trop-de-tentatives";
}

// L'empreinte vit dans les variables d'environnement, jamais dans le dépôt (il est public).
// Elle est acceptée telle quelle ou en base64 (les « $ » sont parfois abîmés dans un fichier .env).
function adminHash(): string | null {
  const raw = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!raw) return null;
  const hash = raw.startsWith("$2") ? raw : Buffer.from(raw, "base64").toString("utf8").trim();
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash) ? hash : null;
}

// Change dès que le mot de passe ou l'adresse admin change : les anciennes sessions deviennent invalides.
function sessionKey(): string | null {
  const hash = adminHash();
  const email = process.env.ADMIN_EMAIL;
  return hash && email ? createHash("sha256").update(`${email}:${hash}`).digest("hex").slice(0, 32) : null;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const { email, password } = credentials ?? {};
        if (typeof email !== "string" || typeof password !== "string" || !email || !password) return null;

        const hash = adminHash();
        if (!hash) {
          console.error("ADMIN_PASSWORD_HASH est absente ou invalide : connexion impossible.");
          return null;
        }
        if (!(await allowAttempt(request.headers))) throw new TooManyAttempts();

        // Le mot de passe est toujours vérifié, pour ne pas révéler par le temps de réponse si l'adresse est bonne.
        const passwordOk = await bcrypt.compare(password, hash);
        const emailOk = email.trim().toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase();
        if (!passwordOk || !emailOk) return null;

        await clearAttempts(request.headers);
        return { id: "1", email: process.env.ADMIN_EMAIL, name: "Admin" };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      const key = sessionKey();
      if (!key) return null;
      if (user) return { ...token, key };
      return token.key === key ? token : null;
    },
  },
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
});
