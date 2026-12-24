// THE QUIET ONE - drawn procedurally on canvas. Units: ~300 = full height, origin at feet.
(function () {
  const SK = [196, 190, 178], SH = [26, 22, 20], IN = [6, 2, 3], TOOTH = [222, 214, 190], CLOTH = [22, 20, 19];
  let D = 1; // light level for color
  function col(c, m = 1, a = 1) { const k = D * m; return `rgba(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0},${a})`; }
  function line(ctx, a, b, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }

  function limb(ctx, pts, ws) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) line(ctx, pts[i], pts[i + 1], ws[i] + 3, col(SH));
    for (let i = 0; i < pts.length - 1; i++) line(ctx, pts[i], pts[i + 1], ws[i], col(SK, 0.78));
    for (let i = 0; i < pts.length - 1; i++) {
      const o = -ws[i] * 0.2;
      line(ctx, [pts[i][0] + o, pts[i][1]], [pts[i + 1][0] + o, pts[i + 1][1]], ws[i] * 0.3, col(SK, 1.08, 0.55));
    }
    for (let i = 1; i < pts.length - 1; i++) { // knobby joints
      const r = ws[i - 1] * 0.56;
      ctx.fillStyle = col(SK, 0.82); ctx.strokeStyle = col(SH, 1, 0.8); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col(SK, 1.0, 0.25); ctx.beginPath(); ctx.arc(pts[i][0] - r * 0.3, pts[i][1] - r * 0.3, r * 0.3, 0, 7); ctx.fill();
    }
  }

  // long jointed fingers that never stop moving
  function hand(ctx, w, dir, t, ph, curlBase = 0.25, len = 1) {
    ctx.fillStyle = col(SK, 0.75); ctx.strokeStyle = col(SH); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(w[0], w[1] + 6, 7, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
    for (let f = 0; f < 4; f++) {
      let a = Math.PI / 2 + dir * (f - 1.5) * 0.2;
      let p = [w[0] + Math.cos(a) * 6 + (f - 1.5) * 3, w[1] + 12];
      const pts = [p];
      const curl = curlBase + 0.28 * Math.sin(t * 2.6 + f * 1.3 + ph) + 0.12 * Math.sin(t * 7.1 + f * 4 + ph);
      const L = [17, 15, 12];
      for (let s = 0; s < 3; s++) {
        a += dir * curl * (s + 1) * 0.28;
        p = [p[0] + Math.cos(a) * L[s] * len, p[1] + Math.sin(a) * L[s] * len]; pts.push(p);
      }
      limb(ctx, pts, [4.2, 3.4, 2.6]);
      const tip = pts[3]; // claw
      ctx.fillStyle = col([40, 34, 28]); ctx.beginPath();
      ctx.moveTo(tip[0] - 1.6, tip[1]); ctx.lineTo(tip[0] + Math.cos(a) * 6, tip[1] + Math.sin(a) * 6); ctx.lineTo(tip[0] + 1.6, tip[1]); ctx.fill();
    }
    limb(ctx, [[w[0] - dir * 6, w[1] + 8], [w[0] - dir * 13, w[1] + 18], [w[0] - dir * 14, w[1] + 28]], [4, 3]);
  }

  function qpt(a, c, b, u) { const v = 1 - u; return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]; }
  const XEYES = [[-5, -39, 1.0], [7, -43, 0.8], [15, -33, 0.7], [-15, -31, 0.75], [1, -31, 0.6], [-10, -46, 0.55], [11, -12, 0.5], [-12, -12, 0.5]];

  // head at current origin (neck). st: mouth 0..1.3, eyes 0..1, look -1..1, light
  function head(ctx, t, st, out) {
    const m = st.mouth || 0, jaw = 12 + m * 30, jw = 13 + m * 5;
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.bezierCurveTo(17, -54, 23, -40, 23, -25);
    ctx.bezierCurveTo(23, -12, jw + 6, -2, jw, jaw - 6);
    ctx.quadraticCurveTo(6, jaw + 2, 0, jaw + 2);
    ctx.quadraticCurveTo(-6, jaw + 2, -jw, jaw - 6);
    ctx.bezierCurveTo(-jw - 6, -2, -23, -12, -23, -25);
    ctx.bezierCurveTo(-23, -40, -17, -54, 0, -54);
    const g = ctx.createRadialGradient(-5, -32, 3, 0, -20, 40);
    g.addColorStop(0, col(SK, 1.05)); g.addColorStop(0.6, col(SK, 0.78)); g.addColorStop(1, col(SK, 0.4));
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = col(SH); ctx.lineWidth = 2.5; ctx.stroke();
    // skull shading: temples, cheek hollows, veins
    ctx.fillStyle = col(SH, 1, 0.28);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(s * 15, -4, 5, 9, s * 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 19, -34, 3, 8, s * 0.2, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = col([90, 70, 80], 1, 0.45); ctx.lineWidth = 0.8; ctx.beginPath();
    ctx.moveTo(-3, -53); ctx.quadraticCurveTo(-8, -46, -6, -38); ctx.moveTo(-7, -46); ctx.lineTo(-12, -42);
    ctx.moveTo(9, -52); ctx.quadraticCurveTo(13, -44, 10, -36); ctx.stroke();
    // eye sockets, slanted
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 9, -21); ctx.rotate(s * 0.28);
      const eg = ctx.createRadialGradient(0, 1, 0, 0, 0, 10);
      eg.addColorStop(0, 'rgba(0,0,0,1)'); eg.addColorStop(0.8, 'rgba(0,0,0,1)'); eg.addColorStop(1, col(SH, 1, 0));
      ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(0, 0, 8, 10, 0, 0, 7); ctx.fill();
      ctx.restore();
      out.push(pt(ctx, s * 9 + (st.look || 0) * 2, -19, 0.9, 1));
    }
    // extra eyes that open the longer you stare
    const e = st.eyes || 0;
    XEYES.forEach((x, i) => {
      const o = Math.max(0, Math.min(1, e * XEYES.length - i));
      if (o <= 0) return;
      ctx.fillStyle = 'rgba(0,0,0,0.92)'; ctx.beginPath(); ctx.ellipse(x[0], x[1], 3.6 * x[2], 2.8 * o * x[2], 0, 0, 7); ctx.fill();
      ctx.strokeStyle = col(SH, 1, 0.8); ctx.lineWidth = 1; ctx.stroke();
      out.push(pt(ctx, x[0] + (st.look || 0) * 0.6, x[1], 0.45 * x[2] * o, o));
    });
    // nose: two slits
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 2.2, -9, 0.9, 2.4, s * 0.4, 0, 7); ctx.fill(); }
    // the grin: ear to ear, and the jaw keeps going
    const L = [-20, -6], R = [20, -6], up = [0, 6], lo = [0, 9 + m * 58];
    ctx.beginPath(); ctx.moveTo(L[0], L[1]); ctx.quadraticCurveTo(up[0], up[1], R[0], R[1]); ctx.quadraticCurveTo(lo[0], lo[1], L[0], L[1]);
    const mg = ctx.createRadialGradient(0, 4 + m * 12, 1, 0, 4 + m * 12, 22 + m * 18);
    mg.addColorStop(0, 'rgb(0,0,0)'); mg.addColorStop(1, col([60, 18, 22]));
    ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = col(SH); ctx.lineWidth = 1.6; ctx.stroke();
    const N = 17;
    for (let i = 1; i < N; i++) {
      const u = i / N, c = 1 - Math.abs(u - 0.5) * 1.6;
      const a = qpt(L, up, R, u), b = qpt(L, lo, R, u);
      const tl = (2.5 + c * 3.5 + m * 4) * (0.55 + ((i * 37) % 11) / 14);
      ctx.fillStyle = col(TOOTH, 0.9 + (i % 3) * 0.06);
      ctx.beginPath(); ctx.moveTo(a[0] - 1.1, a[1] - 0.4); ctx.lineTo(a[0] + (i % 2 ? 0.4 : -0.4), a[1] + tl); ctx.lineTo(a[0] + 1.1, a[1] - 0.4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b[0] - 1.1, b[1] + 0.4); ctx.lineTo(b[0], b[1] - tl * 0.85); ctx.lineTo(b[0] + 1.1, b[1] + 0.4); ctx.fill();
    }
    // stretched skin lines at the corners when it opens wide
    if (m > 0.2) {
      ctx.strokeStyle = col(SH, 1, Math.min(0.7, m * 0.6)); ctx.lineWidth = 0.9;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.moveTo(s * (19 - k), -4 + k * 3); ctx.quadraticCurveTo(s * (22 - k), 4 + k * 4, s * (14 - k * 2), 14 + m * 20); ctx.stroke();
      }
    }
  }
  function pt(ctx, x, y, r, o) { const p = ctx.getTransform().transformPoint(new DOMPoint(x, y)); const s = Math.hypot(ctx.getTransform().a, ctx.getTransform().b); return { x: p.x, y: p.y, r: r * s, o }; }

  function body(ctx, x, y, s, t, st) {
    D = st.light == null ? 1 : st.light;
    const out = [];
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const br = Math.sin(t * 1.5) * 0.5 + 0.5, sw = Math.sin(t * 0.6) * 2;
    // legs: bowed, too thin, long toes
    const base = D; D = base * 0.6;
    for (const d of [-1, 1]) {
      const hip = [d * 16, -150], knee = [d * 9, -84], ank = [d * 27, -12];
      limb(ctx, [hip, knee, ank], [13, 9]);
      for (let k = 0; k < 3; k++) limb(ctx, [ank, [ank[0] + d * (4 + k * 6), -5], [ank[0] + d * (8 + k * 9), 0]], [4, 3]);
    }
    D = base * 0.85;
    // torso: narrow waist, ribcage, high sharp shoulders
    ctx.beginPath();
    ctx.moveTo(-19, -146);
    ctx.bezierCurveTo(-13, -170, -13, -186, -23, -206);
    ctx.bezierCurveTo(-35 - 2 * br, -226, -37 - 2 * br, -256, -48, -284);
    ctx.quadraticCurveTo(-30, -272, -12, -258);
    ctx.lineTo(12, -258);
    ctx.quadraticCurveTo(30, -272, 48, -284);
    ctx.bezierCurveTo(37 + 2 * br, -256, 35 + 2 * br, -226, 23, -206);
    ctx.bezierCurveTo(13, -186, 13, -170, 19, -146); ctx.closePath();
    const tg = ctx.createLinearGradient(-45, 0, 45, 0);
    tg.addColorStop(0, col(SK, 0.35)); tg.addColorStop(0.4, col(SK, 0.88)); tg.addColorStop(0.6, col(SK, 0.8)); tg.addColorStop(1, col(SK, 0.3));
    ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = col(SH); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { // ribs
      const y0 = -250 + i * 8.5, w = 31 - i * 1.6 + br * 1.5;
      for (const d of [-1, 1]) {
        ctx.strokeStyle = col(SH, 1, 0.55); ctx.lineWidth = 2.2; ctx.beginPath();
        ctx.moveTo(d * 3, y0); ctx.quadraticCurveTo(d * w * 0.75, y0 - 3, d * w, y0 + 11); ctx.stroke();
        ctx.strokeStyle = col(SK, 1.15, 0.35); ctx.lineWidth = 1.3; ctx.beginPath();
        ctx.moveTo(d * 3, y0 + 2.5); ctx.quadraticCurveTo(d * w * 0.75, y0 - 0.5, d * w, y0 + 13.5); ctx.stroke();
      }
    }
    line(ctx, [0, -258], [0, -200], 1.6, col(SH, 1, 0.6));
    ctx.fillStyle = col(SH, 1, 0.35); ctx.beginPath(); ctx.ellipse(0, -184, 9, 14, 0, 0, 7); ctx.fill();
    for (const d of [-1, 1]) line(ctx, [d * 5, -259], [d * 38, -268], 1.6, col(SK, 1.2, 0.5));
    // rags
    ctx.beginPath(); ctx.moveTo(-23, -162);
    const rag = [-24, -112, -17, -128, -11, -104, -4, -122, 3, -98, 9, -118, 15, -106, 21, -126, 25, -110];
    for (let i = 0; i < rag.length; i += 2) ctx.lineTo(rag[i] + Math.sin(t * 1.3 + i) * 1.5, rag[i + 1]);
    ctx.lineTo(23, -162); ctx.closePath(); ctx.fillStyle = col(CLOTH); ctx.fill(); ctx.strokeStyle = col(SH); ctx.lineWidth = 1.5; ctx.stroke();
    // arms: down past the knees
    const reach = st.reach || 0;
    const armL = [[-45, -280], [-76 - reach * 10, -200 + sw - reach * 40], [-54 - reach * 20, -112 + sw - reach * 90]];
    const armR = [[45, -280], [70 + reach * 10, -196 - sw - reach * 40], [62 + reach * 20, -86 - sw - reach * 90]];
    limb(ctx, armL, [11, 8]); limb(ctx, armR, [11, 8]);
    hand(ctx, armL[2], -1, t, 0, 0.45 + reach * 0.3, 1.15); hand(ctx, armR[2], 1, t, 2.1, 0.15 + reach * 0.4, 1.35);
    D = base;
    // neck + hanging head
    ctx.save(); ctx.translate((st.hx || 0), -238 + (st.hy || 0)); ctx.rotate(st.tilt || 0);
    limb(ctx, [[0, -14], [0, -26]], [10]);
    head(ctx, t, st, out);
    ctx.restore();
    ctx.restore();
    return { eyes: out, box: { x: x - 85 * s, y: y - 315 * s, w: 170 * s, h: 315 * s } };
  }

  function bigFace(ctx, x, y, s, t, st) {
    D = st.light == null ? 1 : st.light; const out = [];
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(st.tilt || 0);
    head(ctx, t, st, out); ctx.restore();
    return out;
  }
  function bigHand(ctx, x, y, s, dir, t, rot) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(rot);
    limb(ctx, [[0, 60], [0, 0]], [9]); hand(ctx, [0, 0], dir, t * 3, 1, 0.5, 1.15); ctx.restore();
  }
  window.QuietOne = { body, bigFace, bigHand };
})();
