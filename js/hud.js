// Twin-bell alarm clock and a four-bar flashlight battery, drawn to look like real objects.
const cv = id => document.getElementById(id), C = cv('clock'), c = C.getContext('2d'), Bt = cv('bat'), b = Bt.getContext('2d'), TAU = Math.PI * 2;
let sd = 3; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const body = document.createElement('canvas'); body.width = 320; body.height = 372;
{ const g = body.getContext('2d'), X = 160, Yc = 212;
  const metal = (x0, y0, x1, y1, d = 1) => { const q = g.createLinearGradient(x0, y0, x1, y1); [[0, 150], [0.18, 232], [0.34, 96], [0.55, 58], [0.75, 128], [1, 34]].forEach(([a, v]) => q.addColorStop(a, `rgb(${v * d | 0},${v * 0.95 * d | 0},${v * 0.86 * d | 0})`)); return q; };
  for (const s of [-1, 1]) { g.save(); g.translate(X + s * 78, 330); g.rotate(-s * 0.5); g.fillStyle = metal(-9, 0, 9, 0, 0.7); g.beginPath(); g.roundRect(-8, -22, 16, 56, 7); g.fill(); g.restore();
    g.save(); g.translate(X + s * 72, 66); g.rotate(s * 0.62); g.fillStyle = metal(-7, 0, 7, 0, 0.8); g.fillRect(-5, 10, 10, 34); g.fillStyle = metal(-52, -30, 52, 20); g.beginPath(); g.arc(0, 16, 50, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = metal(-52, 0, 52, 0, 0.6); g.beginPath(); g.ellipse(0, 16, 50, 8, 0, 0, TAU); g.fill(); g.fillStyle = metal(-7, -40, 7, -30); g.beginPath(); g.arc(0, -36, 7, 0, TAU); g.fill();
    for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(96,44,16,${R() * 0.4})`; g.beginPath(); g.arc((R() - 0.5) * 80, 12 - R() * 32, 1 + R() * 4, 0, TAU); g.fill(); } g.restore(); }
  g.strokeStyle = metal(110, 20, 210, 40, 0.9); g.lineWidth = 8; g.beginPath(); g.arc(X, 58, 34, Math.PI * 1.08, -0.08 * Math.PI); g.stroke();
  g.fillStyle = metal(40, 90, 290, 330); g.beginPath(); g.arc(X, Yc, 132, 0, TAU); g.fill(); g.fillStyle = '#120f0c'; g.beginPath(); g.arc(X, Yc, 113, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,250,235,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(X, Yc, 130, 3.4, 5.2); g.stroke();
  const f = g.createRadialGradient(X - 20, Yc - 30, 10, X, Yc, 110); f.addColorStop(0, '#d9ceae'); f.addColorStop(0.7, '#b8a980'); f.addColorStop(1, '#6e5f41'); g.fillStyle = f; g.beginPath(); g.arc(X, Yc, 108, 0, TAU); g.fill(); g.save(); g.clip();
  for (let i = 0; i < 46; i++) { const x = X + (R() - 0.5) * 220, y = Yc + (R() - 0.5) * 220, r = 6 + R() * 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(80,48,16,${R() * 0.22})`); q.addColorStop(1, 'rgba(80,48,16,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.restore();
  g.fillStyle = '#17120d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 31px Georgia,"Times New Roman",serif'; for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; g.fillText(i, X + Math.sin(a) * 78, Yc - Math.cos(a) * 78 + 2); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 5 : 10; g.strokeStyle = '#17120d'; g.lineWidth = i % 5 ? 1.5 : 3.5; g.beginPath(); g.moveTo(X + Math.sin(a) * 104, Yc - Math.cos(a) * 104); g.lineTo(X + Math.sin(a) * (104 - l), Yc - Math.cos(a) * (104 - l)); g.stroke(); } }
// red hand marks 6: that is when you are safe
export function drawClock(hours, shake = 0) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 320, 372); if (shake) { c.translate(160, 212); c.rotate((Math.random() - 0.5) * 0.09 * shake); c.translate(-160 + (Math.random() - 0.5) * 8, -212); }
  const h = shake ? (Math.random() < 0.5 ? -1 : 1) * 0.35 : 0; c.save(); c.translate(160, 92); c.rotate(h); c.fillStyle = '#6d675c'; c.fillRect(-3, -40, 6, 44); c.beginPath(); c.arc(0, -42, 10, 0, TAU); c.fill(); c.restore(); c.drawImage(body, 0, 0);
  const hand = (a, l, w, col, tail = 14) => { c.save(); c.translate(160, 212); c.rotate(a); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 5; c.shadowOffsetX = 3; c.shadowOffsetY = 4; c.fillStyle = col; c.beginPath(); c.moveTo(-w / 2, tail); c.lineTo(-w / 2, -l * 0.62); c.lineTo(0, -l); c.lineTo(w / 2, -l * 0.62); c.lineTo(w / 2, tail); c.fill(); c.restore(); };
  hand(Math.PI, 50, 4, '#8e1a12', 0); hand(hours / 12 * TAU, 56, 11, '#14100c'); hand(hours % 1 * TAU, 88, 7, '#14100c'); hand(Math.floor(hours * 60) / 60 * 12 * TAU, 92, 2.4, '#8e1a12', 24);
  c.fillStyle = '#2a241b'; c.beginPath(); c.arc(160, 212, 8, 0, TAU); c.fill(); const q = c.createLinearGradient(80, 110, 220, 300); q.addColorStop(0, 'rgba(255,255,255,.20)'); q.addColorStop(0.38, 'rgba(255,255,255,.03)'); q.addColorStop(0.4, 'rgba(255,255,255,0)'); c.fillStyle = q; c.beginPath(); c.arc(160, 212, 108, 0, TAU); c.fill();
}
let last = ''; export const bars = v => Math.max(0, Math.min(4, Math.ceil(v / 25)));
export function drawBattery(v, t, dead) {
  const n = dead ? 0 : bars(v), low = n <= 1, on = !low || t % 0.7 < 0.42, key = n + '|' + on; if (key === last) return; last = key; Bt.setAttribute('aria-label', `Battery ${n} of 4 bars`);
  b.clearRect(0, 0, 340, 150); const m = b.createLinearGradient(0, 14, 0, 136); [[0, '#5b5850'], [0.12, '#a9a493'], [0.3, '#4b4840'], [0.8, '#23211d'], [1, '#3b3831']].forEach(q => m.addColorStop(...q));
  b.fillStyle = m; b.beginPath(); b.roundRect(306, 48, 24, 54, 7); b.fill(); b.beginPath(); b.roundRect(8, 14, 300, 122, 18); b.fill(); b.fillStyle = '#080807'; b.beginPath(); b.roundRect(20, 27, 276, 96, 9); b.fill();
  for (let i = 0; i < 4; i++) { const x = 30 + i * 65.5, lit = i < n; b.save(); const col = low ? ['#ff6a4a', '#b01c10', '#4e0a06'] : ['#f6e7b0', '#d1a94e', '#7a5a20']; if (lit) { b.globalAlpha = on ? 1 : 0.35; b.shadowColor = col[1]; b.shadowBlur = 16; const q = b.createLinearGradient(0, 36, 0, 114); q.addColorStop(0, col[0]); q.addColorStop(0.4, col[1]); q.addColorStop(1, col[2]); b.fillStyle = q; } else b.fillStyle = '#191714'; b.beginPath(); b.roundRect(x, 36, 58, 78, 5); b.fill(); b.restore(); }
  b.fillStyle = 'rgba(255,255,255,.07)'; b.fillRect(22, 30, 272, 26); for (let i = 0; i < 26; i++) { b.strokeStyle = `rgba(0,0,0,${0.15 + (i * 37 % 10) / 40})`; b.lineWidth = 1; b.beginPath(); const x = 12 + (i * 97) % 290, y = 16 + (i * 53) % 116; b.moveTo(x, y); b.lineTo(x + 8 + i % 14, y + (i % 5) - 2); b.stroke(); }
}
// ring of seven keys: dark until you find them
const Kc = cv('keys');
export function drawKeys(n) { if (!Kc) return; const k = Kc.getContext('2d'); k.clearRect(0, 0, 420, 120); Kc.setAttribute('aria-label', `${n} of 7 keys`);
  for (let i = 0; i < 7; i++) { const on = i < n; k.save(); k.translate(32 + i * 59, 28); k.rotate((i * 37 % 5 - 2) * 0.05); if (on) { k.shadowColor = 'rgba(230,180,80,.55)'; k.shadowBlur = 10; } const g = k.createLinearGradient(-14, 0, 14, 0); (on ? [[0, '#6b4c18'], [0.35, '#f2d48a'], [0.6, '#a8782c'], [1, '#4c340f']] : [[0, '#1c1a17'], [1, '#26231f']]).forEach(q => g.addColorStop(...q)); k.fillStyle = k.strokeStyle = g; k.lineWidth = 6; k.beginPath(); k.arc(0, 0, 13, 0, TAU); k.stroke(); k.fillRect(-3, 14, 6, 60); k.fillRect(-7, 17, 14, 5); k.fillRect(3, 56 - i % 3 * 3, 13, 6); k.fillRect(3, 67, 10 + i % 2 * 5, 6); k.restore(); } }
