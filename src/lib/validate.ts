// Contrôle de tout ce qui entre dans la base. Rien ici ne dépend du navigateur : le serveur ne lui fait pas confiance.
export class InvalidInput extends Error {}

const CLOUDS = [process.env.CLOUDINARY_CLOUD_NAME, "injaxhrz"].filter(Boolean);
const YOUTUBE = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];

type Body = Record<string, unknown>;

function asBody(value: unknown): Body {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new InvalidInput("Requête invalide");
  return value as Body;
}

function text(value: unknown, label: string, max: number, required = false): string {
  if (value === null || value === undefined) value = "";
  if (typeof value !== "string") throw new InvalidInput(`${label} : texte attendu`);
  const clean = value.trim();
  if (required && !clean) throw new InvalidInput(`${label} : champ obligatoire`);
  if (clean.length > max) throw new InvalidInput(`${label} : ${max} caractères au plus`);
  return clean;
}

function url(value: unknown, label: string): URL | null {
  const raw = text(value, label, 2000);
  if (!raw) return null;
  let parsed: URL;
  try { parsed = new URL(raw); } catch { throw new InvalidInput(`${label} : lien invalide`); }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new InvalidInput(`${label} : lien http(s) attendu`);
  if (parsed.username || parsed.password) throw new InvalidInput(`${label} : lien invalide`);
  return parsed;
}

const link = (value: unknown, label: string) => url(value, label)?.href ?? "";

const isCloudinary = (u: URL) =>
  u.protocol === "https:" && u.hostname === "res.cloudinary.com" && CLOUDS.includes(u.pathname.split("/")[1]);

function file(value: unknown, label: string, youtube = false): string {
  const parsed = url(value, label);
  if (!parsed) return "";
  if (isCloudinary(parsed) || (youtube && YOUTUBE.includes(parsed.hostname))) return parsed.href;
  throw new InvalidInput(`${label} : seuls vos fichiers Cloudinary${youtube ? " et YouTube" : ""} sont acceptés`);
}

function list<T>(value: unknown, label: string, max: number, each: (item: unknown) => T): T[] {
  if (value === null || value === undefined) return [];
  if (!Array.isArray(value) || value.length > max) throw new InvalidInput(`${label} : ${max} éléments au plus`);
  return value.map(each);
}

function oneOf(value: unknown, label: string, allowed: string[]): string {
  if (typeof value !== "string" || !allowed.includes(value)) throw new InvalidInput(`${label} : valeur inconnue`);
  return value;
}

export function parseId(value: string): number | null {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

export function parseProject(input: unknown) {
  const b = asBody(input);
  return {
    title: text(b.title, "Titre", 255, true),
    description: text(b.description, "Description courte", 5000, true),
    long_description: text(b.long_description, "Description complète", 20000),
    technologies: list(b.technologies, "Technologies", 40, (t) => text(t, "Technologie", 60, true)),
    image_url: file(b.image_url, "Image de couverture"),
    media: list(b.media, "Médias", 40, (m) => file(m, "Média", true)).filter(Boolean),
    github_url: link(b.github_url, "Lien GitHub"),
    demo_url: link(b.demo_url, "Lien démo"),
    status: oneOf(b.status, "Statut", ["completed", "in-progress"]),
    type: oneOf(b.type, "Type", ["personal", "academic"]),
  };
}

export function parseSkill(input: unknown) {
  const b = asBody(input);
  return {
    domain: text(b.domain, "Domaine", 100, true),
    name: text(b.name, "Nom", 100, true),
    level: text(b.level, "Niveau", 50, true),
  };
}

export function parseTimeline(input: unknown) {
  const b = asBody(input);
  const order = Number(b.sort_order ?? 0);
  if (!Number.isInteger(order) || Math.abs(order) > 100000) throw new InvalidInput("Ordre : nombre entier attendu");
  return {
    category: text(b.category, "Catégorie", 100, true),
    title: text(b.title, "Titre", 255, true),
    subtitle: text(b.subtitle, "Sous-titre", 2000) || null,
    year: text(b.year, "Année", 20) || null,
    sort_order: order,
  };
}

export function parseSetting(input: unknown) {
  const b = asBody(input);
  const key = oneOf(b.key, "Réglage", ["cv_url", "bio", "email", "github_url", "available"]);
  if (key === "cv_url") return { key, value: file(b.value, "CV") };
  if (key === "github_url") return { key, value: link(b.value, "Lien GitHub") };
  if (key === "email") {
    const value = text(b.value, "Email", 254);
    if (value && !/^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(value)) throw new InvalidInput("Email : adresse invalide");
    return { key, value };
  }
  return { key, value: text(b.value, "Texte", 5000) };
}
