import { Color, ExtrudeGeometry, Group, Mesh, Quaternion, ShaderMaterial, Shape, SphereGeometry, Vector3 } from "three";
import { BURKINA } from "./burkina";
import { dir } from "./formations";

const LON = -1.55, LAT = 12.25, K = 1.2; // agrandi pour rester lisible sur le globe

/* La carte du Burkina Faso en relief, aux couleurs du drapeau, posée sur le globe. */
export function buildFlag() {
  const shape = new Shape();
  BURKINA.forEach(([lon, lat], i) => {
    const x = (lon - LON) * Math.cos((LAT * Math.PI) / 180) * K, y = (lat - LAT) * K;
    if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
  });
  const top = new ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.1, bevelSegments: 1 });
  const under = new ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.36, bevelThickness: 0.12, bevelSegments: 2 });
  const make = (flag: boolean) => new ShaderMaterial({
    uniforms: { uFlag: { value: flag ? 1 : 0 }, uR: { value: new Color("#ef2b2d") }, uV: { value: new Color("#009e49") }, uJ: { value: new Color("#fcd116") } },
    vertexShader: `varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vP, vN; uniform float uFlag; uniform vec3 uR, uV, uJ;
      float star(vec2 p, float r){
        const vec2 k1 = vec2(0.809016994, -0.587785252), k2 = vec2(-0.809016994, -0.587785252);
        p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2;
        p.x = abs(p.x); p.y -= r;
        vec2 ba = 0.382 * vec2(0.587785252, 0.809016994) - vec2(0.0, 1.0);
        float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
        return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
      }
      void main(){
        vec3 c = vec3(1.0);
        if (uFlag > 0.5) {
          float w = fwidth(vP.y) + 0.0001;
          c = mix(uV, uR, smoothstep(-w, w, vP.y));
          float s = star(vP.xy, 1.25), f = fwidth(s) + 0.0001;
          c = mix(uJ, c, smoothstep(-f, f, s));
        }
        c *= mix(0.55, 1.0, clamp(vN.z, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const group = new Group(), a = new Mesh(top, make(true)), b = new Mesh(under, make(false));
  a.position.z = 0.35;
  group.add(a, b);
  const normal = dir(LAT, LON);
  /* Cœur plein : on ne voit plus l'autre face du monde entre les mailles. */
  const core = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({
    vertexShader: `varying vec3 vN; void main(){ vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vN; void main(){ float l = 0.72 + 0.28 * dot(normalize(vN), normalize(vec3(-0.36, 0.58, 0.73)));
      gl_FragColor = vec4(vec3(0.52, 0.68, 0.95) * l, 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  return {
    group, core, normal, turn: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal),
    dispose: () => [a, b, core].forEach((m) => { m.geometry.dispose(); m.material.dispose(); }),
  };
}
