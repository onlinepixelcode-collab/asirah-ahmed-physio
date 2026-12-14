/**
 * Ball: a stability ball on a folding exercise mat, the mat's far end still
 * rolled up. The pointer, put back on the floor, says where the ball should
 * be; it rolls there on two springs, and its seams turn the way a rolling
 * ball's do. The mat's three panels name where it is. At rest it waits at the
 * near end of the mat. The ball is the one bright mark. The slider is the
 * reach, in world units from the middle of the mat.
 */
const { Cam, clamp, disposer, facing, fit, hull, mk, open, poly, pointer, prism, proj, put, register, rings, seg, solid, spring, stepS, unproj } = HL;

const ML = 156, MW = 66, MT = 2, RB = 22, RR = 9, PANELS = 3, REST = [ML - 32, MW / 2 + 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;

  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-2 * RR, 0, 0], [ML, MW, -MT], [ML, 0, 0], [-2 * RR, MW, 0], [ML - RB, MW / 2, 2 * RB], [RB, MW / 2, 2 * RB]], 200, 166);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), e = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)].map((p) => [p[0] - o[0], p[1] - o[1]]);
  const x2 = (a, b) => a[0] * b[1] - a[1] * b[0];
  let V = [x2(e[1], e[2]), x2(e[2], e[0]), x2(e[0], e[1])];
  const vl = Math.hypot(...V); V = V.map((n) => (V[2] < 0 ? -n : n) / vl);
  const u = Math.hypot(P(1, -1, 0)[0] - o[0], P(1, -1, 0)[1] - o[1]) / Math.SQRT2;

  const g = mk("g", {}, svg);
  // the rolled end, a short drum across the far end, with the mat's spiral on its near face
  const drum = (r, y) => Array.from({ length: 36 }, (_, k) => { const t = (k / 36) * 2 * Math.PI; return P(-RR + r * Math.cos(t), y, RR + r * Math.sin(t)); });
  mk("path", { d: poly(hull(drum(RR, 0).concat(drum(RR, MW)))), class: "sil" }, g);
  const spiral = [];
  for (let k = 0; k <= 60; k++) { const t = (k / 60) * 5 * Math.PI, r = 1.5 + (k / 60) * (RR - 2.2); spiral.push(P(-RR + r * Math.cos(t), MW, RR + r * Math.sin(t))); }
  mk("path", { d: open(spiral), class: "nf lo" }, g);

  const [mr, mi] = rings(0, 0, ML, MW, 4, 1.4);
  put(solid(g), prism(P, front, mr, mi, -MT, 0));
  let folds = "";
  for (let k = 1; k < PANELS; k++) folds += seg(P((k * ML) / PANELS, 2, 0), P((k * ML) / PANELS, MW - 2, 0));
  mk("path", { d: folds, class: "nf lo" }, g);

  const ball = mk("path", { class: "hi" }, g), seams = mk("path", { class: "nf" }, g);
  const bx = spring(REST[0], { eps: 0.02 }), by = spring(REST[1], { eps: 0.02 });
  let M = [[1, 0, 0], [0, 0.8, -0.6], [0, 0.6, 0.8]], px = bx.x, py = by.x;
  const mul = (A, p) => A.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);

  function roll() {
    const dx = bx.x - px, dy = by.x - py, d = Math.hypot(dx, dy);
    px = bx.x; py = by.x;
    if (d < 1e-6) return false;
    const k = [-dy / d, dx / d, 0], th = d / RB, c = Math.cos(th), s = Math.sin(th);
    const R = [0, 1, 2].map((i) => [0, 1, 2].map((j) => {
      const kx = [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]][i][j];
      return (i === j ? c : 0) + s * kx + (1 - c) * k[i] * k[j];
    }));
    M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => R[i][0] * M[0][j] + R[i][1] * M[1][j] + R[i][2] * M[2][j]));
    return true;
  }

  function draw() {
    const c = P(bx.x, by.x, RB);
    ball.setAttribute("d", poly(Array.from({ length: 48 }, (_, k) => [c[0] + RB * u * Math.cos((k / 48) * 2 * Math.PI), c[1] + RB * u * Math.sin((k / 48) * 2 * Math.PI)])));
    // two seams, each a great circle; only the half facing the viewer is drawn
    let d = "";
    for (const plane of [(t) => [Math.cos(t), Math.sin(t), 0], (t) => [Math.cos(t), 0, Math.sin(t)]]) {
      let run = [];
      for (let k = 0; k <= 72; k++) {
        const q = mul(M, plane((k / 72) * 2 * Math.PI)), vis = q[0] * V[0] + q[1] * V[1] + q[2] * V[2] > 0.04;
        if (vis) run.push(P(bx.x + RB * 0.985 * q[0], by.x + RB * 0.985 * q[1], RB + RB * 0.985 * q[2]));
        if ((!vis || k === 72) && run.length > 1) { d += open(run); run = []; } else if (!vis) run = [];
      }
    }
    seams.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(bx, dt) | stepS(by, dt); roll(); draw(); return !!m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over && over[0] > -30 && over[0] < ML + 30 && over[1] > -40 && over[1] < MW + 40) {
      const cx = ML / 2, cy = MW / 2;
      bx.t = clamp(over[0], Math.max(RB - 4, cx - reach), Math.min(ML - RB + 4, cx + reach));
      by.t = clamp(over[1], 14, MW - 14);
      read.textContent = "panel " + (clamp(Math.floor((bx.t / ML) * PANELS), 0, PANELS - 1) + 1);
    } else { bx.t = REST[0]; by.t = REST[1]; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "womens-health",
  means: "A stability ball on a folding mat: it rolls to wherever the pointer stands on the mat.",
  rules: [1, 3, 5, 6],
  range: [30, 50, 66],
  tour: [[150, 148], [215, 178], [285, 222], null],
  mount,
});
