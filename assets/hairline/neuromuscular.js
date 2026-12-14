/**
 * Band: a resistance band looped between two pegs on a board. The pointer,
 * put back on the band's own height, takes hold of its middle and pulls; the
 * middle follows on a spring, held to a reach, and the band curves through
 * it. Pulled back, the band passes behind the pegs; pulled forward, in front.
 * At rest it hangs with a little slack, bowed toward the viewer. The band is
 * the one bright mark. The slider is the reach, in world units.
 */
const { Cam, circ, clamp, disposer, facing, fit, mk, poly, pointer, prism, proj, put, register, rings, solid, spring, stepS, unproj } = HL;

const L = 132, D = 34, BH = 5, PR = 5, PH = 50, ZB = 30, ZT = 39, AX = 15, BX = L - 15, MY = D / 2;
const REST = [L / 2 - 4, MY + 9], SPAN = BX - AX;

const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;

  const C = Cam(45, 0.5, 1.92);
  fit(C, [[0, 0, 0], [L, D, 0], [L, 0, 0], [0, D, 0], [L / 2, MY + 46, ZB], [L / 2, MY - 46, ZT], [0, 0, PH + 4], [L, 0, PH + 4]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, L, D, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, BH));
  // a row of four screw heads along the board's near edge, as boards have
  for (const x of [8, L / 3, (2 * L) / 3, L - 8]) mk("path", { d: poly(circ(1.3, 12).map((q) => P(x + q.u, D - 4 + q.v, BH))), class: "nf lo" }, g);

  const peg = (x) => {
    const grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, at(circ(PR, 40), x, MY), at(circ(PR - 1, 40), x, MY), BH, PH));
    put(solid(grp), prism(P, front, at(circ(PR + 2.2, 40), x, MY), at(circ(PR + 0.8, 40), x, MY), PH, PH + 4));
    // the band's loop round the peg: part of the band, so it shares its bright stroke
    const loop = solid(grp);
    put(loop, prism(P, front, at(circ(PR + 1.3, 40), x, MY), at(circ(PR + 0.5, 40), x, MY), ZB, ZT));
    loop.sil.classList.add("hi");
    return grp;
  };
  const pa = peg(AX), pb = peg(BX);
  const band = mk("path", { class: "hi" }, g);

  const mx = spring(REST[0], { eps: 0.02 }), my = spring(REST[1], { eps: 0.02 });
  let dx = NaN, dy = NaN, behind = null;

  function draw() {
    if (mx.x === dx && my.x === dy) return;
    dx = mx.x; dy = my.x;
    // the quadratic through both pegs and the held middle
    const qx = 2 * dx - (AX + BX) / 2, qy = 2 * dy - MY, top = [], bot = [];
    for (let k = 0; k <= 28; k++) {
      const t = k / 28, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
      const x = a * AX + b * qx + c * BX, y = a * MY + b * qy + c * MY;
      top.push(P(x, y, ZT)); bot.push(P(x, y, ZB));
    }
    band.setAttribute("d", poly(top.concat(bot.reverse())));
    const back = dy < MY;
    if (back !== behind) { behind = back; if (back) pa.before(band); else pb.after(band); }
  }

  const B = register(stage, (dt) => { const m = stepS(mx, dt) | stepS(my, dt); draw(); return !!m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over && over[0] > -30 && over[0] < L + 30 && Math.abs(over[1] - MY) < 90) {
      mx.t = clamp(over[0], AX + 25, BX - 25);
      const off = over[1] - MY, d = Math.hypot(mx.t - L / 2, off), k = d > reach ? reach / d : 1;
      my.t = MY + off * k;
      // the band's length over its straight length, from the target: two straight halves are near enough to name it
      const len = Math.hypot(mx.t - AX, my.t - MY) + Math.hypot(BX - mx.t, my.t - MY);
      read.textContent = "stretch " + Math.round((len / SPAN - 1) * 100) + "%";
    } else { mx.t = REST[0]; my.t = REST[1]; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], (ZB + ZT) / 2); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { reach = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "neuromuscular",
  means: "A resistance band between two pegs: the pointer takes hold of its middle and stretches it.",
  rules: [1, 3, 5, 6],
  range: [20, 32, 44],
  tour: [[140, 195], [225, 140], [180, 180], null],
  mount,
});
