/**
 * Boat: a toy boat afloat in a small bath. The pointer, put back on the
 * water, is where the boat wants to go: it sails part of the way there on two
 * springs, and turns its bow to its course on a third. The near wall of the
 * bath is opaque, so it hides the boat's waterline when it comes close. At
 * rest it lies at an angle near the far end. The boat is the one bright mark.
 * The slider is how much of the way it sails, as a share.
 */
const { Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, poly, pointer, prism, proj, put, register, ringAt, rrect, run, solid, spring, stepS, unproj } = HL;

const L = 136, W = 88, WH = 22, WT = 3, WR = 22, WL = 12, M = 30, REST = [50, 36, 0.35], K = 1.6, FB = 8 * K;
const DECK = fillet([[-15, -7.5], [7, -7.5], [19, 0], [7, 7.5], [-15, 7.5]].map(([u, v]) => [u * K, v * K]), [5, 8, 3, 8, 5], 4);

const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());
const turn = (ring, a, cx, cy) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let share = value;

  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [0, 0, WH + 20], [L, 0, WH], [0, W, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(0, 0, L, W, WR, 8), inner = rrect(WT, WT, L - WT, W - WT, WR - WT, 8);

  const g = mk("g", {}, svg);
  // the bath's far half: body, rim, and the waterline round the inside
  mk("path", { d: poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, inner, WH)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, rrect(WT, WT, L - WT, W - WT, WR - WT, 8), WL)), class: "nf lo" }, g);

  const boat = mk("g", {}, g);
  const body = mk("path", { class: "hi" }, boat), deck = mk("path", { class: "nf lo" }, boat);
  const cabin = solid(boat), funnel = solid(boat);

  // the near half, one opaque piece from the rim's inner edge down to the floor, painted after the boat
  const iF = LR(ringAt(P, run(inner, front), WH)), oT = LR(ringAt(P, run(outer, front), WH)), oB = LR(ringAt(P, run(outer, front), 0));
  mk("path", { d: poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), class: "fo" }, g);
  mk("path", { d: open(oT), class: "nf lo" }, g);
  mk("path", { d: open(iF), class: "nf" }, g);
  mk("path", { d: open([oT[0], ...oB, oT[oT.length - 1]]), class: "nf sil" }, g);

  const bx = spring(REST[0], { eps: 0.02 }), by = spring(REST[1], { eps: 0.02 }), yaw = spring(REST[2], { eps: 0.002 });
  let drawn = "";

  function draw() {
    const key = bx.x + "," + by.x + "," + yaw.x;
    if (key === drawn) return;
    drawn = key;
    const c = Math.cos(yaw.x), s = Math.sin(yaw.x), at = (u, v, z, k = 1) => P(bx.x + (u * c - v * s) * k, by.x + (u * s + v * c) * k, z);
    body.setAttribute("d", poly(hull(DECK.map(([u, v]) => at(u, v, WL, 0.86)).concat(DECK.map(([u, v]) => at(u, v, WL + FB))))));
    deck.setAttribute("d", poly(DECK.map(([u, v]) => at(u * 0.93, v * 0.87, WL + FB))));
    put(cabin, prism(P, front, turn(rrect(-19, -7, -2, 7, 3, 3), yaw.x, bx.x, by.x), turn(rrect(-18, -6, -3, 6, 2, 3), yaw.x, bx.x, by.x), WL + FB, WL + FB + 12));
    put(funnel, prism(P, front, turn(circ(3.8, 28), yaw.x, bx.x + 6 * c, by.x + 6 * s), turn(circ(2.8, 28), yaw.x, bx.x + 6 * c, by.x + 6 * s), WL + FB, WL + FB + 19));
    // the funnel is painted after the cabin when it is the nearer of the two
    const near = c + s > 0;
    if (near !== (cabin.g.nextSibling === funnel.g)) { if (near) cabin.g.after(funnel.g); else funnel.g.after(cabin.g); }
  }

  const B = register(stage, (dt) => { const m = stepS(bx, dt) | stepS(by, dt) | stepS(yaw, dt); draw(); return !!m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over && over[0] > -20 && over[0] < L + 20 && over[1] > -20 && over[1] < W + 20) {
      const tx = clamp(L / 2 + (over[0] - L / 2) * share, M, L - M), ty = clamp(W / 2 + (over[1] - W / 2) * share, M - 6, W - M + 6);
      const dx = tx - bx.x, dy = ty - by.x;
      if (Math.hypot(dx, dy) > 4) {
        let a = Math.atan2(dy, dx);
        while (a - yaw.x > Math.PI) a -= 2 * Math.PI;
        while (a - yaw.x < -Math.PI) a += 2 * Math.PI;
        yaw.t = a;
      }
      bx.t = tx; by.t = ty;
      read.textContent = "heading " + ((Math.round((yaw.t * 180) / Math.PI) % 360) + 360) % 360 + "°";
    } else { bx.t = REST[0]; by.t = REST[1]; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], WL); if (!over || Math.hypot(w[0] - over[0], w[1] - over[1]) > 0.5) { over = w; retarget(); } },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { share = v; if (over) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pee-and-poo-health",
  means: "A toy boat in a small bath: it turns toward the pointer and sails part of the way there.",
  rules: [1, 3, 5, 6],
  range: [0.4, 0.7, 1],
  tour: [[165, 135], [235, 240], [290, 180], null],
  mount,
});
