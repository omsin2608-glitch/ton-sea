// shadowalley.js: first look at a new character, an all-black figure, walking down a back alley at night (ตรอกซอย).
// The figure reuses Ton's rig and the approved walk from glowwalk.js (stride, heel strike, weight shift, hip drop, arm
// swing), but every wash is remapped to near-black (each part keeps a faint step of its own value so the silhouette
// still reads), the outline turns into a cool dim rim, the towel is off, and the eyes glow pale.
// The alley: two wet walls closing toward a warm lit opening far behind, so the black figure reads as a backlit
// silhouette. Pipes, AC boxes, doors and a few lit windows recede past as the camera dollies back with him; wires sag
// overhead; puddles catch the light. GRADE adds bulb halos, a soft bloom and a vignette.
//   node render.mjs --loop=shadowalley --clip --range=0:6 --out=out/check/shadow_alley.mp4
(() => {
  const { HY, VX, A, ZT, SC, G, TC, V, gait, bobAt, swayAt, arms } = window.GLOWWALK;
  const mid = (a, b, k = .5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const hex = c => { if (typeof c !== 'string' || c[0] !== '#') return null; const h = c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1, 7); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = a => (.299 * a[0] + .587 * a[1] + .114 * a[2]) / 255;

  // ---------- palette ----------
  const SKY = '#141A33', WALL_L = '#2A2540', WALL_R = '#232B44', WALL_DK = '#171628', GROUND = '#1B1B2A', WET = '#3B3A55';
  const WARM = '#FFC97A', WARM2 = '#F29A55', NEON = '#FF5FA2', TEAL = '#4FD6C8', LINE = '#0E0C16';
  const RIM = '#55607A', EYE = '#F4F0E6';                        // the figure's outline and its glowing eyes
  const blackOf = c => { const a = hex(c); if (!a) return c; const v = 8 + lum(a) * 17; return toHex([v * .95, v * .92, v * 1.12]); };

  // ---------- the alley in perspective (same street camera as glowwalk: ground point at depth z, world x) ----------
  const WX = 330, WH = 1150;                                     // half-width and wall height (world units)
  const up = (p, h, z) => [p[0], p[1] - h * SC / z];            // a point h units above ground point p at depth z
  const Z0 = 1.15, ZF = 15;                                      // nearest drawn depth, the lit opening at the far end
  let lamps = [];
  const quad = (sd, z0, z1, h0, h1, d = 0) => { const a = G(sd * (WX - d), z0), b = G(sd * (WX - d), z1); return [up(a, h0, z0), up(b, h0, z1), up(b, h1, z1), up(a, h1, z0)]; };

  function background(cz) {
    paint(rectPts(-40, -40, W + 80, H + 80), { wash: SKY, ink: null });
    // the far opening: a warm lit street beyond, painted in soft layers so the figure stands against it
    const fl = G(-WX, ZF), fr = G(WX, ZF);
    paint([up(fl, WH, ZF), up(fr, WH, ZF), fr, fl], { wash: WARM2, ink: null });
    for (let i = 0; i < 6; i++) {
      const r = 420 - i * 62, c = [VX, HY - 40];
      paint(ellPts(c[0], c[1], r * 1.15, r, 24, 0), { wash: i < 3 ? WARM2 : WARM, washOp: 26 + i * 10, ink: null });
    }
    // the sky strip between the roof lines, over the top of the glow
    paint([up(G(-WX, Z0), WH, Z0), up(fl, WH, ZF), up(fr, WH, ZF), up(G(WX, Z0), WH, Z0)], { wash: SKY, ink: null, curv: 0 });
    // walls: one wash each, then darker bands near the camera (light falls off away from the opening)
    for (const sd of [-1, 1]) {
      paint(quad(sd, Z0, ZF, 0, WH), { wash: sd < 0 ? WALL_L : WALL_R, ink: LINE, sw: .8, curv: 0 });
      paint(quad(sd, Z0, 5, 0, WH), { wash: WALL_DK, washOp: 110, ink: null, curv: 0 });
      paint(quad(sd, Z0, 2.4, 0, WH), { wash: WALL_DK, washOp: 120, ink: null, curv: 0 });
      // brick courses recede to the vanishing point
      for (let h = 90; h < WH; h += 150) inkLine([up(G(sd * WX, Z0), h, Z0), up(G(sd * WX, 4), h, 4), up(G(sd * WX, ZF), h, ZF)], .45, '#3E3A5C');
    }
    // ground: wet concrete, a drain channel down the middle, then the sky strip between the roof lines
    paint([G(-WX, Z0), G(-WX, ZF), G(WX, ZF), G(WX, Z0)], { wash: GROUND, ink: null, curv: 0 });
    inkLine([G(0, Z0), G(0, 4), G(0, ZF)], 1, '#2C2B42');
    for (let k = 0; k < 18; k++) {                                // paving joints slide toward the camera
      const z = Z0 + k * .8 + (cz % .8); if (z > ZF) break;
      inkLine([G(-WX, z), G(0, z), G(WX, z)], Math.max(.25, .8 * ZT / z * .5), '#2A2940');
    }
  }

  // things along the walls and floor, each at a world depth that slides toward the camera and wraps
  const REP = 7.5;                                               // the alley's dressing repeats every REP units
  const ITEMS = [
    ['door', -1, .6], ['pipe', 1, .3], ['win', 1, 1.6], ['ac', -1, 2.2], ['bin', 1, 2.9], ['wire', 0, 3.3], ['neon', 1, 4.1],
    ['puddle', -.35, 4.4], ['win', -1, 4.9], ['pipe', -1, 5.6], ['bulb', 0, 5.9], ['ac', 1, 6.4], ['puddle', .4, 7.0], ['crate', -1, 7.2],
  ];
  function item(kind, sd, z, cz) {
    const s = SC / z, wt = (x, h) => up(G(sd * x, z), h, z), wl = (x, dz, h) => up(G(sd * x, z + dz), h, z + dz);
    if (kind === 'door') {
      const q = [wl(WX, 0, 0), wl(WX, .9, 0), wl(WX, .9, 330), wl(WX, 0, 330)];
      paint(q, { wash: '#1A1626', ink: LINE, sw: .8, curv: 0 });
      paint([wl(WX, .25, 300), wl(WX, .65, 300), wl(WX, .65, 316), wl(WX, .25, 316)], { wash: WARM, washOp: 160, ink: null, curv: 0 });   // light under a transom
      inkLine([wl(WX, .75, 150), wl(WX, .8, 150)], 1.2 * s, '#8A8098');
    } else if (kind === 'win') {
      const lit = hash(z0key(sd, z, cz)) > .35, q = [wl(WX, 0, 520), wl(WX, .7, 520), wl(WX, .7, 700), wl(WX, 0, 700)];
      paint(q, { wash: lit ? WARM : '#121424', washOp: lit ? 220 : 255, ink: LINE, sw: .8, curv: 0 });
      inkLine([wl(WX, .35, 520), wl(WX, .35, 700)], .9 * s, LINE);
      if (lit) lamps.push([...mid(q[0], q[2]), 120 * s, .3]);
    } else if (kind === 'pipe') {
      const x = WX - 18; inkLine([wt(x, 0), wt(x, WH * .5), wt(x, WH)], 9 * s, '#3A3550'); inkLine([wt(x, 0), wt(x, WH)], 2.5 * s, '#5A5372');
      for (const h of [240, 620, 980]) inkLine([wl(x, -.05, h), wl(x, .05, h)], 12 * s, '#2A2638');
    } else if (kind === 'ac') {
      const q = [wl(WX - 70, 0, 430), wl(WX - 70, .55, 430), wl(WX - 70, .55, 560), wl(WX - 70, 0, 560)];
      paint([wl(WX, 0, 560), wl(WX, .55, 560), q[2], q[3]], { wash: '#4A4762', ink: LINE, sw: .8, curv: 0 });   // top
      paint(q, { wash: '#3A3850', ink: LINE, sw: .8, curv: 0 });
      for (let i = 1; i < 5; i++) inkLine([mid(q[0], q[3], i / 5), mid(q[1], q[2], i / 5)], .6 * s, '#25233A');
      inkLine([wl(WX - 40, .2, 430), wl(WX - 40, .2, 300), wl(WX - 60, .3, 0)], 1 * s, '#2A2638');                 // drip pipe
    } else if (kind === 'bin') {
      const b = G(sd * (WX - 60), z), w = 70 * s, h = 120 * s;
      paint([[b[0] - w, b[1]], [b[0] + w, b[1]], [b[0] + w * 1.05, b[1] - h], [b[0] - w * 1.05, b[1] - h]], { wash: '#2E4A48', ink: LINE, sw: .9, curv: .15 });
      paint([[b[0] - w * 1.15, b[1] - h], [b[0] + w * 1.15, b[1] - h], [b[0] + w, b[1] - h - 16 * s], [b[0] - w, b[1] - h - 16 * s]], { wash: '#3B5B58', ink: LINE, sw: .8, curv: .2 });
      paint(ellPts(b[0] - w * .4, b[1] - 4 * s, 36 * s, 14 * s, 12), { wash: '#262536', ink: LINE, sw: .6 });     // a bag beside it
    } else if (kind === 'crate') {
      const b = G(sd * (WX - 50), z), w = 50 * s;
      paint(rectPts(b[0] - w, b[1] - 2 * w, 2 * w, 2 * w), { wash: '#4A3A30', ink: LINE, sw: .8, curv: .1 });
      inkLine([[b[0] - w, b[1] - w], [b[0] + w, b[1] - w]], .7 * s, LINE);
    } else if (kind === 'neon') {
      const c = [...wt(WX, 760)], w = 60 * s, flick = hash(Math.floor(cz * 7) * 1.3) > .08 ? 1 : .35;
      paint(rectPts(c[0] - w * .55, c[1] - w * .9, w * .9, w * 1.8), { wash: '#1A1626', ink: LINE, sw: .7, curv: .1 });
      inkLine([[c[0] - w * .3, c[1] - w * .6], [c[0] - w * .1, c[1]], [c[0] - w * .3, c[1] + w * .6]], 3 * s, flick > .5 ? NEON : '#7A3A5A');   // a bare shape, no lettering
      inkLine([[c[0] + w * .05, c[1] - w * .6], [c[0] + w * .05, c[1] + w * .6]], 3 * s, flick > .5 ? TEAL : '#2F6A66');
      if (flick > .5) lamps.push([c[0], c[1], 140 * s, .45, '255,95,162']);
    } else if (kind === 'puddle') {
      const b = G(sd * WX, z);
      paint(ellPts(b[0], b[1], 150 * s, 22 * s, 18), { wash: WET, washOp: 200, ink: null });
      inkLine([[b[0] - 90 * s, b[1] - 3 * s], [b[0] - 10 * s, b[1] - 6 * s], [b[0] + 70 * s, b[1] - 2 * s]], 1.2 * s, '#A88A6A');   // the far light, reflected
    } else if (kind === 'wire') {
      for (const [h0, h1, dz] of [[1020, 980, 0], [1060, 1000, .6]]) inkLine([up(G(-WX, z + dz), h0, z + dz), up(G(0, z + dz * .5), h0 - 130, z + dz * .5), up(G(WX, z), h1, z)], 1 * s, '#0B0A14');
    } else if (kind === 'bulb') {
      const top = up(G(0, z), WH, z), b = up(G(0, z), WH - 160, z);
      inkLine([top, b], .9 * s, '#0B0A14');
      paint(ellPts(b[0], b[1] + 10 * s, 9 * s, 12 * s, 12), { wash: WARM, ink: '#3A2A2C', sw: .6 });
      lamps.push([b[0], b[1] + 10 * s, 200 * s, .55]);
    }
  }
  const z0key = (sd, z, cz) => Math.floor((z + cz) / REP) * 7.1 + sd * 3.3;

  // ---------- the figure: Ton's rig, painted black ----------
  let P0;
  const blackPaint = (pts, o = {}) => {
    if (o.wash === RIM && o.ink === null) { P0(pts, { ...o, wash: EYE }); return; }      // pupils: the only light in the figure
    if (o.wash === '#FFF6E8') { P0(pts, { ...o, wash: '#FFFFFF' }); return; }
    P0(pts, { ...o, wash: o.wash && blackOf(o.wash), ink: o.ink === null ? null : RIM });
  };
  function figure(t) {
    const [gx, gy] = G(0, ZT), K = SC / ZT, sw = swayAt(t), bob = bobAt(t), SH = 8;
    const g = [gait(t / TC), gait(t / TC + .5)];
    const feet = g.map((f, i) => [(i ? 15 : -15) - sw * SH, f.y - (f.lift || 0)]);
    const footK = g.map(f => 1 + f.y * K / 560);
    paint(ellPts(gx + sw * SH * K, gy + 4, 120 * K, 14 * K, 18), { wash: '#08070E', washOp: 160, ink: null });   // contact shadow
    const ink0 = CAST.ink; P0 = window.paint; CAST.ink = RIM; window.paint = blackPaint;
    try {
      boilSeed('shadow' + Math.floor(t * 8));
      ton(gx + sw * SH * K, gy, K, {}, 1, { ...HANG_T, t, stride: 1e-3, feet, kneeFwd: true, bob, lean: .018 * sw, nod: .02 - .012 * sw,
        hipTilt: -sw, kneeBend: g.map(f => f.bend), footK, toeUp: g.map(f => f.toe), heelUp: g.map(f => f.heel),
        ...arms(t), towel: false, apron: false, face: { eyes: 'open', mouth: 'flat', look: 0, brow: 0 }, id: 7 });
    } finally { window.paint = P0; CAST.ink = ink0; }
  }

  let tmp = null;
  const grade = c => {
    if (!tmp) { tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; }
    const g = tmp.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(c.canvas, 0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; c.filter = 'blur(10px)'; c.globalAlpha = .22; c.drawImage(tmp, 0, 0, W, H); c.filter = 'none'; c.globalAlpha = 1;
    c.globalCompositeOperation = 'screen';
    for (const [x, y, r, a, rgb = '255,180,100'] of lamps) {
      const h = c.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${rgb},${a})`); h.addColorStop(.35, `rgba(${rgb},${a * .3})`); h.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = h; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(W / 2, H * .5, H * .35, W / 2, H * .5, H * 1.0);
    v.addColorStop(0, 'rgba(0,0,10,0)'); v.addColorStop(1, 'rgba(0,0,10,.6)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  };

  LOOPS.shadowalley = t => {
    lamps = []; window.GRADE = grade;
    boilSeed('alley');
    const cz = V * t;
    background(cz);
    const list = [];
    for (const [kind, sd, z0] of ITEMS) for (let r = 0; r < 3; r++) {
      const z = z0 + r * REP - (cz % REP) + 1.2;                 // slides toward the camera as he walks
      if (z > 1.9 && z < ZF - .5) list.push([z, kind, sd]);
    }
    list.sort((a, b) => b[0] - a[0]);
    let drawn = false;
    for (const [z, kind, sd] of list) {
      if (!drawn && z < ZT) { figure(t); drawn = true; }
      item(kind, sd, z, cz);
    }
    if (!drawn) figure(t);
  };
  LOOPS.shadowalley.len = 6;
})();
