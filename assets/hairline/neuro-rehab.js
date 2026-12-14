/**
 * Wobble: a round balance board on a dome. At rest it leans on one edge, the
 * way a board left on the floor does. The pointer, put back on the board's
 * plane, tips it toward itself: the farther from the middle, the steeper, on a
 * spring, and a pointer held over the middle levels it. A ball on the deck
 * rolls to the low side; it is the one bright mark. Studs ring the deck. The
 * slider is the steepest tilt, in degrees.
 */
const { Cam, clamp, facing, prism, put, rings, solid, disposer, fit, flatDot, hull, mk, open, place, pointer, poly, proj, rad, register, spring, stepS, unproj } = HL;

const RD = 44, T = 5, H = 22, DOME = 15, STUDS = 10, REST = [1, -0.4], REST_DEG = 18, FL = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;

  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-FL, -FL, -2], [FL, FL, -2], [FL, -FL, -2], [-FL, FL, -2], [-RD, -RD, H + T + 14], [RD, -RD, H + T + 14], [-RD, RD, H + T + 14]], 200, 166);
  const P = proj(C);
  const o = P(0, 0, 0), e = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)].map((p) => [p[0] - o[0], p[1] - o[1]]);
  const x2 = (a, b) => a[0] * b[1] - a[1] * b[0];
  let V = [x2(e[1], e[2]), x2(e[2], e[0]), x2(e[0], e[1])];
  if (V[2] < 0) V = V.map((n) => -n);

  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-FL, -FL, FL, FL, 12, 2);
  put(solid(g), prism(P, facing(C), fr, fi, -2, 0));
  // the dome, fixed under the board's middle: the hull of a hemisphere's points
  const dpts = [];
  for (let la = 0; la <= 90; la += 15) for (let lo = 0; lo < 360; lo += 15)
    dpts.push(P(DOME * Math.cos(rad(la)) * Math.cos(rad(lo)), DOME * Math.cos(rad(la)) * Math.sin(rad(lo)), H * Math.sin(rad(la))));
  mk("path", { d: poly(hull(dpts)), class: "sil" }, g);

  const body = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf lo" }, g);
  const studs = [];
  for (let k = 0; k < STUDS; k++) studs.push(flatDot(g, C, 1.2, "dot off"));
  const ball = flatDot(g, C, 2.6, "dot");

  const r0 = Math.hypot(REST[0], REST[1]), rest = [(REST[0] / r0) * REST_DEG, (REST[1] / r0) * REST_DEG];
  const tx = spring(rest[0], { eps: 0.01 }), ty = spring(rest[1], { eps: 0.01 });
  const circle = (r, n) => Array.from({ length: n }, (_, k) => [r * Math.cos((k / n) * 2 * Math.PI), r * Math.sin((k / n) * 2 * Math.PI)]);
  const rim = circle(RD, 64), inner = circle(RD - 2, 64);
  let dx = NaN, dy = NaN;

  function draw() {
    if (tx.x === dx && ty.x === dy) return;
    dx = tx.x; dy = ty.x;
    const th = rad(Math.hypot(dx, dy)), n = Math.hypot(dx, dy) || 1, k = [-dy / n, dx / n, 0];
    const c = Math.cos(th), s = Math.sin(th);
    // Rodrigues: turn a local point about k by th, then lift it onto the pivot
    const rot = ([x, y, z]) => {
      const kp = k[0] * x + k[1] * y, cr = [k[1] * z, -k[0] * z, k[0] * y - k[1] * x];
      return [x * c + cr[0] * s + k[0] * kp * (1 - c), y * c + cr[1] * s + k[1] * kp * (1 - c), z * c + cr[2] * s];
    };
    const W = (u, v, z) => { const p = rot([u, v, z]); return P(p[0], p[1], p[2] + H); };
    body.setAttribute("d", poly(hull(rim.map(([u, v]) => W(u, v, 0)).concat(rim.map(([u, v]) => W(u, v, T))))));
    // the crease: the front run of the deck's inner ring, where the rim faces the viewer
    const facing = inner.map(([u, v]) => { const q = rot([u, v, 0]); return q[0] * V[0] + q[1] * V[1] > 0; });
    let a = facing.findIndex((f, i) => f && !facing[(i + 63) % 64]);
    const run = [];
    if (a >= 0) for (let i = a; facing[i % 64] && run.length < 64; i++) run.push(W(...inner[i % 64], T));
    crease.setAttribute("d", run.length > 1 ? open(run) : "");
    studs.forEach((el, i) => { const t = (i / STUDS) * 2 * Math.PI; place(el, W(30 * Math.cos(t), 30 * Math.sin(t), T)); });
    // the ball rolls toward the low side, as far as the tilt asks
    const f = clamp(Math.hypot(dx, dy) / 16, 0, 1) * 32;
    place(ball, W((dx / n) * f, (dy / n) * f, T + 2));
  }

  const B = register(stage, (dt) => { const m = stepS(tx, dt) | stepS(ty, dt); draw(); return !!m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over && Math.hypot(over[0], over[1]) < RD * 1.5) {
      const d = Math.hypot(over[0], over[1]), a = max * clamp(d / RD, 0, 1);
      tx.t = d ? (over[0] / d) * a : 0; ty.t = d ? (over[1] / d) * a : 0;
      read.textContent = a < 1 ? "level" : "tilt " + Math.round(a) + "°";
    } else { tx.t = rest[0]; ty.t = rest[1]; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], H + T); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { max = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "neuro-rehab",
  means: "A balance board on a dome: it tips toward the pointer, and the ball on its deck rolls to the low side.",
  rules: [1, 3, 5, 8],
  range: [8, 13, 18],
  tour: [[264, 174], [136, 174], [200, 142], null],
  mount,
});
