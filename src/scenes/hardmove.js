// hardmove.js: Ton's hard poses as ONE continuous clip (15 s): reach up, reach far, reach low, wipe the cart, touch the
// shoulder towel. The shoulder towel stays on his shoulder the whole time; the wipe uses a separate bar cloth that lies on
// the cart, is picked up (the hand covers it), wipes, and is put back in the same spot.
//   node render.mjs --loop=hardmove --clip --range=0:15 --out=out/check/hard_moves.mp4
(() => {
  const CX = 760, GY = 1030, K = 1.4;
  const T0 = [148, -274], HOLD = [7.9, 10.7], WIPE = [8.1, 10.5];
  const FACE = (eyes, mouth, look = .7, brow = 0, tilt = 0) => ({ eyes, mouth, look, brow, tilt });
  const REST = { ...HANG_T, lean: 0, nod: 0, fistF: false, fistB: false, bFront: false, elbF: 1, elbB: 1, propF: null, towelPull: 0, face: FACE('half', 'smile', .5, -.2) };
  const KEYS = [
    [0, REST],
    [.8, { armF: [172, -470], handF: -1.0, lean: .1, nod: -.1, face: FACE('open', 'o', .9, .5), _d: .7 }],                    // reach UP
    [2.3, { ...REST, _d: .7 }],
    [3.0, { armF: [232, -292], handF: .1, armB: [92, -268], handB: .1, lean: .32, nod: .1, face: FACE('half', 'flat', .9, .2), _d: .8 }],   // reach FAR
    [4.5, { ...REST, _d: .7 }],
    [5.2, { armF: [150, -206], handF: .5, lean: .4, nod: .12, face: FACE('half', 'flat', .9, .1), _d: .8 }],                   // reach LOW
    [6.5, { ...REST, _d: .7 }],
    [7.0, { armF: T0, handF: .15, lean: .2, nod: .14, face: FACE('half', 'smile', .7, -.2), _d: .6 }],                         // hand to the cloth
    [HOLD[0], { propF: 'cloth', _d: 0 }],                                                                                      // picked up (hand covers it)
    [HOLD[1], { propF: null, _d: 0 }],                                                                                         // put back
    [11.0, { ...REST, _d: .7 }],
    [12.0, { armF: [-32, -345], handF: null, fistF: true, elbF: -1, face: FACE('half', 'smile', -.4, -.3), nod: .05, _d: .7 }],   // hand across the chest to the towel's end
    [12.6, { towelPull: 1, _d: .2 }],                                                                                          // takes hold
    [12.85, { armF: [-6, -316], _d: .35 }], [13.25, { armF: [-30, -343], _d: .3 }],                                             // tugs the end down-across: the towel stretches shoulder→fist
    [13.45, { towelPull: 0, fistF: false, _d: .35 }],                                                                          // lets go: the end drops back
    [13.8, { ...REST, _d: .7 }],
  ];
  const move = lt => {
    const p = pose(lt, KEYS);
    const env = seg(lt, WIPE[0], WIPE[0] + .4) * (1 - seg(lt, WIPE[1] - .4, WIPE[1]));
    if (env > 0) {
      const a = (lt - WIPE[0]) * TAU * .7;
      p.armF = [p.armF[0] + env * 28 * Math.sin(a), p.armF[1] - env * 4 * (1 - Math.cos(2 * a))];
      p.lean = p.lean + env * .02 * Math.sin(a);
    }
    p.towelGrip = [p.armF[0], p.armF[1] + 6];                                 // the towel's end sits in the fist
    const r = lt - 13.45;                                                        // after letting go the end swings and settles
    p.towelSwing = r > 0 ? 9 * Math.exp(-r * 3) * Math.sin(r * 9) : 0;
    return { t: lt, ...p };
  };
  const X = x => CX + x * K, Y = y => GY + y * K;
  const bar = (x0, x1, y, col, h = 14) => paint(rectPts(X(x0), Y(y), (x1 - x0) * K, h * K), { wash: col, ink: CAST.ink, sw: .6 });
  const cup = (x, y) => { paint([[X(x - 13), Y(y - 34)], [X(x + 13), Y(y - 34)], [X(x + 10), Y(y)], [X(x - 10), Y(y)]], { wash: CAST.cup, ink: CAST.ink, sw: .6 });
    paint([[X(x - 11), Y(y - 24)], [X(x + 11), Y(y - 24)], [X(x + 9), Y(y - 2)], [X(x - 9), Y(y - 2)]], { wash: CAST.tea, washOp: 200, ink: null }); };
  LOOPS.hardmove = t => {
    boilSeed('paper');
    paint(rectPts(-40, -40, W + 80, H + 80), { wash: '#F1E9DA', ink: null });
    paint(rectPts(X(100), Y(-590), 310 * K, 590 * K), { wash: '#E4D6BB', ink: null });                 // wall panel behind the shelf and cart
    paint(rectPts(CX - 320, GY - 2, 1250, 4), { wash: '#CDBFA8', ink: null });
    boilSeed('cart');
    bar(130, 330, -452, '#6E5644'); cup(172, -452);                                                      // high shelf + cup
    bar(72, 82, -268, '#7D6050', 268); bar(318, 328, -268, '#7D6050', 268);                              // cart legs
    bar(66, 334, -190, '#8A6A50'); cup(150, -190);                                                       // lower tier + cup
    bar(62, 338, -268, '#A07C5A', 16); cup(240, -268);                                                   // top tier + far cup
    const lt = t % 15, held = lt >= HOLD[0] && lt < HOLD[1];
    if (!held) propAt('cloth', CX, GY, K, T0[0] + 11, T0[1] + 6);                                          // the cloth lies where the hand picks it up
    boilSeed('ton'); ton(CX, GY, K, {}, 1, { ...move(lt), id: 1 });
  };
  LOOPS.hardmove.len = 15;
})();
