// Home screen: a glitching TV in a dark room. Pick a tape.
import * as THREE from 'three';
import { clone as cloneRig } from '../lib/utils/SkeletonUtils.js';
import { createQuietOne } from './quietone.js';
import { mat, prop, box, stain, buildHall, flashlight, dust, film, makeRenderer, texturesReady, PHONE } from './world.js';
const r = makeRenderer(), room = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.05, 30), post = (r.toneMappingExposure = 1.15, film)(r, { grain: 0.085 });
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
await Promise.all([document.fonts.load('40px VT'), document.fonts.load('40px Marker')]);
const TAPES = [
  { n: 'VOL. 1', t: 'The Quiet One', osd: 'THE QUIET ONE', out: 1 },
  { n: 'VOL. 2', t: 'UNRELEASED', osd: 'UNRELEASED' },
  { n: 'VOL. 3', t: 'UNRELEASED', osd: 'UNRELEASED' }];

// ---- footage: the real hallway, filmed live ----
const [hall, Q, tv] = await Promise.all([buildHall(), createQuietOne(), prop('television_02')]);
const set = new THREE.Scene(), fcam = new THREE.PerspectiveCamera(58, 4 / 3, 0.05, 40), torch = flashlight(1024), fb = new THREE.PointLight(0xffdcb0, 1.6, 6, 1.6);
set.background = new THREE.Color(0); set.fog = new THREE.FogExp2(0x020202, 0.05); set.add(hall, Q.root, torch, torch.target, fb, new THREE.HemisphereLight(0x607080, 0x2a1c10, 0.25));
const feed = new THREE.WebGLRenderTarget(512, 384, { type: THREE.HalfFloatType });
const F = { z: -6.2, x: 0.1, near: 0 };

// ---- on-screen text ----
const oc = document.createElement('canvas'); oc.width = 640; oc.height = 480; const o = oc.getContext('2d'), osd = new THREE.CanvasTexture(oc);
let osdKey = '';
function drawOSD(sel, mode, blink, secs) {
  const key = [sel, mode, blink, secs].join(); if (key === osdKey) return; osdKey = key;
  o.clearRect(0, 0, 640, 480); o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
  const T = (s, x, y, px, al = 'left') => { o.font = px + 'px VT'; o.textAlign = al; o.fillText(s, x, y); };
  const tc = `0:${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  if (mode === 'load') { T('PLAY', 52, 82, 44); if (blink) T('TRACKING', 320, 260, 52, 'center'); return; }
  T(mode === 'play' ? 'PLAY' : 'STOP', 52, 82, 44); T('SP  ' + tc, 588, 82, 44, 'right');
  if (mode === 'soon') { T(TAPES[sel].n + '  UNRELEASED', 320, 205, 60, 'center'); T('COMING SOON', 320, 300, 112, 'center'); return; }
  if (mode === 'play') { T('OCT 31 1994', 52, 432, 44); return; }
  if (sel < 0) { T('KEEP IT LIT', 320, 268, 124, 'center'); T('CHOOSE A TAPE', 320, 428, 44, 'center'); }
  else { T(TAPES[sel].n, 320, 196, 60, 'center'); T(TAPES[sel].osd, 320, 280, TAPES[sel].osd.length > 12 ? 94 : 100, 'center'); if (blink) T(TAPES[sel].out ? 'PRESS PLAY' : 'COMING SOON', 320, 428, 54, 'center'); }
}

// ---- the tube ----
const crt = new THREE.ShaderMaterial({ toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40,
  uniforms: { feed: { value: feed.texture }, osd: { value: osd }, time: { value: 0 }, glitch: { value: 0 }, snow: { value: 0 }, dim: { value: 1 }, roll: { value: 0 }, seed: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D feed,osd;uniform float time,glitch,snow,dim,roll,seed;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n1(float x){float i=floor(x),f=fract(x);return mix(h(vec2(i,seed)),h(vec2(i+1.,seed)),f*f*(3.-2.*f));}
  vec3 pic(vec2 u){vec3 c=texture2D(feed,u).rgb;c=1.-exp(-c*2.2);float l=dot(c,vec3(.3,.6,.1));return mix(vec3(l),c,.45)*vec3(.80,1.,.93)+vec3(.012,.018,.022);}
  void main(){
    vec2 u=v; float fr=floor(time*24.);
    float line=floor(u.y*240.);
    float x=(h(vec2(line,fr))-.5)*.004 + sin(u.y*9.+time*1.7)*.0015;                 // tape wobble
    float band=fract(time*.085); float b=smoothstep(.07,.0,abs(u.y-band)); x+=b*(h(vec2(line,fr+3.))-.5)*.10; // tracking band
    float tear=step(.62,n1(u.y*9.+fr*.37))*glitch; x+=tear*(n1(u.y*31.+fr)-.5)*.55;     // glitch slabs
    x+=smoothstep(.045,.0,u.y)*(.08+.05*sin(time*9.)+h(vec2(line,fr))*.08);             // head-switch noise at the bottom
    vec2 p=vec2(u.x+x,fract(u.y+roll)); float s=.0035+.02*glitch;
    vec3 c=vec3(pic(p+vec2(s,0)).r,pic(p).g,pic(p-vec2(s,0)).b);
    float t=texture2D(osd,p).a,tr=texture2D(osd,p+vec2(s*1.3,0)).a,tb=texture2D(osd,p-vec2(s*1.3,0)).a,sh=texture2D(osd,p+vec2(-.006,.008)).a;
    c*=1.-.75*sh; c=mix(c,vec3(.98),0.)+vec3(tr,t,tb)*vec3(1.,.96,.88)*.95;
    float g=h(vec2(floor(u.x*320.)+fr*13.,line+fr*7.)); float g2=h(vec2(floor(u.x*90.+fr*31.),line+fr*3.));
    c+=(g-.5)*.055; c=mix(c,vec3(g*g*.95)*vec3(.92,1.,1.06),clamp(snow+b*.35*step(.55,g2),0.,1.));
    c+=step(.9975,g2)*step(.6,h(vec2(line,fr)))*.6;                                     // dropouts
    c*=.80+.20*sin(u.y*240.*6.2832); c*=.93+.07*sin(time*50.); c*=.92+.12*sin((u.y-time*.4)*6.28)*.5;
    vec2 e=abs(u-.5)*2.; float ed=smoothstep(1.,.90,e.x)*smoothstep(1.,.88,e.y)*(1.-.38*dot(u-.5,u-.5)*2.); 
    gl_FragColor=vec4(max(c,0.)*ed*dim*1.15+vec3(.004,.005,.006),1.);
  }` });

// ---- the room ----
room.background = new THREE.Color(0x010101); room.fog = new THREE.FogExp2(0x020303, 0.10);
const wood = mat('wood_table_worn', 1, 1, { color: 0x5a4434 }), wallM = mat('decrepit_wallpaper', 3, 1.6, { color: 0x8c927c }), floorM = mat('old_wooden_floor_02', 4, 3, { color: 0x7c6a5e }), trim = mat('weathered_peeling_timber', 1, 1, { color: 0x54463a });
const wallZ = -0.62, wl = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), wallM); wl.position.set(2.2, 1.6, wallZ); wl.receiveShadow = true; const wl2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), wallM); wl2.position.set(-2.76, 1.6, wallZ); const lint = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), wallM); lint.position.set(-1.12, 2.65, wallZ);
const fl = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), floorM); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; room.add(wl, wl2, lint, fl);
for (const [x, w] of [[2.2, 5.86], [-2.72, 2.2]]) room.add(box(w, 0.17, 0.03, trim, x, 0.085, wallZ + 0.015));
for (const s of [-1, 1]) room.add(box(0.1, 2.16, 0.07, trim, -1.12 + s * 0.45, 1.08, wallZ + 0.02)); room.add(box(1.0, 0.1, 0.07, trim, -1.12, 2.13, wallZ + 0.02));
for (const [x, y, a, k] of [[0.55, 1.9, 1.9, 'damp'], [-0.6, 1.7, 1.5, 'damp'], [1.9, 1.6, 2.1, 'damp']]) { const q = stain(a, a, k); q.position.set(x, y, wallZ + 0.004); room.add(q); }
{ const q = stain(1.6, 1.6, 'pool'); q.rotation.x = -Math.PI / 2; q.position.set(0.3, 0.004, 0.7); room.add(q); }
// stand
const SW = 0.80, SD = 0.44, SZ = -0.30, top = 0.52;
for (const [y, h] of [[top - 0.0125, 0.025], [0.335, 0.02], [0.135, 0.05]]) room.add(box(SW, h, SD, wood, 0, y, SZ, 0.9)); for (const s of [-1, 1]) room.add(box(0.026, top, SD, wood, s * (SW / 2), top / 2, SZ, 0.9)); room.add(box(SW, top - 0.1, 0.012, wood, 0, top / 2 + 0.03, SZ - SD / 2 + 0.01, 0.9));
// TV
const TS = 1.45; tv.scale.setScalar(TS); tv.position.set(0, top, SZ - 0.0 + 0.03); room.add(tv);
const SC = { x: -0.0018, y: 0.241, w: 0.318, h: 0.243, z: 0.127 };
const sg = new THREE.PlaneGeometry(SC.w, SC.h, 24, 18); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / SC.w * 2, b = p.getY(i) / SC.h * 2; p.setZ(i, -0.0125 * (a * a + b * b)); } }
const tube = new THREE.Mesh(sg, crt); tube.position.set(SC.x, SC.y, SC.z); tv.add(tube);
// VCR
const VC = document.createElement('canvas'); VC.width = 1024; VC.height = 224; const vx = VC.getContext('2d'), vt = new THREE.CanvasTexture(VC); vt.colorSpace = THREE.SRGBColorSpace; const VE = document.createElement('canvas'); VE.width = 1024; VE.height = 224; const vex = VE.getContext('2d'), vet = new THREE.CanvasTexture(VE); vet.colorSpace = THREE.SRGBColorSpace;
{ vx.fillStyle = '#17171a'; vx.fillRect(0, 0, 1024, 224); for (let i = 0; i < 5000; i++) { vx.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},255,255,${Math.random() * 0.03})`; vx.fillRect(Math.random() * 1024, Math.random() * 224, 2 + Math.random() * 14, 1); }
  vx.fillStyle = '#0a0a0b'; vx.fillRect(60, 30, 480, 92); vx.strokeStyle = '#2c2c30'; vx.lineWidth = 3; vx.strokeRect(60, 30, 480, 92); vx.fillStyle = '#050505'; vx.fillRect(600, 34, 370, 84); vx.fillStyle = '#8b8a86'; vx.font = '20px Arial'; ['POWER', 'EJECT', 'REW', 'PLAY', 'FF', 'STOP'].forEach((s, i) => { vx.fillStyle = '#26262a'; vx.fillRect(60 + i * 152, 152, 126, 32); vx.fillStyle = '#77756f'; vx.fillText(s, 62 + i * 152, 208); }); vx.fillText('VHS', 482, 146); vt.needsUpdate = true; }
let vk = ''; function clock(txt) { if (txt === vk) return; vk = txt; vex.fillStyle = '#000'; vex.fillRect(0, 0, 1024, 224); vex.font = '92px VT'; vex.fillStyle = '#4dffc0'; vex.textAlign = 'center'; vex.fillText(txt, 785, 104); vet.needsUpdate = true; }
const vm = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.5 }), vf = new THREE.MeshStandardMaterial({ map: vt, emissiveMap: vet, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.42 });
const vcr = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.096, 0.32), [vm, vm, vm, vm, vf, vm]); vcr.position.set(0, 0.345 + 0.05, SZ + 0.04); vcr.castShadow = vcr.receiveShadow = true; room.add(vcr); const led = new THREE.PointLight(0x4dffc0, 0.004, 0.6, 1.8); led.position.set(0.12, 0.40, SZ + 0.26); room.add(led);
const SLOT = new THREE.Vector3(-0.0905, 0.4105, SZ + 0.2);

// tapes
function label(T) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 564; const g = c.getContext('2d'); g.fillStyle = '#121213'; g.fillRect(0, 0, 1024, 564);
  for (let y = 0; y < 564; y += 7) { g.fillStyle = 'rgba(255,255,255,.022)'; g.fillRect(0, y, 1024, 2); }
  for (const x of [112, 912]) { g.fillStyle = '#060606'; g.fillRect(x - 84, 150, 168, 264); g.save(); g.beginPath(); g.rect(x - 84, 150, 168, 264); g.clip(); g.fillStyle = '#1d1410'; g.beginPath(); g.arc(x + (x < 500 ? 34 : -34), 282, x < 500 ? 178 : 112, 0, 7); g.fill(); g.fillStyle = '#c9c4b6'; g.beginPath(); g.arc(x, 282, 58, 0, 7); g.fill(); g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(x, 282, 38, 0, 7); g.fill(); g.fillStyle = '#c9c4b6'; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, 282); g.rotate(i * 1.047 + x); g.fillRect(-6, -40, 12, 17); g.restore(); } g.fillStyle = 'rgba(200,220,230,.07)'; g.fillRect(x - 84, 150, 60, 264); g.restore(); }
  const L = 216, W = 592, Y = 60, H = 444; g.fillStyle = '#c8bda0'; g.fillRect(L, Y, W, H); // yellowed paper
  for (let i = 0; i < 60; i++) { const x = L + Math.random() * W, y = Y + Math.random() * H, q = 20 + Math.random() * 90, e = g.createRadialGradient(x, y, 0, x, y, q); e.addColorStop(0, `rgba(92,62,26,${Math.random() * 0.14})`); e.addColorStop(1, 'rgba(92,62,26,0)'); g.save(); g.beginPath(); g.rect(L, Y, W, H); g.clip(); g.fillStyle = e; g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); }
  g.fillStyle = '#7d2a1c'; g.fillRect(L, Y, W, 34); g.strokeStyle = 'rgba(60,50,40,.45)'; g.lineWidth = 2; for (const y of [270, 380, 470]) { g.beginPath(); g.moveTo(L + 24, y); g.lineTo(L + W - 24, y); g.stroke(); }
  g.fillStyle = '#121016'; g.textAlign = 'center'; g.save(); g.translate(512, 238); g.rotate(-0.02); g.font = '132px Marker'; g.fillText(T.n, 0, 0); g.restore(); g.save(); g.translate(512, 366); g.rotate(-0.025); g.fillStyle = !T.out ? '#8e1410' : '#1a1822'; let px = 84; do { g.font = px + 'px Marker'; px -= 3; } while (g.measureText(T.t).width > W - 44); g.fillText(T.t, 0, 0); g.restore();
  if (!T.out) { g.strokeStyle = 'rgba(142,20,16,.85)'; g.lineWidth = 9; g.beginPath(); g.moveTo(262, 418); g.bezierCurveTo(400, 398, 600, 436, 764, 404); g.stroke(); g.beginPath(); g.moveTo(280, 440); g.bezierCurveTo(430, 420, 620, 452, 740, 428); g.stroke(); } else { g.fillStyle = '#2a2830'; g.font = '44px Marker'; g.fillText('keep the light on it', 512, 454); }
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(L + W, Y); g.lineTo(L + W - 40, Y); g.lineTo(L + W, Y + 30); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function strip(i) { const c = document.createElement('canvas'); c.width = 768; c.height = 168; const g = c.getContext('2d'); g.fillStyle = '#c4b68e'; g.beginPath(); g.moveTo(6, 8); for (let x = 6; x <= 762; x += 12) g.lineTo(x, 6 + Math.random() * 2); for (let y = 8; y <= 160; y += 9) g.lineTo(752 + Math.random() * 12, y); for (let x = 762; x >= 6; x -= 12) g.lineTo(x, 160 + Math.random() * 2); for (let y = 160; y >= 8; y -= 9) g.lineTo(4 + Math.random() * 12, y); g.fill(); g.globalCompositeOperation = 'source-atop'; for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(70,50,20,${Math.random() * 0.07})`; g.fillRect(Math.random() * 768, 0, 1 + Math.random() * 9, 168); } g.fillStyle = '#15131a'; g.textAlign = 'center'; g.font = '100px Marker'; g.translate(384, 120); g.rotate((i - 1) * 0.012); g.fillText(TAPES[i].out ? 'OUT NOW' : 'COMING SOON', 0, 0, 700); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const TW = 0.205, TH = 0.113, TD = 0.026, tapes = TAPES.map((T, i) => {
  const g = new THREE.Group(), pl = new THREE.MeshStandardMaterial({ color: 0x0e0e0f, roughness: 0.45 }), b = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), [pl, pl, pl, pl, new THREE.MeshStandardMaterial({ map: label(T), roughness: 0.55 }), pl]); b.castShadow = b.receiveShadow = true; g.add(b);
  g.position.set((i - 1) * 0.245, 0.16 + TH / 2 + 0.002, SZ + 0.135); g.rotation.set(-0.16, 0, [0.012, -0.008, 0.02][i]); room.add(g);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.205, 0.045), new THREE.MeshStandardMaterial({ map: strip(i), transparent: true, roughness: 0.9 })); st.position.set((i - 1) * 0.245, 0.135, SZ + SD / 2 + 0.0015); st.rotation.z = [0.02, -0.012, 0.03][i]; st.receiveShadow = true; room.add(st);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(0.245, 0.25), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set((i - 1) * 0.245, 0.2, SZ + SD / 2 + 0.03); hit.userData.i = i; room.add(hit);
  return { g, st, hit, home: g.position.clone(), rot: g.rotation.clone(), up: 0 }; });
// clutter
const [ns, wc, fr] = await Promise.all([prop('ClassicNightstand_01'), prop('wheelchair_01', 0x7d776c), prop('fancy_picture_frame_01', 0x4c463d)]);
wc.position.set(1.02, 0, -0.02); wc.rotation.y = -0.65; room.add(wc); { const p = new THREE.Group(); fr.rotation.z = -0.13; p.add(fr); p.position.set(0.93, 1.62, wallZ + 0.005); room.add(p); }
// something in the doorway
const lurk = cloneRig(Q.root); lurk.scale.setScalar(0.78); lurk.position.set(-0.98, 0, wallZ - 0.42); lurk.rotation.y = 0.38; room.add(lurk);
// light
const glow = new THREE.PointLight(0xa8d4d8, 1, 5, 1.7), key = new THREE.SpotLight(0x8fb4d6, 21, 9, 0.62, 0.9, 1.4), warm = new THREE.PointLight(0xffd9a0, 0, 0.9, 1.5), wash = new THREE.PointLight(0x9cc4cc, 0.3, 3, 1.5), rim = new THREE.PointLight(0x7f9db8, 0, 2.2, 1.4);
glow.position.set(0, 0.72, 0.42); key.position.set(-2.1, 2.7, 2.2); key.target.position.set(0.3, 0.6, -0.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.01; wash.position.set(0, 1.42, -0.3); rim.position.set(-0.78, 1.75, wallZ + 0.35);
const motes = dust(260, 3, 2.2, 2); motes.position.z = 1.4; motes.material.opacity = 0.14; room.add(glow, key, key.target, warm, wash, rim, motes, new THREE.HemisphereLight(0x5a7080, 0x1a120a, 0.4));

// ---- sound: tube hum and static on top of the drone ----
let ac, hiss; function sound() { window.SFX.init(); if (ac) { ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)(); const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); n.buffer = b; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.4; hiss = ac.createGain(); hiss.gain.value = 0.01; n.connect(f); f.connect(hiss); hiss.connect(ac.destination); n.start(); const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = 'triangle'; o2.frequency.value = 120; g2.gain.value = 0.012; o2.connect(g2); g2.connect(ac.destination); o2.start(); }
const clunk = () => { window.SFX.step(0.6); setTimeout(() => window.SFX.crack(0.2), 90); };

// ---- interaction ----
const S = { t: 0, sel: -1, mode: 'menu', mt: 0, pick: -1, gl: 0, next: 3, px: 0, py: 0, cx: 0, cy: 0, ft: 0, lurk: 0 };
const ray = new THREE.Raycaster(), P = new THREE.Vector2(), at = e => { P.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(P, cam); const h = ray.intersectObjects(tapes.map(t => t.hit))[0]; return h ? h.object.userData.i : -1; };
function select(i) { if (i === S.sel) return; S.sel = i; if (i >= 0) { S.gl = Math.max(S.gl, 0.7); if (ac) window.SFX.flick(); document.getElementById('live').textContent = `${TAPES[i].n}, ${TAPES[i].osd}, ${TAPES[i].out ? 'out now' : 'coming soon'}`; } }
function insert(i) { if (S.mode !== 'menu') return; sound(); select(i); S.pick = i; S.mode = 'in'; S.mt = 0; }
const lay = () => { S.dist = 0; r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; const t = Math.tan(cam.fov * Math.PI / 360), dh = 0.60 / t, dw = 0.445 / (t * cam.aspect); S.dist = Math.max(dh, dw); cam.updateProjectionMatrix(); }; addEventListener('resize', lay); lay();
addEventListener('pointermove', e => { S.px = e.clientX / innerWidth * 2 - 1; S.py = e.clientY / innerHeight * 2 - 1; if (S.mode === 'menu' && e.pointerType === 'mouse') { const i = at(e); r.domElement.style.cursor = i >= 0 ? 'pointer' : 'default'; if (i >= 0) select(i); } });
r.domElement.addEventListener('pointerdown', e => { sound(); if (S.mode === 'soon') { S.mt = 99; return; } const i = at(e); if (i >= 0) { if (e.pointerType !== 'mouse' && S.sel !== i) select(i); else insert(i); } });
addEventListener('keydown', e => { if (S.mode !== 'menu') return; if (e.code === 'ArrowRight') select((S.sel + 1) % 3); else if (e.code === 'ArrowLeft') select((S.sel + 5 - (S.sel < 0 ? 0 : 0)) % 3); else if ((e.code === 'Enter' || e.code === 'Space') && S.sel >= 0 && e.target === document.body) insert(S.sel); });
document.querySelectorAll('[data-v]').forEach(b => { b.onfocus = () => select(+b.dataset.v); b.onclick = () => insert(+b.dataset.v); });

const ez = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, v = new THREE.Vector3(), u = crt.uniforms;
function update(dt) {
  S.t += dt; S.mt += dt; S.next -= dt;
  if (S.next <= 0) { S.next = 1.8 + Math.random() * 4.5; S.gl = CALM ? 0.25 : 0.6 + Math.random() * 0.5; if (S.mode === 'menu') { F.near = Math.random(); F.z = -7.6 + F.near * 4.6; F.x = (Math.random() - 0.5) * 0.7; Q.next = 0; } if (Math.random() < 0.6) S.lurk = 1 - S.lurk; if (ac && Math.random() < 0.3) window.SFX.knock(3, 0.8, 0.35); }
  S.gl *= Math.exp(-dt * 3.2); let snow = 0.012 + S.gl * 0.25, dim = 1, mode = S.mode;
  // tape goes in, plays a few seconds, then comes back out
  tapes.forEach((T, i) => { T.up += ((S.sel === i && S.mode === 'menu' ? 1 : 0) - T.up) * (1 - Math.exp(-dt * 10)); if (S.pick === i && S.mode !== 'menu') return; T.g.position.copy(T.home); T.g.position.y += T.up * 0.018; T.g.position.z += T.up * 0.075; T.g.rotation.copy(T.rot); T.g.rotation.x += T.up * 0.10; T.g.visible = true; });
  if (S.pick >= 0 && S.mode !== 'menu') { const T = tapes[S.pick], g = T.g; let k = S.mode === 'in' ? S.mt / 1.7 : S.mode === 'out' ? 1 - S.mt / 1.7 : 1; const a = ez(k / 0.62), b = ez((k - 0.62) / 0.38);
    v.copy(T.home).lerp(SLOT, a); v.z += Math.sin(a * Math.PI) * 0.16 + (1 - b) * a * 0.17 - b * 0.12; g.position.copy(v); g.rotation.set(T.rot.x * (1 - a) - a * Math.PI / 2, 0, T.rot.z * (1 - a)); g.scale.setScalar(1 - 0.06 * a); g.visible = k < 0.98; }
  if (S.mode === 'in' && S.mt > 1.7) { S.mode = 'load'; S.mt = 0; S.gl = 1; if (ac) clunk(); F.z = -8.5; F.x = 0.1; }
  else if (S.mode === 'load') { snow = 0.9 - 0.5 * ez(S.mt / 1.3); if (S.mt > 1.3) { S.mode = TAPES[S.pick].out ? 'play' : 'soon'; S.mt = 0; S.gl = 1; } }
  else if (S.mode === 'play') { const st = Math.floor(S.mt / 0.62); if (st !== S.st) { S.st = st; F.z = Math.min(-0.62, -8.5 + st * 1.6); F.x *= 0.7; S.gl = st >= 5 ? 0.35 : 0.7; Q.wild = 1; if (ac) { window.SFX.crack(0.3); window.SFX.beat(0.6); } } Q.jaw.value = Math.min(1, 0.35 + S.mt / 5); if (S.mt > 4.6) { S.mode = 'soon'; S.mt = 0; S.gl = 1.1; Q.wild = 0; Q.jaw.value = 0.35; F.z = -11; if (TAPES[S.pick].out) { S.mode = 'enter'; F.z = -0.62; Q.jaw.value = 1; } } }
  else if (S.mode === 'enter') { snow = Math.min(1, S.mt * 1.5); if (S.mt > 0.9 && !S.gone) { S.gone = 1; location.href = 'hall.html'; } }
  else if (S.mode === 'soon') { snow = 0.05 + S.gl * 0.5; if (S.mt > 4.5) { S.mode = 'out'; S.mt = 0; S.gl = 0.8; if (ac) clunk(); } }
  else if (S.mode === 'out' && S.mt > 1.7) { S.mode = 'menu'; tapes[S.pick].g.scale.setScalar(1); S.pick = -1; S.st = -1; }
  u.time.value = S.t; u.glitch.value = Math.min(1, S.gl); u.snow.value = snow; u.seed.value = Math.floor(S.t * 12); u.roll.value = S.gl > 0.55 && !CALM ? (S.gl - 0.55) * 0.5 : 0; u.dim.value = dim;
  const om = { menu: 'menu', in: 'menu', load: 'load', play: 'play', soon: 'soon', out: TAPES[S.pick]?.out ? 'menu' : 'soon', enter: 'play' }[S.mode]; drawOSD(om === 'soon' ? S.pick : S.sel, om, S.t % 1.1 < 0.75, Math.floor(S.t)); osd.needsUpdate = osd.userData.k !== osdKey || osd.needsUpdate; osd.userData.k = osdKey;
  clock(S.mode === 'menu' ? (S.t % 1 < 0.55 ? '12:00' : '') : S.mode === 'in' ? 'LOAD' : S.mode === 'out' ? 'EJECT' : 'PLAY');
  const f = 0.86 + 0.14 * Math.sin(S.t * 11) * Math.sin(S.t * 5.3) + S.gl * 0.35 + (S.mode === 'load' ? 0.3 : 0); glow.intensity = 1.9 * f; wash.intensity = 1.9 * f; if (hiss) hiss.gain.value = 0.006 + Math.min(0.09, snow * 0.09);
  lurk.visible = S.lurk > 0; rim.intensity = S.lurk ? 0.85 : 0.25;
  if (S.sel >= 0) { warm.position.set((S.sel - 1) * 0.245, 0.25, SZ + 0.52); warm.intensity = 0.32 * tapes[S.sel].up; } else warm.intensity = 0;
  if (hiss == null) {} S.cx += (S.px - S.cx) * dt * 2.5; S.cy += (S.py - S.cy) * dt * 2.5; const push = S.mode === 'enter' ? 1 + S.mt * S.mt * 0.95 : S.mode === 'play' ? ez(S.mt / 2.5) : S.mode === 'soon' ? ez(S.mt / 1.6) : S.mode === 'out' ? 1 - ez(S.mt / 1.7) : 0;
  const zz = SZ + 0.2, D = S.dist * (1 - 0.40 * push); cam.position.set(S.cx * 0.14 + Math.sin(S.t * 0.4) * 0.008, 0.80 - S.cy * 0.06 + Math.sin(S.t * 0.9) * 0.004 + Math.min(1, push) * 0.08, zz + D); cam.lookAt(S.cx * 0.02, 0.615 + Math.min(1, push) * 0.26, zz); cam.updateMatrixWorld();
}
let fl_ = 0;
function film_(dt) { // hallway footage at tape frame rate
  S.ft += dt; if (S.ft < 1 / 14) return; const d = S.ft; S.ft = 0; fl_ += d;
  Q.root.position.set(F.x, 0, F.z); const cr = S.mode === 'play' && S.st >= 2 && S.st < 5; Q.k = cr ? 1 : 0; Q.hunch = cr ? 0.3 : F.z > -2 ? 0.34 : 0.14; Q.gait = cr ? S.mt * 1.1 : 0; Q.root.rotation.y = Math.atan2(-F.x, 1.2 - F.z) + (S.mode === 'menu' && F.near < 0.5 ? Math.PI : 0); fcam.position.set(Math.sin(fl_ * 1.1) * 0.03, 1.62 + Math.sin(fl_ * 2.1) * 0.02, 0.6); const near = Math.max(0, (F.z + 3) / 2.4);
  fcam.lookAt(Math.sin(fl_ * 0.7) * 0.12 + F.x * near, (Q.k ? 0.95 : 1.45) + near * 1.10 + Math.sin(fl_ * 0.9) * 0.05, -5 + near * 4); fcam.rotation.z += Math.sin(fl_ * 0.8) * 0.02; fcam.updateMatrixWorld(); Q.update(d, fcam);
  torch.position.copy(fcam.position).add(v.set(0.15, -0.12, 0)); fcam.getWorldDirection(v); torch.target.position.copy(torch.position).addScaledVector(v, 5); torch.target.updateMatrixWorld(); torch.intensity = 42 * Math.min(1, 0.12 + (0.6 - F.z) / 6); fb.position.set(0, 1, -1.2); fb.intensity = near > 0.5 ? 0.3 : 1.6;
  r.setRenderTarget(feed); r.render(set, fcam); r.setRenderTarget(null);
}
await texturesReady(); document.getElementById('load').remove(); let last = performance.now();
r.setAnimationLoop(n => { const dt = Math.min(0.05, (n - last) / 1000); last = n; update(dt); film_(dt); post.render(room, cam, S.t); window.READY = 1; });
window.HOME = { S, F, select, insert, cam, tube, lurk };
