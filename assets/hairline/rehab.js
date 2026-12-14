/**
 * Rack: five hex dumbbells, light to heavy, lying across a low rack. The one
 * nearest the pointer along the row lifts off it, and its neighbours rise a
 * little after it, the farther the later and the less: graded load, picked up
 * one weight at a time. The lightest is the bright mark at rest, where a
 * programme starts. The slider is the lift, in world units.
 */
const { Cam, clamp, disposer, facing, fillet, fit, hull, mk, poly, pointer, prism, proj, put, register, rings, solid, tdone, tset, tval, tween } = HL;

const HR = [6, 7, 8.2, 9.4, 10.6], HW = [6, 7, 8, 9, 10], KG = [1, 2, 3, 4, 5], N = HR.length;
const D = 46, YC = D / 2, HANDLE = 9, GR = 2.1, RH = 6;
const XS = []; HR.forEach((r, i) => XS.push(i === 0 ? 6 + r : XS[i - 1] + HR[i - 1] + r + 6));
const L = XS[N - 1] + HR[N - 1] + 6;

/** A rounded hexagon in the (x, z) plane, as offsets. */
const hex = (r) => fillet(Array.from({ length: 6 }, (_, k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)]), [1.4, 1.4, 1.4, 1.4, 1.4, 1.4], 3);
const round = (r) => Array.from({ length: 20 }, (_, k) => [r * Math.cos((k / 20) * 2 * Math.PI), r * Math.sin((k / 20) * 2 * Math.PI)]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, act = -2;

  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, 0, 0], [L, D, 0], [L, 0, 0], [0, D, 0], [XS[N - 1], 0, RH + 2 * HR[N - 1] + 24], [XS[0], 0, RH + 2 * HR[0] + 24]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [rr, ri] = rings(0, 0, L, D, 6, 1.8);
  put(solid(g), prism(P, front, rr, ri, 0, RH));
  // a dish in the rack under each weight
  HR.forEach((r, i) => mk("path", { d: poly(round(r * 0.8).map(([u, v]) => P(XS[i] + u, YC + v * 1.6, RH))), class: "nf lo" }, g));

  // back to front along x; each weight far head, handle, near head
  const bells = HR.map((r, i) => {
    const grp = mk("g", {}, g), parts = [];
    for (let k = 0; k < 3; k++) parts.push(mk("path", { class: "sil" }, grp));
    const face = mk("path", { class: "nf lo" }, grp);
    return { i, r, parts, face, z: tween(0), drawn: NaN };
  });

  const bar = (x, z, shape, y0, y1) => poly(hull(shape.map(([u, v]) => P(x + u, y0, z + v)).concat(shape.map(([u, v]) => P(x + u, y1, z + v)))));
  function draw(b, now) {
    const lz = tval(b.z, now);
    if (lz === b.drawn) return;
    b.drawn = lz;
    const x = XS[b.i], z = RH + b.r + lz, w = HW[b.i], h = hex(b.r);
    b.parts[0].setAttribute("d", bar(x, z, h, YC - HANDLE - w, YC - HANDLE));
    b.parts[1].setAttribute("d", bar(x, z, round(GR), YC - HANDLE, YC + HANDLE));
    b.parts[2].setAttribute("d", bar(x, z, h, YC + HANDLE, YC + HANDLE + w));
    b.face.setAttribute("d", poly(hex(b.r - 1.4).map(([u, v]) => P(x + u, YC + HANDLE + w, z + v))));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bells) { draw(b, now); if (!tdone(b.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // hit: the rest centres' screen x along the row, which never move
  const cx = XS.map((x, i) => P(x, YC, RH + HR[i]));
  function hit([x, y]) {
    let best = -1, bd = 1e9;
    cx.forEach((c, i) => { const d = Math.abs(c[0] - x); if (d < bd) { bd = d; best = i; } });
    return bd < 26 && Math.abs(y - cx[best][1]) < 70 ? best : -1;
  }

  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bells.forEach((b, i) => {
      const d = Math.abs(i - from), to = a < 0 ? 0 : i === a ? lift : lift * clamp(0.3 - (d - 1) * 0.15, 0, 1);
      tset(b.z, to, now, d * 45);
      const on = a < 0 ? i === 0 : i === a;
      b.parts[0].classList.toggle("hi", on); b.parts[2].classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : KG[a] + " kg";
    B.wake();
  }
  choose(-1);

  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; const a = act; act = -2; choose(a); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rehab",
  means: "Five dumbbells, light to heavy, on a rack: the one under the pointer lifts off and its neighbours follow.",
  rules: [1, 2, 3, 8],
  range: [10, 18, 26],
  tour: [[117, 138], [187, 169], [276, 207], null],
  mount,
});
