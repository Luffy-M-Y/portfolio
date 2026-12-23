import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, Euler, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, PerspectiveCamera, PlaneGeometry, Quaternion,
  RGBAFormat, SRGBColorSpace, Scene, ShaderMaterial, Texture, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from "three";
import { buildFlag } from "./flag";
import { FORMS, TEX_W, THREAD, buildFormations } from "./formations";

/* Couleur de fond de chaque étape : hero, projets, à propos, parcours, compétences, contact. */
export const FIELDS = ["#e4ebf8", "#ffc62b", "#d3f0e2", "#dfe0ff", "#ff9a7d", "#2c3be0"];

export type SceneProject = { title: string; image?: string };

const CAM_Z = 100, FOV = 32;
const VIEW_H = 2 * CAM_Z * Math.tan((FOV * Math.PI) / 360);
const STEP = 1.08; // angle entre deux projets sur le tambour
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));

const WEAVE_GLSL = /* glsl */ `
precision highp sampler2D;
attribute float aId;
attribute vec4 aMeta;
uniform sampler2D uData;
uniform int uRows, uCols, uA, uB;
uniform float uMix, uTime, uIntro, uPush, uHi, uHiAmt, uPulse, uFray;
uniform mat4 uMatA, uMatB;
uniform vec3 uRayO, uRayD, uPulseD;
vec3 vThread;
vec3 gP; vec3 gN;
vec4 layerAt(int form, int k) {
  int id = int(aId + 0.5);
  return texelFetch(uData, ivec2(id % ${TEX_W}, uRows * (form * 3 + k) + id / ${TEX_W}), 0);
}
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 spin(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
float drape(vec2 p) {
  return sin(p.x * 0.085 + uTime * 0.75) * 2.6 + sin(p.y * 0.16 - uTime * 0.55 + p.x * 0.05) * 1.5 + sin((p.x + p.y) * 0.21 + uTime * 1.1) * 0.5;
}
void weave() {
  bool moving = uMix > 0.0;
  vec4 pa = layerAt(uA, 0), qa = layerAt(uA, 1), pb = pa, qb = qa;
  if (moving) { pb = layerAt(uB, 0); qb = layerAt(uB, 1); }
  if (uA == 0) pa.z += drape(pa.xy);
  if (uB == 0) pb.z += drape(pb.xy);
  float t = clamp(uMix * 1.7 - aMeta.x * 0.7, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  float mid = sin(3.14159 * t);

  float w4 = (uA == 4 ? 1.0 - t : 0.0) + (uB == 4 ? t : 0.0);
  float hi = (aMeta.w >= 0.0 && abs(aMeta.w - uHi) < 0.5) ? uHiAmt * w4 : 0.0;
  pa.y += (uA == 4 ? hi * 5.0 : 0.0); pb.y += (uB == 4 ? hi * 5.0 : 0.0);

  /* Au défilement, le tissu s'effiloche : les rangs du bas partent les premiers, vers le haut. */
  float fr = uA == 0 ? clamp(uFray * 1.75 - (1.0 - aMeta.z) * 0.5 - aMeta.x * 0.25, 0.0, 1.0) : 0.0;
  vec3 fly = vec3((aMeta.x - 0.5) * 46.0, 8.0 + aMeta.y * 30.0, (aMeta.y - 0.2) * 34.0) * fr * fr;
  pa.w *= 1.0 - fr * fr;

  vec3 c = mix((uMatA * vec4(pa.xyz, 1.0)).xyz + fly, (uMatB * vec4(pb.xyz, 1.0)).xyz, t);
  vec3 toss = normalize(vec3(aMeta.x - 0.5, aMeta.y - 0.5, 0.45));
  c += toss * mid * 16.0;

  if (dot(qa, qb) < 0.0) qb = -qb;
  vec4 q = normalize(mix(qa, qb, t));
  mat3 m = mat3(uMatA) * (1.0 - t) + mat3(uMatB) * t;
  float s = mix(pa.w, pb.w, t);
  vec3 v = position * s, n = normal;
  float roll = mid * 3.4 + fr * 5.0 * (1.0 - t);
  if (roll > 0.001) { v = spin(v, toss, roll); n = spin(n, toss, roll); }
  v = m * qrot(q, v);
  n = normalize(m * qrot(q, n));

  /* Tissage d'arrivée : chaque fil est lancé depuis un bord, ligne après ligne. */
  float e = clamp((uIntro * 1.3 - aMeta.z) / 0.3, 0.0, 1.0);
  float eo = 1.0 - pow(1.0 - e, 4.0);
  float side = (int(aId + 0.5) / uCols) % 2 == 0 ? -1.0 : 1.0;
  c += vec3(side * 80.0, 0.0, 14.0) * (1.0 - eo);
  v *= step(0.0001, e);

  /* Le curseur écarte les mailles. */
  vec3 w = c - uRayO;
  vec3 off = w - uRayD * dot(w, uRayD);
  float d = length(off);
  float f = uPush * smoothstep(8.5, 0.0, d);
  c += (off / max(d, 0.001)) * f * 2.4 - uRayD * f * 3.6;
  if (f > 0.001) { v = spin(v, toss, f * 1.6); n = spin(n, toss, f * 1.6); }

  /* Onde au clic. */
  vec3 off2 = w - uPulseD * dot(w, uPulseD);
  float ring = length(off2) - uPulse * 46.0;
  float wave = exp(-ring * ring * 0.05) * (1.0 - smoothstep(0.55, 1.0, uPulse)) * step(0.001, uPulse);
  c -= uPulseD * wave * 5.0;

  vec3 col = moving ? mix(layerAt(uA, 2).rgb, layerAt(uB, 2).rgb, t) : layerAt(uA, 2).rgb;
  vThread = mix(col, vec3(1.0), clamp(f * 0.12 + wave * 0.28 + hi * 0.25, 0.0, 0.7));
  gP = c + v; gN = n;
}
`;

/* Une maille : boîte biseautée de 24 sommets. Les normales interpolées sur les biseaux donnent l'arrondi. */
function stitch(hx: number, hy: number, hz: number, c: number) {
  const h = [hx, hy, hz], pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const id = (axis: number, s: number[]) => axis * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0);
  for (let axis = 0; axis < 3; axis++) for (let b = 0; b < 8; b++) for (let k = 0; k < 3; k++) {
    const sign = (b >> k) & 1 ? 1 : -1;
    pos.push(sign * (k === axis ? h[k] : h[k] - c));
    nor.push(k === axis ? sign : 0);
  }
  const at = (i: number) => new Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a: number, b: number, d: number) => {
    const A = at(a), n = at(b).sub(A).cross(at(d).sub(A));
    if (n.dot(A) < 0) idx.push(a, d, b); else idx.push(a, b, d);
  };
  const quad = (a: number, b: number, d: number, e: number) => { tri(a, b, d); tri(b, e, d); };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    const v3 = (sa: number, su: number, sv: number) => { const o = [0, 0, 0]; o[a] = sa; o[u] = su; o[v] = sv; return o; };
    for (const s of S) quad(id(a, v3(s, -1, -1)), id(a, v3(s, 1, -1)), id(a, v3(s, -1, 1)), id(a, v3(s, 1, 1)));
    for (const su of S) for (const sv of S) quad(id(u, v3(-1, su, sv)), id(u, v3(1, su, sv)), id(v, v3(-1, su, sv)), id(v, v3(1, su, sv)));
  }
  for (const x of S) for (const y of S) for (const z of S) tri(id(0, [x, y, z]), id(1, [x, y, z]), id(2, [x, y, z]));
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}

export class WeaveScene {
  renderer: WebGLRenderer;
  private scene = new Scene();
  /* Les images ont leur propre calque, toujours à la pleine définition de l'écran. */
  private cardsRenderer: WebGLRenderer;
  private cardsScene = new Scene();
  private cardsOn = true; private cardsKey = "";
  private cardsStamp = 0;
  private flag = buildFlag();
  private lift = 0; private heroTop = 0.75;
  private camera = new PerspectiveCamera(FOV, 1, 10, 400);
  private uniforms;
  private panels: { group: Group; mesh: Mesh; mat: ShaderMaterial; k: number }[] = [];
  private ring = new Group();
  private galleryR: number;
  private vw = 100;
  private panelW = 40;
  private mobile = false;
  private stage = 0; private stageTo = 0;
  private offset = 0; private offsetTo = 0; private vel = 0;
  private climb = 0; private climbTo = 0;
  private pointer = new Vector2(9, 9); private aim = new Vector2(0, 0);
  private pushTo = 0; private pulseAt = -10; private lastMove = 0;
  private hiTo = 0;
  private raf = 0; private last = 0; private time = 0; private frames = 0; private spent = 0; private quality = 0; private dpr = 1;
  private slow = 0; private locked = false;
  private running = false;
  private cleanups: (() => void)[] = [];
  private fields = FIELDS.map((f) => new Color(f));
  private field = new Color();
  private disposed = false;

  constructor(private canvas: HTMLCanvasElement, private cards: HTMLCanvasElement, private o: { projects: SceneProject[]; levels: number[]; font: string; onField: (css: string, stage: number) => void }) {
    this.mobile = window.innerWidth < 860;
    const cols = this.mobile ? 72 : 112, rows = this.mobile ? 38 : 46;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.cardsRenderer = new WebGLRenderer({ canvas: cards, antialias: false, alpha: true });
    this.cardsRenderer.setClearColor(0x000000, 0);
    this.camera.position.set(0, 0, CAM_Z);

    const F = buildFormations({ cols, rows, word: this.mobile ? "M-Y" : "M-Y_DIG", font: o.font, levels: o.levels });
    this.galleryR = Math.floor(Math.floor(F.count / 2) / 8) / (Math.PI * 2);
    const tex = new DataTexture(F.data, TEX_W, F.rows * 3 * FORMS, RGBAFormat, FloatType);
    tex.minFilter = tex.magFilter = NearestFilter;
    tex.needsUpdate = true;

    this.uniforms = {
      uData: { value: tex }, uRows: { value: F.rows }, uCols: { value: cols }, uA: { value: 0 }, uB: { value: 1 },
      uMix: { value: 0 }, uTime: { value: 0 }, uIntro: { value: 0 }, uPush: { value: 0 }, uHi: { value: -1 }, uHiAmt: { value: 0 }, uPulse: { value: 0 }, uFray: { value: 0 },
      uMatA: { value: new Matrix4() }, uMatB: { value: new Matrix4() },
      uRayO: { value: new Vector3(0, 0, CAM_Z) }, uRayD: { value: new Vector3(0, 0, -1) }, uPulseD: { value: new Vector3(0, 0, -1) },
    };

    /* Une maille : un petit boudin cambré, qui plonge sous ses voisines aux deux bouts. */
    const box = stitch(0.81, 0.42, 0.23, 0.15);
    const pos = box.attributes.position as BufferAttribute, nor = box.attributes.normal as BufferAttribute;
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, pos.getZ(i) - 0.46 * x * x + 0.12);
      v.set(nor.getX(i) + 0.92 * x * nor.getZ(i), nor.getY(i), nor.getZ(i)).normalize();
      nor.setXYZ(i, v.x, v.y, v.z);
    }
    const geo = new InstancedBufferGeometry();
    geo.index = box.index;
    geo.setAttribute("position", pos);
    geo.setAttribute("normal", nor);
    geo.setAttribute("aId", new InstancedBufferAttribute(Float32Array.from({ length: F.count }, (_, i) => i), 1));
    geo.setAttribute("aMeta", new InstancedBufferAttribute(F.meta, 4));
    geo.instanceCount = F.count;

    /* Lumière calculée par sommet : les mailles sont petites, l'œil ne voit pas la différence et le GPU respire. */
    const mat = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: WEAVE_GLSL + `
        varying vec3 vLit;
        void main() {
          weave();
          float sun = max(dot(gN, normalize(vec3(-0.36, 0.58, 0.73))), 0.0);
          float sky = 0.5 + 0.5 * gN.y;
          float deep = mix(0.5, 1.0, smoothstep(-0.55, 0.12, position.z));
          vec3 view = normalize(vec3(0.0, 0.0, ${CAM_Z}.0) - gP);
          float shine = pow(max(dot(gN, normalize(view + vec3(-0.36, 0.58, 0.73))), 0.0), 24.0) * 0.09;
          vLit = vThread * (sun * 0.82 + mix(vec3(0.40, 0.42, 0.56), vec3(0.60), sky)) * deep + shine;
          gl_Position = projectionMatrix * viewMatrix * vec4(gP, 1.0);
        }`,
      fragmentShader: `varying vec3 vLit; void main() { gl_FragColor = vec4(vLit, 1.0); #include <colorspace_fragment>
        }`.replace("; #include", ";\n#include"),
    });
    const cloth = new Mesh(geo, mat);
    cloth.frustumCulled = false;
    this.scene.add(cloth);

    this.scene.add(this.flag.group, this.flag.core);
    this.cardsScene.add(this.ring);
    this.resize();
    this.buildPanels();
    this.cleanups.push(() => { geo.dispose(); mat.dispose(); tex.dispose(); this.flag.dispose(); });
    this.listen();
  }

  /* ---------- Projets ---------- */
  get slots() { return this.panels.length; }

  private buildPanels() {
    const list = this.o.projects;
    if (!list.length) return;
    const reps = Math.max(1, Math.ceil(5 / list.length));
    const loader = new TextureLoader();
    loader.setCrossOrigin("anonymous");
    const shared = list.map((p, i) => {
      const t: { tex: Texture; aspect: number; use: ((tex: Texture, a: number) => void)[] } = { tex: titleTexture(p.title, i, this.o.font), aspect: 1.6, use: [] };
      if (p.image) loader.load(light(p.image), (tex) => {
        if (this.disposed) { tex.dispose(); return; }
        tex.colorSpace = SRGBColorSpace;
        tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter;
        tex.anisotropy = this.cardsRenderer.capabilities.getMaxAnisotropy();
        this.cardsRenderer.initTexture(tex);
        const img = tex.image as HTMLImageElement;
        t.tex = tex; t.aspect = img.naturalWidth / img.naturalHeight || 1.6;
        t.use.forEach((fn) => fn(tex, t.aspect));
      });
      return t;
    });
    for (let k = 0; k < list.length * reps; k++) {
      const src = shared[k % list.length];
      const mat = new ShaderMaterial({
        transparent: true,
        uniforms: { map: { value: src.tex }, uSize: { value: new Vector2(1.6, 1) }, uFade: { value: 0 }, uVel: { value: 0 }, uTime: this.uniforms.uTime, uDim: { value: 0 }, uFlat: { value: 0 }, uGrow: { value: 1 }, uR: { value: 40 } },
        vertexShader: `varying vec2 vUv; uniform float uVel, uTime, uFlat, uGrow, uR;
          void main(){ vUv = uv; vec2 q = position.xy * uGrow; float th = q.x / uR;
          /* Courbé comme le tambour sur les côtés, bien plat de face pour rester lisible. */
          vec3 p = mix(vec3(sin(th) * uR, q.y, cos(th) * uR), vec3(q, uR), uFlat); p.z += sin(uv.y * 3.14159) * abs(uVel) * 3.0; p.y += sin(uv.x * 6.283 + uTime * 6.0) * uVel * 0.8;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform vec2 uSize; uniform float uFade, uDim;
          float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
          void main(){
            vec2 p = (vUv - 0.5) * uSize; float px = fwidth(p.x) + 0.0001;
            float edge = 0.028;
            float outer = box(p, uSize * 0.5, 0.075), inner = box(p, uSize * 0.5 - edge, 0.05);
            vec2 uv = clamp((p / (uSize - edge * 2.0)) + 0.5, 0.0, 1.0);
            vec3 c = mix(texture2D(map, uv, -0.75).rgb, vec3(1.0), smoothstep(-px, px, inner));
            c = mix(c, vec3(0.02, 0.03, 0.16), uDim * 0.45);
            float a = (1.0 - smoothstep(-px, px, outer)) * uFade;
            if (a < 0.01) discard;
            gl_FragColor = vec4(c, a);
            #include <colorspace_fragment>
          }`,
      });
      const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
      const group = new Group();
      group.add(mesh);
      this.ring.add(group);
      const panel = { group, mesh, mat, k };
      this.panels.push(panel);
      const applyTex = (tex: Texture, a: number) => { mat.uniforms.map.value = tex; mesh.userData.aspect = a; this.shape(panel); };
      src.use.push(applyTex);
      applyTex(src.tex, src.aspect);
    }
    this.cleanups.push(() => { shared.forEach((s) => s.tex.dispose()); this.panels.forEach((p) => { p.mesh.geometry.dispose(); p.mat.dispose(); }); });
  }

  /* Donne au panneau le format exact de l'image (jamais rognée). */
  private shape(p: { mesh: Mesh; mat: ShaderMaterial }) {
    const a = p.mesh.userData.aspect as number;
    const W = this.panelW, H = W * 0.625, R = this.ringR + 0.8;
    const w = Math.min(W, H * a), h = w / a;
    const g = new PlaneGeometry(w, h, 32, 8);
    p.mat.uniforms.uR.value = R;
    this.cardsStamp++;
    p.mesh.geometry.dispose();
    p.mesh.geometry = g;
    p.mat.uniforms.uSize.value.set(w / h, 1);
  }
  private get ringR() { return this.panelW * 1.0; }

  /* ---------- Commandes ---------- */
  setStage(v: number, instant = false) { this.stageTo = v; if (instant) this.stage = v; }
  setOffset(v: number) { this.offsetTo = v; }
  /* Défilement en hauteurs d'écran : le tissu monte avec la page et s'effiloche. heroTop = haut du texte d'accueil (0 à 1). */
  setHero(scroll: number, heroTop: number) { this.lift = scroll; this.heroTop = heroTop; this.uniforms.uFray.value = clamp(scroll / 0.42, 0, 1); }
  setClimb(v: number) { this.climbTo = v; }
  highlight(k: number | null) { if (k !== null) this.uniforms.uHi.value = k; this.hiTo = k === null ? 0 : 1; }
  set intro(v: number) { this.uniforms.uIntro.value = v; }
  get intro() { return this.uniforms.uIntro.value; }
  pulse(x?: number, y?: number) {
    this.ray(x ?? this.pointer.x, y ?? this.pointer.y, this.uniforms.uPulseD.value);
    this.pulseAt = this.time;
  }
  private ray(x: number, y: number, out: Vector3) { out.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position).normalize(); }

  private listen() {
    const on = (t: EventTarget, type: string, fn: (e: never) => void) => { t.addEventListener(type, fn as EventListener, { passive: true }); this.cleanups.push(() => t.removeEventListener(type, fn as EventListener)); };
    const move = (e: PointerEvent) => {
      this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      this.pushTo = 1; this.lastMove = performance.now();
    };
    on(window, "pointermove", move as never);
    on(window, "pointerdown", ((e: PointerEvent) => { move(e); this.pulse(); }) as never);
    on(document.documentElement, "pointerleave", (() => { this.pushTo = 0; }) as never);
    on(window, "resize", (() => this.resize()) as never);
    on(document, "visibilitychange", (() => { if (document.hidden) this.stop(); else this.start(); }) as never);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.35) * [1, 0.8, 0.62][this.quality];
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.cardsRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.cards.style.display = "block"; this.cardsOn = true; this.cardsStamp++;
    this.cardsRenderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.vw = VIEW_H * this.camera.aspect;
    this.panelW = Math.min(this.vw * 0.78, 41);
    this.panels.forEach((p) => this.shape(p));
  }

  /* Place chaque forme dans l'écran. Sur mobile, la 3D occupe le haut et le texte passe dessous. */
  private place(form: number, out: Matrix4) {
    const t = this.time, narrow = this.camera.aspect < 1, W = this.vw;
    const p = new Vector3(), e = new Euler(), s = new Vector3();
    let k = 1;
    const ax = this.aim.x, ay = this.aim.y;
    if (form === 0) {
      // Le tissu tient toujours entre l'en-tête et le texte, même sur un écran très large.
      const room = Math.max(0.2, this.heroTop - 0.09) * VIEW_H;
      k = Math.min((W / (narrow ? 72 : 112)) * (narrow ? 1.06 : 1.02), room / (narrow ? 38 : 43));
      p.set(0, VIEW_H * (0.43 + this.lift * 1.05) - room / 2 + 2.6 * k, 0);
      e.set(-0.52 - ay * 0.1, ax * 0.12, Math.sin(t * 0.3) * 0.015);
    } else if (form === 1) {
      k = this.ringR / this.galleryR;
      p.copy(this.ring.position);
      e.set(this.ring.rotation.x, -this.offset * STEP + ax * 0.05, 0);
    } else if (form === 2) {
      k = narrow ? (W * 0.4) / 25 : Math.min(0.92, (W * 0.24) / 25);
      p.set(narrow ? 0 : W * 0.23, narrow ? 13 : -1, 0);
      e.set(0.21 - ay * 0.2, 0.03 + Math.sin(t * 0.3) * 0.26 - (narrow ? 0.1 : 0.34) + ax * 0.3 + (this.stage - 2) * 3.2, 0);
    } else if (form === 3) {
      k = narrow ? 0.36 : 0.86;
      p.set(narrow ? 0 : W * 0.24, narrow ? 15 : 0, 0);
      e.set(narrow ? 0 : 0.12 - ay * 0.1, t * 0.16 + this.climb * 5.2 + ax * 0.2, narrow ? Math.PI / 2 : -0.16, narrow ? "ZYX" : "XYZ");
    } else if (form === 4) {
      k = narrow ? W / 58 : Math.min(0.84, W / 116);
      p.set(narrow ? 0 : W * 0.255, narrow ? 7 : -10, 0);
      e.set(0.52 - ay * 0.12, 0.62 + Math.sin(t * 0.18) * 0.45 + ax * 0.3, 0);
    } else {
      k = narrow ? W / 62 : Math.min(0.84, W / 118);
      p.set(narrow ? 0 : W * 0.23, narrow ? 13 : 0, 0);
      e.set(0.08 - ay * 0.25, -0.35 + Math.sin(t * 0.5) * 0.4 + ax * 0.5, Math.sin(t * 0.35) * 0.06);
    }
    out.compose(p, new Quaternion().setFromEuler(e), s.set(k, k, k));
  }

  /* ---------- Boucle ---------- */
  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const raw = (now - this.last) / 1000;
      this.last = now;
      this.watch(raw);
      this.frame(Math.min(raw, 0.05));
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  /* Si l'appareil peine, on baisse la définition. */
  private watch(raw: number) {
    if (raw > 0.25 || this.time < 1.5) return;
    this.spent += raw; this.frames++;
    if (this.frames < 70) return;
    const avg = this.spent / this.frames;
    this.frames = 0; this.spent = 0;
    if (this.locked) return;
    if (this.slow && avg > this.slow * 0.88) {
      // Baisser n'a rien changé : la limite est ailleurs, on rend la netteté.
      this.quality--; this.locked = true; this.resize();
    } else if (avg > 0.022 && this.quality < 2) {
      this.slow = avg; this.quality++; this.resize();
    } else this.slow = 0;
  }

  frame(dt: number) {
    const u = this.uniforms;
    this.time += dt;
    u.uTime.value = this.time;
    this.stage = damp(this.stage, this.stageTo, 5.5, dt);
    if (Math.abs(this.stage - this.stageTo) < 0.0005) this.stage = this.stageTo;
    const before = this.offset;
    this.offset = damp(this.offset, this.offsetTo, 7, dt);
    this.vel = damp(this.vel, clamp((this.offset - before) / Math.max(dt, 0.001) / 6, -1, 1), 10, dt);
    this.climb = damp(this.climb, this.climbTo, 5, dt);
    this.aim.x = damp(this.aim.x, this.pointer.x > 2 ? 0 : clamp(this.pointer.x, -1, 1), 3, dt);
    this.aim.y = damp(this.aim.y, this.pointer.x > 2 ? 0 : clamp(this.pointer.y, -1, 1), 3, dt);
    if (performance.now() - this.lastMove > 2600) this.pushTo = 0;
    u.uPush.value = damp(u.uPush.value, this.pushTo, 5, dt);
    u.uHiAmt.value = damp(u.uHiAmt.value, this.hiTo, 8, dt);
    this.ray(this.pointer.x, this.pointer.y, u.uRayD.value);

    /* Une onde passe toute seule de temps en temps sur le tissu. */
    if (this.stage < 0.2 && u.uIntro.value >= 1 && this.time - this.pulseAt > 5.5) this.pulse(Math.sin(this.time * 1.7) * 0.7, 0.35);
    const pt = (this.time - this.pulseAt) / 1.7;
    u.uPulse.value = pt < 1 ? pt : 0;

    const a = clamp(Math.floor(this.stage), 0, FORMS - 1), b = Math.min(FORMS - 1, a + 1);
    const near = 1 - Math.min(1, Math.abs(this.stage - 1));
    const narrow = this.camera.aspect < 1;
    this.ring.position.set(0, (narrow ? 8 : 6.5) - (1 - near) * 8, -this.ringR);
    this.ring.rotation.set((narrow ? 0.02 : 0.05) - this.aim.y * 0.03, 0, 0);
    u.uA.value = a; u.uB.value = b; u.uMix.value = this.stage - a;
    this.place(a, u.uMatA.value); this.place(b, u.uMatB.value);

    const show = clamp((near - 0.62) / 0.38, 0, 1);
    this.ring.visible = show > 0;
    if (this.ring.visible !== this.cardsOn) { this.cardsOn = this.ring.visible; this.cards.style.display = this.cardsOn ? "block" : "none"; }

    const flag = this.smooth(clamp(1.35 - Math.abs(this.stage - 2) * 2.2, 0, 1));
    this.flag.group.visible = this.flag.core.visible = flag > 0;
    if (flag > 0) {
      const g = this.flag.group;
      (a === 2 ? u.uMatA.value : u.uMatB.value).decompose(g.position, g.quaternion, g.scale);
      this.flag.core.position.copy(g.position);
      this.flag.core.scale.copy(g.scale).multiplyScalar(23.6 * flag);
      const out = this.flag.normal.clone().multiplyScalar(25.9 + Math.sin(this.time * 1.6) * 0.35 + (1 - flag) * 14);
      g.position.add(out.multiply(g.scale).applyQuaternion(g.quaternion));
      g.quaternion.multiply(this.flag.turn);
      g.scale.multiplyScalar(flag);
    }
    if (this.ring.visible) {
      const n = this.panels.length;
      for (const p of this.panels) {
        let d = (p.k - this.offset) % n;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        const ad = Math.abs(d);
        p.group.visible = ad < 1.7;
        p.group.rotation.y = d * STEP + this.aim.x * 0.05;
        const lift = Math.max(0, 1 - ad);
        p.group.position.set(0, (1 - show) * -14, 0);
        const face = this.smooth(clamp(lift * 1.15, 0, 1));
        p.mesh.position.z = face * 1.6;
        p.mesh.renderOrder = face;
        p.mat.uniforms.uFlat.value = face;
        p.mat.uniforms.uGrow.value = 1 + face * (narrow ? 0.06 : 0.2);
        p.mat.uniforms.uFade.value = show;
        p.mat.uniforms.uDim.value = Math.min(1, ad);
        p.mat.uniforms.uVel.value = this.vel;
      }
    }

    this.field.copy(this.fields[a]).lerp(this.fields[b], this.smooth(clamp((this.stage - a - 0.25) * 2, 0, 1)));
    this.o.onField("#" + this.field.getHexString(), this.stage);
    this.renderer.render(this.scene, this.camera);
    if (this.cardsOn) {
      // Rien n'a bougé : inutile de redessiner les images.
      const key = [this.offset, this.vel, this.aim.x, this.aim.y, this.stage, this.ringR, this.vw].map((n) => n.toFixed(3)).join() + this.cardsStamp;
      if (key !== this.cardsKey) { this.cardsKey = key; this.cardsRenderer.render(this.cardsScene, this.camera); }
    }
  }
  private smooth(x: number) { return x * x * (3 - 2 * x); }

  dispose() {
    this.disposed = true;
    this.stop();
    this.cleanups.forEach((f) => f());
    this.renderer.dispose();
    this.cardsRenderer.dispose();
  }
}

/* Demande à Cloudinary une version nette et raisonnable de l'image. */
function light(url: string) {
  return url.includes("res.cloudinary.com") ? url.replace("/image/upload/", "/image/upload/f_auto,q_auto:best,c_limit,w_1800,e_sharpen:40/") : url;
}

/* Projet sans image : une affiche tissée avec son titre. */
function titleTexture(title: string, i: number, font: string) {
  const cv = document.createElement("canvas");
  cv.width = 1024; cv.height = 640;
  const g = cv.getContext("2d")!;
  const pairs = [[THREAD.indigo, THREAD.soleil], [THREAD.vert, THREAD.blanc], [THREAD.rouge, THREAD.blanc], [THREAD.nuit, THREAD.ciel]];
  const [bg, fg] = pairs[i % pairs.length];
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = fg;
  for (let x = 0; x < 1024; x += 16) for (let y = 520; y < 640; y += 16) if (((x + y) / 16) % 2 === 0) g.fillRect(x, y, 14, 14);
  let size = 130;
  do { g.font = `700 ${size}px ${font}`; size -= 6; } while (g.measureText(title).width > 900 && size > 40);
  g.fillText(title, 60, 300);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}
