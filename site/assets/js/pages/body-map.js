/* =====================================================================
   BODY MAP: a flat, hairline front/back figure with tappable areas,
   plus the same areas as a list. Choosing an area opens a result panel:
   common reasons (general), a 0–10 "how bad is it?" slider that only
   changes the wording, safety checks, what a session looks like, the
   service that fits, "Book an assessment" and "Ask Physio about this".
   General information only; copy must be approved by the client.
   Deep link: body-map.html?region=lower-back
   Event out: document "aa:bodymap" { detail: { region, view, pain } }
   ===================================================================== */
(function () {
  const A = window.AA, D = A.data;
  const $ = A.$, $$ = A.$$;
  const svc = id => D.services.find(s => s.id === id);
  const reduced = A.reduced || !window.gsap;

  /* ---------- areas ---------- */
  // pts: hotspot centres in the 200 x 440 figure (x, y); paired points are left/right sides
  const R = [
    { id: "head-neck", label: "Head & neck", ico: "figure", type: "initial", svc: "injuries", also: ["neuro-rehab"],
      front: [[100, 40]], back: [[100, 44]],
      reasons: ["Long hours at a desk, laptop or phone", "Waking up stiff after sleeping awkwardly", "Headaches that seem to start in the neck", "Strain after lifting, carrying or a sudden jolt"],
      session: "Checking how your neck turns and tilts, gentle hands-on care, and posture and mobility exercises you can do at your desk.",
      ask: "How can physio help with neck pain?" },
    { id: "shoulder", label: "Shoulder", ico: "biceps", type: "initial", svc: "injuries", also: ["rehab"],
      front: [[142, 93], [58, 93]], back: [[142, 93], [58, 93]],
      reasons: ["Reaching overhead, lifting or throwing", "A stiff shoulder that slowly gets harder to move", "Pain after a fall onto the arm", "Getting back to movement after shoulder surgery"],
      session: "Testing how far and how strongly the shoulder moves, hands-on care, and a step-by-step strength and range plan.",
      ask: "How can physio help with shoulder pain?" },
    { id: "upper-back", label: "Upper back", ico: "bone", type: "initial", svc: "injuries", also: ["rehab"],
      front: [], back: [[100, 122]],
      reasons: ["Sitting for long stretches, rounded over a screen", "Carrying a baby, bags or a heavy backpack", "Tight muscles between the shoulder blades", "Stiffness after a long drive or flight"],
      session: "Looking at your posture and how your spine moves, hands-on care, and mobility and strength work for the upper back.",
      ask: "How can physio help with upper back pain?" },
    { id: "lower-back", label: "Lower back", ico: "spine", type: "initial", svc: "injuries", also: ["womens-health", "rehab"],
      front: [], back: [[100, 186]],
      reasons: ["Lifting, bending or twisting", "Long days sitting, or standing on your feet", "Changes in pregnancy and after birth", "Back pain that keeps coming back"],
      session: "Seeing how you sit, bend and lift, hands-on care, and a plan of movement and core strength that fits your day.",
      ask: "How can physio help with lower back pain?" },
    { id: "hip-pelvis", label: "Hip & pelvis", ico: "pelvis", type: "initial", svc: "injuries", also: ["womens-health", "rehab"],
      front: [[127, 206], [73, 206]], back: [[121, 230], [79, 230]],
      reasons: ["Running, walking or sport", "Pelvic girdle discomfort in pregnancy", "Pain when lying on your side or climbing stairs", "Getting back on your feet after hip surgery"],
      session: "Checking how your hips and pelvis move and carry load, hands-on care, and strength and balance work. Rehab can also happen at home.",
      ask: "How can physio help with hip pain?" },
    { id: "pelvic-floor", label: "Pelvic floor", ico: "flower", type: "womens", svc: "womens-health", also: ["pee-and-poo-health"],
      front: [[100, 240]], back: [],
      reasons: ["Pregnancy and the months after birth", "Leaking when you cough, laugh or exercise", "A feeling of heaviness or pelvic discomfort", "Wanting a safe return to exercise"],
      session: "A private, unhurried conversation first. Then, with your consent, an assessment of the pelvic floor and core, and a plan you can do at home.",
      ask: "Women's health and pelvic floor physio" },
    { id: "wrist-hand", label: "Wrist & hand", ico: "hand", type: "initial", svc: "injuries", also: ["neuromuscular"],
      front: [[168, 268], [32, 268]], back: [[168, 268], [32, 268]],
      reasons: ["Typing, phone use or repetitive work", "Lifting and holding a baby", "A fall onto an outstretched hand", "Weak grip or stiff fingers"],
      session: "Testing grip, range and how the wrist and hand handle daily tasks, hands-on care, and simple exercises for home or work.",
      ask: "How can physio help with wrist or hand pain?" },
    { id: "chest", label: "Chest & breathing", ico: "lungs", type: "chest", svc: "chest-physio", also: ["paediatrics"],
      front: [[100, 114]], back: [],
      reasons: ["A chesty cough with mucus that's hard to clear", "Feeling short of breath during recovery", "After an operation or a stay in hospital", "Babies and children with chest secretions"],
      session: "Listening to your breathing, then techniques to clear secretions, open up the lungs and make breathing take less effort.",
      ask: "Chest physio for breathing" },
    { id: "knee", label: "Knee", ico: "knee", type: "initial", svc: "injuries", also: ["rehab"],
      front: [[115, 334], [85, 334]], back: [[115, 330], [85, 330]],
      reasons: ["A twist or knock during sport", "Pain on stairs, squats or after running", "Stiffness after sitting for a while", "Rebuilding strength after knee surgery"],
      session: "Looking at how the knee bends, straightens and takes weight, hands-on care, and a progressive strength plan.",
      ask: "How can physio help with knee pain?" },
    { id: "ankle-foot", label: "Ankle & foot", ico: "footprints", type: "initial", svc: "injuries", also: ["rehab"],
      front: [[113, 414], [87, 414]], back: [[113, 412], [87, 412]],
      reasons: ["A rolled ankle or sprain", "Heel or arch pain in the morning", "New shoes, more walking or more running", "Wobbly balance after an old injury"],
      session: "Checking swelling, balance and how you walk, hands-on care, and strength and balance exercises to build confidence.",
      ask: "How can physio help with ankle or foot pain?" },
    { id: "baby-child", label: "Baby & child", ico: "baby", type: "paeds", svc: "paediatrics", also: ["pee-and-poo-health", "chest-physio"],
      front: [], back: [],
      reasons: ["Questions about milestones like rolling, sitting or walking", "A baby with a chesty cough or secretions", "Clumsiness, posture or sports niggles", "Bladder, bowel and toileting challenges"],
      session: "Play-based and gentle. Asirah watches how your child moves and plays, talks with you, and gives you simple activities for home.",
      ask: "My baby or child" }
  ];
  const byId = id => R.find(r => r.id === id);

  /* ---------- safety checks ---------- */
  const FLAGS = [
    "Chest pain or tightness, or struggling to breathe",
    "Numbness or weakness in both legs",
    "Loss of bladder or bowel control, or numbness around the groin",
    "Sudden weakness on one side, a drooping face or slurred speech",
    "Severe pain after a fall or accident, or you can't put weight on it",
    "A hot, swollen joint with a fever"
  ];

  const st = { region: null, view: "front", pain: 3, painSet: false, flags: new Set(), note: "" };
  const fig = $("#bm-fig"), svg = $("#bm-svg"), hots = $("#bm-hots"), tip = $("#bm-tip");

  /* ---------- the figure: one hairline outline, mirrored ---------- */
  // right half from the neck down to the crotch; "c" marks a sharp corner
  const HALF = [
    [107, 59, "c"], [109, 73], [123, 80], [141, 85], [151, 97], [155, 122], [158, 156], [162, 190], [167, 224], [170, 246],
    [175, 260], [175, 278], [168, 287], [161, 278], [159, 258], [153, 228], [146, 194], [140, 160], [135, 126, "c"],
    [131, 150], [127, 180], [129, 204], [134, 230], [134, 262], [130, 298], [124, 330], [126, 358], [121, 392], [118, 406],
    [127, 418], [124, 428], [107, 428], [104, 410], [106, 382], [106, 352], [105, 330], [106, 300], [104, 268], [100, 252, "c"]
  ];
  function outline() {
    const left = HALF.slice(0, -1).reverse().map(p => [200 - p[0], p[1], p[2]]);
    const P = HALF.concat(left);
    const k = i => P[Math.max(0, Math.min(P.length - 1, i))];
    let d = "M" + P[0][0] + " " + P[0][1];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = k(i - 1), p1 = k(i), p2 = k(i + 1), p3 = k(i + 2);
      const t1 = p1[2] ? 0 : 1, t2 = p2[2] ? 0 : 1;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6 * t1, p1[1] + (p2[1] - p0[1]) / 6 * t1];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6 * t2, p2[1] - (p3[1] - p1[1]) / 6 * t2];
      d += " C" + c1.map(n => n.toFixed(1)).join(" ") + " " + c2.map(n => n.toFixed(1)).join(" ") + " " + p2[0] + " " + p2[1];
    }
    return d;
  }
  function drawFigure() {
    const d = outline();
    svg.innerHTML =
      '<defs><radialGradient id="bm-g"><stop offset="0" stop-color="currentColor" stop-opacity=".42"/><stop offset=".55" stop-color="currentColor" stop-opacity=".14"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>' +
      '<g class="bm-glows"></g>' +
      '<g class="bm-body"><path class="bm-fill" d="' + d + ' Z"/><circle class="bm-fill" cx="100" cy="36" r="21"/>' +
      '<path class="bm-line" d="' + d + '"/><circle class="bm-line" cx="100" cy="36" r="21"/>' +
      '<path class="bm-spine" d="M100 66 V246"/></g>';
  }

  /* ---------- hotspots ---------- */
  function sideName(view, x) {
    if (x === 100) return "";
    const personRight = view === "front" ? x < 100 : x > 100;
    return personRight ? ", right side" : ", left side";
  }
  function renderHots() {
    const v = st.view;
    const list = [];
    R.forEach(r => (r[v] || []).forEach(p => list.push({ r, p })));
    list.sort((a, b) => (a.p[1] - b.p[1]) || (a.p[0] - b.p[0])); // top to bottom, so the arrow keys follow the body
    hots.setAttribute("aria-label", "Areas of the body, " + v + " view");
    hots.innerHTML = list.map(({ r, p }, i) =>
      '<button type="button" class="bm-hot" data-r="' + r.id + '" tabindex="' + (i ? -1 : 0) + '" style="left:' + (p[0] / 2) + '%;top:' + (p[1] / 4.4) + '%" aria-label="' + A.esc(r.label + sideName(v, p[0])) + '" aria-pressed="' + (st.region === r.id) + '"><i aria-hidden="true"></i></button>').join("");
    $(".bm-glows", svg).innerHTML = list.map(({ r, p }) => '<circle class="bm-glow" data-r="' + r.id + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r.id === "lower-back" || r.id === "upper-back" || r.id === "chest" ? 34 : 26) + '" fill="url(#bm-g)"/>').join("");
    // if the selected area is on this side, give it the tab stop
    const sel = $('.bm-hot[aria-pressed="true"]', hots);
    if (sel) { $$(".bm-hot", hots).forEach(b => b.tabIndex = -1); sel.tabIndex = 0; }
    $$(".bm-hot", hots).forEach(b => {
      b.addEventListener("click", () => select(b.dataset.r, true));
      b.addEventListener("pointerenter", () => hover(b));
      b.addEventListener("pointerleave", () => hover(null));
      b.addEventListener("focus", () => hover(b));
      b.addEventListener("blur", () => hover(null));
    });
    paintSel();
  }
  let hovered = null;
  function hover(b) {
    hovered = b;
    const id = b ? b.dataset.r : null;
    $$(".bm-glow", svg).forEach(c => c.classList.toggle("hov", c.dataset.r === id));
    placeTip(b || $('.bm-hot[aria-pressed="true"]', hots));
  }
  function placeTip(b) {
    if (!b) { tip.classList.remove("on"); return; }
    const r = byId(b.dataset.r);
    tip.textContent = r.label;
    const x = parseFloat(b.style.left), y = parseFloat(b.style.top);
    tip.style.left = x + "%"; tip.style.top = y + "%";
    tip.classList.toggle("below", y < 14);
    tip.classList.toggle("edge-l", x < 22); tip.classList.toggle("edge-r", x > 78);
    tip.classList.add("on");
  }
  function paintSel() {
    $$(".bm-hot").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.r === st.region)));
    $$(".bm-chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.r === st.region)));
    $$(".bm-glow", svg).forEach(c => c.classList.toggle("sel", c.dataset.r === st.region));
    if (!hovered) placeTip($('.bm-hot[aria-pressed="true"]', hots));
    fig.classList.toggle("has-sel", !!st.region);
  }
  // roving focus with the arrow keys (by position on the figure)
  hots.addEventListener("keydown", e => {
    const list = $$(".bm-hot", hots), cur = document.activeElement, i = list.indexOf(cur);
    if (i < 0) return;
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let n = null;
    if (e.key in keys) n = (i + keys[e.key] + list.length) % list.length;
    if (e.key === "Home") n = 0; if (e.key === "End") n = list.length - 1;
    if (n == null) return;
    e.preventDefault();
    list.forEach(b => b.tabIndex = -1); list[n].tabIndex = 0; list[n].focus();
  });

  /* ---------- the list ---------- */
  function renderList() {
    const box = $("#bm-list");
    box.innerHTML = R.map((r, i) => '<button type="button" class="bm-chip" data-r="' + r.id + '" tabindex="' + (i ? -1 : 0) + '" aria-pressed="false">' + A.icon(r.ico, "ico") + '<span>' + A.esc(r.label) + '</span></button>').join("");
    $$(".bm-chip", box).forEach(b => b.addEventListener("click", () => select(b.dataset.r, true)));
    box.addEventListener("keydown", e => {
      const list = $$(".bm-chip", box), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      let n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % list.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + list.length) % list.length;
      if (e.key === "Home") n = 0; if (e.key === "End") n = list.length - 1;
      if (n == null) return;
      e.preventDefault(); list.forEach(b => b.tabIndex = -1); list[n].tabIndex = 0; list[n].focus();
    });
  }

  /* ---------- front / back ---------- */
  function setView(v, animate) {
    if (v === st.view && animate) return;
    const apply = () => {
      st.view = v; fig.dataset.view = v;
      $$(".bm-seg-b").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
      $("#bm-view-tag").textContent = v === "front" ? "Front view" : "Back view";
      renderHots();
    };
    if (!animate || reduced) { apply(); return; }
    // state changes right away; the turn is only visual (a timer, not the tween, swaps the dots)
    const stage = $(".bm-stage");
    st.view = v;
    $$(".bm-seg-b").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    clearTimeout(setView.t);
    setView.t = setTimeout(apply, 240);
    gsap.killTweensOf(stage);
    gsap.timeline()
      .to(stage, { scaleX: 0, opacity: .4, duration: .24, ease: "power2.in" })
      .to(stage, { scaleX: 1, opacity: 1, duration: .42, ease: "power3.out", clearProps: "transform,opacity" });
  }

  /* ---------- select ---------- */
  function select(id, fromUser) {
    const r = byId(id); if (!r) return;
    const changed = st.region !== id;
    st.region = id;
    if (changed) { st.flags.clear(); st.note = ""; }
    // flip the figure if this area only lives on the other side
    if (!(r[st.view] || []).length) { const other = st.view === "front" ? "back" : "front"; if ((r[other] || []).length) setView(other, fromUser); }
    paintSel();
    renderResult(changed);
    emit();
    $("#bm-status").textContent = r.label + " selected. The details are shown " + (innerWidth < 980 ? "below." : "beside the figure.");
    if (fromUser && innerWidth < 980) {
      const p = $("#bm-panel");
      if (A.lenis) A.lenis.scrollTo(p, { offset: -84, immediate: reduced }); else p.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }
  }
  function emit() {
    fig.dataset.region = st.region || "";
    document.dispatchEvent(new CustomEvent("aa:bodymap", { detail: { region: st.region, view: st.view, pain: st.painSet ? st.pain : null } }));
  }

  /* ---------- result panel ---------- */
  function painWord(n) {
    if (n === 0) return { k: "None right now", t: "No pain right now is good to know. Physio can still help with stiffness, strength and keeping it from coming back." };
    if (n <= 3) return { k: "Mild", t: "Easy to put off. An assessment now can help it settle before it starts to change how you move." };
    if (n <= 6) return { k: "Moderate", t: "If it's getting in the way of work, sleep or exercise, this is a good time to book an assessment." };
    return { k: "Severe", t: "Book the next available time, or WhatsApp the practice to ask. If it came on suddenly, or any check below applies, seek emergency care now." };
  }
  function bookUrl(r) {
    return "book.html?type=" + r.type + "&who=" + (r.id === "baby-child" ? "child" : "me") + "&area=" + r.id + (st.painSet ? "&pain=" + st.pain : "");
  }
  function svcCard(s) {
    return '<a class="bm-svc" href="' + s.url + '"><span class="ph bm-svc-ph">' + A.photoTag(s.photo, { sizes: "(max-width: 980px) 100vw, 40vw", alt: "" }) + '</span>' +
      '<span class="bm-svc-body"><span class="bm-svc-k">Service that fits</span><b>' + A.esc(s.title) + '</b><small>' + A.esc(s.desc) + '</small><span class="bm-svc-go">About this service ' + A.icon("arrow", "ico") + '</span></span></a>';
  }
  function renderResult(animate) {
    const r = byId(st.region);
    const s = svc(r.svc), also = r.also.map(svc).filter(Boolean);
    $("#bm-intro").hidden = true;
    const box = $("#bm-result"); box.hidden = false;
    const pw = painWord(st.pain);
    box.innerHTML =
      '<div class="bm-rhead bm-blk"><span class="ico-badge">' + A.icon(r.ico, "ico") + '</span><div><p class="eyebrow">You chose</p><h2 class="h3" id="bm-rt">' + A.esc(r.label) + '</h2></div><button type="button" class="bm-change" id="bm-change">' + A.icon("pin", "ico") + 'Change area</button></div>' +

      '<div class="bm-blk"><h3 class="h4">Common reasons people come in</h3><ul class="bm-reasons">' + r.reasons.map(x => '<li>' + A.esc(x) + '</li>').join("") + '</ul>' +
      '<p class="bm-fine">These are general, everyday reasons. Only an assessment can tell what is going on for you.</p></div>' +

      '<div class="bm-blk bm-sev"><div class="bm-sev-top"><h3 class="h4" id="bm-sev-t">How bad is it?</h3><output class="bm-sev-out" id="bm-sev-out" for="bm-sev">' + st.pain + '<small>/10</small></output></div>' +
      '<input type="range" class="bm-range" id="bm-sev" min="0" max="10" step="1" value="' + st.pain + '" aria-labelledby="bm-sev-t" aria-valuetext="' + st.pain + ' out of 10, ' + pw.k + '">' +
      '<div class="bm-range-legend" aria-hidden="true"><span>0 · none</span><span>5</span><span>10 · worst</span></div>' +
      '<p class="bm-sev-note" id="bm-sev-note"><b>' + pw.k + '.</b> ' + pw.t + '</p></div>' +

      '<fieldset class="bm-blk bm-checks"><legend class="h4">Quick safety check</legend><p class="bm-fine">Tick anything that applies right now.</p>' +
      FLAGS.map((f, i) => '<label class="bm-check"><input type="checkbox" value="' + i + '"' + (st.flags.has(i) ? " checked" : "") + '><span class="bm-box" aria-hidden="true">' + A.icon("check", "ico") + '</span><span>' + A.esc(f) + '</span></label>').join("") +
      '<label class="bm-note-l" for="bm-note">Anything else? <span>(optional, stays on this page)</span></label><input class="bm-note" id="bm-note" type="text" autocomplete="off" placeholder="e.g. it started after a fall" value="' + A.esc(st.note) + '">' +
      '<div class="bm-emerg emergency" id="bm-emerg" role="alert" hidden></div></fieldset>' +

      '<div class="bm-blk"><h3 class="h4">What a session looks like</h3><ol class="bm-steps">' +
      '<li><span class="bm-n">01</span><span><b>Talk</b>What happened, what makes it better or worse, and what you want to get back to.</span></li>' +
      '<li><span class="bm-n">02</span><span><b>Assess</b>' + A.esc(r.session) + '</span></li>' +
      '<li><span class="bm-n">03</span><span><b>Plan</b>A clear plan together: treatment in the rooms or at home, and exercises you can manage.</span></li></ol></div>' +

      '<div class="bm-blk">' + (s ? svcCard(s) : "") +
      (also.length ? '<p class="bm-also">Also related: ' + also.map(x => '<a href="' + x.url + '">' + A.esc(x.short) + '</a>').join(" · ") + '</p>' : "") + '</div>' +

      '<div class="bm-blk bm-actions"><a class="btn" id="bm-book" href="' + bookUrl(r) + '">' + A.icon("calendar", "ico") + 'Book an assessment</a>' +
      '<button type="button" class="btn btn-ghost" data-open-assistant="' + A.esc(r.ask) + '">' + A.icon("sparkle", "ico") + 'Ask Physio about this</button></div>' +
      '<p class="bm-fine bm-blk">General information, not a diagnosis. Book an assessment.</p>';

    $("#bm-change").addEventListener("click", () => {
      const pk = $("#bm-picker"), target = $('.bm-hot[aria-pressed="true"]') || $('.bm-chip[aria-pressed="true"]');
      if (innerWidth < 981) { if (A.lenis) A.lenis.scrollTo(pk, { offset: -84, immediate: reduced }); else pk.scrollIntoView({ block: "start" }); }
      if (target) target.focus({ preventScroll: true });
    });
    const range = $("#bm-sev");
    range.addEventListener("input", () => setPain(+range.value));
    $$(".bm-check input", box).forEach(c => c.addEventListener("change", () => { c.checked ? st.flags.add(+c.value) : st.flags.delete(+c.value); checkFlags(); }));
    $("#bm-note").addEventListener("input", e => { st.note = e.target.value; checkFlags(); });
    paintRange();
    checkFlags(true);
    if (animate && !reduced) {
      gsap.set(box.children, { transition: "none" });
      gsap.from(box.children, { y: 18, opacity: 0, duration: .7, stagger: .05, ease: "power3.out", clearProps: "transform,opacity,transition" });
    }
  }
  function paintRange() {
    const range = $("#bm-sev"); if (!range) return;
    range.style.setProperty("--p", (st.pain * 10) + "%");
    range.classList.toggle("hi", st.pain >= 7);
  }
  function setPain(n) {
    st.pain = n; st.painSet = true;
    const pw = painWord(n), out = $("#bm-sev-out"), note = $("#bm-sev-note");
    out.innerHTML = n + "<small>/10</small>";
    $("#bm-sev").setAttribute("aria-valuetext", n + " out of 10, " + pw.k);
    const prev = note.dataset.k;
    note.innerHTML = "<b>" + pw.k + ".</b> " + pw.t; note.dataset.k = pw.k;
    note.classList.toggle("hi", n >= 7);
    if (prev !== pw.k && !reduced) gsap.fromTo(note, { opacity: .3 }, { opacity: 1, duration: .45, ease: "power2.out" });
    paintRange();
    $("#bm-book").href = bookUrl(byId(st.region));
    emit();
  }
  function checkFlags(silent) {
    const box = $("#bm-emerg"); if (!box) return;
    const typed = A.isRedFlag(st.note) || /\bfall\b|\bfell\b|accident|numb.*both|both legs/i.test(st.note);
    const on = st.flags.size > 0 || typed;
    const was = !box.hidden;
    box.innerHTML = A.icon("alert", "ico") + '<div><b>Seek emergency care now: <a href="tel:10177">10177</a> / <a href="tel:112">112</a> / nearest emergency unit.</b>' +
      '<p>' + (typed && !st.flags.size ? "What you typed can be a sign that needs urgent care." : "The sign you ticked can need urgent care.") + ' Please don\'t wait for a physio appointment.</p></div>';
    box.hidden = !on;
    $("#bm-panel").classList.toggle("is-flagged", on);
    if (on && !was && !silent && !reduced) gsap.fromTo(box, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out", clearProps: "transform" });
  }

  /* ---------- motion ---------- */
  function motion() {
    if (reduced) { $(".bm-band").style.setProperty("--v", 1); return; }
    A.heroIn("#bm-title");
    const line = $(".bm-line", svg);
    if (line && line.getTotalLength) {
      const L = line.getTotalLength();
      gsap.fromTo(line, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.8, delay: .3, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" });
    }
    gsap.from(".bm-fill", { opacity: 0, duration: 1.2, delay: 1, ease: "power2.out", clearProps: "opacity" });
    gsap.from(".bm-hot", { opacity: 0, duration: .6, stagger: .05, delay: 1.2, ease: "power2.out", clearProps: "opacity" });
    gsap.set([".bm-picker", ".bm-panel"], { transition: "none" });
    gsap.from([".bm-picker", ".bm-panel"], { y: 24, opacity: 0, duration: 1, stagger: .12, delay: .2, ease: "power3.out", clearProps: "transform,opacity,transition" });
    const hl = $(".bm-how-line path");
    gsap.set(hl, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.to(hl, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".bm-how-wrap", start: "top 85%", end: "bottom 55%", scrub: .6 } });
    gsap.set("#bm-how li", { transition: "none" });
    gsap.from("#bm-how li", { y: 50, opacity: 0, duration: 1, stagger: .15, ease: "power2.out", clearProps: "transform,opacity,transition", scrollTrigger: { trigger: "#bm-how", start: "top 82%" } });
    const band = $(".bm-band"); band.style.setProperty("--v", .06);
    ScrollTrigger.create({ trigger: ".bm-cta", start: "top 75%", onEnter: () => band.style.setProperty("--v", 1), onLeaveBack: () => band.style.setProperty("--v", .06) });
  }

  function boot() {
    $$("[data-ico]").forEach(el => { if (!el.firstElementChild) el.innerHTML = A.icon(el.dataset.ico, "ico"); });
    $("#bm-wa").href = A.waLink("Hi, I'm not sure which service I need.");
    if (A.isTouch) $("#bm-hint").textContent = "Tap a dot to choose an area. Turn the figure with Front and Back.";
    drawFigure(); renderHots(); renderList();
    $$(".bm-seg-b").forEach(b => b.addEventListener("click", () => setView(b.dataset.view, true)));
    const q = new URLSearchParams(location.search);
    if (q.get("view") === "back") setView("back", false);
    if (byId(q.get("region"))) select(q.get("region"), false);
    document.addEventListener("aa:bodymap-select", e => { if (e.detail && byId(e.detail.region)) select(e.detail.region, true); });
    emit();
    motion();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
