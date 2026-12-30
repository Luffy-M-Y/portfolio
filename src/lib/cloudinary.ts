import { v2 as cloudinary } from "cloudinary";
import { InvalidInput } from "@/lib/validate";

// Le navigateur envoie le fichier directement à Cloudinary, mais seulement avec une signature
// délivrée ici à l'admin connecté. Elle fixe le dossier et les formats, et expire au bout d'une heure.
const KINDS = {
  image: { resource: "image", params: { folder: "portfolio", allowed_formats: "jpg,png,webp,avif,gif" } },
  video: { resource: "video", params: { folder: "portfolio", allowed_formats: "mp4,webm,mov,m4v" } },
  cv: { resource: "raw", params: { public_id: "CV_Manasse_YAMEOGO", overwrite: "true", invalidate: "true" } },
} as const;

export function signUpload(kind: unknown) {
  if (typeof kind !== "string" || !Object.hasOwn(KINDS, kind)) throw new InvalidInput("Type de fichier inconnu");
  // Un espace collé par erreur avec la clé suffit à rendre la signature fausse.
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim(), key = process.env.CLOUDINARY_API_KEY?.trim(), secret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloud || !key || !secret) throw new Error("Variables Cloudinary manquantes");

  const { resource, params } = KINDS[kind as keyof typeof KINDS];
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud}/${resource}/upload`,
    fields: { ...signed, api_key: key, signature: cloudinary.utils.api_sign_request(signed, secret) },
  };
}
