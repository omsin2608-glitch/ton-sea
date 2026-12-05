// shadowside.js: the black character, side view, in KIN's reference style (a flat vector self-defence short): a
// faceless figure built from simple shapes (round head, pill torso, thick round-capped limbs, round fists), one solid
// black with the far-side limbs a shade lighter so overlaps read, no outlines, no brush texture. He walks left to right
// down a minimal back alley at night under a soft spotlight; the camera tracks him and the alley scrolls past.
// Flat vector look: everything is drawn on the 2D compositor (GRADE hook in core.js), not with p5.brush.
// The figure is its own small rig so it can later box, block and dodge.
// The walk keeps what KIN approved for Ton: real stride, heel strike (toe up), roll over a flat foot, heel peel and
// push-off from the toe, knee bend through the swing, the body lowest at each contact, arms swinging opposite the legs.
// Feet are placed in the world and the legs solved with IK, so planted feet never slide.
//   node render.mjs --loop=shadowside --clip --range=0:6 --out=out/check/shadow_side.mp4
(() => {
  const BLACK = '#0A0A0E', FAR = '#2A2B36';                     // near limbs and body / far limbs (a shade lighter so overlaps read)
  const GY = 905, HT = 600, CX = 900;                            // ground line, figure height, where the camera keeps him
  // body lengths (px)
  const THIGH = .265 * HT, SHIN = .26 * HT, ANK = .045 * HT, FOOT = .15 * HT, UARM = .17 * HT, FARM = .15 * HT;
  const HIP_H = ANK + (THIGH + SHIN) * .998;                    // hip height standing tall
  // gait: cycle TC, stance fraction ST, reach R (how far the heel lands ahead of the hip), ground speed V
  const TC = 1.1, ST = .62, R = .22 * HT, V = 2 * R / (ST * TC);
  const smooth = x => x * x * (3 - 2 * x);
  const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  function ik(s, t, L1, L2, bend) {                              // two-bone IK; bend +1 / -1 picks the joint side
    const dx = t[0] - s[0], dy = t[1] - s[1], d = clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1, (L1 + L2) * .999);
    const base = Math.atan2(dy, dx), off = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), a = base + bend * off;
    return [[s[0] + Math.cos(a) * L1, s[1] + Math.sin(a) * L1], [s[0] + Math.cos(base) * d, s[1] + Math.sin(base) * d]];
  }
  // one foot at time t, phase offset ph: world x of the ankle, ankle height and foot pitch (+ = toe up)
  // foot-local: heel at -.25 FOOT, toe at +.75 FOOT, ankle ANK above the point under it
  const HEEL = -.25 * FOOT, TOE = .75 * FOOT;
  function foot(t, ph) {
    const c = t / TC + ph, n = Math.floor(c), u = c - n;
    const strike = k => V * TC * (k + ph * 0) + R + V * TC * (-ph);   // heel-strike x of cycle k (hip x at that moment + R)
    const hipAt = k => V * TC * (k - ph);
    if (u < ST) {
      const hx = hipAt(n) + R;                                       // heel position on the ground for this stance
      let pitch = 0, pivot = 'heel';
      if (u < .1) pitch = .32 * (1 - smooth(u / .1));                 // heel strike: toe up, rolls down flat
      else if (u > .36) { pitch = -.62 * smooth((u - .36) / (ST - .36)); pivot = 'toe'; }   // heel peels, push off the toe
      let ank;
      if (pivot === 'heel') ank = add([hx, GY], rot([-HEEL, -ANK], -pitch));
      else ank = add([hx - HEEL + TOE, GY], rot([-TOE, -ANK], -pitch));
      return { ank, pitch, plant: true };
    }
    const s = (u - ST) / (1 - ST);                                   // swing: from toe-off to the next heel strike
    const x0 = hipAt(n) + R - HEEL + TOE, x1 = hipAt(n + 1) + R;     // toe at lift-off → heel at the next strike
    const p0 = add([x0, GY], rot([-TOE, -ANK], .62)), p1 = add([x1, GY], rot([-HEEL, -ANK], -.32));
    const k = smooth(s), lift = .07 * HT * Math.sin(Math.PI * Math.min(1, s / .55)) + .012 * HT * Math.sin(Math.PI * clamp((s - .4) / .55, 0, 1));   // the foot clears the ground most just after toe-off (heel kicks up behind), then skims low and reaches
    const pitch = lerp(-.62, .32, smooth(clamp(s / .85, 0, 1))) * (s < .3 ? 1 : 1);
    return { ank: [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k) - lift], pitch, plant: false };
  }
  const bobAt = t => .014 * HT * (1 - Math.cos(4 * Math.PI * (t / TC - .1))) / 2;   // lowest just after each contact

  // ---------- flat vector drawing on the 2D canvas ----------
  let c;
  const cap = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.stroke(); };
  const dot = (p, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fill(); };

  function figure(t) {
    const camX = V * t, S = p => [p[0] - camX + CX, p[1]];          // world → screen (the camera tracks him)
    const hip = [V * t, GY - HIP_H - bobAt(t) + .014 * HT];
    const lean = .02;
    const chest = add(hip, rot([0, -.25 * HT], lean)), head = add(hip, rot([.006 * HT, -.397 * HT], lean));   // the head sits clear above the torso, a small neck gap
    const LW = .062 * HT;                                            // limb thickness
    const leg = (ph, col) => {
      const f = foot(t, ph), [kn, an] = ik(hip, f.ank, THIGH, SHIN, -1);   // the knee bends forward
      const a = -f.pitch, toe = add(an, rot([.085 * HT, ANK * .55], a)), heel = add(an, rot([-.01 * HT, ANK * .55], a));
      cap([S(hip), S(kn), S(an)], LW, col);
      cap([S(heel), S(toe)], LW * .78, col);                           // the foot: a short capsule
    };
    const arm = (ph, col) => {
      const sw = Math.cos(TAU * (t / TC + ph) + .35);                 // +1 = forward, a beat behind the opposite leg
      const sh = add(chest, rot([.005 * HT, .01 * HT], lean));
      const ua = .4 * sw - .04, el = add(sh, rot([0, UARM], -ua));
      const fa = ua + .14 + .42 * Math.max(0, sw), wr = add(el, rot([0, FARM], -fa));
      cap([S(sh), S(el), S(wr)], LW * .9, col);
      dot(S(add(wr, rot([0, .02 * HT], -fa))), .036 * HT, col);         // round fist
    };
    c.save(); c.filter = 'blur(6px)'; c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(CX + .01 * HT, GY + 6, .16 * HT, .016 * HT, 0, 0, TAU); c.fill(); c.restore();
    arm(0, FAR); leg(.5, FAR);                                       // far side first
    cap([S(add(hip, rot([0, -.02 * HT], lean))), S(chest)], .14 * HT, BLACK);   // pill torso
    dot(S(head), .068 * HT, BLACK);                                  // round head, no face
    leg(0, BLACK); arm(.5, BLACK);
  }

  // ---------- the alley, simplified: flat shapes in a few navy steps, a spotlight from above, a floor glow ----------
  const SKY0 = '#0D1430', SKY1 = '#16204A', WALL = '#1B2550', WALL2 = '#212C5C', DOOR = '#141C40', LIT = '#3A3F6E', WARM = 'rgba(255,196,120,';
  const REP = 1600;
  function alley(t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, SKY0); g.addColorStop(1, SKY1); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const off = (V * t * .9) % REP, X = x => x - off;              // the wall a touch further than him: a hint of parallax
    for (let r = -1; r < 3; r++) {
      const o = r * REP;
      c.fillStyle = WALL; c.fillRect(X(o), 150, 980, GY - 150);                  // two building fronts with a gap of sky
      c.fillStyle = WALL2; c.fillRect(X(o + 1060), 60, REP - 1060, GY - 60);
      c.fillStyle = DOOR; c.fillRect(X(o + 640), GY - 330, 160, 330);            // a door, a little light under it
      c.fillStyle = WARM + '.35)'; c.fillRect(X(o + 648), GY - 8, 144, 6);
      for (const [wx, wy, lit] of [[120, 300, 1], [330, 300, 0], [1180, 230, 0], [1380, 230, 1]]) {   // windows
        c.fillStyle = lit ? WARM + '.22)' : DOOR; c.fillRect(X(o + wx), wy, 130, 170);
      }
      c.fillStyle = '#28336A'; c.fillRect(X(o + 905), 150, 14, GY - 150);         // a drainpipe
      c.fillStyle = '#26305F'; c.fillRect(X(o + 1180), 520, 170, 110);           // an AC box
      c.fillStyle = '#18204A'; c.beginPath(); c.roundRect(X(o + 450), GY - 140, 110, 140, 10); c.fill();   // a bin
      c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 2;                  // faint vertical lines, as in the reference
      for (const lx of [40, 520, 1000, 1500]) { c.beginPath(); c.moveTo(X(o + lx), 0); c.lineTo(X(o + lx), GY); c.stroke(); }
    }
    c.fillStyle = '#0E1430'; c.fillRect(0, GY, W, H - GY);                       // ground
    // the spotlight follows him: a soft cone from above and a glow on the floor
    c.save(); c.filter = 'blur(40px)'; c.globalCompositeOperation = 'screen';
    const cone = c.createLinearGradient(0, 0, 0, GY); cone.addColorStop(0, 'rgba(150,170,230,.05)'); cone.addColorStop(1, 'rgba(150,170,230,.16)');
    c.fillStyle = cone; c.beginPath(); c.moveTo(CX - 90, -40); c.lineTo(CX + 150, -40); c.lineTo(CX + 420, GY + 40); c.lineTo(CX - 360, GY + 40); c.closePath(); c.fill();
    const fl = c.createRadialGradient(CX, GY + 30, 0, CX, GY + 30, 520); fl.addColorStop(0, 'rgba(160,175,230,.32)'); fl.addColorStop(1, 'rgba(160,175,230,0)');
    c.fillStyle = fl; c.fillRect(CX - 600, GY - 200, 1200, 400);
    c.restore();
    const v = c.createRadialGradient(W / 2, H * .5, H * .4, W / 2, H * .5, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,8,0)'); v.addColorStop(1, 'rgba(0,0,8,.6)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  LOOPS.shadowside = t => {
    window.GRADE = ctx => { c = ctx; alley(t); figure(t); };       // drawn flat, over the (unused) brush canvas
  };
  LOOPS.shadowside.len = 6;
})();
