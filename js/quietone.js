// The Quiet One, realistic version. Loads the sculpted meshes and gives them skin, eyes and hair.
import * as THREE from 'three';

async function part(name) {
  const b = await (await fetch(new URL(`../assets/monster/${name}.bin`, import.meta.url))).arrayBuffer();
  const [n, ni] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); let o = 8;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, n * 3), 3)); o += n * 12;
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o, n * 4), 4, true)); o += n * 4;
  const c = new Uint8Array(b, o, n * 4), lin = new Float32Array(n * 3); o += n * 4;
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const v = c[i * 4 + q] / 255; lin[i * 3 + q] = v * v * v; } // stored as sqrt; the extra power deepens it
  g.setAttribute('color', new THREE.BufferAttribute(lin, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, ni), 1));
  return g;
}

const NOISE = `
float qh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float qn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(qh(i),qh(i+vec3(1,0,0)),f.x),mix(qh(i+vec3(0,1,0)),qh(i+vec3(1,1,0)),f.x),f.y),mix(mix(qh(i+vec3(0,0,1)),qh(i+vec3(1,0,1)),f.x),mix(qh(i+vec3(0,1,1)),qh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float skinH(vec3 p,float s){ float w=qn(p*vec3(60.,150.,60.)*s); return (1.-abs(w*2.-1.))*.55+qn(p*330.*s)*.3+qn(p*760.*s)*.22; }`;

export function skinMaterial(scale, opts = {}) {
  const m = new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true, roughness: 0.52, clearcoat: 0.22, clearcoatRoughness: 0.42, envMapIntensity: 0.25 }, opts));
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sh=skinH(vOP,${scale.toFixed(2)}); diffuseColor.rgb*=.62+.62*sh;
        float vein=1.-smoothstep(.0,.05,abs(qn(vOP*${(16 * scale).toFixed(1)}+qn(vOP*40.)*1.3)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.52,.72),vein*.55);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(sh-.5)*.5,.18,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1);
          float hx=dFdx(sh),hy=dFdy(sh); float amp=${(0.0022 / scale).toFixed(5)};
          vec3 gr=sign(det)*(hx*r1+hy*r2)*amp; normal=normalize(abs(det)*normal-gr); }`);
  };
  return m;
}

function eyeTexture() { // cloudy, bloodshot, pinprick pupil
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#b9ab95'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { let a = Math.random() * 6.28, r = 128; g.strokeStyle = `rgba(120,12,10,${0.15 + Math.random() * 0.45})`; g.lineWidth = 0.6 + Math.random() * 1.4; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); while (r > 44) { r -= 9; a += (Math.random() - 0.5) * 0.24; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); }
  const q = g.createRadialGradient(128, 128, 6, 128, 128, 44); q.addColorStop(0, '#000'); q.addColorStop(0.2, '#050403'); q.addColorStop(0.27, '#8d8f86'); q.addColorStop(0.8, '#a9ab9e'); q.addColorStop(0.93, '#4a4a40'); q.addColorStop(1, 'rgba(120,100,80,0)');
  g.fillStyle = q; g.beginPath(); g.arc(128, 128, 46, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function hair(g0) { // sparse wet strands
  let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const P = [], N = [], I = [];
  for (let s = 0; s < 420; s++) {
    const th = (R() - 0.5) * 5.2 + Math.PI, ph = Math.pow(R(), 0.7) * 1.25, n = new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
    let p = new THREE.Vector3(n.x * 0.080, 0.185 + n.y * 0.110, -0.012 + n.z * 0.101), v = n.clone().multiplyScalar(0.12);
    const len = 0.16 + R() * 0.3, segs = 9, w = 0.0007 + R() * 0.0009, cl = R() * 6;
    for (let k = 0; k <= segs; k++) {
      const u = k / segs, b = P.length / 3, ww = w * (1 - u * 0.85), side = new THREE.Vector3(-n.z, 0, n.x).normalize();
      for (const q of [-1, 1]) { P.push(p.x + side.x * ww * q, p.y, p.z + side.z * ww * q); N.push(n.x, n.y * 0.3, n.z); }
      if (k < segs) I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      v.y -= 0.42 * g0; v.multiplyScalar(0.86); p = p.clone().addScaledVector(v.clone().normalize(), len / segs); p.x += Math.sin(cl + k) * 0.002; p.z += Math.cos(cl * 2 + k * 0.8) * 0.002;
      const ex = p.x / 0.088, ey = (p.y - 0.185) / 0.118, ez = (p.z + 0.012) / 0.109, l = Math.hypot(ex, ey, ez); if (l < 1) { p.x /= l; p.z = (p.z + 0.012) / l - 0.012; p.y = 0.185 + (p.y - 0.185) / l; }
      if (g0 > 0 && p.y < 0.13 && p.y > -0.1 && p.z > 0 && Math.abs(p.x) < 0.078) p.x += Math.sign(p.x || 1) * 0.012;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.32, side: THREE.DoubleSide, envMapIntensity: 0.2 }));
}

function gown() { // rotted hospital gown: from far off it just looks like a tall person
  const U = 200, V = 80, P = [], T = [], I = [], n = (a, b) => Math.sin(a * 3 + b) * 0.5 + Math.sin(a * 7 + b * 2.1) * 0.3 + Math.sin(a * 17 + b * 0.7) * 0.2;
  const K = [[2.135, 0.215, 0.085, -0.075], [2.06, 0.232, 0.135, -0.07], [1.87, 0.203, 0.155, -0.06], [1.62, 0.172, 0.125, -0.06], [1.42, 0.158, 0.115, -0.05], [1.22, 0.182, 0.13, -0.03], [1.0, 0.205, 0.15, -0.01], [0.74, 0.235, 0.18, 0]];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = i / U * Math.PI * 2, v = j / V, y0 = 2.135 - v * 1.39; let q = 0; while (q < K.length - 2 && y0 < K[q + 1][0]) q++; const t = Math.max(0, Math.min(1, (K[q][0] - y0) / (K[q][0] - K[q + 1][0]))), m = c => K[q][c] + (K[q + 1][c] - K[q][c]) * t;
    const fold = (Math.sin(a * 11 + n(a, 1) * 3 + v * 1.5) * 0.6 + Math.sin(a * 26 + v * 4) * 0.3 + n(a * 2, v * 9) * 0.4) * (0.003 + 0.015 * v * v);
    P.push(Math.sin(a) * (m(1) + fold), y0 + 0.012 * n(a, 4) * (1 - v), m(3) + Math.cos(a) * (m(2) + fold)); T.push(i / U, v);
    if (i < U && j < V) { const b = j * (U + 1) + i; I.push(b, b + U + 1, b + 1, b + 1, b + U + 1, b + U + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
  const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#6d675a'; x.fillRect(0, 0, W, H);
  let sd = 9; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const a = R() * W, b = R() * H, r = 10 + R() * 80, q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${R() < 0.3 ? '58,18,12' : '30,24,16'},${0.1 + R() * 0.25})`); q.addColorStop(1, 'rgba(30,24,16,0)'); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); }
  for (let i = 0; i < W; i += 2) { x.fillStyle = `rgba(0,0,0,${R() * 0.16})`; x.fillRect(i, 0, 1, H); } for (let i = 0; i < H; i += 2) { x.fillStyle = `rgba(0,0,0,${R() * 0.16})`; x.fillRect(0, i, W, 1); }
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, H); let h = 850; for (let i = 0; i <= W; i += 4) { h += (R() - 0.5) * 46; h = Math.max(700, Math.min(1010, h)); if (R() < 0.04) h = 560 + R() * 440; x.lineTo(i, h); } x.lineTo(W, H); x.fill();
  for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(R() * W, 90 + R() * 640, 2 + R() * 9, 4 + R() * 26, R(), 0, 7); x.fill(); }
  for (const [cx, cy, cw, ch] of [[70, 250, 60, 150], [955, 300, 46, 120], [470, 420, 40, 130], [560, 150, 34, 80], [300, 480, 26, 110]]) { x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, k = 0.55 + R() * 0.6; x.lineTo(cx + Math.cos(a) * cw * k, cy + Math.sin(a) * ch * k); } x.fill(); } // rips that show the ribs
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return [g, new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 })];
}

// ---------- skeleton ----------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), QT = THREE.Quaternion, X = V3(1, 0, 0), Y = V3(0, 1, 0);
const J = { hips: V3(0, 1.22, -0.03), spine: V3(0, 1.45, -0.07), chest: V3(0, 1.68, -0.08), neck: V3(0, 2.275, 0.03) };
const SIDE = [{ s: -1, sh: V3(-0.262, 2.12, -0.05), el: V3(-0.40, 1.50, -0.10), wr: V3(-0.335, 0.93, 0.10), hip: V3(-0.098, 1.20, -0.01), kn: V3(-0.125, 0.655, 0.085), an: V3(-0.15, 0.085, -0.05) },
  { s: 1, sh: V3(0.262, 2.12, -0.05), el: V3(0.365, 1.50, -0.10), wr: V3(0.37, 0.86, 0.10), hip: V3(0.098, 1.20, -0.01), kn: V3(0.105, 0.655, 0.05), an: V3(0.15, 0.085, -0.09) }];
const BONES = [['hips', J.hips, V3(0, 1.36, -0.05), 0.10], ['spine', V3(0, 1.45, -0.07), V3(0, 1.62, -0.07), 0.075], ['chest', V3(0, 1.74, -0.07), V3(0, 2.16, -0.08), 0.15]];
SIDE.forEach((q, i) => BONES.push(['ua' + i, q.sh, q.el, 0.035], ['fa' + i, q.el, q.wr, 0.025], ['ha' + i, q.wr, q.wr.clone().add(V3(0, -0.36, 0.02)), 0.03], ['th' + i, q.hip, q.kn, 0.055], ['sn' + i, q.kn, q.an, 0.032], ['ft' + i, q.an, q.an.clone().add(V3(q.s * 0.02, -0.06, 0.2)), 0.03]));
const PIVOT = Object.fromEntries(BONES.map(b => [b[0], b[1]])); PIVOT.chest = J.chest;
function skinGeo(g, allow) {
  const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), B = BONES.map((b, i) => [i, b]).filter(([, b]) => !allow || allow.test(b[0])).map(([i, b]) => [i, b[1].x, b[1].y, b[1].z, b[2].x - b[1].x, b[2].y - b[1].y, b[2].z - b[1].z, b[3]]);
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let m = 9; const arm = Math.abs(x) > 0.2 && y > 0.2 && y < 1.2, low = !arm && y < 1.2, use = allow ? B : B.filter(b => { const a = /^[ufh]a/.test(BONES[b[0]][0]) && BONES[b[0]][0][0] !== 'h' || /^ha\d/.test(BONES[b[0]][0]); return arm ? a : low ? !a : true; }); const d = use.map(b => { const a = x - b[1], c = y - b[2], e = z - b[3], t = Math.max(0, Math.min(1, (a * b[4] + c * b[5] + e * b[6]) / (b[4] * b[4] + b[5] * b[5] + b[6] * b[6]))); const q = Math.hypot(a - b[4] * t, c - b[5] * t, e - b[6] * t) - b[7]; if (q < m) m = q; return [q, b[0]]; });
    const w = d.map(q => [Math.max(0, 1 - (q[0] - m) / 0.075) ** 2, q[1]]).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = w.reduce((a, b) => a + b[0], 0); w.forEach((q, k) => { si[i * 4 + k] = q[1]; sw[i * 4 + k] = q[0] / sum; }); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
const _m = new THREE.Matrix4(), _x = V3(), _y = V3(), _z = V3();
const frame = (dir, ref) => { _y.copy(dir).normalize(); _x.crossVectors(_y, ref).normalize(); _z.crossVectors(_x, _y); return new QT().setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
function ik(a, t, l1, l2, pole) { // two-bone reach; returns the middle joint, clamps the end
  const d = t.clone().sub(a); let L = d.length(); const M = (l1 + l2) * 0.995; if (L > M) { d.multiplyScalar(M / L); t = a.clone().add(d); L = M; } d.normalize();
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), h = l1 * Math.sqrt(Math.max(0, 1 - c * c)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return [a.clone().addScaledVector(d, l1 * c).addScaledVector(p, h), t];
}

export async function createQuietOne() {
  const [gb, gh, gm] = await Promise.all(['body', 'head', 'mouth'].map(part)), root = new THREE.Group(), neck = new THREE.Group(), jaw = { value: 0.35 };
  const bones = BONES.map(b => { const o = new THREE.Bone(); o.name = b[0]; o.position.copy(PIVOT[b[0]]); root.add(o); return o; }), B = Object.fromEntries(bones.map(b => [b.name, b])); root.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones);
  const body = new THREE.SkinnedMesh(skinGeo(gb), skinMaterial(1)); const [gg, gmtl] = gown(), cloth = new THREE.SkinnedMesh(skinGeo(gg, /hips|spine|chest|th/), gmtl); for (const q of [body, cloth]) { root.add(q); q.bind(skel, new THREE.Matrix4()); }
  // jaw opens in the vertex shader: everything under the cheekbones swings around the hinge
  const jawed = m => { const old = m.onBeforeCompile; m.onBeforeCompile = s => { old && old(s); s.uniforms.uJaw = jaw;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uJaw;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float w=smoothstep(.045,-.05,position.y)*smoothstep(-.03,.03,position.z); float a=uJaw*.34*w; vec2 q=transformed.yz-vec2(.085,.004); transformed.yz=vec2(.085,.004)+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); transformed.y-=uJaw*.012*w; }`); }; m.customProgramCacheKey = () => 'jaw' + m.roughness; return m; };
  const head = new THREE.Mesh(gh, jawed(skinMaterial(2.2))), mouth = new THREE.Mesh(gm, jawed(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 0.3 })));
  const hairDown = hair(1), hairUp = hair(-1); hairUp.visible = false; neck.add(head, mouth, hairDown, hairUp); root.add(neck);
  const et = eyeTexture(), eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0128, 32, 24), new THREE.MeshPhysicalMaterial({ map: et, color: 0x8a8278, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0xfff0dd, emissiveMap: et, emissiveIntensity: 0.012 }));
    const uv = e.geometry.attributes.uv, p = e.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.029, 0.5 + p.getY(i) / 0.029); e.position.set(s * 0.0345, 0.130, 0.0655); neck.add(e); eyes.push(e); }
  root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  const T = { r: 0.1, n: 0.05, y: 0 }, tw = { r: 0, n: 0, y: 0 }, cw = V3(), up = V3(), inv = new QT(), look = new QT(), wq = new QT();
  // k: 0 standing, 1 on all fours. gait: metres travelled. stare: 0 head follows body, 1 head aims at you no matter where the body points
  const S = { root, neck, head, eyes, jaw, grab: [null, null], flip: false, k: 0, gait: 0, back: 0, hunch: 0.3, reach: 0, stare: 1, wild: 0, t: 0, next: 0, bones: B,
    update(dt, camera) {
      S.t += dt; S.next -= dt; const k = S.k, t = S.t, mix = (a, b) => a + (b - a) * k;
      if (S.next <= 0) { const w = S.wild; S.next = w ? 0.04 + Math.random() * 0.1 : 0.5 + Math.random() * 2.2; T.r = (Math.random() < 0.5 ? -1 : 1) * (0.06 + Math.random() * 0.34); T.n = (Math.random() - 0.4) * 0.2; T.y = (Math.random() - 0.5) * 0.24; }
      const e = 1 - Math.exp(-dt * 26); for (const q in tw) tw[q] += (T[q] - tw[q]) * e;
      const sway = Math.sin(t * 0.7) * 0.012, br = Math.sin(t * 1.7) * 0.012, ph = S.gait / 0.62, st = S.gait / 0.75, amp = Math.min(1, S.gait * 4);
      // torso
      const drop = Math.sin(k * Math.PI) * 0.10, hp = V3(sway, mix(1.215 - S.reach * 0.1, 0.52 + 0.025 * Math.sin(ph * 12.566)) - drop, mix(-0.03, -0.42)), hq = new QT().setFromAxisAngle(X, mix(0.02 + S.hunch * 0.15 + S.reach * 0.2, 1.42)), cq = new QT().setFromAxisAngle(X, mix(S.hunch + br + S.reach * 0.35, 1.22 + br));
      const wob = Math.sin((k > 0.5 ? ph : st) * 6.283) * 0.10 * amp; hq.premultiply(wq.setFromAxisAngle(Y, wob)); cq.premultiply(wq.setFromAxisAngle(Y, -wob));
      const sq = hq.clone().slerp(cq, 0.5), sp = J.spine.clone().sub(J.hips).applyQuaternion(hq).add(hp), cp = J.chest.clone().sub(J.spine).applyQuaternion(sq).add(sp), put = (n, p, q) => { B[n].position.copy(p); B[n].quaternion.copy(q); }; put('hips', hp, hq); put('spine', sp, sq); put('chest', cp, cq);
      SIDE.forEach((q, i) => { const s = q.s;
        const gait = o => { const c = ((ph + o) % 1 + 1) % 1; return c < 0.6 ? [0.5 - c / 0.6, 0] : [-0.5 + (c - 0.6) / 0.4, Math.sin((c - 0.6) / 0.4 * Math.PI)]; };
        // arm
        const sh = q.sh.clone().sub(J.chest).applyQuaternion(cq).add(cp), [az, al] = gait(i ? 0.5 : 0), l1 = q.sh.distanceTo(q.el), l2 = q.el.distanceTo(q.wr);
        const hs = V3(q.wr.x + s * 0.01, q.wr.y - 0.04 + S.hunch * 0.02, q.wr.z + 0.10 * S.hunch * 3 + Math.sin(st * 6.283 + i * 3.14) * 0.05 * amp).lerp(V3(s * 0.27, 1.78, 0.62), S.reach), hc = V3(s * (0.56 + al * 0.05), 0.045 + al * 0.17, 0.90 + az * 0.60), tgt = hs.lerp(hc, k); tgt.y += Math.sin(k * Math.PI) * 0.25 * (1 - i * 0.6); const gr = S.grab[i]; if (gr) tgt.lerp(gr.p, gr.w);
        const pole = V3(s * mix(0.35, 0.55), mix(0, 1), mix(-1, -0.25)), [el, wr] = ik(sh, tgt, l1, l2, pole), bp = V3(0, 0, -1);
        put('ua' + i, sh, frame(el.clone().sub(sh), pole).multiply(frame(q.el.clone().sub(q.sh), bp).invert())); const fq = frame(wr.clone().sub(el), pole).multiply(frame(q.wr.clone().sub(q.el), bp).invert()); put('fa' + i, el, fq);
        const f = V3(s * 0.35, 0.10, 0.93).normalize(), u = V3(0, 1, 0.0).addScaledVector(f, -f.y).normalize().multiplyScalar(s), yy = f.clone().negate(), zz = V3().crossVectors(u, yy), flat = new QT().setFromRotationMatrix(_m.makeBasis(u, yy, zz)); put('ha' + i, wr, fq.clone().slerp(flat, gr ? gr.flat : k));
        // leg
        const hj = q.hip.clone().sub(J.hips).applyQuaternion(hq).add(hp), [lz, ll] = gait(i ? 0.05 : 0.55), wk = Math.sin(st * 6.283 + i * 3.14) * amp * (S.back ? -1 : 1), wl = Math.max(0, Math.cos(st * 6.283 + i * 3.14)) * amp;
        const ft = V3(q.an.x, q.an.y + wl * 0.05, q.an.z + wk * 0.17).lerp(V3(s * (0.54 + ll * 0.05), 0.085 + ll * 0.15, -0.30 + lz * 0.60), k), lp = V3(s * mix(0.12, 0.7), mix(0, 1), mix(1, 0.15)), [kn, an] = ik(hj, ft, q.hip.distanceTo(q.kn), q.kn.distanceTo(q.an), lp), lb = V3(0, 0, 1);
        put('th' + i, hj, frame(kn.clone().sub(hj), lp).multiply(frame(q.kn.clone().sub(q.hip), lb).invert())); put('sn' + i, kn, frame(an.clone().sub(kn), lp).multiply(frame(q.an.clone().sub(q.kn), lb).invert())); put('ft' + i, an, new QT().setFromAxisAngle(Y, s * k * 0.7)); });
      // head: always the face, always at you (upside down on all fours)
      neck.position.copy(J.neck).sub(J.chest).applyQuaternion(cq).add(cp); root.updateMatrixWorld(true);
      const rest = new QT().setFromAxisAngle(X, mix(0.1, 0.1));
      if (camera) { camera.getWorldPosition(cw); root.worldToLocal(cw); cw.sub(neck.position).normalize(); root.getWorldQuaternion(inv).invert(); up.set(0.0001, k > 0.5 ? -1 : 1, 0).applyQuaternion(inv); _x.crossVectors(up, cw).normalize(); _y.crossVectors(cw, _x); look.setFromRotationMatrix(_m.makeBasis(_x, _y, cw)); rest.slerp(look, S.stare); }
      neck.quaternion.copy(rest).multiply(wq.setFromEuler(new THREE.Euler(tw.n, tw.y, tw.r))); const hu = S.flip || k > 0.5; hairDown.visible = !hu; hairUp.visible = hu; neck.updateMatrixWorld(true);
      if (camera) { camera.getWorldPosition(cw); for (const q of eyes) q.lookAt(cw); }
    } };
  S.update(0.01); return S;
}
