// glowwalk.js: "Glow Sketch" look test: Ton walks across a dark set. While this loop draws, paint() and inkLine() are
// wrapped: ink turns into luminous pale-cyan sketch lines (each traced twice, the second pass slightly off, re-jittered
// 8 times a second), washes sink into faint tints over the night blue, and GRADE adds a two-radius bloom.
//   node render.mjs --loop=glowwalk --clip --range=0:6 --out=out/check/glow_walk.mp4
(() => {
  const NAVY = [10, 14, 34], LINE = '#B4F2FF';
  const hex = c => { if (typeof c !== 'string' || c[0] !== '#') return null; const h = c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1, 7); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = a => (.299 * a[0] + .587 * a[1] + .114 * a[2]) / 255;
  const tint = c => { const a = hex(c); return a ? toHex(a.map((v, i) => NAVY[i] + v * .3)) : c; };
  const glowInk = c => { const a = hex(c); if (!a || lum(a) < .42) return LINE; return toHex(a.map(v => v + (255 - v) * .45)); };
  let P0, L0, n = 0, tick = 0;
  const jit = (pts, k) => { const a = (n * 12.9898 + tick * 78.233) % TAU, d = 1.6 * k; return pts.map(([x, y], i) => [x + Math.cos(a + i * .7) * d, y + Math.sin(a * 1.3 + i * .5) * d]); };
  const wrapPaint = (pts, o = {}) => {
    n++;
    const ink = o.ink === null ? null : glowInk(o.ink || CAST.ink);
    P0(pts, { ...o, wash: o.wash && tint(o.wash), ink, sw: (o.sw ?? 1) * 1.1 });
    if (ink) P0(jit(pts, 1), { ink, sw: (o.sw ?? 1) * .45, curv: o.curv, br: o.br });            // the sketch's second pass
  };
  const wrapLine = (pts, sw = 1, col, br, curv) => {
    n++;
    const c = glowInk(col || CAST.ink);
    L0(pts, sw * 1.1, c, br, curv); L0(jit(pts, .8), sw * .45, c, br, curv);
  };
  let tmp = null;
  const bloom = c => {
    if (!tmp) { tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; }
    const g = tmp.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(c.canvas, 0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    c.filter = 'blur(4px)'; c.globalAlpha = .6; c.drawImage(tmp, 0, 0, W, H);
    c.filter = 'blur(16px)'; c.globalAlpha = .5; c.drawImage(tmp, 0, 0, W, H);
    c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, H * 1.05);              // vignette
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,8,.6)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  };
  // walk cycle: each foot plants for 60 % of the cycle, then swings forward with a lift; the body moves at an even speed
  const K = 1.35, GY = 1000, TC = 1.0, STEP = 54;
  const footAt = ph => { const m = Math.floor(ph), u = ph - m, x0 = m * 2 * STEP;
    if (u < .6) return [x0, 0];
    const s = (u - .6) / .4; return [x0 + 2 * STEP * ease(s), -22 * Math.sin(Math.PI * s)]; };
  LOOPS.glowwalk = t => {
    P0 = window.paint; L0 = window.inkLine; n = 0; tick = Math.floor(t * 8);
    window.GRADE = bloom;
    paint(rectPts(-40, -40, W + 80, H + 80), { wash: toHex(NAVY), ink: null });
    window.paint = wrapPaint; window.inkLine = wrapLine;
    try {
      boilSeed('set');
      inkLine([[60, GY + 2], [700, GY - 1], [1300, GY + 2], [1860, GY]], 1.4, CAST.ink);           // ground
      [[300, 1.0], [980, .8], [1640, 1.1]].forEach(([x, s]) => {                                      // lantern posts
        const top = GY - 520 * s;
        inkLine([[x, GY], [x + 1, (GY + top) / 2], [x + 2, top]], 1.3, CAST.ink);
        inkLine([[x + 2, top], [x + 30, top - 3], [x + 58, top]], 1.1, CAST.ink);
        inkLine([[x + 58, top], [x + 59, top + 10], [x + 60, top + 18]], .7, CAST.ink);
        const lc = [x + 60, top + 44 * s], r = 22 * s;                                                  // a round paper lantern
        paint(Array.from({ length: 12 }, (_, i) => [lc[0] + r * Math.cos(i * TAU / 12), lc[1] + r * 1.2 * Math.sin(i * TAU / 12)]), { wash: '#FFC46A', washOp: 255, ink: CAST.ink, sw: .8, curv: .5 });
      });
      const ph = t / TC, bodyX = ph * 2 * STEP + STEP * .6, cx = 420 + bodyX * K;
      const sw = Math.sin(TAU * ph);
      const feet = [0, 1].map(i => { const f = footAt(ph + i * .5); return [f[0] - bodyX + (i ? 16 : -16), f[1]]; });
      boilSeed('ton' + tick);
      ton(cx, GY, K, {}, 1, { ...HANG_T, t, stride: 1e-3, feet, bob: 5 * (1 - Math.cos(4 * Math.PI * ph)) / 2,
        lean: .05, nod: .03, armF: [62 - 24 * sw, -244 + 5 * Math.abs(sw)], armB: [-62 + 24 * sw, -244 + 5 * Math.abs(sw)],
        towelSwing: -5 - 4 * Math.sin(4 * Math.PI * ph), face: { eyes: 'half', mouth: 'smile', look: .8, brow: -.2 }, id: 1 });
    } finally { window.paint = P0; window.inkLine = L0; }
  };
  LOOPS.glowwalk.len = 6;
})();
