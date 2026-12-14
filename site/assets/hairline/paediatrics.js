/**
 * Stacker: a child's ring-stacking toy. Five graded rings on a peg over a
 * round base, and a sixth, the smallest, left on the floor beside it. The ring
 * under the pointer floats up the peg and the rings above it lift as one, so
 * the stack opens where the pointer is. The slider is the gap, in world units.
 */
const { Cam, circ, poly, ringAt, disposer, fit, facing, mk, pointer, prism, proj, put, register, solid, tdone, tset, tval, tween } = HL;

const BASE_R = 34, BASE_H = 7, PEG_R = 4.6, RH = 10;
const RADII = [29, 25, 21.5, 18, 15], N = RADII.length;
const PEG_TOP = BASE_H + N * RH + 15;
const LOOSE = [50, -40], LOOSE_R = 12.5, LOOSE_H = 8;

const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
const disk = (R, b, cx = 0, cy = 0) => [at(circ(R, 48), cx, cy), at(circ(R - b, 48), cx, cy)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value, act = -1;

  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-BASE_R, -BASE_R, 0], [BASE_R, BASE_R, 0], [BASE_R, -BASE_R, 0], [-BASE_R, BASE_R, 0],
    [LOOSE[0] + LOOSE_R, LOOSE[1] - LOOSE_R, 0], [0, 0, PEG_TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = disk(BASE_R, 2.2);
  put(solid(g), prism(P, front, br, bi, 0, BASE_H));

  // Back to front for a coaxial stack is bottom to top: a peg segment, then the ring that sits on it.
  const peg = disk(PEG_R, 1.2), segs = [], rs = [];
  for (let i = 0; i <= N; i++) {
    segs.push(solid(g));
    if (i === N) break;
    const el = solid(g), hole = mk("path", { class: "nf" }, el.g);
    rs.push({ el, hole, rr: disk(RADII[i], 2.4), z: tween(0) });
  }

  // the loose ring, nearer than the tower, lying on the floor
  const loose = solid(g), lhole = mk("path", { class: "nf" }, loose.g);
  const [lr, li] = disk(LOOSE_R, 2, LOOSE[0], LOOSE[1]);
  put(loose, prism(P, front, lr, li, 0, LOOSE_H));
  lhole.setAttribute("d", poly(ringAt(P, at(circ(PEG_R + 1.6, 32), LOOSE[0], LOOSE[1]), LOOSE_H)));
  loose.sil.classList.add("hi");

  const zOf = (i, now) => BASE_H + i * RH + tval(rs[i].z, now);
  function draw(now) {
    for (let i = 0; i <= N; i++) {
      const z0 = i === 0 ? BASE_H : zOf(i - 1, now) + RH, z1 = i === N ? PEG_TOP : zOf(i, now);
      if (z1 - z0 < 0.2) { segs[i].sil.setAttribute("d", ""); segs[i].cr.setAttribute("d", ""); }
      else put(segs[i], prism(P, front, peg[0], peg[1], z0, z1));
      if (i === N) break;
      const r = rs[i], z = zOf(i, now);
      put(r.el, prism(P, front, r.rr[0], r.rr[1], z, z + RH));
      r.hole.setAttribute("d", poly(ringAt(P, circ(PEG_R + 1.6, 32), z + RH)));
    }
  }

  const B = register(stage, (_dt, now) => { draw(now); return rs.some((r) => !tdone(r.z, now)); });
  bag.add(B.unregister);

  // hit bands: the rings' REST centres on screen, which never move
  const c0 = P(0, 0, BASE_H + RH / 2), c1 = P(0, 0, BASE_H + RH * 1.5), step = c0[1] - c1[1];
  const across = P(1, -1, 0)[0] - P(0, 0, 0)[0];
  function hit([x, y]) {
    const k = Math.round((c0[1] - y) / step);
    if (k < -1 || k > N) return -1;
    const i = Math.max(0, Math.min(N - 1, k));
    return Math.abs(x - c0[0]) < RADII[i] * across * 0.72 + 6 ? i : -1;
  }

  function choose(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    rs.forEach((r, i) => {
      tset(r.z, a < 0 || i < a ? 0 : i === a ? gap / 2 : gap, now, 0);
      r.el.sil.classList.toggle("hi", i === a);
    });
    loose.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "ring " + (a + 1);
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { gap = v; const a = act; act = -2; choose(a); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "paediatrics",
  means: "A ring-stacking toy: the ring under the pointer floats up the peg and the stack opens above it.",
  rules: [1, 5, 8, 9],
  range: [6, 10, 14],
  tour: [[163, 188], [163, 112], [163, 150], null],
  mount,
});
