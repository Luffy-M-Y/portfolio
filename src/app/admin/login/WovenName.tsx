"use client";
import { useEffect, useRef } from "react";

/* M-Y_DIG tissé maille par maille : la navette monte rang par rang, puis le tissu ondule sans s'arrêter.
   Chaque maille est une instance dessinée par la carte graphique ; le processeur n'envoie que l'heure et la souris. */
const INK = "#141a5c", BLUE = "#2433d6", SKY = "#8fb4ff", WHITE = "#ffffff", SUN = "#ffc21a", RED = "#f03a2e";
// Rayures du pagne, comme sur la page d'accueil.
const STRIPES = [[BLUE, 7], [WHITE, 1], [BLUE, 1], [WHITE, 2], [SKY, 1], [WHITE, 2], [BLUE, 1], [WHITE, 1], [BLUE, 7], [INK, 2]] as const;

const VERTEX = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec2 cell; layout(location=2) in vec4 tint;
uniform vec2 uView, uGrid; uniform vec3 uMouse; uniform float uSize, uTime, uCalm, uReach;
out vec2 vP; out float vLight; out float vTurn; out vec3 vTint;
void main(){
  float a = cell.x * .13 + cell.y * .055 - uTime * 1.25, b = cell.x * .045 - cell.y * .1 + uTime * .8;
  float light = cos(a) * .5 + cos(b) * .3;
  vec2 p = (cell - .5 + vec2(sin(b) * .35, sin(a) * .75)) * uSize;
  if (tint.a > .5) { // un reflet traverse les lettres
    float shine = mod(uTime * .24, 1.7) - .35, d = abs(cell.x / uGrid.x + cell.y / uGrid.y * .3 - shine);
    light = light * .4 + .1 + (1. - uCalm) * max(0., 1. - d / .09) * 1.1;
  }
  vec2 away = p - uMouse.xy; float r = length(away) + .01, push = pow(max(0., 1. - r / uReach), 2.) * uMouse.z;
  p += away / r * push * uSize * 2.4; light += push * .9;
  // Tissage : les rangs montent du bas, une fois vers la droite, une fois vers la gauche.
  float row = uGrid.y - 1. - cell.y, left = uTime / 2.2 * (uGrid.y + 3.) - row;
  float x = mod(row, 2.) > .5 ? uGrid.x - 1. - cell.x : cell.x;
  float born = uCalm > .5 ? 1. : clamp((left / 3. * uGrid.x - x) / 6., 0., 1.);
  vTurn = mod(cell.x + cell.y, 2.); vP = corner * .8; vLight = clamp(light, -1., 1.); vTint = tint.rgb;
  p += corner * .8 * uSize * born;
  gl_Position = vec4(p.x / uView.x * 2. - 1., 1. - p.y / uView.y * 2., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vP; in float vLight; in float vTurn; in vec3 vTint; out vec4 color;
uniform float uSize;
void main(){
  vec2 q = vTurn > .5 ? vP.yx : vP; // x : travers du fil, y : longueur
  vec2 d = abs(q) - vec2(.43, .71) + .31;
  float edge = (length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .31) * uSize;
  float alpha = clamp(.5 - edge, 0., 1.);
  if (alpha <= 0.) discard;
  float across = q.x / .43, pale = step(.55, vTint.r) * step(.6, vTint.b) + step(.7, vTint.g) * step(.9, vTint.b);
  float k = vLight < 0. ? vLight * (pale > 0. ? .24 : .42) : vLight * .26;
  k += across < 0. ? -across * .1 : -across * .22;
  vec3 c = mix(vTint, k < 0. ? vec3(.071, .086, .29) : vec3(1.), min(abs(k), 1.));
  color = vec4(c * alpha, alpha);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Le patron : pour chaque maille, sa place, sa couleur et si elle appartient au nom. */
function pattern(w: number, h: number, dpr: number, family: string) {
  const lines = w > h * 1.6 ? ["M-Y_DIG"] : ["M-Y", "_DIG"];
  const size = Math.max(w / (lines.length > 1 ? 58 : 92), 3.6) * dpr;
  const cols = Math.ceil((w * dpr) / size) + 2, rows = Math.ceil((h * dpr) / size) + 2;

  // Le nom, dessiné petit : 4 × 4 points par maille pour des bords nets.
  const Q = 4, cv = document.createElement("canvas");
  cv.width = cols * Q; cv.height = rows * Q;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.font = `800 200px ${family}`;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  const px = Math.min((200 * cols * Q * 0.8) / widest, rows * Q * (lines.length > 1 ? 0.36 : 0.92));
  g.font = `800 ${px}px ${family}`;
  const gap = px * 0.98, first = (rows * Q - gap * (lines.length - 1) + px * 0.7) / 2;
  lines.forEach((l, i) => g.fillText(l, (cols * Q - g.measureText(l).width) / 2, first + i * gap));
  const data = g.getImageData(0, 0, cv.width, cv.height).data;

  const inName = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
    let sum = 0;
    for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) sum += data[((y * Q + j) * cv.width + x * Q + i) * 4 + 3];
    return sum > Q * Q * 127;
  };
  const bands: string[] = [];
  while (bands.length < cols) for (const [c, n] of STRIPES) for (let k = 0; k < n; k++) bands.push(c);

  const cells = new Float32Array(cols * rows * 6);
  for (let y = 0, o = 0; y < rows; y++) for (let x = 0; x < cols; x++, o += 6) {
    const letter = inName(x, y);
    let near = false;
    for (let j = -1; j <= 1 && !letter; j++) for (let i = -1; i <= 1; i++) near ||= inName(x + i, y + j);
    const c = letter ? SUN : near ? INK : (x + y) % 2 ? (y % 14 === 0 ? RED : INK) : bands[x];
    cells.set([x, y, ...rgb(c), letter ? 1 : 0], o);
  }
  return { cols, rows, size, cells };
}

export default function WovenName() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl2", { alpha: false, antialias: false });
    if (!canvas || !gl) return; // sans carte graphique : le fond uni reste, la page marche pareil

    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(program)); return; }
    gl.useProgram(program);
    const at = Object.fromEntries(["uView", "uGrid", "uMouse", "uSize", "uTime", "uCalm", "uReach"].map((n) => [n, gl.getUniformLocation(program, n)]));

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 24, 8); gl.vertexAttribDivisor(2, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.071, 0.086, 0.29, 1);

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const family = getComputedStyle(canvas).fontFamily;
    const mouse = { x: -1e4, y: -1e4, on: 0 };
    let count = 0, frame = 0, start = 0, before = 0, alive = true, W = 0, H = 0, dpr = 1;

    const draw = (time: number) => {
      gl.uniform1f(at.uTime, still.matches ? 0.6 : time);
      gl.uniform1f(at.uCalm, still.matches ? 1 : 0);
      gl.uniform3f(at.uMouse, mouse.x, mouse.y, still.matches ? 0 : mouse.on);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    };
    const tick = (now: number) => {
      start ||= now;
      mouse.on *= Math.exp((before - now) / 450);
      before = now;
      draw((now - start) / 1000);
      if (alive && !still.matches) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const { cols, rows, size, cells } = pattern(w, h, dpr, family);
      count = cols * rows;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW);
      gl.uniform2f(at.uView, canvas.width, canvas.height);
      gl.uniform2f(at.uGrid, cols, rows);
      gl.uniform1f(at.uSize, size);
      gl.uniform1f(at.uReach, 90 * dpr);
      if (still.matches) draw(0);
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * dpr; mouse.y = (e.clientY - r.top) * dpr; mouse.on = 1;
    };

    const seen = new ResizeObserver(() => { if (count) resize(); });
    seen.observe(canvas);
    canvas.addEventListener("pointermove", move);
    document.fonts.load(`800 40px ${family}`, "M-Y_DIG").catch(() => null).then(() => {
      if (!alive) return;
      resize();
      frame = requestAnimationFrame(tick);
    });
    return () => { alive = false; cancelAnimationFrame(frame); seen.disconnect(); canvas.removeEventListener("pointermove", move); };
  }, []);

  return <canvas ref={ref} className="login__cloth" role="img" aria-label="M-Y_DIG" />;
}
