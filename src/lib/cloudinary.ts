import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function uploadImage(base64: string): Promise<string> {
  if (!process.env.CLOUDINARY_API_SECRET) throw new Error("Variables Cloudinary manquantes");
  const result = await cloudinary.uploader.upload(base64, {
    folder: "portfolio",
  });
  return result.secure_url;
}

export async function deleteImage(url: string) {
  const publicId = url.split("/").slice(-2).join("/").replace(/\.[^/.]+$/, "");
  await cloudinary.uploader.destroy(publicId);
}
