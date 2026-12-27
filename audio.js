// All sounds are generated live with WebAudio (no files).
(function () {
  let ac, panner, out, master, noiseBuf, droneG, level = 1, asleep = false;
  function init() {
    if (ac) { if (!asleep) ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8 * level; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.18; master.connect(lim); lim.connect(ac.destination); panner = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); panner.connect(master); out = master;
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // drone: two detuned low saws + a hollow wind
    droneG = ac.createGain(); droneG.gain.value = 0.0; droneG.connect(master);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; lp.connect(droneG);
    for (const f of [43, 43.6, 64.9]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = ac.createGain(); g.gain.value = 0.09; o.connect(g); g.connect(lp); o.start(); }
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.8;
    const ng = ac.createGain(); ng.gain.value = 0.05; n.connect(bp); bp.connect(ng); ng.connect(droneG); n.start();
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg = ac.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    droneG.gain.setTargetAtTime(1, ac.currentTime, 2);
  }
  function noise(dur, type, freq, q, vol, t0) {
    const t = t0 || ac.currentTime, s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.7 + Math.random() * 0.6;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return f;
  }
  const A = {
    init,
    volume(v) { level = v; if (ac) master.gain.setTargetAtTime(0.8 * v, ac.currentTime, 0.03); },
    sleep(on) { asleep = on; if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); },
    // metal being torn, falling in pitch. the start of a chase. not a voice.
    screech(vol = 0.7) { if (!ac) return; const t = ac.currentTime; for (const [f, q, d] of [[3400, 22, 0], [2300, 26, 0.05], [4700, 18, 0.11]]) { const n = noise(1.5, 'bandpass', f, q, vol * 3, t + d); n.frequency.setValueAtTime(f, t + d); n.frequency.linearRampToValueAtTime(f * 1.25, t + d + 0.25); n.frequency.exponentialRampToValueAtTime(f * 0.4, t + d + 1.4); } noise(1.2, 'bandpass', 800, 5, vol, t); },
    get on() { return !!ac; },
    beat(vol) { if (!ac) return; const t = ac.currentTime;
      for (const [dt, v] of [[0, 1], [0.16, 0.7]]) {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
        o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.12);
        g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(vol * v, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.2);
        o.connect(g); g.connect(master); o.start(t + dt); o.stop(t + dt + 0.25);
      } },
    crack(vol = 0.35) { if (!ac) return; const t = ac.currentTime; const n = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) noise(0.04, 'bandpass', 1200 + Math.random() * 2500, 6, vol, t + i * (0.03 + Math.random() * 0.05)); },
    step(vol = 0.3) { if (!ac) return; noise(0.18, 'lowpass', 220, 1, vol); },
    // a fist on wood, somewhere to one side
    knock(n = 3, pan = 0, vol = 0.8) { if (!ac) return; const t0 = ac.currentTime, p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; p.connect(master);
      for (let i = 0; i < n; i++) { const t = t0 + i * (0.27 + Math.random() * 0.05); for (const [f, v, d] of [[92, 1, 0.16], [171, 0.5, 0.09], [330, 0.22, 0.05]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(p); o.start(t); o.stop(t + d + 0.02); }
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03); s.connect(f); f.connect(g); g.connect(p); s.start(t, Math.random()); s.stop(t + 0.05); } },
    // hands and feet slapping fast across boards
    scuttle(vol = 0.3) { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 5; i++) { const q = t + i * 0.062 + Math.random() * 0.02; noise(0.05, 'lowpass', 500 + Math.random() * 500, 1, vol, q); noise(0.02, 'bandpass', 2600, 4, vol * 0.35, q + 0.008); } },
    scrape(vol = 0.12) { if (!ac) return; const f = noise(0.9, 'bandpass', 700, 9, vol); f.frequency.linearRampToValueAtTime(1500, ac.currentTime + 0.8); },
    at(pan, fn) { if (!ac) return; if (panner.pan) panner.pan.value = Math.max(-1, Math.min(1, pan)); out = panner; fn(); out = master; },
    hush(sec) { if (!ac) return; const t = ac.currentTime; droneG.gain.cancelScheduledValues(t); droneG.gain.setTargetAtTime(0, t, 0.04); droneG.gain.setTargetAtTime(1, t + sec, 2.5); },
    creak(vol = 0.2) { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 16; i++) noise(0.03, 'bandpass', 420 + i * 34 + Math.random() * 60, 18, vol * 2, t + i * 0.045 + Math.random() * 0.02); },
    drawer() { if (!ac) return; const f = noise(0.42, 'bandpass', 380, 2, 0.3); f.frequency.linearRampToValueAtTime(760, ac.currentTime + 0.4); noise(0.07, 'lowpass', 320, 1, 0.5, ac.currentTime + 0.42); },
    key() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 7; i++) { const o = ac.createOscillator(), g = ac.createGain(), q = t + i * 0.05 + Math.random() * 0.03; o.type = 'triangle'; o.frequency.value = 2800 + Math.random() * 3600; g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(0.09, q + 0.002); g.gain.exponentialRampToValueAtTime(0.001, q + 0.14); o.connect(g); g.connect(master); o.start(q); o.stop(q + 0.16); } },
    lock() { if (!ac) return; const t = ac.currentTime; noise(0.03, 'bandpass', 2300, 5, 0.6, t); noise(0.05, 'bandpass', 900, 4, 0.7, t + 0.09); noise(0.12, 'lowpass', 260, 1, 0.6, t + 0.38); },
    pour() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 22; i++) noise(0.09, 'bandpass', 500 + Math.random() * 900, 3, 0.16, t + i * 0.075); },
    match() { if (!ac) return; const f = noise(0.75, 'highpass', 2600, 0.7, 0.4); f.frequency.linearRampToValueAtTime(900, ac.currentTime + 0.7); },
    boom(vol = 0.9) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(24, t + 0.9); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.6); noise(0.5, 'lowpass', 240, 1, vol * 0.8); },
    // looping beds: fire, rain. returns a stop function
    bed(kind, vol) { if (!ac) return () => {}; const g = ac.createGain(), n = ac.createBufferSource(), f = ac.createBiquadFilter(); n.buffer = noiseBuf; n.loop = true; f.type = kind === 'fire' ? 'lowpass' : 'bandpass'; f.frequency.value = kind === 'fire' ? 420 : 2600; f.Q.value = 0.4; g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, 0.8); n.connect(f); f.connect(g); g.connect(master); n.start(); const id = kind === 'fire' ? setInterval(() => noise(0.03, 'bandpass', 1200 + Math.random() * 3000, 5, vol * Math.random()), 70) : 0; return () => { clearInterval(id); g.gain.setTargetAtTime(0, ac.currentTime, 0.35); n.stop(ac.currentTime + 2); }; },
    // the big one: sub drop, tearing metal, layered shriek, then a ringing ear
    sting() { if (!ac) return; const t = ac.currentTime; A.scream(); A.boom(1); const ws = ac.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) c[i] = Math.tanh((i / 128 - 1) * 9); ws.curve = c; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.015); g.gain.setValueAtTime(0.4, t + 1.0); g.gain.exponentialRampToValueAtTime(0.001, t + 1.35); ws.connect(g); g.connect(master);
      for (const f of [311, 466, 739, 1108, 1661]) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.7, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.18); o.frequency.linearRampToValueAtTime(f * 1.12, t + 1.3); l.frequency.value = 31 + Math.random() * 22; lg.gain.value = f * 0.16; l.connect(lg); lg.connect(o.frequency); og.gain.value = 0.15; o.connect(og); og.connect(ws); o.start(t); l.start(t); o.stop(t + 1.4); l.stop(t + 1.4); }
      const r = ac.createOscillator(), rg = ac.createGain(); r.frequency.value = 5200; rg.gain.setValueAtTime(0.0001, t + 1.2); rg.gain.exponentialRampToValueAtTime(0.035, t + 1.35); rg.gain.exponentialRampToValueAtTime(0.0005, t + 4.2); r.connect(rg); rg.connect(master); r.start(t + 1.2); r.stop(t + 4.3); },
    zap() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 26; i++) noise(0.018, 'bandpass', 1800 + Math.random() * 4200, 3, 0.55, t + i * 0.024 + Math.random() * 0.008); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 118; g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.75); },
    // a wind-up music box, slowing down as the spring runs out
    musicbox(pan = 0) { if (!ac) return () => {}; const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), all = ac.createGain(); if (p.pan) p.pan.value = pan; all.connect(p); p.connect(master); let q = ac.currentTime + 0.1; const N = [76, 79, 84, 83, 79, 76, 77, 81, 86, 84, 81, 77, 76, 79, 84, 88, 86, 83, 84, 79, 76, 72, 74, 71, 72]; N.forEach((m, i) => { const f = 440 * 2 ** ((m - 69) / 12) * (1 - i * 0.0012); for (const [k, v, d] of [[1, 0.13, 1.1], [2.76, 0.05, 0.4], [5.4, 0.02, 0.15]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(v, q + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, q + d); o.connect(g); g.connect(all); o.start(q); o.stop(q + d + 0.05); } q += 0.34 + i * i * 0.0009; }); return () => all.gain.setTargetAtTime(0, ac.currentTime, 0.05); },
    // him moving: a heavy bare foot, a nail click, a groan of wood. duller through walls.
    foot(vol, muffled, crawl) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(crawl ? 105 : 78, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.13); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.26); noise(0.11, 'lowpass', muffled ? 190 : 520, 1, vol * 0.8, t); if (!muffled) for (let i = 0; i < (crawl ? 4 : 2); i++) noise(0.014, 'bandpass', 2600 + Math.random() * 1600, 7, vol * 0.7, t + 0.05 + i * 0.028); if (Math.random() < 0.3) for (let i = 0; i < 6; i++) noise(0.03, 'bandpass', (muffled ? 260 : 430) + i * 30, 16, vol * 0.7, t + 0.06 + i * 0.04); },
    // nails dragging along the wall while he moves. level 0 = he is standing still
    drag(level, pan, muffled) { if (!ac) return; if (!A.dr) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain(), m = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); n.buffer = noiseBuf; n.loop = true; n.playbackRate.value = 0.6; f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 5; lp.type = 'lowpass'; l.type = 'sawtooth'; l.frequency.value = 13; lg.gain.value = 0.45; m.gain.value = 0.55; l.connect(lg); lg.connect(m.gain); g.gain.value = 0; n.connect(f); f.connect(m); m.connect(lp); lp.connect(g); g.connect(p); p.connect(master); n.start(); l.start(); A.dr = { g, p, lp }; } const t = ac.currentTime; A.dr.g.gain.setTargetAtTime(level, t, 0.07); if (A.dr.p.pan) A.dr.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.08); A.dr.lp.frequency.setTargetAtTime(muffled ? 520 : 5200, t, 0.1); },
    glass() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 9; i++) noise(0.05, 'bandpass', 3200 + Math.random() * 5200, 12, 0.6, t + i * 0.018 + Math.random() * 0.02); noise(0.08, 'highpass', 2500, 1, 0.3, t); },
    slam() { if (!ac) return; A.boom(0.8); noise(0.16, 'lowpass', 420, 1, 0.9); noise(0.05, 'bandpass', 1500, 3, 0.4, ac.currentTime + 0.05); },
    tick(hi) { if (!ac) return; noise(0.018, 'bandpass', hi ? 3400 : 2500, 9, 0.13); },
    ring() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 34; i++) for (const f of [2093, 2637, 4410]) { const o = ac.createOscillator(), g = ac.createGain(), q = t + i * 0.055; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(0.07, q + 0.003); g.gain.exponentialRampToValueAtTime(0.001, q + 0.09); o.connect(g); g.connect(master); o.start(q); o.stop(q + 0.1); } },
    flick() { if (!ac) return; noise(0.02, 'highpass', 4000, 1, 0.15); },
    scream() { if (!ac) return; const t = ac.currentTime;
      const ws = ac.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 6); } ws.curve = c;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.03); g.gain.setValueAtTime(0.55, t + 0.9); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      ws.connect(g); g.connect(master);
      for (const [f0, f1] of [[260, 820], [275, 870], [530, 1500]]) {
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.35); o.frequency.linearRampToValueAtTime(f1 * 0.8, t + 1.5);
        const og = ac.createGain(); og.gain.value = 0.25; o.connect(og); og.connect(ws); o.start(t); o.stop(t + 1.7);
      }
      const s = ac.createBufferSource(); s.buffer = noiseBuf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3000, t + 0.4); bp.Q.value = 1.5;
      s.connect(bp); bp.connect(ws); s.start(t); s.stop(t + 1.7);
      if (droneG) { droneG.gain.setValueAtTime(0, t); droneG.gain.setTargetAtTime(1, t + 2, 1.5); } },
  };
  window.SFX = A;
  // phones cut the sound after a call or an app switch. bring it back on return or on the next touch.
  const back = () => { if (ac && !asleep && !document.hidden && ac.state !== 'running') ac.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, back, true);
})();
