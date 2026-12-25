// Chapter One: wake up, find seven keys, burn the house.
import * as THREE from 'three';
import { buildHouse, roomAt, ROOMS, DOORS } from './house.js';
import { createScare } from './scare.js';
import { buildOutside, flames } from './fire.js';
import { drawClock, drawBattery, drawKeys, bars } from './hud.js';
import { texturesReady, PHONE } from './world.js';
export const NOTES = [
  ['Danny', "If you're reading this, you watched the tape. I'm sorry. That's how he brings people here.\n\nThere are seven locks on the front door. The keys are still in the house.\n\nKeep your light on him. He can't move in the light."],
  ['Mom', "HOUSE RULES\n\n1. Every light stays on.\n2. If it goes dark, don't run. Shine a light on him and hold it there until he leaves.\n3. If something knocks, nobody answers."],
  ['Danny', "Dad doesn't sleep anymore. He stands in the hall and faces the wall.\n\nLast night I checked how tall he was against the door frame.\n\nHe doesn't fit under it now."],
  ['Dad', "It gets in when the lights are off. My arms ache. They won't stop growing.\n\nI put seven locks on the front door tonight and hid the keys where I won't remember.\n\nThe locks are not to keep something out."],
  ['Mom', "I'm taking the little one and leaving tonight.\n\nDanny won't come. He says somebody has to keep the light on his father.\n\nI told him I'd come back for him."],
  ['Danny', "Light only stops him. Batteries die. Bulbs burn out. He just stands there and waits.\n\nBut there's one kind of light he can't wait out.\n\nThe gas can is next to the stove."],
  ['Danny', "You were the little one. You got out.\n\nDon't let him follow you through that door. Burn the house with him inside it.\n\nI'm glad you came back.\n\nKeep it lit."]];
const POUR = [{ room: 'living', x: 2.8, z: 8.9, name: 'the living room' }, { room: 'parents', x: 9.2, z: 3.4, name: "Mom and Dad's room" }, { room: 'hall', x: 6.2, z: 5.85, name: 'the hallway' }];
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

export async function createChapter(ctx) {
  const { r, scene, cam, post, Q, torch, bounce, motes, face, S, K, stick, $, SFX, fov, unlock } = ctx, home = await buildHouse(); await texturesReady();
  const lamp = new THREE.PointLight(0xffb468, 0, 7, 1.6), tvl = new THREE.PointLight(0x9cc8d8, 0, 5, 1.6); lamp.position.set(1.45, 1.15, 1.35); tvl.position.set(1.1, 1.2, 9.2); home.group.add(lamp, tvl); scene.add(home.group); scene.fog.density = 0.05;
  const fire = flames([[12, 0, 9.6, 0.9, 0.9], [12.5, 0, 8.9, 1.1, 1.3], [11.4, 0, 8.6, 1.1, 1.4], [12.1, 0, 7.9, 1.4, 1.8], [11, 0, 7.5, 1.3, 1.9], [13.1, 0, 7.6, 1.3, 1.9], [10.6, 0, 6.4, 1.4, 2.1], [12.9, 0, 6.2, 1.4, 2.1], [11.7, 0, 5.6, 1.5, 2.2], [9.4, 0, 5.8, 1.5, 2.1]]); fire.visible = false; fire.material.uniforms.a.value = 0; home.group.add(fire);
  const wet = POUR.map(p => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), new THREE.MeshPhysicalMaterial({ color: 0x0c0906, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.set(1.2, 0.8, 1); m.position.set(p.x, 0.007, p.z); m.visible = false; home.group.add(m); return m; });
  let out = null;
  const C = { mode: 'wake', t: 0, keys: 0, note: false, act: null, prog: 0, gas: false, poured: 0, hidden: null, caught: 0, msg: '', msgT: 0, night: 0, tv: 0, knock: 14, lastRoom: '', bed: null };
  const M = { state: 'off', x: 9, z: 5.85, path: null, pt: 0, burst: 0, rest: 1, k: 0, gait: 0, yaw: 0, lost: 0, gone: 6, lt: 0, tx: 0, tz: 0, wait: 0, saw: false };
  const scare = createScare({ Q, cam, face, torch, bounce, motes, worlds: () => [home.group], hurt: post.u.hurt, SFX, fov });
  const say = (txt, sec = 4) => { C.msg = txt; C.msgT = sec; const e = $('cap'); e.textContent = txt; e.style.opacity = txt ? 1 : 0; };
  const bars_ = on => document.body.classList.toggle('cine', on), lids = o => { $('lid').style.setProperty('--o', o); $('lid').style.display = o >= 1 ? 'none' : 'block'; }, black = a => { $('black').style.opacity = a; $('black').style.display = a > 0 ? 'block' : 'none'; };
  // key 1 is always beside the bed. the rest: one per room, shuffled inside the room.
  function deal() { for (const s of home.spots) { s.done = false; s.key = false; s.cell = false; } const by = {}; for (const s of home.spots) (by[s.room] = by[s.room] || []).push(s); for (const k in by) { const l = by[k]; (k === 'bed' ? l[0] : l[Math.random() * l.length | 0]).key = true; } for (const s of home.spots) if (!s.key) s.cell = Math.random() < 0.6; }
  function goal() { return C.keys < 7 ? (C.keys ? `Find the keys. ${7 - C.keys} left.` : 'Find a way out.') : !C.gas ? 'Get the gas can from the kitchen.' : C.poured < 3 ? `Pour gas in ${POUR.find((p, i) => !wet[i].visible).name}.` : 'Unlock the front door.'; }
  const showGoal = () => { $('goal').textContent = goal(); };
  function begin() { Object.assign(C, { mode: 'wake', t: 0, step: 0, keys: 0, gas: false, poured: 0, night: 0, tv: 0 }); deal(); wet.forEach(w => w.visible = false); home.locks.forEach(l => l.visible = true); home.gas.visible = true; Object.assign(S, { mode: 'cine', bat: 100, off: 0, dead: false, lt: 0, lit: false }); Object.assign(M, { state: 'off', gone: 7 }); $('hud').style.display = 'none'; bars_(true); lids(0); black(0); Q.root.visible = false; home.glass.visible = false; drawKeys(0); }
  function play() { S.mode = 'play'; C.mode = 'play'; bars_(false); lids(1); black(0); $('hud').style.display = 'block'; document.body.classList.add('house'); showGoal(); say(''); }
  const rand = a => a[Math.random() * a.length | 0], mid = k => { const q = ROOMS[k]; return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]; };
  function vanish(sec) { M.state = 'off'; M.gone = sec; M.path = null; M.lt = 0; Q.root.visible = false; }
  function appear() { let best = null, bd = -1; for (const k in ROOMS) { const [x, z] = mid(k), d = Math.hypot(x - S.x, z - S.z), ok = d > 4.5 && !home.see(S.x, S.z, x, z); if (ok) { const q = d + Math.random() * 5; if (q > bd) { bd = q; best = [x, z]; } } } if (!best) { M.gone = 1.5; return; } M.x = best[0]; M.z = best[1]; M.state = 'roam'; M.path = null; M.rest = 1; M.burst = 0; M.k = 0; M.wait = 0; M.lost = 0; Q.root.visible = true; }
  function go(x, z) { M.path = home.path(M.x, M.z, x, z); M.tx = x; M.tz = z; }
  const pan = () => { const a = Math.atan2(M.x - S.x, -(M.z - S.z)) + S.yaw; return Math.sin(a) * 0.9; }, fwd = new THREE.Vector3(), v = new THREE.Vector3();
  function lit() { if (S.off > 0 || C.hidden || M.state === 'off') return false; const dx = M.x - S.x, dz = M.z - S.z, d = Math.hypot(dx, dz); if (d > 11 || !home.see(S.x, S.z, M.x, M.z)) return false; for (const y of [0.5, 1.2, 2.1]) { v.set(dx, (M.k > 0.5 ? y * 0.45 : y) - 1.6, dz).normalize(); if (v.dot(fwd) > Math.cos(0.38)) return true; } return false; }
  function monster(dt) {
    if (M.state === 'off') { S.lit = false; if (C.keys > 0) { M.gone -= dt; if (M.gone <= 0) appear(); } return 99; }
    const d = Math.hypot(M.x - S.x, M.z - S.z), los = !C.hidden && home.see(S.x, S.z, M.x, M.z); S.lit = lit();
    if (S.lit) { M.lt += dt; Q.jaw.value = Math.min(1.2, 0.4 + M.lt * 0.3); if (M.lt > 2.8) { S.off = Math.max(S.off, 0.45); SFX.flick(); SFX.at(pan(), () => { SFX.scuttle(0.5); SFX.scrape(0.2); }); vanish(9 - C.keys * 0.6 + Math.random() * 5); say('It let go.', 1.6); return 99; } M.path = null; M.pt = 0; }
    else { M.lt = Math.max(0, M.lt - dt * 0.6); Q.jaw.value += (0.35 - Q.jaw.value) * dt * 3;
      if (los && d < 7.5 || (!C.hidden && d < 2.2)) { if (M.state !== 'hunt') { M.state = 'hunt'; SFX.at(pan(), () => SFX.crack(0.5)); SFX.boom(0.35); } M.lost = 0; } else if (M.state === 'hunt') { M.lost += dt; if (M.lost > 5 || C.hidden && M.lost > 1.5) { M.state = 'roam'; M.path = null; M.wait = 0; } }
      M.pt -= dt; if (M.state === 'hunt') { if (M.pt <= 0) { M.pt = 0.3; if (!C.hidden) go(S.x, S.z); } } else if (!M.path || !M.path.length) { M.wait -= dt; if (M.wait <= 0) { const h = C.hidden; M.sweeps = (M.sweeps || 0) + 1; if (M.sweeps % 3 === 0) go(h ? h.nx : S.x, h ? h.nz : S.z); else go(...mid(rand(Object.keys(ROOMS)))); M.wait = 0.8 + Math.random() * 1.6; } }
      const fast = M.state === 'hunt' || S.dead, sp = (fast ? 1.45 + C.keys * 0.075 : 0.95 + C.keys * 0.04) * (S.dead ? 1.25 : 1);
      M.rest -= dt; if (M.rest <= 0 && M.path && M.path.length) { if (M.burst <= 0) { M.burst = fast ? 0.7 : 0.55; const vol = Math.max(0, 0.42 - d * 0.035); if (vol > 0) SFX.at(pan(), () => fast ? SFX.scuttle(vol) : SFX.step(vol * 1.3)); }
        let q = sp * dt / 0.82; M.gait += q; while (q > 0 && M.path.length) { let i = Math.min(4, M.path.length - 1); while (i > 0 && !home.see(M.x, M.z, M.path[i][0], M.path[i][1], true)) i--; const [tx, tz] = M.path[i], l = Math.hypot(tx - M.x, tz - M.z); if (l <= q) { M.x = tx; M.z = tz; M.path.splice(0, i + 1); q -= l; } else { M.x += (tx - M.x) / l * q; M.z += (tz - M.z) / l * q; M.yawT = Math.atan2(tx - M.x, tz - M.z); q = 0; const near = M.path.findIndex(p => Math.hypot(p[0] - M.x, p[1] - M.z) < 0.18); if (near >= 0) M.path.splice(0, near + 1); } }
        M.burst -= dt; if (M.burst <= 0) M.rest = fast ? 0.15 : 0.2 + Math.random() * 0.15; } }
    let nd = 9; for (const q of DOORS) nd = Math.min(nd, Math.hypot(q[0] - M.x, q[1] - M.z)); const kt = M.state === 'hunt' && d > 1.6 ? 1 : nd < 0.95 ? 0.5 : 0; if (!S.lit) M.k += (kt - M.k) * Math.min(1, dt * 5);
    if (!S.lit && M.yawT !== undefined) { let a = M.yawT - M.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); M.yaw += a * Math.min(1, dt * 9); }
    Q.root.position.set(M.x, 0, M.z); Q.root.rotation.set(0, M.yaw, 0); Q.root.scale.setScalar(0.97); Q.k = M.k; Q.gait = M.gait; Q.hunch = 0.3; Q.back = 0; Q.stare = los && d < 9 ? 1 : 0; Q.root.updateMatrixWorld(true);
    if (!S.lit && !C.hidden && d < 0.85 && los) caught(); return d;
  }
  function caught() { C.caught++; S.mode = 'scare'; C.mode = 'scare'; $('hud').style.display = 'none'; $('note').style.display = 'none'; act(null); say(''); $('slats').style.display = 'none'; C.hidden = null; Q.root.scale.setScalar(1); scare.start(false, Math.atan2(S.x - M.x, S.z - M.z)); }
  function respawn() { Object.assign(S, { x: 1.7, z: 2.6, yaw: Math.PI, pitch: 0, ay: Math.PI, ap: 0, bat: 100, off: 0, dead: false, lt: 0 }); vanish(12); play(); say(C.caught === 1 ? 'You keep waking up here.' : 'Again.', 3.5); C.fade = 1; }
  // ---- things you can do ----
  function act(a) { const b = $('act'); if (!a) { if (C.act) { C.act = null; b.style.display = 'none'; C.prog = 0; } return; } if (C.act && C.act.id === a.id) { C.act = a; } else { C.act = a; C.prog = 0; C.busy = false; b.style.display = 'block'; } const t = (PHONE ? '' : 'E   ') + a.label; if (b.textContent !== t) b.textContent = t; b.style.setProperty('--p', C.busy ? C.prog : 0); }
  function scan() {
    if (C.hidden) return { id: 'out', label: 'Step out', time: 0, run: leave };
    let best = null, bs = 0.5; const tryit = (x, z, y, o, rng = 1.75) => { const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz); if (d > rng) return; const dot = d < 0.35 ? 0.8 : (dx * -Math.sin(S.yaw) + dz * -Math.cos(S.yaw)) / d, sc = dot + (rng - d) * 0.15; if (dot > 0.55 && sc > bs && home.see(S.x, S.z, x - dx / d * 0.25, z - dz / d * 0.25)) { bs = sc; best = o; } };
    for (const s of home.spots) if (!s.done && C.keys < 7) tryit(s.x, s.z, s.y, { id: s, label: s.label, time: 1.1, start: () => SFX.drawer(), run: () => search(s) });
    for (const h of home.hides) tryit(h.px, h.pz, 1.2, { id: h, label: 'Hide', time: 0.25, start: () => SFX.creak(0.14), run: () => hide(h) }, 1.5);
    if (C.keys >= 7 && !C.gas) tryit(5.9, 10.95, 0.3, { id: 'gas', label: 'Take the gas can', time: 0.4, run: () => { C.gas = true; home.gas.visible = false; SFX.lock(); showGoal(); say('Three rooms should do it.', 3); } }, 2);
    if (C.gas && C.poured < 3) POUR.forEach((p, i) => { if (!wet[i].visible && Math.hypot(p.x - S.x, p.z - S.z) < 1.9) best = { id: p, label: 'Pour the gas', time: 1.6, start: () => SFX.pour(), run: () => { wet[i].visible = true; C.poured++; showGoal(); if (C.poured === 3) say('Seven locks. Then the match.', 3.5); } }; });
    tryit(12, 11.3, 1.1, C.poured >= 3 ? { id: 'door', label: 'Unlock the door', time: 0, run: finale } : { id: 'locked', label: C.keys < 7 ? 'Try the door' : 'Not yet', time: 0, run: () => { SFX.lock(); say(C.keys < 7 ? `Seven locks. You have ${C.keys || 'no'} key${C.keys === 1 ? '' : 's'}.` : 'He would follow you out. Burn it first.', 3); } }, 1.7);
    return best;
  }
  function use() { if (C.note) { closeNote(); return; } if (S.mode !== 'play' || !C.act || C.busy) return; C.busy = true; C.prog = 0; if (C.act.start) C.act.start(); if (!C.act.time) { const a = C.act; C.busy = false; a.run(); } }
  function search(s) { s.done = true; act(null); if (s.key) { C.keys++; SFX.key(); drawKeys(C.keys); openNote(C.keys - 1); showGoal(); if (C.keys === 1) M.gone = 5; if (C.keys === 4) C.tv = 1; } else if (s.cell) { S.bat = 100; SFX.flick(); say('Fresh batteries.', 2); } else say(rand(['Nothing.', 'Empty.', 'Just dust.']), 1.6); }
  function openNote(i) { C.note = true; C.noteT = 0; const [who, txt] = NOTES[i], n = $('note'); n.querySelector('.kn').textContent = `Key ${i + 1} of 7`; n.querySelector('.tx').textContent = txt; n.querySelector('.by').textContent = who; n.style.display = 'flex'; for (const k in K) K[k] = 0; if (PHONE === false) unlock(); }
  function closeNote() { if (C.noteT < 0.5) return; C.note = false; $('note').style.display = 'none'; if (!PHONE) ctx.lock(); if (C.keys === 1) say('Something moved in the hall.', 3); if (C.keys === 4) say('The TV just turned on.', 3.5); if (C.keys === 7) say('The gas can. By the stove.', 3.5); }
  function hide(h) { const d = Math.hypot(M.x - S.x, M.z - S.z); act(null); if (M.state === 'hunt' && d < 3.4 && home.see(S.x, S.z, M.x, M.z)) { caught(); return; } C.hidden = h; S.yaw = S.ay = h.yaw + Math.PI; S.yaw = Math.atan2(-(h.nx - h.x), -(h.nz - h.z)); S.ay = S.yaw; S.pitch = 0; $('slats').style.display = 'block'; if (M.state === 'hunt') { go(h.nx, h.nz); M.lost = 0; } }
  function leave() { const h = C.hidden; C.hidden = null; S.x = h.nx; S.z = h.nz; $('slats').style.display = 'none'; SFX.creak(0.14); act(null); }
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyE' || C.note && (e.code === 'Space' || e.code === 'Enter')) use(); if (C.mode === 'end' && C.skip && (e.code === 'Escape')) C.skip(); });
  $('act').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); use(); }); $('note').addEventListener('pointerdown', () => C.note && closeNote()); r.domElement.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && S.mode === 'play' && document.pointerLockElement) use(); });
  function finale() { act(null); S.mode = 'cine'; C.mode = 'end'; C.t = 0; C.step = 0; $('hud').style.display = 'none'; bars_(true); say(''); vanish(999); if (!out) out = buildOutside(); }

  // ---- waking up ----
  function wake(dt) {
    const t = C.t += dt, once = (n, at, f) => { if (C.step === n && t >= at) { C.step++; f(); } };
    once(0, 0.05, () => { S.x = 0.95; S.z = 2.3; }); once(1, 2.2, () => say('Just a dream.', 2.6)); once(2, 6.2, () => say("This isn't my room.", 2.8)); once(3, 8.6, () => { M.x = 0.7; M.z = 5.75; Q.root.visible = true; SFX.at(-0.5, () => SFX.step(0.4)); }); once(4, 10.0, () => SFX.step(0.35)); once(5, 11.0, () => { SFX.step(0.25); Q.root.visible = false; }); once(6, 12.0, () => SFX.knock(3, 0.3, 0.9)); once(7, 13.4, () => { SFX.flick(); say('Find a way out.', 3.5); }); once(8, 15.2, play);
    lids(t < 1.4 ? 0 : t < 2.0 ? ss(1.4, 2.0, t) * 0.35 : t < 2.4 ? 0.35 * (1 - ss(2.0, 2.4, t)) : t < 3.4 ? ss(2.4, 3.4, t) * 0.75 : t < 3.6 ? 0.75 * (1 - ss(3.4, 3.6, t)) : ss(3.6, 4.4, t));
    const up = ss(4.6, 6.0, t), turn = ss(5.6, 7.4, t), st = ss(13.6, 15.0, t); cam.position.set(mix(0.62, 0.95, up) + st * 0.75, mix(0.78, 1.22, up) + st * 0.38, mix(1.35, 1.9, up) + st * 0.7); cam.rotation.set(mix(1.25, -0.06, up) + Math.sin(t * 1.6) * 0.008, mix(0.1, Math.PI + 0.36, ss(4.6, 7.4, t)) + Math.sin(t * 0.8) * 0.015, (1 - up) * 0.12, 'YXZ');
    if (Q.root.visible) { M.x += dt * 1.25; M.gait += dt * 1.25; Q.root.position.set(M.x, 0, M.z); Q.root.rotation.set(0, Math.PI / 2, 0); Object.assign(Q, { k: 0, gait: M.gait, stare: M.x > 1.9 ? 1 : 0, hunch: 0.42, back: 0, reach: 0 }); }
    if (Q.root.visible) { face.position.set(M.x + 0.2, 1.7, 5.1); }
    const dead = t > 12.7; C.pass = Q.root.visible ? 0.9 : 0; lamp.intensity = t < 2.1 ? 0 : dead ? 0 : 2.6 * (t > 11.8 && Math.sin(t * 40) > 0 ? 0.35 : 1) * (0.94 + 0.06 * Math.sin(t * 13)); const tl = t > 13.4 ? 1 : 0; S.x = cam.position.x; S.z = cam.position.z; if (t > 14.9) { S.x = 1.7; S.z = 2.6; S.yaw = S.ay = Math.PI + 0.36; S.pitch = S.ap = -0.06; } return tl;
  }
  // ---- the ending ----
  function ending(dt) {
    const t = C.t += dt, once = (n, at, f) => { if (C.step === n && t >= at) { C.step++; f(); } }; const T1 = 3.4, T2 = 13.2, T3 = 29, T4 = 48;
    for (let i = 0; i < 7; i++) if (home.locks[i].visible && t > 0.3 + i * 0.4) { home.locks[i].visible = false; SFX.lock(); }
    once(0, T1 - 0.1, () => { home.frontDoor.rotation.y = 0; SFX.creak(0.3); M.x = 11.7; M.z = 5.9; Q.root.visible = true; }); once(1, 5.2, () => { SFX.match(); say('Light only stops you.', 2.8); }); once(2, 7.4, () => { SFX.boom(0.7); C.bed = SFX.bed('fire', 0.4); fire.visible = true; say('So here. Have all of it.', 3); }); once(3, T2, () => { if (C.bed) C.bed(); C.bed = SFX.bed('fire', 0.5); C.view = 'out'; Q.root.removeFromParent(); out.scene.add(Q.root); SFX.boom(0.5); say(''); }); once(4, 16.5, () => say('He stood in the fire and never moved.', 4)); once(5, 22, () => say('As long as it burned, he was stuck.', 4)); once(6, T3, () => { C.bed && C.bed(); C.bed = SFX.bed('rain', 0.09); out.after(); Q.root.visible = false; say('By morning, the rain had put it out.', 4.5); }); once(7, 36.5, () => say('The light was gone.', 3)); once(8, 40.5, () => { SFX.hush(9); C.bed && C.bed(); C.bed = null; }); once(9, 42.6, () => { SFX.boom(1); SFX.crack(0.7); Q.root.visible = true; }); once(10, 44.4, () => { SFX.boom(0.6); SFX.scrape(0.4); }); once(11, 45.9, () => SFX.scrape(0.35)); once(12, T4 - 0.9, () => { SFX.sting(); }); once(13, T4 + 0.3, () => { black(1); say(''); }); once(14, T4 + 3.2, finish);
    let tl = 0, k = t < T1 ? 0 : 0;
    if (t < T2) { // inside: match, then flames, with him at the end of the hall
      const back = ss(T1 - 0.5, T1 + 0.6, t); cam.position.set(12, 1.6, 10.55); cam.rotation.set(mix(-0.1, -0.06, back), mix(Math.PI, 0, back), 0, 'YXZ'); Q.root.position.set(M.x, 0, M.z); Q.root.rotation.set(0, 0, 0); Object.assign(Q, { k: 0, gait: 0, stare: 1, hunch: 0.3, reach: ss(8.6, 10, t) * 0.55, back: 0 }); Q.jaw.value = 0.35 + ss(8, 10, t) * 0.9; Q.wild = t > 8.2 ? 1 : 0;
      const m = ss(5.25, 5.4, t) * (1 - ss(7.3, 7.6, t)), fa = ss(7.4, 10, t); lamp.position.set(12.15, mix(1.35, 0.1, ss(6.6, 7.4, t)), mix(10.0, 9.4, ss(6.6, 7.4, t))); lamp.intensity = m * 1.8 * (0.8 + 0.2 * Math.sin(t * 31)) + fa * 16 * (0.8 + 0.2 * Math.sin(t * 17) + 0.1 * Math.sin(t * 29)); if (fa > 0) lamp.position.set(12, 1.2, 7.4); tvl.position.set(11, 1.6, 6); tvl.color.set(0xff7a2a); tvl.intensity = fa * 9; fire.material.uniforms.a.value = fa; fire.material.uniforms.t.value = t; tl = t < 5.0 ? 1 : 0; cam.position.z += fa * 0.12; black(ss(T2 - 0.5, T2 - 0.05, t)); }
    else if (t < T3) { black(1 - ss(T2, T2 + 0.8, t)); const q = ss(T2, T3 + 2, t); cam.position.set(mix(1.0, -1.5, q), mix(1.55, 2.2, q), mix(6.4, 13.5, q)); cam.lookAt(0, mix(1.7, 2.7, q), 0); Q.root.position.set(0.05, 0.12, -0.75); Q.root.rotation.set(0, 0, 0); Q.root.scale.setScalar(0.86); Object.assign(Q, { k: 0, stare: 1, hunch: 0.26, reach: 0, wild: 0 }); Q.jaw.value = 0.6; if (t > T3 - 1) black(ss(T3 - 1, T3 - 0.1, t)); }
    else { black(Math.max(1 - ss(T3 + 0.2, T3 + 2, t), t > T4 + 0.25 ? 1 : 0)); const q = ss(T3, 42, t), jolt = Math.max(0, 1 - Math.abs(t - 42.65) * 5) * 0.03 + Math.max(0, 1 - Math.abs(t - 44.45) * 5) * 0.03; cam.position.set(mix(1.6, 0.30, q) + (Math.random() - 0.5) * jolt, mix(1.7, 0.72, q) + (Math.random() - 0.5) * jolt, mix(7.2, 0.98, q)); cam.lookAt(mix(0, 0.02, q), mix(0.9, 0.52, q), -0.5);
      if (Q.root.visible) { const u = t - 42.6, rise = ss(0, 0.16, u), fall = ss(1.45, 1.75, u), pull = ss(2.9, 4.4, u), two = ss(3.3, 3.5, u), f2 = ss(3.95, 4.15, u); Q.root.scale.setScalar(1); Q.root.position.set(0.3, -2.56 + pull * 0.10, -0.62); Q.root.rotation.set(0, 0, 0); Object.assign(Q, { k: 0, stare: 1, hunch: 0.12, reach: 0, wild: 0 }); const tw = Math.sin(u * 19) * 0.012 * (1 - fall); const P = Q.P || (Q.P = [new THREE.Vector3(), new THREE.Vector3()]); P[0].set(-0.34 + tw, mix(mix(2.1, 3.42, rise), 3.08 - pull * 0.10, fall), mix(0.12, 0.78 - pull * 0.13, fall)); P[1].set(0.24, mix(mix(2.0, 3.3, two), 3.06 - pull * 0.10, f2), mix(0.1, 0.66, f2)); Q.grab[0] = { p: P[0], w: 1, flat: fall }; Q.grab[1] = { p: P[1], w: 1, flat: f2 }; const rush = ss(5.0, 5.7, u); Q.root.position.y += rush * 0.5; P[0].y -= rush * 0.5; P[1].y -= rush * 0.5; Q.jaw.value = 0.4 + rush; } }
    if (C.view === 'out') out.update(dt, t, cam); return tl;
  }
  function finish() { C.mode = 'done'; S.mode = 'done'; C.bed && C.bed(); Q.grab[0] = Q.grab[1] = null; unlock(); try { localStorage.kil_vol1 = 1; } catch {} $('tape').style.display = 'flex'; SFX.key(); }

  function step(dt) {
    S.t += dt; C.night += S.mode === 'play' && !C.note ? dt : 0; let tl = 0; if (C.msgT > 0 && (C.msgT -= dt) <= 0) $('cap').style.opacity = 0;
    if (C.fade > 0) { C.fade -= dt * 0.8; black(Math.max(0, C.fade)); }
    if (C.mode === 'scare') { if (scare.update(dt)) respawn(); else { black(scare.black); if (cam) Q.update(dt, cam); return; } }
    if (C.mode === 'done') return;
    if (C.mode === 'wake') tl = wake(dt); else if (C.mode === 'end') tl = ending(dt);
    else if (C.note) { C.noteT += dt; tl = 1; }
    else if (S.mode === 'play') {
      let fx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + stick.x, fz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - stick.y; const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
      if (!C.hidden) { const sp = 1.95 * dt * (C.busy ? 0.25 : 1); S.x += (Math.cos(S.yaw) * fx - Math.sin(S.yaw) * fz) * sp; S.z += (-Math.sin(S.yaw) * fx - Math.cos(S.yaw) * fz) * sp; home.bump(S); const ob = S.bob; S.bob += Math.min(1, l) * dt * 7.4; if (Math.floor(ob / Math.PI) !== Math.floor(S.bob / Math.PI)) SFX.step(0.11); } else { S.pitch = Math.max(-0.3, Math.min(0.3, S.pitch)); const c = Math.atan2(-(C.hidden.nx - C.hidden.x), -(C.hidden.nz - C.hidden.z)), a = Math.atan2(Math.sin(S.yaw - c), Math.cos(S.yaw - c)); S.yaw = c + Math.max(-0.5, Math.min(0.5, a)); }
      S.off = Math.max(0, S.off - dt); if (S.off <= 0) S.dead = false; fwd.set(-Math.sin(S.ay) * Math.cos(S.ap), Math.sin(S.ap), -Math.cos(S.ay) * Math.cos(S.ap)); const was = bars(S.bat), d = monster(dt); if (S.mode !== 'play') return;
      if (S.lit) { S.bat = Math.max(0, S.bat - dt * 9); if (S.bat <= 0) { S.off = 3.2; S.dead = true; S.bat = 20; SFX.flick(); } } else if (!S.dead) S.bat = Math.min(100, S.bat + dt * 3.2); if (bars(S.bat) < was) SFX.flick();
      const a = scan(); if (C.busy && (!a || !C.act || a.id !== C.act.id)) C.busy = false; act(a); if (C.busy && C.act) { C.prog += dt / C.act.time; if (C.prog >= 1) { C.busy = false; const q = C.act; q.run(); } }
      C.knock -= dt; if (C.knock <= 0) { C.knock = 13 + Math.random() * 16; if (M.state !== 'hunt') SFX.knock(2 + Math.random() * 2 | 0, Math.random() < 0.5 ? -0.8 : 0.8, 0.55); }
      S.beat -= dt; if (S.beat <= 0) { const c = Math.max(0, Math.min(1, (8 - d) / 7)); S.beat = 1.2 - c * 0.8; if (c > 0) SFX.beat(0.15 + c * 0.65); }
      drawClock(Math.min(5.9, C.keys * 0.72 + C.night / 240)); drawBattery(S.bat, S.t, S.dead); tl = C.hidden ? 0 : S.off > 0 ? (Math.random() < 0.12 ? 0.2 : 0) : 0.6 + 0.4 * Math.min(1, S.bat / 40);
      const k = 1 - Math.exp(-dt * 13); let da = S.yaw - S.ay; S.ay += da * k; S.ap += (S.pitch - S.ap) * k; if (C.hidden) cam.position.set(C.hidden.x, 1.5, C.hidden.z); else cam.position.set(S.x, 1.6 + Math.sin(S.bob * 2) * 0.02, S.z); cam.rotation.set(S.pitch, S.yaw, Math.sin(S.bob) * 0.005, 'YXZ');
      home.rocker.rotation.x = Math.sin(S.t * 1.9) * 0.09; home.glass.visible = C.tv > 0; home.glass.material.uniforms.t.value = S.t; home.glass.material.uniforms.on.value = 1; tvl.intensity = C.tv ? 1.6 * (0.8 + 0.3 * Math.sin(S.t * 17) * Math.sin(S.t * 7)) : 0; if (C.mode === 'play') lamp.intensity = 0;
    }
    cam.updateMatrixWorld(); if (C.mode !== 'play') fwd.set(0, 0, -1).applyQuaternion(cam.quaternion); if (Q.root.visible) { Q.root.updateMatrixWorld(true); Q.update(C.note || (S.lit && C.mode === 'play') ? dt * 0.35 : dt, cam); }
    const dist = Q.root.visible ? Math.hypot(cam.position.x - Q.root.position.x, cam.position.z - Q.root.position.z) : 9, near = Math.min(1, 0.10 + dist / 11); torch.intensity = 30 * tl * (Q.root.visible && S.lit ? near : 0.75); v.set(0.16, -0.2, 0).applyMatrix4(cam.matrixWorld); torch.position.copy(v); torch.target.position.copy(cam.position).addScaledVector(fwd, 6); torch.target.updateMatrixWorld(); bounce.position.copy(cam.position).addScaledVector(fwd, 1.6); bounce.position.y = 0.9; bounce.intensity = 1.5 * tl; if (C.hidden && C.mode === 'play') { bounce.position.copy(cam.position).addScaledVector(fwd, 1.5); bounce.position.y = 2.1; bounce.intensity = 1.1; } motes.position.set(cam.position.x, 0, cam.position.z + 3); motes.material.opacity = C.view === 'out' ? 0 : 0.22 * tl;
    if (S.lit && Q.root.visible && C.mode === 'play') { v.set(0.10, 0.02, 0.55); Q.neck.localToWorld(v); face.position.copy(v); face.intensity = 0.32 * tl * Math.min(1, 0.12 + dist / 14); } else face.intensity = C.mode === 'wake' ? C.pass || 0 : 0;
  }
  return { begin, step, use, C, M, home, S, finale, get out() { return out; }, get view() { return C.view === 'out' ? out.scene : scene; } };
}
