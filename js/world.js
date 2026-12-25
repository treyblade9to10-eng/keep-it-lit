// Shared realistic building blocks: scanned materials, props, the hallway, film post-processing.
// Textures and props: Poly Haven (CC0).
import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
export const PHONE = matchMedia('(pointer:coarse)').matches;
const LOW = location.search.includes('low');
const base = new URL('../assets/', import.meta.url), TL = new THREE.TextureLoader(), GL = new GLTFLoader(), pend = [];

const cache = {};
export function mat(name, rx = 1, ry = 1, opts = {}) {
  const t = k => { const ck = [name, k, rx, ry].join(); if (cache[ck]) return cache[ck]; const x = TL.load(new URL(`tex/${name}_${k}.jpg`, base).href, () => done()); let done; pend.push(new Promise(r => done = r)); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rx, ry); x.anisotropy = 8; if (k === 'diff') x.colorSpace = THREE.SRGBColorSpace; return cache[ck] = x; };
  return new THREE.MeshStandardMaterial(Object.assign({ map: t('diff'), normalMap: t('nor'), roughnessMap: t('rough'), envMapIntensity: 0.3 }, opts));
}
export const texturesReady = () => Promise.all(pend);
export async function prop(name, tint) {
  const g = (await GL.loadAsync(new URL(`models/${name}/${name}.gltf`, base).href)).scene;
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 0.3; if (tint) { o.material = o.material.clone(); o.material.color.set(tint); } } });
  return g;
}
// box with UVs in metres so scanned textures keep their real size
export function box(w, h, d, m, x = 0, y = 0, z = 0, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); let u = ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i); uv.setXY(i, (u + x + z) / tile, (v + y) / tile); }
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export function stain(w, h, kind = 'damp') { // dark water damage / drips, multiplied over the wall
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = 256 + (R() - 0.5) * 300, y = (kind === 'damp' ? 60 + R() * R() * 330 : 256 + (R() - 0.5) * 300), r = 20 + R() * 85, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(14,10,6,${0.06 + R() * 0.12})`); q.addColorStop(0.85, 'rgba(14,10,6,0.05)'); q.addColorStop(1, 'rgba(14,10,6,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  if (kind === 'damp') for (let i = 0; i < 34; i++) { const x = 90 + R() * 330, y = 60 + R() * 120, l = 60 + R() * 270, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(10,6,4,${0.1 + R() * 0.3})`); q.addColorStop(1, 'rgba(10,6,4,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + R() * 5, l); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }));
}
export function door(m, dark) { // panelled door, hinge at x=0, 0.86 x 2.05
  const g = new THREE.Group(), W = 0.86, H = 2.05; g.add(box(W, H, 0.03, m, W / 2, H / 2, 0));
  const rail = (w, h, x, y) => g.add(box(w, h, 0.052, m, x, y, 0));
  rail(0.11, H, 0.055, H / 2); rail(0.11, H, W - 0.055, H / 2); rail(W, 0.12, W / 2, H - 0.06); rail(W, 0.2, W / 2, 0.1); rail(W, 0.13, W / 2, 0.92); rail(0.09, H, W / 2, H / 2);
  const br = new THREE.MeshStandardMaterial({ color: 0x6b5326, metalness: 0.9, roughness: 0.42, envMapIntensity: 0.6 });
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 14), br); k.position.set(W - 0.06, 0.98, s * 0.072); k.castShadow = true; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 20), br); p.rotation.x = Math.PI / 2; p.position.set(W - 0.06, 0.98, s * 0.029); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10), br); st.rotation.x = Math.PI / 2; st.position.set(W - 0.06, 0.98, s * 0.05); g.add(k, p, st); }
  return g;
}

export const HALL = { w: 2.3, h: 2.75, len: 21 };
export async function buildHall() {
  const g = new THREE.Group(), { w, h, len } = HALL, L = len + 2, mid = -len / 2 + 1;
  const wall = mat('decrepit_wallpaper', 1, 1, { color: 0x9aa088 }), floor = mat('old_wooden_floor_02', 1, 1, { color: 0x8d8078 }), ceil = mat('worn_plaster_wall', 1, 1, { color: 0x8a857a }), wood = mat('weathered_peeling_timber', 1, 1, { color: 0x6e5a48 }), void_ = new THREE.MeshBasicMaterial({ color: 0 });
  const plane = (pw, ph, m, tile) => { const q = new THREE.PlaneGeometry(pw, ph), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * pw / tile, uv.getY(i) * ph / tile); const o = new THREE.Mesh(q, m); o.receiveShadow = true; return o; };
  const f = plane(w, L, floor, 1.6); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, mid); g.add(f);
  const c = plane(w, L, ceil, 2.4); c.rotation.x = Math.PI / 2; c.position.set(0, h, mid); g.add(c);
  const doors = [[-3.2, -1, 0], [-6.4, 1, 1], [-9.6, -1, 0], [-12.6, 1, 0.12], [-15.8, -1, 0]];
  for (const s of [-1, 1]) {
    // wall in pieces so open doorways are real holes
    const holes = doors.filter(d => d[1] === s).map(d => d[0]).sort((a, b) => b - a); let z0 = 2;
    const piece = (za, zb, y0, y1) => { const q = plane(za - zb, y1 - y0, wall, 1.9), uv = q.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + za / 1.9, uv.getY(i) + y0 / 1.9); q.rotation.y = -s * Math.PI / 2; q.position.set(s * w / 2, (y0 + y1) / 2, (za + zb) / 2); g.add(q); };
    const trim = (za, zb) => { const l = za - zb, zc = (za + zb) / 2; g.add(box(0.025, 0.17, l, wood, s * (w / 2 - 0.012), 0.085, zc), box(0.035, 0.05, l, wood, s * (w / 2 - 0.017), 0.95, zc), box(0.012, 0.74, l, wood, s * (w / 2 - 0.006), 0.55, zc, 1.3)); };
    for (const z of [...holes, null]) { const a = z === null ? -len : z + 0.45; piece(z0, a, 0, h); trim(z0, a - (z === null ? 0 : -0.09)); if (z !== null) { piece(z + 0.45, z - 0.45, 2.08, h); z0 = z - 0.45; } }
    g.add(box(0.06, 0.07, L, wood, s * (w / 2 - 0.03), h - 0.035, mid));
  }
  doors.forEach(([z, s, open]) => {
    const x = s * w / 2; for (const q of [-1, 1]) g.add(box(0.06, 2.16, 0.10, wood, x - s * 0.02, 1.08, z + q * 0.49)); g.add(box(0.06, 0.1, 1.08, wood, x - s * 0.02, 2.13, z));
    const d = door(wood); d.position.set(x + s * 0.03, 0.01, z + 0.43); d.rotation.y = Math.PI / 2 - s * open * 1.25 * 1; if (open) d.position.x = x + s * 0.02; g.add(d);
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.6), Object.assign(wall.clone(), { side: THREE.BackSide, color: new THREE.Color(0x50524a) })); b.position.set(x + s * 1.13, 1.29, z); b.receiveShadow = true; if (open) { const hole = b.geometry; hole.clearGroups(); const idx = [...hole.index.array], face = s > 0 ? 1 : 0; idx.splice(face * 6, 6); hole.setIndex(idx); g.add(b); }
    else { const v = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.1), void_); v.rotation.y = -s * Math.PI / 2; v.position.set(x + s * 0.08, 1.05, z); g.add(v); }
  });
  const end = plane(w, h, wall, 1.9); end.position.set(0, h / 2, -len); g.add(end); const back = end.clone(); back.rotation.y = Math.PI; back.position.z = 2; g.add(back);
  { const d = door(wood); d.position.set(-0.43, 0.01, -len + 0.035); g.add(d); for (const q of [-1, 1]) g.add(box(0.1, 2.16, 0.08, wood, q * 0.49, 1.08, -len + 0.03)); g.add(box(1.08, 0.1, 0.08, wood, 0, 2.13, -len + 0.03)); }
  for (const [z, s, y, a, k] of [[-1.6, 1, 1.75, 1.9, 0], [-4.6, 1, 1.6, 2.3, 0], [-5.2, -1, 1.7, 2.1, 0], [-8.2, 1, 1.85, 1.9, 0], [-11.4, -1, 1.7, 2.2, 0], [-14.2, 1, 1.7, 2.2, 0]]) { const q = stain(a, a); q.rotation.y = -s * Math.PI / 2; q.position.set(s * (w / 2 - 0.004), y, z); g.add(q); }
  for (const [x, z, a] of [[0.3, -2.6, 1.5], [-0.3, -7.3, 1.8], [0.2, -12, 1.6]]) { const q = stain(a, a, 'pool'); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.004, z); g.add(q); const q2 = stain(a, a, 'pool'); q2.rotation.x = Math.PI / 2; q2.position.set(-x, h - 0.004, z - 1); g.add(q2); }
  // fallen plaster
  const chip = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.02, 0), new THREE.MeshStandardMaterial({ color: 0x6d675c, roughness: 1 }), 260), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < 260; i++) { const s = R() < 0.5 ? -1 : 1, e = R() * R(); Q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)); const k = 0.2 + R() * R() * 1.5; M.compose(new THREE.Vector3(s * (w / 2 - 0.05 - e * 0.8), 0.008, 1 - R() * 20), Q, new THREE.Vector3(k, k * 0.5, k)); chip.setMatrixAt(i, M); } chip.castShadow = chip.receiveShadow = true; g.add(chip);
  const [wc, fr, ns, ch, lamp] = await Promise.all([prop('wheelchair_01', 0x8a8378), prop('fancy_picture_frame_01', 0x6b6257), prop('ClassicNightstand_01'), prop('painted_wooden_chair_01', 0x5d564b), prop('modern_ceiling_lamp_01', 0x77705f)]);
  wc.position.set(-0.62, 0, -7.2); wc.rotation.y = 0.75; g.add(wc);
  ns.position.set(0.86, 0, -3.6); ns.rotation.y = -Math.PI / 2; g.add(ns);
  ch.position.set(0.55, 0.2, -10.7); ch.rotation.set(-1.52, 0.2, 0.6); g.add(ch);
  for (const [z, s, y, tl] of [[-1.9, -1, 1.62, 0.05], [-4.7, -1, 1.6, -0.19], [-3.6, 1, 1.66, 0.03], [-8.6, 1, 1.6, 0.12], [-11.2, -1, 1.6, 0.42]]) { const p = fr.clone(), o = new THREE.Group(); p.rotation.z = tl; o.add(p); o.rotation.y = -s * Math.PI / 2; o.position.set(s * (w / 2 - 0.01), y, z); g.add(o); }
  for (const z of [-2.8, -8.8, -14.8]) { const l = lamp.clone(); l.position.set(0, h - 0.528, z); g.add(l); }
  return g;
}

export function flashlight(shadow = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); // lens cookie: hot core, uneven rings
  const q = x.createRadialGradient(128, 128, 0, 128, 128, 126); for (const [a, v] of [[0, 255], [0.14, 240], [0.26, 176], [0.34, 150], [0.42, 158], [0.56, 112], [0.76, 74], [0.92, 44], [1, 0]]) q.addColorStop(a, `rgb(${v},${v * 0.95 | 0},${v * 0.86 | 0})`); x.fillStyle = q; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  const l = new THREE.SpotLight(0xffe2b4, 42, 26, 0.74, 0.5, 1.2); l.map = new THREE.CanvasTexture(c); l.map.colorSpace = THREE.SRGBColorSpace; l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); l.shadow.camera.near = 0.15; l.shadow.camera.far = 24; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; return l;
}
export function dust(n, bx, by, bz) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * bx; p[i * 3 + 1] = Math.random() * by; p[i * 3 + 2] = -Math.random() * bz; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32);
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.007, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe8c8 }));
}

// film look: grain, vignette, lens fringing
export function film(renderer, opts = {}) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LOW ? 0 : PHONE ? 2 : 4 }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
  const u = { t: { value: rt.texture }, time: { value: 0 }, grain: { value: opts.grain ?? 0.07 }, vig: { value: opts.vig ?? 1 }, hurt: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D t;uniform float time,grain,vig,hurt;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*(.012+.05*hurt);vec3 c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);
     c*=mix(1.,smoothstep(.62,.08,r),vig); gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     float n=h(gl_FragCoord.xy+fract(time*7.13)*917.)-.5; gl_FragColor.rgb+=n*grain*(.35+.65*sqrt(gl_FragColor.g)); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const s = new THREE.Vector2();
  return { u, render(scene, camera, t) { renderer.getDrawingBufferSize(s); if (rt.width !== s.x || rt.height !== s.y) rt.setSize(s.x, s.y); u.time.value = t; renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(sc, cam); } };
}
export function makeRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  r.setPixelRatio(Math.min(devicePixelRatio, PHONE ? 1.5 : 1.5)); document.body.prepend(r.domElement); return r;
}
