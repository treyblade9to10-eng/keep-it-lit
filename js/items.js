// Things you can use on him: stun gun, road flare, wind-up music box.
import * as THREE from 'three';
import { flames } from './fire.js';
export const ITEMS = [
  { id: 'stun', name: 'Stun gun', give: 2, got: 'A stun gun. Two charges. Let him get close, then aim.', svg: '<path d="M14 6h20v14l-4 4v24H18V24l-4-4z"/><path d="M17 6V1M31 6V1" /><path class="f" d="M25 10l-6 8h4l-2 7 7-9h-4l3-6z"/>' },
  { id: 'flare', name: 'Flare', give: 1, got: "A road flare. He can't move near it.", svg: '<path d="M19 16h10v31H19z"/><path d="M19 23h10M19 40h10"/><path class="f" d="M24 1c5 5 5 8 3 13h-6c-2-5 0-7 3-13z"/>' },
  { id: 'toy', name: 'Music box', give: 1, got: 'A music box. He goes to the sound.', svg: '<path d="M7 24h32v20H7zM7 24l4-9h24l4 9"/><path d="M39 33h6v-6"/><path class="f" d="M20 39v-9l9-2v9"/><circle class="f" cx="18" cy="39" r="2.4"/><circle class="f" cx="27" cy="37" r="2.4"/>' }];
export function createItems({ scene, cam, home, S, M, C, SFX, $, say, lamp, pan, Q, touch }) {
  const have = { stun: 0, flare: 0, toy: 0 }, I = { have, flare: null, toy: null, stun: 0, cool: 0 }, el = $('items'), btn = {}, v = new THREE.Vector3();
  el.innerHTML = ''; ITEMS.forEach((q, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', q.name); b.innerHTML = `<svg viewBox="0 0 48 50">${q.svg}</svg><i></i><kbd>${touch ? '' : i + 1}</kbd>`; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); I.use(q.id); }); el.append(b); btn[q.id] = b; });
  I.draw = () => ITEMS.forEach(q => { btn[q.id].style.display = have[q.id] ? 'flex' : 'none'; btn[q.id].querySelector('i').textContent = have[q.id]; });
  I.add = id => { const q = ITEMS.find(q => q.id === id); have[id] += q.give; I.draw(); SFX.lock(); say(q.got, 3.2); };
  // stun gun in the hand
  const pl = new THREE.MeshBasicMaterial({ color: 0x0b0c0f }), yl = new THREE.MeshBasicMaterial({ color: 0x5a4408 }), mt = new THREE.MeshStandardMaterial({ color: 0xb0b0b0, metalness: 0.9, roughness: 0.3 }), gun = new THREE.Group(), bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); gun.add(o); };
  bx(0.05, 0.06, 0.15, pl, 0, 0, 0); bx(0.052, 0.018, 0.10, yl, 0, 0.004, 0.01); bx(0.042, 0.12, 0.05, pl, 0, -0.075, 0.045); for (const s of [-1, 1]) bx(0.007, 0.007, 0.05, mt, s * 0.017, 0.008, -0.09); gun.scale.setScalar(0.62); gun.visible = false; cam.add(gun);
  const arcs = [0, 1, 2].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(22 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(3, 5, 9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); l.frustumCulled = false; l.visible = false; home.group.add(l); return l; });
  const jag = (l, a, b, amp) => { const p = l.geometry.attributes.position; for (let i = 0; i < 22; i++) { const t = i / 21, k = Math.sin(t * Math.PI) * amp; p.setXYZ(i, a.x + (b.x - a.x) * t + (Math.random() - 0.5) * k, a.y + (b.y - a.y) * t + (Math.random() - 0.5) * k, a.z + (b.z - a.z) * t + (Math.random() - 0.5) * k); } p.needsUpdate = true; };
  const stick = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0x8c1d14, roughness: 0.7 })); c.rotation.z = 1.45; c.position.y = 0.02; const f = flames([[0.12, 0.0, 0, 0.26, 0.34], [0.12, 0.0, 0.01, 0.18, 0.24]]); stick.add(c, f); stick.fl = f; stick.visible = false; home.group.add(stick); }
  const toy = new THREE.Group(); { const w = new THREE.MeshStandardMaterial({ color: 0x4a2416, roughness: 0.5 }), a = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.12), w), lid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.012, 0.12), w), cy = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 16), mt); a.position.y = 0.045; lid.position.set(0, 0.135, -0.075); lid.rotation.x = -1.25; cy.rotation.z = Math.PI / 2; cy.position.y = 0.095; toy.add(a, lid, cy); toy.cy = cy; toy.traverse(o => o.castShadow = true); toy.visible = false; home.group.add(toy); }
  // furthest clear spot ahead, up to `far`
  const ahead = far => { const dx = -Math.sin(S.yaw), dz = -Math.cos(S.yaw); let d = 0.4; while (d < far && home.see(S.x, S.z, S.x + dx * (d + 0.35), S.z + dz * (d + 0.35), true)) d += 0.15; return [S.x + dx * d, S.z + dz * d]; };
  I.use = id => {
    if (S.mode !== 'play' || C.note || C.hidden || !have[id] || I.cool > 0) return;
    const dx = M.x - S.x, dz = M.z - S.z, d = Math.hypot(dx, dz) || 1, aim = (dx * -Math.sin(S.yaw) + dz * -Math.cos(S.yaw)) / d;
    if (id === 'stun') { I.cool = 0.7; I.show = 0.8; I.hit = M.state !== 'off' && d < 3.6 && aim > 0.86 && home.see(S.x, S.z, M.x, M.z); SFX.zap(); if (!I.hit) { say(M.state !== 'off' && d < 7 ? 'Too far. Let him get closer.' : 'Nothing there.', 1.8); return; } have.stun--; I.stun = 7; M.lt = 0; M.path = null; SFX.boom(0.4); say('Run.', 1.8); }
    if (id === 'flare') { if (I.flare) return; have.flare--; const [x, z] = ahead(1.3); I.flare = { x, z, t: 14 }; stick.position.set(x, 0, z); stick.visible = true; SFX.match(); I.bed = SFX.bed('fire', 0.12); }
    if (id === 'toy') { if (I.toy) return; have.toy--; const [x, z] = ahead(4.5); I.toy = { x, z, t: 13.5 }; toy.position.set(x, 0, z); toy.rotation.y = S.yaw; toy.visible = true; I.tune = SFX.musicbox(0); M.path = null; if (M.state === 'off') M.gone = Math.min(M.gone, 2); }
    I.draw();
  };
  // true while something other than the flashlight is holding him still
  I.held = () => I.stun > 0 || !!(I.flare && Math.hypot(M.x - I.flare.x, M.z - I.flare.z) < 3 && home.see(I.flare.x, I.flare.z, M.x, M.z));
  I.clear = () => { I.flare = I.toy = null; I.stun = I.cool = I.show = 0; stick.visible = toy.visible = gun.visible = false; arcs.forEach(a => a.visible = false); I.bed && I.bed(); I.tune && I.tune(); I.bed = I.tune = null; lamp.intensity = 0; lamp.color.set(0xffb468); };
  I.reset = () => { have.stun = have.flare = have.toy = 0; I.clear(); I.draw(); };
  I.update = dt => {
    I.cool -= dt; I.show = Math.max(0, (I.show || 0) - dt); if (M.state === 'off') I.stun = 0; I.stun = Math.max(0, I.stun - dt); let blue = 0;
    gun.visible = I.show > 0; if (gun.visible) { const k = Math.min(1, (0.8 - I.show) * 9) * Math.min(1, I.show * 6); gun.position.set(0.12, -0.32 + k * 0.18, -0.42); gun.rotation.set(-0.05, 0.12, 0); }
    if (I.show > 0.1) { blue = 1; cam.updateMatrixWorld(); const a = v.set(0.107, -0.135, -0.49).applyMatrix4(cam.matrixWorld).clone(); if (I.hit) { v.set(0, 0.2, 0.05); Q.bones.chest.localToWorld(v); } else v.set(0.13, -0.135, -0.49).applyMatrix4(cam.matrixWorld); arcs.forEach(l => { l.visible = true; jag(l, a, v, I.hit ? 0.28 : 0.03); }); }
    else if (I.stun > 0) { const b = Q.bones, P = [b.chest, b.hips, b.fa0, b.fa1, b.sn0, b.sn1]; blue = Math.random() < 0.35 ? 0.5 : 0; arcs.forEach((l, i) => { l.visible = Math.random() < 0.55; const a = P[(i * 2 + (S.t * 7 | 0)) % 6].getWorldPosition(new THREE.Vector3()), c = P[(i * 2 + 1 + (S.t * 5 | 0)) % 6].getWorldPosition(new THREE.Vector3()); jag(l, a, c, 0.16); }); if (Math.random() < dt * 3) SFX.at(pan(), () => SFX.flick()); } else arcs.forEach(l => l.visible = false);
    if (I.flare) { const f = I.flare; f.t -= dt; stick.fl.material.uniforms.t.value = S.t; stick.fl.material.uniforms.a.value = Math.min(1, f.t); if (f.t <= 0) { I.flare = null; stick.visible = false; I.bed && I.bed(); I.bed = null; say('The flare went out.', 1.6); } }
    if (I.toy) { I.toy.t -= dt; toy.cy.rotation.x += dt * 2; if (I.toy.t <= 0) { I.toy = null; toy.visible = false; } }
    if (blue) { lamp.color.set(0x7fb0ff); if (I.show > 0.1) lamp.position.set(0.05, 0, -1.3).applyMatrix4(cam.matrixWorld); else { lamp.position.copy(Q.root.position); lamp.position.y = 1.4; } lamp.intensity = 3.2 * blue; } else if (I.flare) { lamp.color.set(0xff3a1c); lamp.position.set(I.flare.x, 0.35, I.flare.z); lamp.intensity = 6 * Math.min(1, I.flare.t) * (0.85 + 0.15 * Math.sin(S.t * 27)); } else lamp.intensity = 0;
  };
  I.draw(); return I;
}
