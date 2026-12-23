import { Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { LAND_BITS, LAND_H, LAND_W } from "./landmask";

/* Les fils du tissu. Les mêmes mailles prennent tour à tour chaque forme. */
export const THREAD = {
  indigo: "#2433d6",
  nuit: "#141a5c",
  ciel: "#8fb4ff",
  blanc: "#ffffff",
  soleil: "#ffc21a",
  rouge: "#f03a2e",
  vert: "#12a06a",
  rose: "#ff8fb0",
};

export const FORMS = 6; // 0 tissu, 1 galerie, 2 globe, 3 spirale, 4 tours, 5 arobase
export const TEX_W = 128;

export type Formations = {
  data: Float32Array;   // pour chaque forme : position+taille, orientation, couleur
  rows: number;         // lignes de texture par couche
  meta: Float32Array;   // hasard, hasard, retard de tissage, numéro de tour
  count: number;
  towers: number;
};

type Put = (form: number, i: number, p: Vector3, s: number, q: Quaternion, c: Color) => void;

const Z = new Vector3(0, 0, 1);
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* Dessine un texte et renvoie une grille de cases pleines / vides. */
function textMask(text: string, cols: number, rows: number, fontFamily: string, fill = 0.8) {
  const k = 8;
  const cv = document.createElement("canvas");
  cv.width = cols * k; cv.height = rows * k;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  let size = rows * k * fill;
  g.font = `800 ${size}px ${fontFamily}`;
  const w = g.measureText(text).width;
  const max = cols * k * 0.88;
  if (w > max) size *= max / w;
  g.font = `800 ${size}px ${fontFamily}`;
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  const m = g.measureText(text);
  const y = cv.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  g.fillText(text, cv.width / 2, y);
  const px = g.getImageData(0, 0, cv.width, cv.height).data;
  return (c: number, r: number) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
    let sum = 0;
    for (let yy = 1; yy < k; yy += 2) for (let xx = 1; xx < k; xx += 2) sum += px[((r * k + yy) * cv.width + c * k + xx) * 4 + 3];
    return sum / 16 / 255 > 0.5;
  };
}

export function buildFormations(o: { cols: number; rows: number; word: string; font: string; levels: number[] }): Formations {
  const { cols, rows } = o;
  const N = cols * rows;
  const texRows = Math.ceil(N / TEX_W);
  const data = new Float32Array(TEX_W * texRows * 4 * 3 * FORMS);
  const meta = new Float32Array(N * 4);
  const layer = TEX_W * texRows * 4;
  const put: Put = (f, i, p, s, q, c) => {
    let k = layer * (f * 3) + i * 4;
    data[k] = p.x; data[k + 1] = p.y; data[k + 2] = p.z; data[k + 3] = s;
    k += layer; data[k] = q.x; data[k + 1] = q.y; data[k + 2] = q.z; data[k + 3] = q.w;
    k += layer; data[k] = c.r; data[k + 1] = c.g; data[k + 2] = c.b; data[k + 3] = 1;
  };
  const col = Object.fromEntries(Object.entries(THREAD).map(([k, v]) => [k, new Color(v)])) as Record<keyof typeof THREAD, Color>;

  cloth(put, cols, rows, o, col, meta);
  gallery(put, N, col);
  globe(put, N, col);
  helix(put, N, col);
  towers(put, N, o.levels, col, meta);
  at(put, N, o.font, col);

  return { data, rows: texRows, meta, count: N, towers: o.levels.length };
}

/* 0. Le tissu : armure toile, un fil dessus, un fil dessous, avec le nom en relief. */
function cloth(put: Put, cols: number, rows: number, o: { word: string; font: string }, c: Record<string, Color>, meta: Float32Array) {
  const mask = textMask(o.word, cols, rows, o.font, 0.62);
  const flat = new Quaternion();
  const turned = new Quaternion().setFromAxisAngle(Z, Math.PI / 2);
  const p = new Vector3();
  // Rayures de chaîne : bandes de largeurs inégales, comme sur un pagne tissé.
  const pattern = [
    ["indigo", 7], ["blanc", 1], ["indigo", 1], ["blanc", 3], ["ciel", 2], ["blanc", 3], ["indigo", 1], ["blanc", 1], ["indigo", 7], ["nuit", 2],
  ] as const;
  const stripes: string[] = [];
  while (stripes.length < cols) for (const [name, w] of pattern) for (let k = 0; k < w; k++) stripes.push(name);
  for (let r = 0; r < rows; r++) for (let x = 0; x < cols; x++) {
    const i = r * cols + x;
    const over = (r + x) % 2 === 0;
    const letter = mask(x, r);
    p.set(x - (cols - 1) / 2, (rows - 1) / 2 - r, letter ? 1.5 : 0);
    const edge = r < 2 || r >= rows - 2;
    const color = letter ? c.soleil : edge ? c.rouge : over ? (r % 12 < 1 ? c.rouge : c.nuit) : c[stripes[x]];
    // Ombre portée des lettres, peinte dans le fil.
    const near = !letter && (mask(x - 1, r - 1) || mask(x, r - 1) || mask(x - 1, r)), far = !letter && !near && mask(x - 2, r - 2);
    put(0, i, p, letter ? 1.12 : 1, over ? flat : turned, near ? color.clone().multiplyScalar(0.42) : far ? color.clone().multiplyScalar(0.68) : color);
    meta[i * 4] = hash(i); meta[i * 4 + 1] = hash(i + 0.37);
    // Tissage ligne par ligne, la navette part une fois à droite, une fois à gauche.
    const along = r % 2 ? 1 - x / cols : x / cols;
    meta[i * 4 + 2] = (r / rows) * 0.72 + along * 0.28;
    meta[i * 4 + 3] = -1;
  }
}

/* 1. La galerie : deux ceintures tissées qui tournent autour des projets. */
function gallery(put: Put, N: number, c: Record<string, Color>) {
  const half = Math.floor(N / 2);
  const p = new Vector3(), q = new Quaternion(), e = new Euler(), spin = new Quaternion();
  const across = 8;
  for (let i = 0; i < N; i++) {
    const top = i < half;
    const k = top ? i : i - half;
    const n = top ? half : N - half;
    const around = Math.floor(n / across);
    const a = (Math.floor(k / across) / around) * Math.PI * 2;
    const j = k % across;
    const R = Math.floor(half / across) / (Math.PI * 2);
    p.set(Math.sin(a) * R, (top ? 1 : -1) * (R * 0.34 + j * 1.02), Math.cos(a) * R);
    q.setFromEuler(e.set(0, a, 0));
    const over = (Math.floor(k / across) + j) % 2 === 0;
    if (!over) q.multiply(spin.setFromAxisAngle(Z, Math.PI / 2));
    const color = j === 0 || j === across - 1 ? c.rouge : over ? c.indigo : j % 5 === 2 ? c.vert : j % 5 < 2 ? c.blanc : c.nuit;
    put(1, i, p, 1.04, q, color);
  }
}

/* 2. Le globe : terres en relief, Burkina Faso en rouge. */
function globe(put: Put, N: number, c: Record<string, Color>) {
  const bits = atob(LAND_BITS);
  const land = (lat: number, lon: number) => {
    const x = Math.min(LAND_W - 1, Math.floor(((lon + 180) / 360) * LAND_W));
    const y = Math.min(LAND_H - 1, Math.floor(((90 - lat) / 180) * LAND_H));
    const k = y * LAND_W + x;
    return (bits.charCodeAt(k >> 3) >> (k & 7)) & 1;
  };
  const home = dir(12.2, -1.6);
  const p = new Vector3(), n = new Vector3(), q = new Quaternion(), tw = new Quaternion();
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N;
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const r = Math.sqrt(1 - y * y);
    n.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = (Math.atan2(n.x, n.z) * 180) / Math.PI;
    const isLand = land(lat, lon) === 1;
    const near = n.dot(home) > Math.cos((3.6 * Math.PI) / 180);
    const R = near ? 26.6 : isLand ? 25 : 24;
    p.copy(n).multiplyScalar(R);
    q.setFromUnitVectors(Z, n).multiply(tw.setFromAxisAngle(Z, i % 2 ? Math.PI / 2 : 0));
    const africa = lat < 36 && lat > -35 && lon > -18 && lon < 50;
    put(2, i, p, near ? 1.5 : isLand ? 1.12 : 0.5, q, near ? c.rouge : isLand ? (africa ? c.soleil : i % 3 ? c.vert : c.indigo) : c.ciel);
  }
}
export function dir(lat: number, lon: number) {
  const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
  return new Vector3(Math.sin(lo) * Math.cos(la), Math.sin(la), Math.cos(lo) * Math.cos(la));
}

/* 3. La spirale : deux rubans tissés qui montent, étape après étape. */
function helix(put: Put, N: number, c: Record<string, Color>) {
  const across = 12, half = Math.floor(N / 2);
  const p = new Vector3(), n = new Vector3(), t = new Vector3(), b = new Vector3(), q = new Quaternion(), tw = new Quaternion(), m = new Matrix4();
  for (let i = 0; i < N; i++) {
    const second = i >= half;
    const k = second ? i - half : i;
    const len = Math.ceil((second ? N - half : half) / across);
    const u = Math.floor(k / across) / len;
    const j = k % across;
    const a = u * Math.PI * 2 * 3.1 + (second ? Math.PI : 0);
    const R = 13;
    n.set(Math.cos(a), 0, Math.sin(a));
    t.set(-Math.sin(a) * R * Math.PI * 6.2, 92, Math.cos(a) * R * Math.PI * 6.2).normalize();
    b.crossVectors(n, t).normalize();
    p.copy(n).multiplyScalar(R).addScaledVector(b, (j - (across - 1) / 2) * 1.02);
    p.y += (u - 0.5) * 92;
    q.setFromRotationMatrix(m.makeBasis(t, new Vector3().crossVectors(n, t).normalize(), n));
    const over = (Math.floor(k / across) + j) % 2 === 0;
    if (!over) q.multiply(tw.setFromAxisAngle(Z, Math.PI / 2));
    const edge = j === 0 || j === across - 1;
    const color = second ? (edge ? c.blanc : over ? c.rouge : j % 4 < 2 ? c.soleil : c.rose) : (edge ? c.blanc : over ? c.indigo : j % 4 < 2 ? c.ciel : c.vert);
    put(3, i, p, 1.08, q, color);
  }
}

/* 4. Les tours : une par compétence, la hauteur suit le niveau. */
function towers(put: Put, N: number, levels: number[], c: Record<string, Color>, meta: Float32Array) {
  const T = Math.max(1, levels.length);
  const side = Math.ceil(Math.sqrt(T));
  const foot = 4;
  const gap = 7.4;
  const depth = Math.ceil(T / side);
  const unit = Math.max(2, Math.min(8, Math.floor((N * 0.62) / (foot * foot * Math.max(1, levels.reduce((a, b) => a + b, 0))))));
  const p = new Vector3();
  const up = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
  const q = new Quaternion(), tw = new Quaternion();
  const palette = [c.indigo, c.soleil, c.blanc, c.vert, c.nuit];
  let i = 0;
  levels.forEach((lv, k) => {
    const cx = ((k % side) - (side - 1) / 2) * gap;
    const cz = (Math.floor(k / side) - (depth - 1) / 2) * gap;
    for (let h = 0; h < lv * unit; h++) for (let a = 0; a < foot; a++) for (let b = 0; b < foot; b++) {
      if (i >= N) return;
      p.set(cx + (a - (foot - 1) / 2) * 1.03, h * 0.98 + 0.8, cz + (b - (foot - 1) / 2) * 1.03);
      q.copy(up); if ((a + b + h) % 2) q.multiply(tw.setFromAxisAngle(Z, Math.PI / 2));
      const top = h >= lv * unit - 1;
      put(4, i, p, 1.02, q, top ? c.rouge : palette[(k + (h % 5 === 4 ? 2 : 0)) % palette.length]);
      meta[i * 4 + 3] = k;
      i++;
    }
  });
  // Le reste devient le tapis sous les tours.
  const rest = N - i;
  const w = Math.max(1, Math.ceil(Math.sqrt(rest)));
  for (let k = 0; i < N; i++, k++) {
    const x = k % w, z = Math.floor(k / w);
    p.set((x - (w - 1) / 2) * 1.03, 0, (z - (w - 1) / 2) * 1.03);
    const over = (x + z) % 2 === 0;
    q.copy(up); if (!over) q.multiply(tw.setFromAxisAngle(Z, Math.PI / 2));
    put(4, i, p, 1.02, q, over ? c.nuit : x % 9 < 2 ? c.blanc : c.indigo);
  }
}

/* 5. L'arobase : plusieurs épaisseurs de mailles, entourée d'un anneau. */
function at(put: Put, N: number, font: string, c: Record<string, Color>) {
  const G = 46;
  const mask = textMask("@", G, G, font, 0.98);
  const cells: [number, number][] = [];
  for (let r = 0; r < G; r++) for (let x = 0; x < G; x++) if (mask(x, r)) cells.push([x, r]);
  const layers = Math.max(2, Math.min(7, Math.floor((N * 0.86) / Math.max(1, cells.length))));
  const p = new Vector3(), q = new Quaternion(), tw = new Quaternion();
  let i = 0;
  for (let l = 0; l < layers; l++) for (const [x, r] of cells) {
    if (i >= N) break;
    p.set(x - (G - 1) / 2, (G - 1) / 2 - r, (l - (layers - 1) / 2) * 1.02);
    q.identity(); if ((x + r + l) % 2) q.setFromAxisAngle(Z, Math.PI / 2);
    const face = l === 0 || l === layers - 1;
    put(5, i, p, 1.04, q, face ? ((x + r) % 2 ? c.soleil : c.blanc) : l % 2 ? c.rouge : c.rose);
    i++;
  }
  const rest = N - i;
  for (let k = 0; i < N; i++, k++) {
    const a = (k / rest) * Math.PI * 2;
    const R = 29 + (k % 3) * 1.1;
    p.set(Math.cos(a) * R, Math.sin(a * 3) * 0.6, Math.sin(a) * R);
    q.setFromEuler(new Euler(0, -a - Math.PI / 2, 0)).multiply(tw.setFromAxisAngle(Z, k % 2 ? Math.PI / 2 : 0));
    put(5, i, p, 0.9, q, k % 3 === 1 ? c.soleil : c.ciel);
  }
}
