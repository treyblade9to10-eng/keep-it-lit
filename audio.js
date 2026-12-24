// All sounds are generated live with WebAudio (no files).
(function () {
  let ac, master, noiseBuf, droneG;
  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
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
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return f;
  }
  const A = {
    init,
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
})();
