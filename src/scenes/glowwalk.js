// glowwalk.js: "Glow Sketch" look test. Ton walks TOWARD the camera (his rig is front view; a walk across the screen
// needs a side view) while the camera dollies back with him: the lantern street recedes behind him.
// While this loop draws, paint() and inkLine() are wrapped: every wash keeps its hue but sinks into the night, every
// outline glows in a light version of its own fill (double-traced like a sketch, re-jittered 8 times a second),
// and the lanterns stay bright and cast real halos. GRADE adds a soft bloom and a vignette.
//   node render.mjs --loop=glowwalk --clip --range=0:6 --out=out/check/glow_walk.mp4
(() => {
  const mid = (a, b, k = .5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const NAVY = [9, 12, 30], LINE = [244, 240, 255], LAMP = '#FFC46A', DIM = '#34507E';
  const hex = c => { if (typeof c !== 'string' || c[0] !== '#') return null; const h = c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1, 7); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = a => (.299 * a[0] + .587 * a[1] + .114 * a[2]) / 255;
  const mixA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const darkFill = c => { const a = hex(c); return a ? toHex(mixA(a.map(v => v * .7), NAVY, .22)) : c; };   // keeps the hue, a step darker
  const glowOf = a => { let g = a.map(v => v + (255 - v) * .5); if (lum(g) < .62) g = mixA(g, LINE, .55); return toHex(g); };
  let P0, L0, n = 0, tick = 0, lamps = [];
  const jit = (pts, k) => { const a = (n * 12.9898 + tick * 78.233) % TAU, d = 1.4 * k; return pts.map(([x, y], i) => [x + Math.cos(a + i * .7) * d, y + Math.sin(a * 1.3 + i * .5) * d]); };
  const wrapPaint = (pts, o = {}) => {
    n++;
    if (o.wash === LAMP) { P0(pts, { ...o, ink: '#FFE7B0' }); return; }                     // light sources stay lit
    const w = hex(o.wash), ink = o.ink === null ? null : w ? glowOf(w) : glowOf(hex(o.ink) || [0, 0, 0]);
    P0(pts, { ...o, wash: o.wash && darkFill(o.wash), ink, sw: (o.sw ?? 1) * 1.05 });
    if (ink) P0(jit(pts, 1), { ink, sw: (o.sw ?? 1) * .5, curv: o.curv, br: o.br });         // the sketch's second pass
  };
  const wrapLine = (pts, sw = 1, col, br, curv) => {
    n++; const a = hex(col || CAST.ink) || [0, 0, 0], c = lum(a) < .4 ? toHex(LINE) : glowOf(a);
    L0(pts, sw, c, br, curv); L0(jit(pts, .8), sw * .5, c, br, curv);
  };
  let tmp = null;
  const grade = c => {
    if (!tmp) { tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; }
    const g = tmp.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(c.canvas, 0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; c.filter = 'blur(3px)'; c.globalAlpha = .35; c.drawImage(tmp, 0, 0, W, H);
    c.filter = 'blur(12px)'; c.globalAlpha = .22; c.drawImage(tmp, 0, 0, W, H); c.filter = 'none'; c.globalAlpha = 1;
    c.globalCompositeOperation = 'screen';
    for (const [x, y, r] of lamps) {                                                          // warm halos round each lantern
      const h = c.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, 'rgba(255,190,110,.55)'); h.addColorStop(.35, 'rgba(255,150,70,.18)'); h.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = h; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(W / 2, H * .55, H * .4, W / 2, H * .55, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,8,0)'); v.addColorStop(1, 'rgba(0,0,8,.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  };
  // the street in perspective: ground point at depth z (Ton stands at z = ZT) and world x wx
  const HY = 470, VX = 960, A = 2240, ZT = 4, SC = 5.2;
  const G = (wx, z) => [VX + wx * SC / z, HY + A / z];
  // walk (front view): each foot plants for 60 % of the cycle and slides back (up the screen) with the ground, then
  // swings forward (down the screen): the knee bends and comes at the lens, the foot clears the ground early in the swing,
  // reaches, tips its toe up and strikes heel first. The heel peels up before push-off. A foot nearer the camera is lower
  // on screen and a little bigger. The body is lowest at each contact and highest over the planted foot, shifts its weight
  // over that foot, and the pelvis drops on the swing side; the head stays level.
  // Ground speed V and cycle TC give a real stride (the old V = .55 made shuffling half-steps).
  const TC = 1.1, V = .95, D = A * V / (ZT * ZT) / (SC / ZT) * .6 * TC;               // stance travel = ground speed under Ton × stance time
  const ST = .6, smooth = x => x * x * (3 - 2 * x);
  const gait = u => {                                                                   // one leg at phase u (0 = heel strike)
    u = frac(u);
    if (u < ST) {
      const k = u / ST;
      return { y: D / 2 - D * k, bend: .2 * Math.sin(Math.PI * Math.min(1, u / .3)) + .35 * seg(u, .44, ST),   // loading give, then the knee breaks for push-off
        toe: .7 * Math.max(0, 1 - u / .06), heel: seg(u, .38, ST) };
    }
    const s = (u - ST) / (1 - ST);
    return { y: -D / 2 + D * smooth(s), lift: 20 * Math.sin(Math.PI * Math.min(1, s * 1.25)) * (1 - seg(s, .8, 1)),
      bend: lerp(.35, .05, s) + .65 * Math.sin(Math.PI * Math.min(1, s / .75)),
      toe: seg(s, .7, .95), heel: .6 * (1 - seg(s, 0, .3)) };
  };
  const bobAt = t => 6 * (1 - Math.cos(4 * Math.PI * (t / TC - .04))) / 2;
  const swayAt = t => -Math.sin(TAU * t / TC - .31);                                 // -1 = over the left foot, +1 = over the right
  // arms: hang loose and swing from the shoulder, opposite the legs and a beat behind them. A forward swing comes at the
  // camera, so the arm foreshortens, the elbow gives a little and the hand rises and drifts in; a back swing takes the hand
  // a touch out and up behind the hip. Hands stay open and loose, angled with the swing.
  const arms = t => {
    const a = TAU * (t / TC - .08), sF = Math.cos(a), sB = -sF;                        // +1 = full forward swing
    const one = (sgn, s) => { const f = Math.max(s, 0), r = Math.max(-s, 0);
      return { tg: [sgn * (62 - 16 * f + 9 * r), -224 - 34 * f - 10 * r], len: 1 - .17 * f, hand: Math.PI / 2 - sgn * (.1 + .32 * s) }; };
    const F = one(1, sF), B = one(-1, sB);
    return { armF: F.tg, lenF: F.len, handF: F.hand, fistF: false, elbF: 1, armB: B.tg, lenB: B.len, handB: B.hand, fistB: false, elbB: 1 };
  };
  window.GLOWWALK = { HY, VX, A, ZT, SC, G, TC, V, gait, bobAt, swayAt, arms };   // the approved walk, shared with other test scenes (shadowalley.js)
  LOOPS.glowwalk = t => {
    P0 = window.paint; L0 = window.inkLine; n = 0; tick = Math.floor(t * 8); lamps = [];
    window.GRADE = grade;
    paint(rectPts(-40, -40, W + 80, H + 80), { wash: toHex(NAVY), ink: null });
    window.paint = wrapPaint; window.inkLine = wrapLine;
    try {
      boilSeed('street');
      const cz = V * t;
      for (const sd of [-1, 1]) L0([G(sd * 430, 1.6), G(sd * 430, 6), G(sd * 430, 60)], 1.1, DIM);               // kerbs, dim: the street stays behind Ton
      for (let k = 0; k < 22; k++) {                                                                                 // paving joints recede
        const z = 1.6 + k * .9 + (cz % .9); if (z > 22) break;
        L0([G(-430, z), G(0, z), G(430, z)], Math.max(.25, .9 * ZT / z * .5), DIM);
      }
      const posts = [];
      for (let j = 0; j < 8; j++) for (const sd of [-1, 1]) { const z = 1.4 + j * 3 + ((cz + (sd > 0 ? 1.5 : 0)) % 3); if (z < 34) posts.push([sd, z]); }
      posts.sort((a, b) => b[1] - a[1]);                                                                             // far first
      for (const [sd, z] of posts) {
        const b = G(sd * 640, z), s = SC / z, top = [b[0], b[1] - 560 * s], arm = [b[0] - sd * 70 * s, top[1]];
        inkLine([b, mid(b, top), top], Math.max(.3, 1.5 * s / 1.3), CAST.ink);
        inkLine([top, mid(top, arm), arm], Math.max(.3, 1.2 * s / 1.3), CAST.ink);
        const lc = [arm[0], arm[1] + 46 * s], r = 22 * s;
        paint(Array.from({ length: 12 }, (_, i) => [lc[0] + r * Math.cos(i * TAU / 12), lc[1] + r * 1.2 * Math.sin(i * TAU / 12)]), { wash: LAMP, ink: CAST.ink, sw: .8, curv: .5 });
        lamps.push([lc[0], lc[1], 150 * s]);
      }
      // Ton
      const [gx, gy] = G(0, ZT), K = SC / ZT, sw = swayAt(t), bob = bobAt(t), SH = 8;
      const g = [gait(t / TC), gait(t / TC + .5)];
      const feet = g.map((f, i) => [(i ? 15 : -15) - sw * SH, f.y - (f.lift || 0)]);   // planted feet stay put in the world
      const footK = g.map(f => 1 + f.y * K / 560);                                     // depth: nearer = bigger
      const lag = .12, lift = (bob - bobAt(t - lag)) * 2.2, side = -(sw - swayAt(t - lag)) * 9;
      boilSeed('ton' + tick);
      ton(gx + sw * SH * K, gy, K, {}, 1, { ...HANG_T, t, stride: 1e-3, feet, kneeFwd: true, bob, lean: .018 * sw, nod: .02 - .012 * sw,
        hipTilt: -sw, kneeBend: g.map(f => f.bend), footK, toeUp: g.map(f => f.toe), heelUp: g.map(f => f.heel),
        ...arms(t),
        towelSwing: side, towelBend: side * .4, towelLift: lift, face: { eyes: 'half', mouth: 'smile', look: 0, brow: -.2 }, id: 1 });
    } finally { window.paint = P0; window.inkLine = L0; }
  };
  LOOPS.glowwalk.len = 6;
})();
