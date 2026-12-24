// Sculpts The Quiet One from distance fields and bakes meshes to assets/monster/*.bin
// Run: node tools/sculpt.js   (metres, y up, face looks toward +z)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../assets/monster'); fs.mkdirSync(OUT, { recursive: true });
const { sqrt, min, max, abs, sin, cos, hypot, exp } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
function seg(x, y, z, a, b, ra, rb) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t);
}
function ell(x, y, z, c, r) {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
  const k0 = sqrt(a * a + b * b + d * d), k1 = hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-9 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
}
// cheap value noise for lumps + colour
function h3(i, j, k) { let n = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }
function vn(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (dj, dk) => mix(h3(i, j + dj, k + dk), h3(i + 1, j + dj, k + dk), u);
  return mix(mix(L(0, 0), L(1, 0), v), mix(L(0, 1), L(1, 1), v), w);
}
const fbm = (x, y, z) => vn(x, y, z) * 0.55 + vn(x * 2.1, y * 2.1, z * 2.1) * 0.28 + vn(x * 4.3, y * 4.3, z * 4.3) * 0.17;

// ---------- limbs, built once as point lists (each side slightly different) ----------
function buildArm(s) {
  const sh = [s * 0.262, 2.12, -0.05], el = [s * (s < 0 ? 0.40 : 0.365), 1.50, -0.10], wr = [s * (s < 0 ? 0.335 : 0.37), s < 0 ? 0.93 : 0.86, 0.10];
  const fingers = [], dir = [wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]]; const l = hypot(...dir); dir.forEach((v, i) => dir[i] = v / l);
  const palm = [wr[0] + dir[0] * 0.075, wr[1] - 0.085, wr[2] + 0.02];
  for (let f = 0; f < 4; f++) {
    const o = (f - 1.5), len = [0.9, 1.05, 1.0, 0.82][f] * (s < 0 ? 1 : 1.12);
    let p = [palm[0] + s * 0.004, palm[1] - 0.022 + abs(o) * 0.006, palm[2] - o * 0.021], a = 0.12 + 0.07 * f * (s < 0 ? 1 : 0.5), pts = [p];
    const spread = -o * 0.13;
    for (const L of [0.105, 0.085, 0.066]) { const q = [p[0] - s * sin(a) * L, p[1] - cos(a) * L, p[2] + spread * L * 1.2]; pts.push(q); p = q; a += 0.26 + 0.1 * ((f * 7) % 3) / 2; }
    for (let i = 0; i < pts.length; i++) if (i) pts[i] = [mix(palm[0], pts[i][0], 1), palm[1] + (pts[i][1] - palm[1]) * len, pts[i][2]];
    fingers.push(pts);
  }
  const tb = [wr[0] - s * 0.008, wr[1] - 0.035, wr[2] + 0.03];
  fingers.push([tb, [tb[0] - s * 0.018, tb[1] - 0.05, tb[2] + 0.045], [tb[0] - s * 0.03, tb[1] - 0.11, tb[2] + 0.062], [tb[0] - s * 0.045, tb[1] - 0.16, tb[2] + 0.06]]);
  return { sh, el, wr, palm, fingers, s };
}
const ARMS = [buildArm(-1), buildArm(1)];
const LEGS = [-1, 1].map(s => ({ s, hip: [s * 0.098, 1.20, -0.01], kn: [s * (s < 0 ? 0.125 : 0.105), 0.655, s < 0 ? 0.085 : 0.05], an: [s * 0.15, 0.085, s < 0 ? -0.05 : -0.09] }));

function dHand(x, y, z, A) {
  if (y > A.wr[1] + 0.12) return 1;
  let d = smin(seg(x, y, z, A.wr, [A.palm[0], A.palm[1] + 0.02, A.palm[2] + 0.022], 0.019, 0.014), seg(x, y, z, A.wr, [A.palm[0], A.palm[1] + 0.02, A.palm[2] - 0.026], 0.019, 0.014), 0.02);
  for (const f of A.fingers) {
    let e = seg(x, y, z, f[0], f[1], 0.0105, 0.0082);
    e = min(e, seg(x, y, z, f[1], f[2], 0.0084, 0.0072)); e = min(e, seg(x, y, z, f[2], f[3], 0.0074, 0.0032));
    for (const [i, r] of [[0, 0.0135], [1, 0.0112], [2, 0.0096]]) e = smin(e, hypot(x - f[i][0], y - f[i][1], z - f[i][2]) - r, 0.008);
    d = smin(d, e, 0.009);
  }
  return d;
}
function body(x, y, z) {
  const ax = abs(x);
  // ribcage: ribs are ridges pushed out of an egg, sloping down toward the front
  let chest = ell(x, y, z, [0, 1.87, -0.055], [0.178, 0.285, 0.128]);
  if (chest < 0.08) {
    const front = clamp((z + 0.12) / 0.2), ph = (y + front * front * 0.085 - 0.012 * sin(ax * 22)) / 0.0475;
    let r = 0.5 + 0.5 * cos(ph * 6.2832); r = Math.pow(r, 0.8);
    const mask = ss(1.60, 1.70, y) * (1 - ss(2.02, 2.09, y)) * ss(0.012, 0.045, z > -0.05 ? ax : ax + 0.0);
    chest += mix(0, 0.017, mask) * (1 - r);
    // sternum groove + the arch where the ribs end
    if (z > 0) chest += 0.007 * exp(-(((ax - 0.022) / 0.012) ** 2)) * ss(1.7, 1.76, y);
  }
  // hollow belly
  let d = chest;
  const waist = ell(x, y, z, [0, 1.47, -0.07], [0.098, 0.26, 0.068]);
  d = smin(d, waist, 0.055);
  d = smax(d, -ell(x, y, z, [0, 1.545, 0.075], [0.105, 0.12, 0.085]), 0.04);
  // pelvis: iliac crests stick out
  d = smin(d, ell(x, y, z, [0, 1.225, -0.035], [0.125, 0.092, 0.078]), 0.05);
  d = smin(d, seg(ax, y, z, [0.055, 1.325, -0.085], [0.118, 1.30, -0.005], 0.017, 0.016), 0.045);
  d = smin(d, seg(ax, y, z, [0.118, 1.30, -0.005], [0.098, 1.245, 0.03], 0.016, 0.010), 0.045);
  // hunched upper back, traps
  d = smin(d, ell(x, y, z, [0, 2.06, -0.105], [0.15, 0.105, 0.085]), 0.06);
  d = smin(d, seg(ax, y, z, [0.03, 2.17, -0.07], [0.235, 2.135, -0.06], 0.03, 0.026), 0.05);
  // collarbones, shoulder blades
  d = smin(d, seg(ax, y, z, [0.02, 2.075, 0.052], [0.12, 2.108, 0.042], 0.0115, 0.0105), 0.016);
  d = smin(d, seg(ax, y, z, [0.12, 2.108, 0.042], [0.25, 2.145, -0.035], 0.0105, 0.014), 0.018);
  d = smax(d, -ell(ax, y, z, [0.105, 2.128, 0.028], [0.055, 0.017, 0.028]), 0.02);
  d = smin(d, seg(ax, y, z, [0.23, 2.12, -0.10], [0.085, 1.86, -0.182], 0.014, 0.009), 0.03);
  d = smin(d, seg(ax, y, z, [0.23, 2.12, -0.10], [0.07, 2.09, -0.175], 0.015, 0.010), 0.03);
  // spine knobs
  if (z < 0.02 && ax < 0.08) { const n = Math.round((y - 1.25) / 0.052), yy = 1.25 + clamp(n, 0, 18) * 0.052, t = (yy - 1.25) / 0.93;
    const sz = -0.125 - 0.062 * ss(0.25, 0.85, t) + 0.02 * ss(0.9, 1.02, t); d = smin(d, ell(x, y, z, [0, yy, sz], [0.012, 0.018, 0.017]), 0.022); }
  // neck reaching forward with tendons
  d = smin(d, seg(x, y, z, [0, 2.13, -0.085], [0, 2.245, -0.005], 0.043, 0.033), 0.045);
  d = smin(d, seg(ax, y, z, [0.016, 2.085, 0.045], [0.040, 2.255, 0.018], 0.007, 0.007), 0.016);
  d = smin(d, seg(x, y, z, [0, 2.17, 0.012], [0, 2.225, 0.022], 0.013, 0.010), 0.02);
  // arms
  for (const A of ARMS) if (x * A.s > 0.1) {
    const { sh, el, wr } = A;
    let a = seg(x, y, z, sh, el, 0.036, 0.021);
    a = smin(a, ell(x, y, z, [mix(sh[0], el[0], 0.38), mix(sh[1], el[1], 0.38), mix(sh[2], el[2], 0.38) + 0.012], [0.027, 0.15, 0.031]), 0.03);
    a = smin(a, hypot(x - sh[0], y - sh[1], z - sh[2]) - 0.046, 0.04);
    a = smin(a, ell(x, y, z, el, [0.029, 0.04, 0.034]), 0.03);
    a = smin(a, seg(x, y, z, [el[0], el[1], el[2] - 0.014], [wr[0] + A.s * 0.008, wr[1], wr[2] - 0.014], 0.017, 0.011), 0.014);
    a = smin(a, seg(x, y, z, [el[0], el[1] - 0.02, el[2] + 0.014], [wr[0] - A.s * 0.006, wr[1], wr[2] + 0.012], 0.023, 0.011), 0.014);
    a = smin(a, hypot(x - wr[0] - A.s * 0.012, y - wr[1] - 0.012, z - wr[2] + 0.012) - 0.015, 0.014);
    a = smin(a, dHand(x, y, z, A), 0.014); d = smin(d, a, 0.035);
  }
  // legs
  if (y < 1.4) for (const L of LEGS) {
    const { hip, kn, an, s } = L;
    let a = seg(x, y, z, hip, kn, 0.060, 0.030);
    a = smin(a, ell(x, y, z, kn, [0.039, 0.05, 0.042]), 0.03);
    a = smin(a, ell(x, y, z, [kn[0], kn[1] + 0.005, kn[2] + 0.03], [0.022, 0.028, 0.016]), 0.012);
    a = smin(a, seg(x, y, z, [kn[0], kn[1] - 0.05, kn[2] + 0.012], an, 0.022, 0.018), 0.02);
    a = smin(a, ell(x, y, z, [mix(kn[0], an[0], 0.3), mix(kn[1], an[1], 0.3), mix(kn[2], an[2], 0.3) - 0.022], [0.03, 0.13, 0.031]), 0.03);
    a = smin(a, hypot(x - an[0] - s * 0.018, y - an[1], z - an[2]) - 0.017, 0.014); a = smin(a, hypot(x - an[0] + s * 0.018, y - an[1] - 0.008, z - an[2]) - 0.016, 0.014);
    a = smin(a, hypot(x - an[0], y - 0.034, z - an[2] + 0.035) - 0.029, 0.03);
    const bx = an[0] + s * 0.025, bz = an[2] + 0.17;
    a = smin(a, seg(x, y, z, an, [bx, 0.03, bz], 0.026, 0.022), 0.03);
    for (let t = 0; t < 5; t++) { const o = (t - 2) * 0.017; a = smin(a, seg(x, y, z, [bx + o, 0.03, bz - 0.01], [bx + o * 1.5, 0.011, bz + 0.085 - abs(t - 1) * 0.009], 0.0125, 0.0075), 0.008); }
    d = smin(d, a, 0.03);
  }
  return d + (fbm(x * 26, y * 14, z * 26) - 0.5) * 0.006;
}

// ---------- head: origin at the top of the neck ----------
function head(x, y, z) {
  const ax = abs(x);
  let d = ell(x, y, z, [0, 0.185, -0.012], [0.082, 0.112, 0.103]);              // cranium
  d = smin(d, ell(x, y, z, [0, 0.10, 0.028], [0.062, 0.085, 0.066]), 0.04);       // face block
  d = smin(d, seg(ax, y, z, [0.028, 0.101, 0.082], [0.069, 0.112, 0.028], 0.0125, 0.0105), 0.022); // cheekbones
  d = smin(d, seg(ax, y, z, [0.012, 0.162, 0.088], [0.058, 0.158, 0.056], 0.0105, 0.0095), 0.02);  // brow
  // long jaw, dropped open
  d = smin(d, seg(ax, y, z, [0.065, 0.085, 0.004], [0.051, -0.035, 0.022], 0.0125, 0.0125), 0.022);
  d = smin(d, seg(ax, y, z, [0.051, -0.035, 0.022], [0.014, -0.088, 0.078], 0.013, 0.0135), 0.018);
  d = smin(d, ell(x, y, z, [0, -0.088, 0.079], [0.024, 0.016, 0.016]), 0.018);
  d = smin(d, ell(x, y, z, [0, -0.045, 0.028], [0.042, 0.055, 0.032]), 0.03);      // throat
  // skin stretched over the open cheeks
  d = smin(d, seg(ax, y, z, [0.052, 0.09, 0.05], [0.040, -0.05, 0.052], 0.0085, 0.0085), 0.022);
  d = smin(d, seg(ax, y, z, [0.046, 0.08, 0.066], [0.035, -0.058, 0.066], 0.0045, 0.0045), 0.012);
  d = smin(d, seg(x, y, z, [0, 0.07, -0.02], [0, -0.07, -0.008], 0.043, 0.036), 0.02); // back of the throat
  // nose: mostly gone
  d = smin(d, seg(x, y, z, [0, 0.146, 0.09], [0, 0.103, 0.107], 0.0075, 0.0085), 0.016);
  // carve
  d = smax(d, -ell(ax, y, z, [0.035, 0.131, 0.090], [0.0235, 0.0185, 0.040]), 0.014);  // sockets
  d = smax(d, -ell(ax, y, z, [0.086, 0.15, 0.036], [0.018, 0.04, 0.036]), 0.022);     // temples
  d = smax(d, -ell(ax, y, z, [0.074, 0.045, 0.045], [0.018, 0.045, 0.03]), 0.022);   // cheeks
  d = smax(d, -ell(ax, y, z, [0.0062, 0.095, 0.115], [0.0036, 0.0085, 0.012]), 0.004);  // nostrils
  // mouth: a tall ragged hole
  const wob = 0.0025 * sin(x * 190) + 0.002 * sin(x * 97 + 1);
  d = smax(d, -ell(x, y + wob, z, [0, 0.004, 0.088], [0.0375, 0.071, 0.075]), 0.008);
  // ears, shrivelled
  d = smin(d, ell(ax, y, z, [0.083, 0.118, -0.014], [0.006, 0.021, 0.013]), 0.008);
  // skin folds radiating off the mouth and eyes + lumps
  const mr = hypot(x * 1.5, (y - 0.004) * 0.8), fold = sin(Math.atan2(y - 0.004, x) * 34 + fbm(x * 40, y * 40, z * 40) * 7);
  d += 0.0011 * fold * exp(-(((mr - 0.066) / 0.016) ** 2)) * ss(0.02, 0.05, z);
  d += 0.0010 * sin(y * 520 + fbm(x * 30, y * 30, 3) * 9) * ss(0.175, 0.2, y) * (1 - ss(0.235, 0.26, y)) * ss(0.03, 0.06, z);
  return d + (fbm(x * 60, y * 60, z * 60) - 0.5) * 0.0035;
}
// gums + teeth (separate, finer)
const TEETH = [];
for (const up of [1, 0]) { const N = up ? 13 : 12; for (let i = 0; i < N; i++) {
  const a = ((i + 0.5) / N - 0.5) * 2.45, r = h3(i, up, 7), r2 = h3(i, up, 19); if (!up && i === 3) continue;
  const R = up ? 0.032 : 0.029, cz = up ? 0.043 : 0.036, y0 = up ? 0.062 : -0.054, len = (up ? 0.026 : 0.021) * (0.62 + r * 0.75) * (1 - 0.25 * abs(a) / 1.2);
  const x0 = sin(a) * R, z0 = cz + cos(a) * R; TEETH.push([[x0, y0, z0], [x0 * (0.95 + r2 * 0.1) + (r2 - 0.5) * 0.005, y0 + (up ? -len : len), z0 + (r - 0.5) * 0.006], 0.0040, 0.0016 + r2 * 0.0012]); } }
function gums(x, y, z) {
  let d = 1; for (const [y0, R, cz, r] of [[0.073, 0.032, 0.042, 0.0082], [-0.064, 0.029, 0.035, 0.0082]]) {
    const q = hypot(x, z - cz) - R; let t = hypot(q, (y - y0) * 0.75) - r; t = smax(t, cz - 0.004 - z, 0.006); d = min(d, t); }
  const tongue = smin(ell(x, y, z, [0, -0.047 + 6 * x * x, 0.05], [0.021, 0.009, 0.036]), ell(x, y, z, [0, -0.04, 0.02], [0.022, 0.02, 0.02]), 0.02);
  return min(d, tongue) + (fbm(x * 130, y * 130, z * 130) - 0.5) * 0.003;
}
const teeth = (x, y, z) => { let d = 1; for (const t of TEETH) { const e = seg(x, y, z, t[0], t[1], t[2], t[3]); if (e < d) d = e; } return d; };
const mouth = (x, y, z) => smin(gums(x, y, z), teeth(x, y, z), 0.003);

// ---------- colour ----------
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
function skin(x, y, z, ao) { // pallid, blotchy
  let c = lerp3([0.55, 0.52, 0.49], [0.37, 0.37, 0.37], ss(0.35, 0.65, fbm(x * 9 + 3, y * 9, z * 9)));
  c = lerp3(c, [0.36, 0.22, 0.22], 0.45 * ss(0.52, 0.72, fbm(x * 17, y * 13 + 9, z * 17)));
  c = lerp3(c, [0.27, 0.27, 0.33], 0.5 * ss(0.55, 0.72, fbm(x * 12 + 40, y * 12, z * 12)));
  return lerp3([c[0] * 0.30, c[1] * 0.16, c[2] * 0.14], c, ss(0.0, 0.75, ao));
}
function colBody(x, y, z, ao) {
  let c = skin(x, y, z, ao);
  if (y > 2.19 && abs(x) < 0.07) c = lerp3(c, [0.03, 0.006, 0.006], ss(2.19, 2.225, y)); // hidden inside the throat
  let g = 0; for (const A of ARMS) if (x * A.s > 0) g = max(g, 1 - ss(A.wr[1] - 0.30, A.wr[1] + 0.12, y)); if (abs(x) < 0.25) g = 1 - ss(0.02, 0.55, y);
  return lerp3(c, [0.085, 0.06, 0.05], g * (0.55 + 0.4 * fbm(x * 30, y * 20, z * 30))); // grime on hands and feet
}
function colHead(x, y, z, ao) {
  let c = skin(x * 1.6, y * 1.6, z * 1.6, ao); const ax = abs(x);
  const e = exp(-((hypot(ax - 0.035, (y - 0.13) * 1.1, (z - 0.085) * 0.7) / 0.03) ** 2)); c = lerp3(c, [0.045, 0.022, 0.028], 0.95 * e);
  const m = hypot(x / 0.0375, (y - 0.004) / 0.071); if (z > 0.02) c = lerp3(c, [0.10, 0.03, 0.028], 0.85 * exp(-(((m - 0.95) / 0.2) ** 2)));
  if (m < 0.95 && z < 0.085 && z > -0.03) c = lerp3(c, [0.05, 0.008, 0.008], 0.9);
  // something dark ran down the chin
  if (y < -0.01 && z > 0.02) c = lerp3(c, [0.075, 0.014, 0.012], 0.8 * ss(0.46, 0.6, fbm(x * 95, y * 9, 2)));
  return c;
}
function colMouth(x, y, z, ao) {
  const t = teeth(x, y, z), g = gums(x, y, z), k = ss(-0.0006, 0.0010, g - t); const root = clamp(min(abs(y - 0.060), abs(y + 0.056)) / 0.018);
  const tooth = lerp3([0.24, 0.13, 0.06], [0.50, 0.42, 0.29], ss(0, 0.8, root) * (0.6 + 0.4 * fbm(x * 200, y * 80, z * 200)));
  const c = lerp3([0.075, 0.018, 0.018], tooth, k); return c.map(v => v * mix(0.35, 1, ao));
}

// ---------- naive surface nets ----------
function mesh(name, f, colf, lo, hi, h, aoR) {
  const T = Date.now(), n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), B = 6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // skip empty blocks
    const c = B * h / 2, v = f(lo[0] + i * h + c, lo[1] + j * h + c, lo[2] + k * h + c); if (v > c * 1.75 + 0.03) continue;
    for (let kk = k; kk < min(k + B, nz); kk++) for (let jj = j; jj < min(j + B, ny); jj++) for (let ii = i; ii < min(i + B, nx); ii++) F[ii + nx * (jj + ny * kk)] = f(lo[0] + ii * h, lo[1] + jj * h, lo[2] + kk * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), V = [], I = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(c => F[at(i + c[0], j + c[1], k + c[2])]); let m = 0; v.forEach((q, b) => { if (q < 0) m |= 1 << b; }); if (m === 0 || m === 255) continue;
    let s = [0, 0, 0], cnt = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); for (let q = 0; q < 3; q++) s[q] += mix(C[a][q], C[b][q], t); cnt++; }
    id[at(i, j, k)] = V.length / 3; V.push(lo[0] + (i + s[0] / cnt) * h, lo[1] + (j + s[1] / cnt) * h, lo[2] + (k + s[2] / cnt) * h);
  }
  const quad = (a, b, c, d, fl) => { if (min(a, b, c, d) < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = F[at(i, j, k)] < 0;
    if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a);
  }
  const N = V.length / 3, P = new Float32Array(V), Nn = new Int8Array(N * 4), Co = new Uint8Array(N * 4), e = h * 0.6;
  for (let i = 0; i < N; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]; const l = hypot(...g) || 1; g = g.map(v => v / l);
    let ao = 0, w = 0; for (let s = 1; s <= 5; s++) { const r = aoR * s / 5; ao += clamp(f(x + g[0] * r, y + g[1] * r, z + g[2] * r) / r) / s; w += 1 / s; } ao /= w;
    const c = colf(x, y, z, ao); for (let q = 0; q < 3; q++) { Nn[i * 4 + q] = Math.round(g[q] * 127); Co[i * 4 + q] = Math.round(255 * sqrt(clamp(c[q]))); } Co[i * 4 + 3] = Math.round(255 * ao);
  }
  const head = new Uint32Array([N, I.length]);
  fs.writeFileSync(path.join(OUT, name + '.bin'), Buffer.concat([head, P, Nn, Co, new Uint32Array(I)].map(a => Buffer.from(a.buffer))));
  console.log(name, 'verts', N, 'tris', I.length / 3, ((Date.now() - T) / 1000).toFixed(1) + 's');
}
mesh('body', body, colBody, [-0.52, -0.02, -0.26], [0.52, 2.36, 0.26], 0.0062, 0.05);
mesh('head', head, colHead, [-0.11, -0.125, -0.13], [0.11, 0.315, 0.135], 0.0024, 0.022);
mesh('mouth', mouth, colMouth, [-0.055, -0.085, -0.01], [0.055, 0.09, 0.105], 0.0014, 0.01);
