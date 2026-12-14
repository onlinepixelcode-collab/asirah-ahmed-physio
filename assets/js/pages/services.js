/* =====================================================================
   SERVICES OVERVIEW: editorial index with a "who it's for" filter,
   and a three-question helper that points to a service.
   Runs before core.js so photos, reveals and the motion layer wire up.
   ===================================================================== */
(function () {
  const A = window.AA, D = A.data;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byId = id => D.services.find(s => s.id === id);
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // static icons in the markup
  $$("[data-i]").forEach(el => { el.outerHTML = A.icon(el.dataset.i); });

  /* ---------- card content ---------- */
  const META = {
    "injuries":           { ic: "knee",        line: "Acute, chronic, sports or career-related injuries." },
    "neuromuscular":      { ic: "muscle",      line: "For conditions that impair the functioning of the muscles." },
    "neuro-rehab":        { ic: "brain",       line: "Rehabilitation for nervous-system and neurological conditions." },
    "chest-physio":       { ic: "lungs",       line: "Clearing secretions and easing the effort of breathing." },
    "paediatrics":        { ic: "baby",        line: "From birth to optimal physical development." },
    "womens-health":      { ic: "flower",      line: "Pregnancy, postpartum and pelvic health. A special interest." },
    "pee-and-poo-health": { ic: "child",       line: "Child-centred help with bladder, bowel and toileting." },
    "rehab":              { ic: "dumbbell",    line: "Musculoskeletal and post-operative rehab, and injury prevention." },
    "home-visits":        { ic: "house",       line: "In the rooms in Raslouw, or at home when travelling is hard." }
  };
  const NAMES = { "pee-and-poo-health": "Paediatric Pelvic Floor: Pee & Poo Health" };

  const FILTERS = [
    { k: "all",    t: "All",               ids: D.services.map(s => s.id) },
    { k: "adults", t: "Adults & injuries", ids: ["injuries", "rehab", "neuromuscular"] },
    { k: "women",  t: "Women",             ids: ["womens-health", "home-visits"], note: "Home visits can help in the early weeks with a new baby." },
    { k: "kids",   t: "Babies & children", ids: ["paediatrics", "chest-physio", "pee-and-poo-health", "neuromuscular", "neuro-rehab"], note: "Paediatric physiotherapy runs from birth, and includes chest physiotherapy and suctioning for babies." },
    { k: "neuro",  t: "Neuro & chest",     ids: ["neuro-rehab", "neuromuscular", "chest-physio"] },
    { k: "home",   t: "Home visits",       ids: ["home-visits", "rehab", "neuro-rehab"], note: "Home visits are offered when travelling is hard: after surgery, with a new baby, or for neuro rehab. Check your suburb on the Home Visits page." }
  ];

  const index = $("[data-sv-index]"), bar = $("[data-sv-filter]"), count = $("[data-sv-count]"), note = $("[data-sv-note]");
  if (!index) return;

  index.innerHTML = D.services.map(s => {
    const m = META[s.id] || { ic: "sparkle", line: s.desc };
    const title = NAMES[s.id] || s.title;
    return '<a class="sv-card" href="' + s.url + '" data-id="' + s.id + '">' +
      '<div class="ph" data-photo="' + s.photo + '"></div>' +
      '<div class="sv-card-in">' +
        '<div class="sv-card-top"><span class="sv-num" aria-hidden="true">' + s.n + '</span><span class="sv-ic">' + A.icon(m.ic) + '</span></div>' +
        '<div class="sv-card-txt">' +
          '<h3><span class="sr-only">' + s.n + '. </span>' + esc(title) + '</h3>' +
          '<p>' + esc(m.line) + '</p>' +
          '<ul class="sv-works" aria-label="Includes">' + (s.works || []).map(w => '<li>' + esc(w) + '</li>').join("") + '</ul>' +
          '<span class="sv-go">See the service ' + arrow + '</span>' +
        '</div>' +
      '</div></a>';
  }).join("");
  const cards = $$(".sv-card", index);

  // editorial layout for any number of visible cards: a feature, then rows
  function shapes(n) {
    if (n === 1) return ["band"];
    if (n === 2) return ["feat", "tall"];
    const out = ["feat", "side", "side"]; let r = n - 3;
    const tail = { 0: [], 1: ["band"], 2: ["half", "half"], 3: ["third", "third", "third"], 4: ["half", "half", "half", "half"], 5: ["half", "half", "third", "third", "third"], 6: ["half", "half", "third", "third", "third", "band"] };
    return out.concat(tail[Math.min(r, 6)] || []);
  }
  const SHAPES = ["feat", "tall", "side", "half", "third", "band"];
  function apply(f) {
    const ids = f.ids, sh = shapes(ids.length);
    cards.forEach(c => {
      const i = ids.indexOf(c.dataset.id);
      SHAPES.forEach(x => c.classList.remove("is-" + x));
      if (i < 0) { c.hidden = true; c.style.order = ""; return; }
      c.hidden = false; c.style.order = i; c.classList.add("is-" + sh[i]);
    });
    count.textContent = f.k === "all" ? "Showing all 9 services" : "Showing " + ids.length + " of 9 services: " + f.t;
    if (f.note) { note.textContent = f.note; note.hidden = false; } else { note.hidden = true; note.textContent = ""; }
  }

  bar.innerHTML = FILTERS.map(f => '<button type="button" class="sv-chip" data-k="' + f.k + '" aria-pressed="false">' + esc(f.t) + ' <span class="sv-chip-n" aria-hidden="true">' + f.ids.length + '</span></button>').join("");
  const chips = $$(".sv-chip", bar);
  let current = null, busy = false;

  function setPressed(k) { chips.forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k ? "true" : "false")); }

  function choose(k, opts) {
    const f = FILTERS.find(x => x.k === k) || FILTERS[0];
    if (current === f.k || busy) return;
    const first = current === null; current = f.k; setPressed(f.k);
    if (!(opts && opts.keepUrl)) {
      try { const u = new URL(location.href); if (f.k === "all") u.searchParams.delete("for"); else u.searchParams.set("for", f.k); history.replaceState(null, "", u); } catch (e) {}
    }
    const G = window.gsap;
    if (first || reduced() || !G) { apply(f); refresh(); return; }
    busy = true;
    const out = cards.filter(c => !c.hidden);
    const h0 = index.offsetHeight;
    let swapped = false;
    const done = () => { busy = false; refresh(); };
    // if the animation clock is paused (background tab), finish without it
    const safety = setTimeout(() => { if (!swapped) { swapped = true; G.killTweensOf(out); apply(f); cards.forEach(c => { c.style.opacity = ""; c.style.transform = ""; }); done(); } else if (busy) { cards.forEach(c => { c.style.opacity = ""; c.style.transform = ""; }); index.style.height = ""; done(); } }, 1600);
    G.to(out, { opacity: 0, y: 18, duration: .22, ease: "power2.in", stagger: .015, onComplete: () => {
      if (swapped) return; swapped = true;
      apply(f);
      const now = cards.filter(c => !c.hidden);
      const h1 = index.offsetHeight;
      G.fromTo(index, { height: h0 }, { height: h1, duration: .5, ease: "expo.out", clearProps: "height" });
      G.fromTo(now, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: "expo.out", stagger: .06, clearProps: "opacity,transform", onComplete: () => { clearTimeout(safety); done(); } });
      // photo frames reveal fully inside filtered cards
      now.forEach(c => { const ph = c.querySelector(".ph"); if (ph) ph.style.clipPath = ""; });
    } });
  }
  function refresh() { if (window.ScrollTrigger) setTimeout(() => window.ScrollTrigger.refresh(), 60); }

  bar.addEventListener("click", e => { const b = e.target.closest(".sv-chip"); if (b) choose(b.dataset.k); });
  bar.addEventListener("keydown", e => {
    const i = chips.indexOf(document.activeElement); if (i < 0) return;
    let j = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % chips.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + chips.length) % chips.length;
    if (e.key === "Home") j = 0; if (e.key === "End") j = chips.length - 1;
    if (j !== null) { e.preventDefault(); chips[j].focus(); }
  });

  let start = "all";
  try { const p = new URLSearchParams(location.search).get("for"); if (p && FILTERS.some(f => f.k === p)) start = p; } catch (e) {}
  choose(start, { keepUrl: true });

  // cards arrive once as the index scrolls into view
  document.addEventListener("aa:ready", () => {
    const G = window.gsap, ST = window.ScrollTrigger;
    if (reduced() || !G || !ST) return;
    G.registerPlugin(ST);
    const vis = cards.filter(c => !c.hidden);
    G.from(vis, { y: 70, opacity: 0, duration: 1.1, ease: "expo.out", stagger: .07, clearProps: "opacity,transform",
      scrollTrigger: { trigger: index, start: "top 85%", once: true } });
  });

  /* ---------- home-visit suburbs line ---------- */
  const ar = $("[data-sv-areas]");
  if (ar && D.homeAreas && D.homeAreas.length) ar.textContent = D.homeAreas.slice(0, 4).join(", ") + " and nearby suburbs";

  /* ---------- "Not sure which one?" helper ---------- */
  const quiz = $("[data-sv-quiz]");
  if (!quiz) return;
  const body = $("[data-q-body]", quiz), step = $("[data-q-step]", quiz), qbar = $("[data-q-bar]", quiz), live = $("[data-q-live]", quiz);
  const Q_WHO = { q: "Who is it for?", opts: [
    { v: "me", t: "Me", ic: "user" },
    { v: "child", t: "My baby or child", ic: "baby" },
    { v: "care", t: "Someone I care for", ic: "users" }
  ] };
  const Q_WHAT = {
    adult: { q: "What's going on?", opts: [
      { v: "injuries", t: "An injury, pain or strain", ic: "knee" },
      { v: "rehab", t: "Recovering from an operation, or getting stronger", ic: "dumbbell" },
      { v: "womens-health", t: "Pregnancy, after birth or pelvic health", ic: "flower" },
      { v: "chest-physio", t: "Breathing or a chest condition", ic: "lungs" },
      { v: "neuro-rehab", t: "A neurological condition, such as after a stroke", ic: "brain" },
      { v: "neuromuscular", t: "A condition that affects the muscles", ic: "muscle" },
      { v: "unsure", t: "I'm not sure", ic: "info" }
    ] },
    child: { q: "What's going on?", opts: [
      { v: "paediatrics", t: "Movement, milestones or posture", ic: "child" },
      { v: "chest-physio", t: "A chesty baby or breathing", ic: "lungs", alt: "paediatrics" },
      { v: "pee-and-poo-health", t: "Bladder, bowel or toileting", ic: "circledot" },
      { v: "neuro-rehab", t: "A neurological or muscle condition", ic: "brain", alt: "neuromuscular" },
      { v: "unsure", t: "I'm not sure", ic: "info" }
    ] }
  };
  const Q_WHERE = { q: "Where would you like to be seen?", opts: [
    { v: "rooms", t: "In the rooms in Raslouw", ic: "pin" },
    { v: "home", t: "At home", ic: "house" },
    { v: "either", t: "Either is fine", ic: "check" }
  ] };
  const ans = {};
  let at = 0;

  function question(n) {
    if (n === 0) return Q_WHO;
    if (n === 1) return Q_WHAT[ans.who === "child" ? "child" : "adult"];
    return Q_WHERE;
  }
  function progress(n) {
    step.textContent = n < 3 ? "Question " + (n + 1) + " of 3" : "Your suggestion";
    qbar.style.transform = "scaleX(" + Math.min(1, (n) / 3) + ")";
  }
  let moving = false;
  function swap(html, focusSel) {
    const G = window.gsap;
    let didPut = false; moving = true;
    const put = () => {
      if (didPut) return; didPut = true; moving = false;
      body.innerHTML = html;
      if (A.fillPhotos) A.fillPhotos(body);
      const f = $(focusSel, body); if (f) f.focus({ preventScroll: true });
      if (G && !reduced()) G.fromTo(body.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, ease: "expo.out", stagger: .04, clearProps: "opacity,transform" });
    };
    if (G && !reduced() && body.children.length) { G.to(body.children, { opacity: 0, y: -10, duration: .18, ease: "power2.in", onComplete: put }); setTimeout(put, 400); }
    else put();
  }
  function renderQ(n, focus) {
    at = n; progress(n);
    const Q = question(n), key = ["who", "what", "where"][n];
    const html = '<h3 class="sv-q-h" tabindex="-1">' + esc(Q.q) + '</h3>' +
      '<ul class="sv-q-opts">' + Q.opts.map(o => '<li><button type="button" class="sv-q-opt" data-v="' + o.v + '"' + (ans[key] === o.v ? ' aria-current="true"' : '') + '><span class="sv-q-ic">' + A.icon(o.ic) + '</span><span>' + esc(o.t) + '</span></button></li>').join("") + '</ul>' +
      (n > 0 ? '<button type="button" class="sv-q-back" data-back>' + A.icon("arrowL") + ' Back</button>' : '');
    if (focus) swap(html, ".sv-q-h"); else { body.innerHTML = html; }
  }
  function renderResult() {
    at = 3; progress(3);
    const pick = Q_WHAT[ans.who === "child" ? "child" : "adult"].opts.find(o => o.v === ans.what) || {};
    const s = ans.what !== "unsure" ? byId(ans.what) : null;
    const alt = pick.alt ? byId(pick.alt) : null;
    const home = ans.where === "home";
    const book = "book.html?type=" + (home ? "home" : "initial");
    let html;
    if (s) {
      html = '<div class="sv-q-res">' +
        '<div class="ph sv-q-ph" data-photo="' + s.photo + '"></div>' +
        '<div class="sv-q-res-in">' +
          '<span class="eyebrow plain">Start with</span>' +
          '<h3 class="sv-q-h" tabindex="-1">' + esc(NAMES[s.id] || s.title) + '</h3>' +
          '<p>' + esc(s.desc) + '</p>' +
          (alt ? '<p class="sv-q-alt">Also worth a look: <a href="' + alt.url + '">' + esc(alt.title) + '</a></p>' : '') +
          (home ? '<p class="sv-q-alt">Home visits are offered when travelling is hard. <a href="home-visits.html#check">Check your suburb</a></p>' : '') +
        '</div></div>' +
        '<div class="row sv-q-act"><a class="btn" href="' + s.url + '">See the service ' + arrow + '</a><a class="btn btn-ghost" href="' + book + '">Book an assessment</a></div>';
    } else {
      html = '<div class="sv-q-res sv-q-res-plain"><div class="sv-q-res-in">' +
        '<span class="eyebrow plain">Start with</span>' +
        '<h3 class="sv-q-h" tabindex="-1">An initial assessment</h3>' +
        '<p>Not knowing is fine. The first session is an assessment, and Asirah will explain which care suits you. You can also describe what is going on to Ask Physio.</p>' +
        (home ? '<p class="sv-q-alt">Home visits are offered when travelling is hard. <a href="home-visits.html#check">Check your suburb</a></p>' : '') +
        '</div></div>' +
        '<div class="row sv-q-act"><a class="btn" href="' + book + '">Book an assessment</a><button class="btn btn-ghost" type="button" data-open-assistant>Ask Physio</button></div>';
    }
    html += '<button type="button" class="sv-q-back" data-restart>' + A.icon("arrowL") + ' Start again</button>';
    swap(html, ".sv-q-h");
    live.textContent = "Suggestion: " + (s ? (NAMES[s.id] || s.title) : "an initial assessment");
  }

  body.addEventListener("click", e => {
    if (moving) return;
    const o = e.target.closest(".sv-q-opt");
    if (o) {
      const key = ["who", "what", "where"][at]; ans[key] = o.dataset.v;
      if (at === 0) delete ans.what;
      live.textContent = "Answer: " + o.textContent.trim();
      if (at < 2) renderQ(at + 1, true); else renderResult();
      return;
    }
    if (e.target.closest("[data-back]")) { renderQ(Math.max(0, at - 1), true); return; }
    if (e.target.closest("[data-restart]")) { Object.keys(ans).forEach(k => delete ans[k]); renderQ(0, true); }
  });
  renderQ(0, false);
})();
