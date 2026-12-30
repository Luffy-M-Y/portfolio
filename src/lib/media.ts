export const isYouTube = (url: string) => /^https?:\/\/((www|m)\.)?(youtube\.com|youtu\.be)\//.test(url);
export const isVideoFile = (url: string) => url.includes("/video/upload/") || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);

/** Petite version d'une image Cloudinary : le dashboard n'a pas besoin des originaux. */
export const thumb = (url: string, width = 480) =>
  url.includes("res.cloudinary.com") ? url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`) : url;

/** Image tirée d'une vidéo Cloudinary, prise à 10 % : la première image est souvent vide. */
export const poster = (url: string) =>
  url.includes("res.cloudinary.com") ? url.replace("/video/upload/", "/video/upload/so_10p,c_limit,w_480,q_auto,f_jpg/").replace(/\.\w+$/, ".jpg") : "";
