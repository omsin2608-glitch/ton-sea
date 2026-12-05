// hard5.js: five hard poses for Ton as five short shots with hard cuts (18 s):
//   1 high "pulled" pour from kettle to glass   2 squat to pick a glass off the floor   3 sit on a stool and sip
//   4 wipe the neck with the end of the shoulder towel   5 step forward carrying a tray in both hands
//   node render.mjs --loop=hard5 --clip --range=0:18 --out=out/check/hard5.mp4
(() => {
  const CX = 820, GY = 1030, K = 1.4, SHOT = 3.6;
  const FACE = (eyes, mouth, look = .7, brow = 0, tilt = 0) => ({ eyes, mouth, look, brow, tilt });
  const REST = { ...HANG_T, lean: 0, nod: 0, sit: 0, stride: 0, fistF: false, fistB: false, bFront: false, elbF: 1, elbB: 1,
    propF: null, propB: null, rotF: 0, rotB: 0, towelPull: 0, face: FACE('half', 'smile', .5, -.2) };
  const X = (x, cx = CX) => cx + x * K, Y = y => GY + y * K;
  const glassAt = (x, y, cx, tilt = 0) => {              // a tea glass standing (tilt 0) or lying (tilt ~1.5) with its base at (x, y)
    const c = Math.cos(tilt), s = Math.sin(tilt), P = (u, v) => [X(x + u * c - v * s, cx), Y(y + u * s + v * c)];
    paint([P(-13, -34), P(13, -34), P(10, 0), P(-10, 0)], { wash: CAST.cup, ink: CAST.ink, sw: .6 });
    if (tilt < .3) paint([P(-11, -24), P(11, -24), P(9, -2), P(-9, -2)], { wash: CAST.tea, washOp: 200, ink: null });
  };
  const bar = (x0, x1, y, col, h = 14, cx = CX) => paint(rectPts(X(x0, cx), Y(y), (x1 - x0) * K, h * K), { wash: col, ink: CAST.ink, sw: .6 });

  const SHOTS = [
    { // 1 high pour: the kettle climbs above the head, the glass stays low in the other hand, a long thread of tea between them
      keys: [
        [0, { ...REST, armF: [104, -330], handF: -1.5, fistF: true, propF: 'kettle', armB: [150, -226], handB: .1, propB: 'cup', lean: .08, face: FACE('half', 'flat', .9, .2) }],
        [.5, { armF: [118, -472], lean: .04, nod: .12, face: FACE('open', 'flat', .9, .3), _d: .6 }],
        [1.0, { rotF: .8, _d: .4 }],
        [2.5, { rotF: 0, _d: .35 }],
        [2.9, { armF: [110, -340], lean: 0, nod: .04, face: FACE('half', 'smile', .8, -.2), _d: .55 }],
      ],
      fx: (lt, p) => { p.rotF += .04 * Math.sin(lt * 6) * seg(lt, 1.2, 1.4) * (1 - seg(lt, 2.3, 2.5)); },
      front: (r, p) => {
        const g = r.hands[0], top = [g[0], g[1] - 26 * K];
        // tea leaves the spout with a little forward speed, then falls plumb into the glass held under it
        if (r.spout && p.rotF > .45) inkLine([r.spout, [r.spout[0] + 10 * K, r.spout[1] + 22 * K], [top[0], lerp(r.spout[1], top[1], .4)], top], 2.4 * K, '#B9763A', 'ink', .5);
      } },
    { // 2 squat to the floor for a dropped glass, grip it, stand with it
      keys: [
        [0, { ...REST, face: FACE('open', 'o', .9, .4) }],
        [.4, { sit: .8, seat: 60, lean: .3, nod: .16, armF: [150, -30], handF: .9, armB: [-30, -120], handB: Math.PI / 2, face: FACE('half', 'flat', .9, .2), _d: .9 }],
        [1.5, { fistF: true, _d: .15 }],
        [1.65, { propF: 'cup', _d: 0 }],
        [2.0, { sit: 0, lean: .02, nod: .08, armF: [112, -300], armB: HANG_T.armB, handB: HANG_T.handB, handF: -1.5, face: FACE('half', 'smile', .8, -.2), _d: .9 }],
      ],
      back: (lt) => { if (lt < 1.65) glassAt(152, -2, CX, 1.45); } },
    { // 3 sit on a stool, sip, stand up again
      keys: [
        [0, { ...REST, armF: [104, -292], handF: -1.5, fistF: true, propF: 'cup' }],
        [.3, { sit: 1, seat: 150, armF: [104, -210], armB: [44, -176], handB: .2, lean: -.04, _d: .9 }],
        [1.4, { armF: [36, -352], handF: -1.25, nod: -.06, face: FACE('closed', 'smile', .3, -.3), _d: .5 }],
        [2.2, { armF: [104, -212], nod: .02, face: FACE('half', 'smile', .6, -.3), _d: .4 }],
        [2.7, { sit: 0, lean: .06, armF: [104, -292], armB: HANG_T.armB, handB: HANG_T.handB, _d: .8 }],
      ],
      back: () => { bar(-70, 60, -150, '#8A6A50', 14); bar(-62, -52, -136, '#7D6050', 136); bar(42, 52, -136, '#7D6050', 136); } },
    { // 4 wipe the neck with the end of the shoulder towel (the rig's arm cannot reach the forehead)
      keys: [
        [0, { ...REST, face: FACE('half', 'pant', .4, .3) }],
        [.4, { armF: [-30, -345], handF: null, fistF: true, elbF: -1, _d: .5 }],
        [.9, { towelPull: 1, _d: .15 }],
        [1.2, { armF: [-8, -432], nod: -.14, face: FACE('closed', 'flat', 0, .3), _d: .5 }],
        [2.4, { armF: [-30, -345], nod: 0, face: FACE('half', 'smile', .4, -.2), _d: .5 }],
        [2.95, { towelPull: 0, fistF: false, _d: .25 }],
        [3.2, { ...REST, _d: .35 }],
      ],
      fx: (lt, p) => { const e = seg(lt, 1.7, 1.8) * (1 - seg(lt, 2.3, 2.4)); p.armF = [p.armF[0] + e * 16 * Math.sin((lt - 1.7) * TAU * 1.6), p.armF[1]]; },
      release: 2.95 },
    { // 5 a tray in both hands; step forward and bring the feet together, twice
      keys: [[0, { ...REST, armF: [118, -300], handF: 0, armB: [44, -300], handB: 0, bFront: true, lean: .03, face: FACE('half', 'smile', .8, -.2) }]],
      walk: true },
  ];
  // shot 5 stepping: the back foot stays planted while the front foot reaches, then the front foot stays while the back joins
  const step = lt => {
    const u = clamp((lt - .5) / 1.25, 0, 2), n = Math.min(1, Math.floor(u)), f = u >= 2 ? 1 : u - n, st = Math.sin(Math.PI * f);
    return { st, off: n * 90 + (f < .5 ? 40 * st : 90 - 50 * st), bob: 6 * st };
  };
  LOOPS.hard5 = t => {
    const i = Math.min(4, Math.floor(t / SHOT)), lt = t - i * SHOT, S = SHOTS[i];
    boilSeed('paper');
    paint(rectPts(-40, -40, W + 80, H + 80), { wash: '#F1E9DA', ink: null });
    paint(rectPts(X(-260), Y(-640), 760 * K, 640 * K), { wash: '#E7DAC1', ink: null });
    paint(rectPts(X(-420), GY - 2, 1250, 4), { wash: '#CDBFA8', ink: null });
    const p = pose(lt, S.keys);
    if (S.fx) S.fx(lt, p);
    let cx = CX;
    if (S.walk) { const w = step(lt); p.stride = w.st; p.bob = w.bob; cx = CX - 120 * K + w.off * K; p.towelSwing = -5 * w.st; }
    if (S.release !== undefined) { const r = lt - S.release; p.towelSwing = r > 0 ? 9 * Math.exp(-r * 3) * Math.sin(r * 9) : 0; }
    p.towelGrip = p.armF && [p.armF[0], p.armF[1] + 6];
    boilSeed('set' + i); if (S.back) S.back(lt);
    boilSeed('ton' + i);
    const r = ton(cx, GY, K, {}, 1, { t: lt, ...p, id: i });
    if (S.walk) {                                                         // the tray rides on both palms
      const [a, b] = r.hands, y = Math.min(a[1], b[1]) - 6 * K, x0 = Math.min(a[0], b[0]) - 40 * K, x1 = Math.max(a[0], b[0]) + 40 * K;
      paint(rectPts(x0, y - 10 * K, x1 - x0, 10 * K), { wash: '#A07C5A', ink: CAST.ink, sw: .6 });
      glassAt((x0 - cx) / K + 34, (y - 10 * K - GY) / K, cx); glassAt((x1 - cx) / K - 34, (y - 10 * K - GY) / K, cx);
    }
    if (S.front) S.front(r, p);
  };
  LOOPS.hard5.len = 18;
})();
