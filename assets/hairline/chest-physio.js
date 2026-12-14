/**
 * Breath: a three-ball breathing trainer. Three clear columns stand on a base
 * with a mouthpiece at its front, a ball in each. The pointer's height is the
 * breath: higher draws harder, and the balls rise in turn, the first at 300
 * cc a second, the next at 600, the last at 900, each on its own spring. At
 * rest it is caught mid-breath, the first ball up and the second on its way.
 * The ball still rising is the bright mark. The slider is the flow at the top.
 */
const { Cam, circ, clamp, disposer, facing, fit, hull, mk, poly, pointer, prism, proj, put, register, rings, solid, spring, stepS } = HL;

const BW = 70, BD = 24, BH = 7, CR = 8.5, CT = 70, BR = 6.2, XS = [12, 35, 58], REST = [1, 0.45, 0];
const Y_LO = 250, Y_HI = 86;

const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value, flow = -1, py = null;

  const C = Cam(45, 0.5, 2.75);
  fit(C, [[0, 0, 0], [BW, BD + 26, 0], [BW, 0, 0], [0, BD + 26, 0], [0, 0, CT + 3], [BW, 0, CT + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), u = Math.hypot(P(1, -1, 0)[0] - o[0], P(1, -1, 0)[1] - o[1]) / Math.SQRT2;
  const sphere = (x, y, z, r) => { const c = P(x, y, z); return Array.from({ length: 28 }, (_, k) => [c[0] + r * u * Math.cos((k / 28) * 2 * Math.PI), c[1] + r * u * Math.sin((k / 28) * 2 * Math.PI)]); };

  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, BW, BD, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, BH));

  // each column, then its ball, then its cap: back to front along x
  const cols = XS.map((x, i) => {
    put(solid(g), prism(P, front, at(circ(CR, 48), x, BD / 2), at(circ(CR - 1.4, 48), x, BD / 2), BH, CT));
    const ball = mk("path", { class: "sil" }, g);
    put(solid(g), prism(P, front, at(circ(CR + 1.2, 48), x, BD / 2), at(circ(CR - 0.4, 48), x, BD / 2), CT, CT + 3));
    return { x, ball, sp: spring(REST[i], { eps: 0.002 }), drawn: NaN };
  });

  // the mouthpiece: a short tube out of the base's front face, nearest of all
  const tube = [];
  for (let k = 0; k < 32; k++) { const t = (k / 32) * 2 * Math.PI; tube.push([BW / 2 + 4 * Math.cos(t), BH / 2 + 0.5 + 4 * Math.sin(t)]); }
  mk("path", { d: poly(hull(tube.map(([x, z]) => P(x, BD - 1, z)).concat(tube.map(([x, z]) => P(x, BD + 24, z))))), class: "sil" }, g);
  mk("path", { d: poly(tube.map(([x, z]) => P(BW / 2 + (x - BW / 2) * 0.55, BD + 24, BH / 2 + 0.5 + (z - BH / 2 - 0.5) * 0.55))), class: "nf lo" }, g);

  let lit = -1;
  function draw() {
    cols.forEach((c) => {
      if (c.sp.x === c.drawn) return;
      c.drawn = c.sp.x;
      const z = BH + BR + 1 + clamp(c.sp.x, 0, 1) * (CT - BH - 2 * BR - 2);
      c.ball.setAttribute("d", poly(sphere(c.x, BD / 2, z, BR)));
    });
    // the bright ball: the highest one off the floor of its column
    let a = -1;
    cols.forEach((c, i) => { if (c.sp.t > 0.02) a = i; });
    if (a !== lit) { cols.forEach((c, i) => c.ball.setAttribute("class", i === a ? "hi" : "sil")); lit = a; }
  }

  const B = register(stage, (dt) => { let m = false; for (const c of cols) if (stepS(c.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function breathe(f) {
    flow = f;
    cols.forEach((c, i) => { c.sp.t = f < 0 ? REST[i] : clamp((f - 300 * (i + 1)) / 300, 0, 1); });
    read.textContent = f < 0 ? "rest" : Math.round(f / 50) * 50 + " cc";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { py = p[1]; breathe(top * clamp((Y_LO - py) / (Y_LO - Y_HI), 0, 1)); },
    leave: () => { py = null; breathe(-1); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { top = v; if (py !== null) breathe(top * clamp((Y_LO - py) / (Y_LO - Y_HI), 0, 1)); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chest-physio",
  means: "A breathing trainer: the higher the pointer, the harder the breath, and the three balls rise in turn.",
  rules: [1, 3, 5, 8],
  range: [900, 1200, 1500],
  tour: [[200, 150], [200, 92], [200, 230], null],
  mount,
});
