/**
 * Visit: a small gabled house, and a path of stepping stones that curves to
 * its door from a gate. The pointer picks a stone, or the door; a marker walks
 * the path to it, and the stones of the route behind it rise a little, one
 * after another out from where the walk began. At the door, the door takes the
 * bright stroke. At rest the marker waits at the gate. The slider is the
 * stagger, in ms.
 */
const { Cam, circ, disposer, facing, fit, flatDot, hull, mk, place, poly, pointer, prism, proj, put, register, rings, seg, solid, tdone, tset, tval, tween, unproj } = HL;

const X0 = 30, X1 = 92, Y0 = -62, Y1 = -16, WH = 32, RIDGE = 54, NS = 7;
const S = [-34, 54], Q = [44, 52], E = [58, -6];

const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
const stoneAt = (k) => { const t = k / (NS - 1), a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return [a * S[0] + b * Q[0] + c * E[0], a * S[1] + b * Q[1] + c * E[1]]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value, act = -2;

  const C = Cam(45, 0.5, 1.82);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, RIDGE], [X0, Y1, RIDGE], [S[0] - 8, S[1] + 8, 0], [S[0] - 8, S[1], 14], [X1, Y1, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the house: a pentagon in (y, z), drawn out along x
  const prof = [[Y0, 0], [Y1, 0], [Y1, WH], [(Y0 + Y1) / 2, RIDGE], [Y0, WH]];
  mk("path", { d: poly(hull(prof.map(([y, z]) => P(X0, y, z)).concat(prof.map(([y, z]) => P(X1, y, z))))), class: "sil" }, g);
  // one crease: the eave along the front, turning up the gable to the ridge; no vertical corner is drawn
  mk("path", { d: seg(P(X0, Y1, WH), P(X1, Y1, WH)) + seg(P(X1, Y1, WH), P(X1, (Y0 + Y1) / 2, RIDGE)), class: "nf lo" }, g);
  const face = (x0, x1, z0, z1) => poly([P(x0, Y1, z0), P(x1, Y1, z0), P(x1, Y1, z1), P(x0, Y1, z1)]);
  const side = (y0, y1, z0, z1) => poly([P(X1, y0, z0), P(X1, y1, z0), P(X1, y1, z1), P(X1, y0, z1)]);
  mk("path", { d: face(36, 46, 14, 24) + face(72, 84, 14, 24) + side(-50, -38, 13, 23) + seg(P(78, Y1, 14), P(78, Y1, 24)), class: "nf lo" }, g);
  const door = mk("path", { d: face(53, 63, 0, 19), class: "nf" }, g);

  // the gate: two posts either side of the first stone
  for (const dy of [-9, 9]) put(solid(g), prism(P, front, at(circ(1.8, 20), S[0] - 7, S[1] + dy), at(circ(1.1, 20), S[0] - 7, S[1] + dy), 0, 14));

  const stones = [];
  for (let k = 0; k < NS; k++) {
    const [x, y] = stoneAt(k), [r, i] = rings(x - 5, y - 4, x + 5, y + 4, 2.2, 0.8);
    stones.push({ x, y, r, i, el: solid(g), z: tween(0), drawn: NaN });
  }
  const walker = flatDot(g, C, 2.4, "dot");
  const pos = tween(0);

  function draw(now) {
    stones.forEach((s) => { const z = tval(s.z, now); if (z !== s.drawn) { s.drawn = z; put(s.el, prism(P, front, s.r, s.i, 0, 1.2 + z)); } });
    const t = Math.max(0, Math.min(NS - 1, tval(pos, now))), k = Math.min(NS - 2, Math.floor(t)), f = t - k;
    const a = stones[k], b = stones[k + 1];
    place(walker, P(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 1.2 + tval(a.z, now) * (1 - f) + tval(b.z, now) * f));
  }

  const B = register(stage, (_dt, now) => { draw(now); return !tdone(pos, now) || stones.some((s) => !tdone(s.z, now)); });
  bag.add(B.unregister);

  // hit: the stones' rest places on the ground, which never move; near the house is the door
  function hit(p) {
    const w = unproj(C, p[0], p[1], 0);
    if (w[0] > X0 - 4 && w[0] < X1 + 4 && w[1] > Y0 - 4 && w[1] < Y1 + 10) return NS - 1;
    let best = -1, bd = 16;
    stones.forEach((s, k) => { const d = Math.hypot(s.x - w[0], s.y - w[1]); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = Math.max(0, act);
    act = a;
    const to = Math.max(0, a);
    tset(pos, to, now, 0);
    stones.forEach((s, i) => tset(s.z, a > 0 && i <= a ? 1.6 : 0, now, Math.abs(i - from) * stag));
    door.classList.toggle("hi", a === NS - 1);
    read.textContent = a < 0 ? "rest" : a === 0 ? "gate" : a === NS - 1 ? "door" : "stone " + a;
    B.wake();
  }
  choose(-1);

  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "home-visits",
  means: "A path of stepping stones from a gate to a front door: a marker walks to the stone under the pointer.",
  rules: [1, 2, 5, 10],
  range: [0, 40, 90],
  tour: [[130, 218], [200, 224], [290, 190], null],
  mount,
});
