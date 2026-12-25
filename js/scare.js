// The jumpscare. Long version ends the dream; short version is getting caught in the house.
import * as THREE from 'three';
const v = new THREE.Vector3(), f = new THREE.Vector3(), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
export function createScare({ Q, cam, face, torch, bounce, motes, worlds, hurt, SFX, fov }) {
  const S = { on: false, t: 0, step: 0, long: true, black: 0, hold: 0 }; let dir = new THREE.Vector3(), cp = new THREE.Vector3(), cq = new THREE.Quaternion();
  const world = on => worlds().forEach(o => o.visible = on);
  S.start = (long, yaw) => { Object.assign(S, { on: true, t: 0, step: 0, long, black: 0, hold: long ? 1.0 : 0.38 }); dir.set(Math.sin(yaw), 0, Math.cos(yaw)); cp.copy(cam.position); cq.copy(cam.quaternion); Q.root.visible = !long; SFX.hush(long ? 9 : 5); if (long) { SFX.flick(); } };
  S.update = dt => {
    S.t += dt; const t = S.t; let on = 0; hurt.value = 0;
    if (S.step === 0) { // everything stops. dark. the light comes back and the hall is empty.
      if (!S.long) { S.step = 1; S.t = 0; } else {
        cam.position.copy(cp); cam.quaternion.copy(cq); cam.updateMatrixWorld();
        on = t < 1.5 ? 0 : t < 1.62 ? 0.5 : t < 1.78 ? 0 : t < 3.1 ? 0.85 : 0; if (S.c !== (on > 0)) { S.c = on > 0; SFX.flick(); }
        if (t > 2.35 && !S.k) { S.k = 1; SFX.at(0.95, () => SFX.crack(0.35)); } if (t > 3.75) { S.step = 1; S.t = 0; S.k = 0; SFX.flick(); }
        torch.intensity = 26 * on; bounce.intensity = 1.2 * on; motes.material.opacity = 0.3 * on; face.intensity = 0; return false; } }
    if (S.step >= 1 && S.step < 3) {
      if (!S.set) { S.set = 1; world(false); Q.root.visible = true; Q.root.position.set(cp.x, 0, cp.z); Q.root.rotation.set(0, Math.atan2(dir.x, dir.z), 0); Object.assign(Q, { k: 0, gait: 0, stare: 1, hunch: 0.32, reach: 0, wild: 0, flip: true }); Q.jaw.value = 0.1; Q.root.updateMatrixWorld(true); }
      torch.intensity = bounce.intensity = 0; motes.material.opacity = 0;
      const h = S.hold, a = S.step === 1 ? 0 : t, L = Math.min(1, a / 0.85);
      if (S.step === 1 && t > h) { S.step = 2; S.t = 0; SFX.sting(); Q.wild = 1; Q.flip = false; }
      // hangs upside down, silent, inches away. then the whole world flips and it comes through the screen.
      const roll = S.step === 1 ? Math.PI : Math.PI * Math.max(0, 1 - a / 0.14), near = S.step === 1 ? 0.36 - 0.05 * t / h : a < 0.62 ? 0.20 - 0.05 * Math.sin(a * 16) * (1 - a) : 0.17 - (a - 0.62) * 0.7;
      Q.jaw.value = S.step === 1 ? 0.1 + 0.15 * t / h : Math.min(1.75, 0.3 + a * 8); Q.reach = Math.min(1, a * 7);
      const g = Math.sin(a * 23) * 0.05; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; Q.grab[i] = S.step === 2 ? { p: new THREE.Vector3(s * (0.27 - L * 0.05) + g, 2.02 + 0.05 * s + g, 0.46 + L * 0.06), w: Math.min(1, a * 9), flat: 0 } : null; }
      v.set(0, a > 0.55 ? 0.0 : 0.045, 0.03); Q.neck.localToWorld(v); f.copy(dir); const sh = S.step === 2 ? (CALM ? 0.004 : 0.028) * (1.2 - L * 0.6) : 0.0006;
      cam.position.copy(v).addScaledVector(f, Math.max(0.02, near) + 0.05); cam.position.x += (Math.random() - 0.5) * sh; cam.position.y += (Math.random() - 0.5) * sh; cam.lookAt(v); cam.rotateZ(roll + (S.step === 2 ? (Math.random() - 0.5) * (CALM ? 0.02 : 0.14) : 0)); cam.fov = S.step === 2 ? fov() + 12 * Math.min(1, a * 6) : fov() - 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      face.position.copy(cam.position); face.position.y -= 0.12; face.position.addScaledVector(f, 0.04);
      face.intensity = S.step === 1 ? 0.26 * Math.min(1, t / 0.06) : CALM ? 0.6 : 0.55 + 0.45 * Math.max(0, Math.sin(a * 17)); hurt.value = S.step === 2 ? 1.6 : 0.3; // pulses stay under 3 a second
      if (S.step === 2 && a > 0.88) { S.step = 3; S.t = 0; }
    } else if (S.step === 3) { S.black = 1; face.intensity = 0; Q.root.visible = false; if (t > (S.long ? 1.9 : 1.2)) { S.on = false; S.set = 0; S.c = undefined; Q.grab[0] = Q.grab[1] = null; Q.flip = false; Q.wild = 0; Q.reach = 0; Q.jaw.value = 0.35; Q.root.visible = true; Q.root.rotation.set(0, 0, 0); hurt.value = 0; world(true); cam.fov = fov(); cam.updateProjectionMatrix(); return true; } }
    return false;
  };
  return S;
}
