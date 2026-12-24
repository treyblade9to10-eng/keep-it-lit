// KEEP IT LIT - it only moves when the light is off it.
(function () {
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  const dark = document.createElement('canvas'), dctx = dark.getContext('2d');
  const Q = new URLSearchParams(location.search);
  let W, H, F, VY, DPR;
  function fit() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; cv.width = dark.width = W * DPR; cv.height = dark.height = H * DPR;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; F = Math.min(W * 0.9, H * 1.05); VY = H * 0.44;
  }
  addEventListener('resize', fit); fit();
  // film grain
  const grain = document.createElement('canvas'); grain.width = grain.height = 200;
  { const g = grain.getContext('2d'), im = g.createImageData(200, 200); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 40; } g.putImageData(im, 0, 0); }

  const CAMH = 1.6, HW = 1.25, CH = 2.8, GOAL = 60;
  const P = { x: 0, y: 0, has: false };
  const S = { mode: 'title', t: 0, z: 5, mx: 0, bat: 100, surv: 0, lit: false, litT: 0, acc: 0, jt: 0.5, beatT: 0, off: 0, shake: 0, scareT: 0,
    mon: { mouth: 0.05, eyes: 0, tilt: 0.25, look: 0, hx: 0, hy: 0, light: 1, reach: 0 } };
  const proj = (x, y, z) => { const s = F / z; return [W / 2 + x * s, VY + (CAMH - y) * s]; };
  function poly(c, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }

  function corridor() {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const n = 0.5, f = 45;
    const fl = [proj(-HW, 0, n), proj(HW, 0, n), proj(HW, 0, f), proj(-HW, 0, f)];
    let g = ctx.createLinearGradient(0, H, 0, VY); g.addColorStop(0, '#6a5d4e'); g.addColorStop(1, '#000'); poly(g, fl);
    g = ctx.createLinearGradient(0, 0, 0, VY); g.addColorStop(0, '#3a3d38'); g.addColorStop(1, '#050505');
    poly(g, [proj(-HW, CH, n), proj(HW, CH, n), proj(HW, CH, f), proj(-HW, CH, f)]);
    for (const s of [-1, 1]) {
      g = ctx.createLinearGradient(s < 0 ? 0 : W, 0, W / 2, 0); g.addColorStop(0, '#5f6656'); g.addColorStop(0.7, '#1a1c18'); g.addColorStop(1, '#000');
      poly(g, [proj(s * HW, 0, n), proj(s * HW, CH, n), proj(s * HW, CH, f), proj(s * HW, 0, f)]);
      // wainscot stripe
      poly('rgba(20,16,12,0.55)', [proj(s * HW, 0, n), proj(s * HW, 0.9, n), proj(s * HW, 0.9, f), proj(s * HW, 0, f)]);
    }
    ctx.lineWidth = 1;
    for (let z = 1; z < 30; z += 0.8) { // floor boards + wall seams
      const a = Math.max(0, 0.35 - z * 0.012); ctx.strokeStyle = `rgba(0,0,0,${a + 0.2})`;
      ctx.beginPath(); let p = proj(-HW, 0, z), q = proj(HW, 0, z); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
    for (let z = 2; z < 30; z += 2.5) for (const s of [-1, 1]) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); let p = proj(s * HW, 0, z), q = proj(s * HW, CH, z); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
    // doors (one hangs open, black inside)
    [[3.5, -1, 0], [7.5, 1, 1], [12, -1, 0], [17, 1, 0], [23, -1, 1]].forEach(([z, s, open]) => {
      const d = [proj(s * HW, 0, z), proj(s * HW, 2.1, z), proj(s * HW, 2.1, z + 1), proj(s * HW, 0, z + 1)];
      poly(open ? '#000' : 'rgba(58,42,30,' + Math.max(0.15, 1 - z / 20) + ')', d);
      ctx.strokeStyle = '#120c08'; ctx.lineWidth = 3; ctx.stroke();
      if (open) poly('#241a12', [d[0], d[1], proj(s * (HW - 0.7), 2.1, z + 0.3), proj(s * (HW - 0.7), 0, z + 0.3)]);
    });
    // stains
    ctx.fillStyle = 'rgba(15,12,8,0.35)';
    for (const [x, y, z, r] of [[-HW, 1.6, 5, 0.5], [HW, 0.4, 9, 0.7], [-HW, 2.3, 14, 0.6], [0.3, 0, 6, 0.6]]) { const p = proj(x, y, z); ctx.beginPath(); ctx.ellipse(p[0], p[1], r * F / z * 0.6, r * F / z * 0.4, 0, 0, 7); ctx.fill(); }
    // dead ceiling lamps
    for (const z of [4, 10, 16]) { const p = proj(0, CH - 0.05, z), s = F / z; ctx.fillStyle = '#1b1b18'; ctx.fillRect(p[0] - s * 0.3, p[1], s * 0.6, s * 0.06); }
  }

  function lightMask(lx, ly, R, extra) {
    dctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H);
    dctx.fillStyle = 'rgba(0,0,0,0.975)'; dctx.fillRect(0, 0, W, H);
    dctx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r, a) => { const g = dctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.45, `rgba(0,0,0,${a * 0.85})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dctx.fillStyle = g; dctx.fillRect(x - r, y - r, r * 2, r * 2); };
    if (R > 0) cut(lx, ly, R, 1);
    if (extra) extra(cut);
    ctx.drawImage(dark, 0, 0, W, H);
  }

  function eyesGlow(eyes, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const e of eyes) {
      const r = Math.max(0.8, e.r), al = e.o * a;
      let g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 4);
      g.addColorStop(0, `rgba(255,70,40,${0.35 * al})`); g.addColorStop(1, 'rgba(120,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, r * 4, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,248,235,${0.95 * al})`; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function drawMonster() {
    const [x, y] = proj(S.mx, 0, S.z), s = F / S.z * 0.0092;
    S.mon.light = Math.max(0.22, Math.min(1.05, 1.3 - S.z * 0.055));
    return QuietOne.body(ctx, x, y, s, S.t, S.mon);
  }

  function post() {
    ctx.globalAlpha = 1; const ox = Math.random() * 200, oy = Math.random() * 200;
    ctx.save(); ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, W + 200, H + 200); ctx.restore();
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.85)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  // jitter the head like stop-motion, a few times a second
  let twT = 0;
  function twitch(dt, wild) {
    twT -= dt; const m = S.mon;
    if (twT <= 0) {
      twT = wild ? 0.05 + Math.random() * 0.15 : 0.4 + Math.random() * 1.6;
      if (Math.random() < (wild ? 0.9 : 0.5)) { m.tilt = (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * (wild ? 0.9 : 0.5)); m.hx = (Math.random() - 0.5) * 6; m.hy = Math.random() * 6; if (S.mode === 'title' && SFX.on) SFX.crack(0.12); }
    }
  }

  const ui = document.getElementById('ui');
  function show(html) { ui.innerHTML = html; ui.style.display = html ? 'flex' : 'none'; }
  function start() {
    SFX.init();
    Object.assign(S, { mode: 'play', z: 15, mx: 0, bat: 100, surv: 0, litT: 0, acc: 0, jt: 0.6, off: 0, shake: 0 });
    Object.assign(S.mon, { mouth: 0.05, eyes: 0, reach: 0 });
    show(''); document.getElementById('hud').style.display = 'flex';
  }
  window.KIL = { start, S };
  ui.addEventListener('click', e => { if (e.target.closest('[data-go]')) start(); });
  addEventListener('pointermove', e => { P.x = e.clientX; P.y = e.clientY; P.has = true; });
  addEventListener('pointerdown', e => { P.x = e.clientX; P.y = e.clientY; P.has = true; });

  function update(dt) {
    S.t += dt;
    if (S.mode === 'title') { S.z = 5.2; S.mx = 0; S.mon.mouth = 0.08 + 0.06 * Math.sin(S.t * 0.8); S.mon.eyes = 0.35 + 0.35 * Math.sin(S.t * 0.3); twitch(dt, false); return; }
    if (S.mode === 'scare') { S.scareT += dt; twitch(dt, true); if (S.scareT > 1.8) { S.mode = 'dead'; endScreen(false); } return; }
    if (S.mode !== 'play') return;
    S.surv += dt; if (S.surv >= GOAL) { S.mode = 'win'; endScreen(true); return; }
    const pace = 0.26 + (S.surv / GOAL) * 0.3; // meters per second it gains in the dark
    if (S.off > 0) S.off -= dt;
    const on = S.bat > 0 && S.off <= 0 && P.has;
    const b = S.box; S.lit = on && b && P.x > b.x && P.x < b.x + b.w && P.y > b.y && P.y < b.y + b.h;
    if (S.lit) {
      S.bat = Math.max(0, S.bat - dt * 7); S.litT += dt;
      S.mon.mouth = Math.min(1.1, S.mon.mouth + dt * 0.06); S.mon.eyes = Math.min(1, S.mon.eyes + dt * 0.05); twitch(dt, false);
      if (S.bat <= 0) { S.off = 1.6; SFX.flick(); }
      else if (S.litT > 4 && Math.random() < dt * 0.6) { S.off = 0.25 + Math.random() * 0.3; SFX.flick(); } // flashlight sputters
    } else {
      S.litT = 0; S.bat = Math.min(100, S.bat + dt * 4); S.acc += pace * dt; S.jt -= dt;
      if (S.jt <= 0) { // it moves in jolts, never smoothly
        S.jt = 0.3 + Math.random() * 0.6; S.z -= S.acc; S.acc = 0;
        if (Math.random() < 0.45) S.mx = Math.max(-0.75, Math.min(0.75, S.mx + (Math.random() - 0.5) * 1.1));
        SFX.crack(0.18 + Math.max(0, 0.4 - S.z * 0.025)); S.mon.tilt = (Math.random() - 0.5) * 1.2;
        if (S.z < 4) S.shake = 4;
        
      }
    }
    S.mon.reach = Math.max(0, Math.min(1, (5 - S.z) / 3.5));
    S.beatT -= dt; if (S.beatT <= 0) { const c = Math.max(0, Math.min(1, (15 - S.z) / 13)); S.beatT = 1.15 - c * 0.8; SFX.beat(0.25 + c * 0.6); }
    if (S.z < 1.35) { S.mode = 'scare'; S.scareT = 0; SFX.scream(); document.getElementById('hud').style.display = 'none'; }
    S.shake *= 0.9;
  }

  function hud() {
    const hr = Math.min(6, Math.floor(S.surv / 10)), mn = Math.floor((S.surv % 10) * 6);
    document.getElementById('clock').textContent = (hr === 0 ? 12 : hr) + ':' + String(mn).padStart(2, '0') + ' AM';
    const bf = document.getElementById('batf'); bf.style.width = S.bat + '%'; bf.style.background = S.bat < 25 ? '#b3261e' : '#d8cfa8';
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - (frame.l || now)) / 1000); frame.l = now;
    if (!Q.get('freeze') || S.t < 2) update(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (S.mode === 'scare') {
      const k = Math.min(1, S.scareT / 0.12), sh = 18 * (1 - S.scareT / 2);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
      const st = Object.assign({}, S.mon, { mouth: 0.3 + k * 1.0, eyes: 1, light: 0.95 });
      const s = H / 62 * (0.85 + k * 0.25);
      const eyes = QuietOne.bigFace(ctx, W / 2, H * 0.5 + 6 * s, s, S.t, st);
      ctx.restore();
      lightMask(W / 2, H * 0.45, Math.max(W, H) * 0.7);
      eyesGlow(eyes, 1);
      if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 0, W, H); }
      post(); requestAnimationFrame(frame); return;
    }
    ctx.save(); if (S.shake > 0.2) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    corridor();
    const r = (S.mode === 'dead') ? { eyes: [], box: null } : drawMonster(); S.box = r.box;
    ctx.restore();
    let lx = P.x, ly = P.y, R = Math.min(W, H) * (0.22 + S.bat / 100 * 0.14);
    if (S.mode === 'title' || !P.has) { const b = r.box; lx = b.x + b.w / 2 + Math.sin(S.t * 0.5) * b.w * 0.25; ly = b.y + b.h * 0.3 + Math.sin(S.t * 0.37) * b.h * 0.15; R = Math.min(W, H) * 0.36; }
    const flick = (S.mode === 'title' && Math.random() < 0.04) || (S.mode === 'play' && S.off > 0 && Math.random() < 0.85);
    lightMask(lx, ly, flick ? 0 : R, S.mode === 'title' ? null : null);
    eyesGlow(r.eyes, S.mode === 'play' && S.lit ? 0.6 : 1);
    if (!flick) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, R); g.addColorStop(0, 'rgba(255,230,170,0.35)'); g.addColorStop(1, 'rgba(255,230,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    post();
    if (S.mode === 'play') hud();
    requestAnimationFrame(frame);
  }

  function endScreen(win) {
    document.getElementById('hud').style.display = 'none';
    show(win
      ? `<div class="card"><div class="k">6:00 AM</div><h1>THE LIGHTS<br>COME ON</h1><p>It's gone. For tonight.</p><button data-go>Go again</button></div>`
      : `<div class="card"><div class="k">${(Math.floor(S.surv / 10) || 12)}:${String(Math.floor((S.surv % 10) * 6)).padStart(2, '0')} AM</div><h1>IT FOUND YOU</h1><p>You lasted ${S.surv.toFixed(1)} seconds.</p><button data-go>Try again</button></div>`);
  }

  if (Q.get('shot') === 'scare') { S.mode = 'scare'; S.scareT = 0.5; S.t = 3; show(''); }
  requestAnimationFrame(frame);
})();
