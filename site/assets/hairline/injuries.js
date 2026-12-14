/**
 * Roller: a hollow foam roller lying across an exercise mat. The pointer, put
 * back on the ground, says where along the mat the roller should be; it rolls
 * there on a spring, its ridges turning as it goes. A row of marks along the
 * mat's near edge counts the stations, and the one under the roller is the
 * bright mark. The slider is the reach, in world units from the mat's middle.
 */
const { Cam, clamp, disposer, fit, flatDot, hull, mk, place, pointer, poly, prism, proj, facing, put, register, rings, seg, solid, spring, stepS, unproj } = HL;

const ML = 150, MW = 78, MT = 2.4, R = 13, Y0 = 4, Y1 = 62, HOLE = 5, REST = 44;
const MARKS = 7, MY = 69, RIDGES = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;

  const C = Cam(45, 0.5, 1.78);
  fit(C, [[0, 0, -MT], [ML, MW, -MT], [ML, 0, -MT], [0, MW, -MT], [0, 0, 2 * R], [ML, Y0, 2 * R]], 200, 166);
  const P = proj(C), front = facing(C);
  // the direction toward the viewer: the one world vector the camera flattens to a point
  const o = P(0, 0, 0), e = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)].map((p) => [p[0] - o[0], p[1] - o[1]]);
  const x2 = (a, b) => a[0] * b[1] - a[1] * b[0];
  let V = [x2(e[1], e[2]), x2(e[2], e[0]), x2(e[0], e[1])];
  if (V[2] < 0) V = V.map((n) => -n);

  const g = mk("g", {}, svg);
  const [mr, mi] = rings(0, 0, ML, MW, 5, 1.6);
  put(solid(g), prism(P, front, mr, mi, -MT, 0));
  const dots = [], mx = (k) => 14 + (k * (ML - 28)) / (MARKS - 1);
  for (let k = 0; k < MARKS; k++) { dots.push(flatDot(g, C, 1.1, "dot off")); place(dots[k], P(mx(k), MY, 0)); }

  const body = mk("path", { class: "sil" }, g);
  const ridges = mk("path", { class: "nf lo" }, g);
  const cap = mk("path", { class: "nf" }, g), hole = mk("path", { class: "nf" }, g);

  const sp = spring(REST, { eps: 0.02 });
  let drawn = NaN, lit = -1;
  const ring = (x, y, r) => { const pts = []; for (let k = 0; k < 40; k++) { const t = (k / 40) * Math.PI * 2; pts.push(P(x + r * Math.cos(t), y, R + r * Math.sin(t))); } return pts; };

  function draw() {
    const x = sp.x;
    if (x === drawn) return;
    drawn = x;
    const far = ring(x, Y0, R), near = ring(x, Y1, R);
    body.setAttribute("d", poly(hull(far.concat(near))));
    cap.setAttribute("d", poly(ring(x, Y1, R - 1.2)));
    hole.setAttribute("d", poly(ring(x, Y1, HOLE)));
    // ridges along the length, turned by the distance rolled; only those facing the viewer are drawn
    const phi = (x - REST) / R;
    let d = "";
    for (let k = 0; k < RIDGES; k++) {
      const t = (k / RIDGES) * Math.PI * 2 - phi, c = Math.cos(t), s = Math.sin(t);
      if (c * V[0] + s * V[2] < 0.3 * Math.hypot(V[0], V[2])) continue;
      d += seg(P(x + R * c, Y0 + 3, R + R * s), P(x + R * c, Y1 - 3, R + R * s));
    }
    ridges.setAttribute("d", d);
    const k = clamp(Math.round(((x - 14) * (MARKS - 1)) / (ML - 28)), 0, MARKS - 1);
    if (k !== lit) { if (lit >= 0) dots[lit].setAttribute("class", "dot off"); dots[k].setAttribute("class", "dot"); lit = k; }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const lo = Math.max(R + 3, ML / 2 - reach), hi = Math.min(ML - R - 3, ML / 2 + reach);
    if (over && over[0] > -20 && over[0] < ML + 20 && over[1] > -30 && over[1] < MW + 30) {
      sp.t = clamp(over[0], lo, hi);
      const k = clamp(Math.round(((sp.t - 14) * (MARKS - 1)) / (ML - 28)), 0, MARKS - 1);
      read.textContent = "mark " + (k + 1);
    } else { sp.t = clamp(REST, lo, hi); read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "injuries",
  means: "A foam roller on a mat: it rolls to wherever the pointer stands along the mat.",
  rules: [1, 3, 5, 8],
  range: [32, 48, 62],
  tour: [[270, 220], [130, 150], [205, 185], null],
  mount,
});
