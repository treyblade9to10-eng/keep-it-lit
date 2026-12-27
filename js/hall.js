// First-person hallway. It only moves when your light is off it.
import * as THREE from 'three';
import { createScare } from './scare.js';
import { createQuietOne } from './quietone.js';
import { drawBattery, bars } from './hud.js';
import { buildHall, HALL, flashlight, dust, film, makeRenderer, texturesReady, PHONE } from './world.js';
import { opt, createPause } from './settings.js';
const $ = id => document.getElementById(id), ui = $('ui'), SFX = window.SFX, GOAL = 50;
const r = makeRenderer(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, 0.03, 60), post = film(r); r.toneMappingExposure = 1.5;
scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x020202, 0.06); scene.add(cam, new THREE.HemisphereLight(0x5a6878, 0x2a1c10, 0.16));
const [hall, Q] = await Promise.all([buildHall(), createQuietOne()]); scene.add(hall, Q.root);
const torch = flashlight(PHONE ? 1024 : 2048), motes = dust(700, HALL.w, HALL.h, 18), bounce = new THREE.PointLight(0xffdcb0, 0, 5, 1.6); scene.add(torch, torch.target, motes, bounce);
const face = new THREE.PointLight(0xffd8b0, 0, 3, 1.5); scene.add(face);
const S = { mode: 'menu', t: 0, yaw: 0, pitch: -0.02, ay: 0, ap: 0, x: 0, z: 0.6, bob: 0, bat: 100, off: 0, surv: 0, acc: 0, jt: 0.8, beat: 0, scare: 0, lit: false, lt: 0 }, K = {}, stick = { x: 0, y: 0 };
const M = { phase: 'menu', x: 0.1, z: -6, phi: 0, phiT: 0, k: 0, turn: 0, seen: 0, yaw: Math.PI, burst: 0, rest: 1, t: 0, gait: 0 };
const say = h => { ui.innerHTML = h ? `<div>${h}</div>` : ''; ui.style.display = h ? 'flex' : 'none'; };
const seen = () => { try { return localStorage.kil_dream; } catch { return 0; } };
const saved = () => { try { const s = JSON.parse(localStorage.kil_save || 'null'); return s && s.v === 1 ? s : null; } catch { return null; } };
const night = () => { try { return localStorage.kil_mode === 'nightmare'; } catch { return false; } };
const modeText = () => night() ? 'Mode: Nightmare' : 'Mode: Normal', modeWhy = () => night() ? 'One heart. No items. He is faster.' : 'Three hearts.';
const intro = () => say(`<div class="menu"><div class="txt"><h1>THE QUIET ONE</h1><p>A tape came in the mail with no name on it. You pressed play. You don't remember falling asleep.</p><p class="how">Light stops it, but drains the battery. If the light fails, run and hide. ${PHONE ? 'Left thumb walks (push gently to sneak), right thumb looks. Tap the hand to use things.' : 'Mouse to look, WASD to walk, Shift to sneak, E to use things.'}</p></div><div class="btns">${saved() ? `<button data-cont>Continue: ${saved().keys} of 7 keys${saved().night ? ', Nightmare' : ''}</button>` : ''}<button data-go${saved() ? ' class="alt"' : ''}>${saved() ? 'Start over' : 'Turn on the flashlight'}</button>${seen() ? '<button data-skip class="alt">Skip the dream</button>' : ''}<button data-mode class="alt${night() ? ' nm' : ''}">${modeText()}</button><span>${modeWhy()}</span><a href="index.html">Back to the tapes</a></div></div>`);
function start() { SFX.init(); Object.assign(S, { mode: 'play', yaw: 0, pitch: -0.02, ay: 0, ap: 0, x: 0, z: 0.6, bat: 100, off: 0, surv: 0, scare: 0, lt: 0, tk: 0, beat: 0, knock: 9, dead: false });
  Object.assign(M, { phase: 'still', x: 0.1, z: -12.4, phi: 0, phiT: 0, k: 0, turn: 0, seen: 0, yaw: Math.PI, burst: 0, rest: 1.2, t: 0, gait: 0, warned: false }); Object.assign(Q, { wild: 0, reach: 0, hunch: 0.12, k: 0, gait: 0, stare: 0, back: 1 }); Q.jaw.value = 0.35; face.intensity = 0; say(''); $('hud').style.display = 'block'; if (!PHONE) lock(); }
const lock = () => { try { const p = r.domElement.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch {} };
ui.addEventListener('click', e => { if (e.target.closest('[data-mode]')) { try { localStorage.kil_mode = night() ? 'normal' : 'nightmare'; } catch {} intro(); return; } if (e.target.closest('[data-go]')) { start(); setTimeout(() => import('./chapter.js'), 1500); } else if (e.target.closest('[data-skip]')) { SFX.init(); if (!PHONE) lock(); enterHouse(); } else if (e.target.closest('[data-cont]')) { const s = saved(); SFX.init(); if (!PHONE) lock(); enterHouse(s); } });
addEventListener('keydown', e => K[e.code] = 1); addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
const look = (dx, dy, s) => { s *= opt.look; S.yaw -= dx * s; S.pitch = Math.max(-1.2, Math.min(1.2, S.pitch - dy * s)); };
const T = new Map(), cv = r.domElement;
cv.addEventListener('pointerdown', e => { T.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, walk: e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 }); if (e.pointerType === 'mouse' && S.mode === 'play' && !document.pointerLockElement) lock(); });
addEventListener('pointermove', e => { if (document.pointerLockElement) { look(e.movementX, e.movementY, 0.0021); return; } const t = T.get(e.pointerId); if (!t) return; if (t.walk) { stick.x = Math.max(-1, Math.min(1, (e.clientX - t.sx) / 50)); stick.y = Math.max(-1, Math.min(1, (e.clientY - t.sy) / 50)); } else look(e.clientX - t.x, e.clientY - t.y, 0.0052); t.x = e.clientX; t.y = e.clientY; });
const up = e => { const t = T.get(e.pointerId); if (t && t.walk) stick.x = stick.y = 0; T.delete(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
function fit() { r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 78 : 66; cam.updateProjectionMatrix(); } addEventListener('resize', fit); fit();
const v = new THREE.Vector3(), fwd = new THREE.Vector3();

const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), up3 = new THREE.Vector3(), f3 = new THREE.Vector3(), r3 = new THREE.Vector3(), mm = new THREE.Matrix4(), yq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
// put the monster on whatever surface phi points at: 0 floor, +-90deg walls, 180deg ceiling
function place() {
  const cx = Math.sin(M.phi), cy = -Math.cos(M.phi), hw = HALL.w / 2, hh = HALL.h / 2, d = Math.min(hw / Math.max(1e-4, Math.abs(cx)), hh / Math.max(1e-4, Math.abs(cy))), w = Math.max(0, Math.cos(M.phi)) ** 4;
  Q.root.position.set(cx * d + M.x * w * (Math.abs(M.phi) < 0.6 ? 1 : 0), hh + cy * d, M.z); up3.set(-cx, -cy, 0);
  f3.set((S.x - Q.root.position.x) * w, 0, S.z - M.z); if (f3.lengthSq() < 1e-4) f3.z = 1; f3.addScaledVector(up3, -f3.dot(up3)).normalize(); r3.crossVectors(up3, f3); Q.root.quaternion.setFromRotationMatrix(mm.makeBasis(r3, up3, f3)).multiply(yq.setFromAxisAngle(UP, M.yaw)); Q.root.updateMatrixWorld(true);
}
function lit() { if (S.off > 0) return false; let best = 0; for (const p of [Q.bones.hips.position, Q.bones.chest.position, Q.neck.position]) { v.copy(p).applyMatrix4(Q.root.matrixWorld).sub(cam.position).normalize(); best = Math.max(best, v.dot(fwd)); } return best > Math.cos(0.33); }
function monster(dt) {
  const d = Math.hypot(S.z - M.z, (S.x - Q.root.position.x) * 0.5), night = S.surv / GOAL; M.t += dt; S.lit = lit();
  if (M.phase === 'still') { // a tall person with their back to you. They walk backwards.
    if (S.lit) M.seen += dt;
    if (M.seen > 1.1 && M.turn === 0) { M.turn = 0.001; SFX.crack(0.4); }
    if (M.turn > 0 && M.turn < 1) { const o = M.turn; M.turn = Math.min(1, M.turn + dt / 1.5); if (Math.floor(o * 5) !== Math.floor(M.turn * 5)) SFX.crack(0.22); }
    if (!S.lit) { M.rest -= dt; if (M.rest <= 0) { M.burst -= dt; const q = dt * 0.95; M.z += Math.sign(S.z - M.z) * q; M.gait += q; if (M.burst <= 0) { M.burst = 0.35 + Math.random() * 0.3; M.rest = 0.45 + Math.random() * 0.8; SFX.step(0.22); if (Math.random() < 0.4) SFX.scrape(); } } }
    if ((S.surv > 15 && M.turn >= 1) || d < 4.2 || S.dead || S.surv > 21) { M.phase = 'drop'; M.t = 0; M.turn = 1; SFX.crack(0.6); setTimeout(() => SFX.crack(0.5), 260); SFX.scrape(0.25); }
  } else if (M.phase === 'drop') { // folds onto all fours while you watch
    M.k = Math.min(1, M.t / 1.0); M.yaw = Math.PI * (1 - M.k * M.k * (3 - 2 * M.k)); Q.wild = 1; if (M.t > 1.35) { S.off = Math.max(S.off, 0.9); SFX.flick(); SFX.scuttle(0.5); M.phase = 'hunt'; M.t = 0; M.phi = M.phiT = Math.PI; M.z = Math.max(-18, Math.min(M.z, S.z - 8.5)); M.rest = 1.4; Q.wild = 0; }
  } else if (M.phase === 'hunt') {
    if (!S.lit) { const lost = S.dead ? 2.1 : 1; M.rest -= dt * lost;
      if (M.rest <= 0) { if (M.burst <= 0) { M.burst = 0.32 + Math.random() * 0.25; SFX.scuttle(0.16 + Math.max(0, 0.4 - d * 0.04)); if (Math.random() < 0.38 && d > 2.2) { const o = [0, Math.PI, Math.PI / 2, -Math.PI / 2].filter(a => Math.abs(a - M.phiT) > 0.1); M.phiT = Math.random() < 0.4 ? Math.PI : o[Math.random() * o.length | 0]; M.x = (Math.random() - 0.5) * 0.5; } }
        const q = 2.1 * dt; M.z += Math.sign(S.z - M.z) * q; M.gait += q; M.burst -= dt; if (M.burst <= 0) M.rest = 0.44 * (2.1 / (0.25 + night * 0.15) - 1) * (0.7 + Math.random() * 0.6); }
      M.phi += Math.sign(M.phiT - M.phi) * Math.min(Math.abs(M.phiT - M.phi), dt * 7); }
  }
  // the face is always the face, it just opens wider the longer you look
  Q.jaw.value = ease(Q.jaw.value, S.lit ? Math.min(0.95, 0.4 + S.lt * 0.12) : 0.35, 3, dt); Q.k = M.k; Q.gait = M.gait; Q.stare = M.turn * M.turn * (3 - 2 * M.turn); Q.hunch = M.phase === 'still' ? 0.10 : 0.3; place(); return d;
}

function update(dt) {
  S.t += dt;
  if (S.mode === 'play') {
    S.surv += dt; if (S.surv >= GOAL) { S.mode = 'ring'; S.scare = 0; M.z = -40; place(); SFX.ring(); return; }
    let fx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + stick.x, fz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - stick.y; const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
    const sp = 1.35 * dt; S.x += (Math.cos(S.yaw) * fx - Math.sin(S.yaw) * fz) * sp; S.z += (-Math.sin(S.yaw) * fx - Math.cos(S.yaw) * fz) * sp; S.x = Math.max(-0.8, Math.min(0.8, S.x)); S.z = Math.max(-19, Math.min(1.6, S.z));
    const ob = S.bob; S.bob += Math.min(1, l) * dt * 6.4; if (Math.floor(ob / Math.PI) !== Math.floor(S.bob / Math.PI)) SFX.step(0.12);
    S.off = Math.max(0, S.off - dt); if (S.off <= 0) S.dead = false; fwd.set(-Math.sin(S.ay) * Math.cos(S.ap), Math.sin(S.ap), -Math.cos(S.ay) * Math.cos(S.ap));
    const d = monster(dt), was = bars(S.bat);
    if (S.lit) { S.lt += dt; if (M.phase !== 'drop') S.bat = Math.max(0, S.bat - dt * 6.5); if (S.bat <= 0) { S.off = 3.6; S.dead = true; S.bat = 20; SFX.flick(); } else if (S.lt > 5 && Math.random() < dt * 0.3) { S.off = 0.2 + Math.random() * 0.3; SFX.flick(); } } else { S.lt = 0; if (!S.dead) S.bat = Math.min(100, S.bat + dt * 5.5); }
    if (bars(S.bat) < was) SFX.flick();
    S.knock -= dt; if (S.knock <= 0) { S.knock = 9 + Math.random() * 11; SFX.knock(2 + Math.random() * 2 | 0, Math.random() < 0.5 ? -0.9 : 0.9, 0.7); }
    S.beat -= dt; if (S.beat <= 0) { const c = Math.max(0, Math.min(1, (9 - d) / 8)); S.beat = 1.15 - c * 0.8; SFX.beat(0.2 + c * 0.6); }
    if (d < 1.05 && M.phase !== 'drop') { nightmare(); return; }
    drawBattery(S.bat, S.t, S.dead);
  } else if (S.mode === 'ring') { S.scare += dt; if (S.scare > 2) { nightmare(); return; } }
  else { M.k = 0; M.yaw = 0; M.phi = 0; Q.k = 0; Q.stare = 1; Q.hunch = 0.2; place(); }
  const k = 1 - Math.exp(-dt * 13); S.ay += (S.yaw - S.ay) * k; S.ap += (S.pitch - S.ap) * k;
  cam.position.set(S.x, 1.6 + Math.sin(S.bob * 2) * 0.018 + Math.sin(S.t * 1.3) * 0.004, S.z); cam.rotation.set(S.pitch, S.yaw, Math.sin(S.bob) * 0.004, 'YXZ'); cam.updateMatrixWorld();
  Q.update(dt, cam);
  // torch held low on the right, lagging behind the view
  const dist = Math.hypot(S.x - Q.root.position.x, S.z - M.z), fl = S.off > 0 ? (Math.random() < 0.12 ? 0.2 : 0) : (0.6 + 0.4 * Math.min(1, S.bat / 40)) * (0.97 + 0.03 * Math.sin(S.t * 31)); torch.intensity = 42 * fl * Math.min(1, 0.07 + dist / 13);
  v.set(0.16, -0.2, 0).applyMatrix4(cam.matrixWorld); torch.position.copy(v); fwd.set(-Math.sin(S.ay) * Math.cos(S.ap), Math.sin(S.ap), -Math.cos(S.ay) * Math.cos(S.ap)); torch.target.position.copy(cam.position).addScaledVector(fwd, 6); torch.target.updateMatrixWorld();
  { v.set(0.10, 0.02, 0.55); Q.neck.localToWorld(v); face.position.copy(v); face.intensity = S.lit && S.mode === 'play' || S.mode === 'menu' ? 0.35 * fl * Q.stare * Math.min(1, 0.12 + dist / 14) : 0; } // keeps the face readable at any distance
  bounce.position.copy(cam.position).addScaledVector(fwd, 2); bounce.position.y = 0.7; bounce.intensity = 1.5 * fl * Math.min(1, 0.3 + dist / 7); motes.position.set(Math.sin(S.t * 0.1) * 0.1, Math.sin(S.t * 0.07) * 0.1, 1); motes.material.opacity = 0.3 * fl;
  post.u.hurt.value = 0;
}
// every way the dream can end, it ends here
const fov = () => cam.aspect < 1 ? 78 : 66, scare = createScare({ Q, cam, face, torch, bounce, motes, worlds: () => [hall], hurt: post.u.hurt, SFX, fov });
function nightmare() { S.mode = 'scare'; $('hud').style.display = 'none'; const y = S.yaw; Q.root.scale.setScalar(1); scare.start(true, y); try { localStorage.kil_dream = 1; } catch {} }
let house = null, loading = null;
async function enterHouse(from) { if (loading) return; loading = 1; S.mode = 'load'; $('black').style.display = 'block'; $('black').style.opacity = 1; say(''); $('hud').style.display = 'none'; const { createChapter } = await import('./chapter.js'); scene.remove(hall); hall.traverse(o => { if (o.geometry) o.geometry.dispose(); }); house = await createChapter({ r, scene, cam, post, Q, torch, bounce, motes, face, S, K, stick, $, SFX, fov, night, lock, unlock: () => document.exitPointerLock && document.exitPointerLock() }); house.begin(); if (from) house.restore(from); window.KIL.house = house; }
await texturesReady(); drawBattery(100, 0, false); S.mode = 'menu'; intro(); let last = performance.now();
const P = createPause({ can: () => S.mode === 'play' && !(house && (house.C.note || house.C.trans)), lock, phone: PHONE, onPause: () => { for (const k in K) K[k] = 0; stick.x = stick.y = 0; T.clear(); if (house) house.keep(); } });
function tick(dt) { if (P.on) return; if (house) house.step(dt); else if (S.mode === 'scare') { S.t += dt; const over = scare.update(dt); $('black').style.display = scare.black ? 'block' : 'none'; $('black').style.opacity = scare.black; if (over) enterHouse(); else Q.update(dt, cam); } else if (S.mode !== 'load') update(dt); }
r.setAnimationLoop(n => { if (window.PAUSE) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; tick(dt); post.render(house ? house.view : scene, cam, S.t); window.READY = 1; });
window.KIL = { P, K, S, Q, M, start, cam, update, tick, enterHouse, nightmare, scare, r };
