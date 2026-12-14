/* =====================================================================
   FEATURES: quick search (⌘K / Ctrl K / "/"), "What brings you in?" picker,
   60-second desk reset. Loaded by core.js on every page.
   ===================================================================== */
(function () {
  const A = window.AA, D = A.data;
  if (!A || A.featuresReady) return; A.featuresReady = true;
  const esc = A.esc;

  /* ---------------- quick search ---------------- */
  const PAGES = [
    { t: "Book an assessment", d: "Choose a time online", u: "book.html", i: "calendar" },
    { t: "Home visits", d: "Check your suburb", u: "home-visits.html", i: "home" },
    { t: "Body map", d: "Show where it hurts", u: "body-map.html", i: "pin" },
    { t: "Your first visit", d: "What to bring and expect", u: "first-visit.html", i: "doc" },
    { t: "My Recovery", d: "Your plan between visits", u: "my-recovery.html", i: "plan" },
    { t: "Sign in", d: "Patients and the clinic team", u: "login.html", i: "user" },
    { t: "About Asirah", d: "BSc Physiotherapy (Hons), Wits", u: "about.html", i: "heart" },
    { t: "Contact", d: "238 Lochner Road, Raslouw", u: "contact.html", i: "phone" },
    { t: "Articles", d: "Notes on moving well", u: "articles.html", i: "doc" },
    { t: "FAQ", d: "Answers before you book", u: "faq.html", i: "chat" }
  ];
  const pal = document.createElement("div");
  pal.className = "pal"; pal.setAttribute("role", "dialog"); pal.setAttribute("aria-modal", "true"); pal.setAttribute("aria-label", "Search the site");
  pal.setAttribute("data-lenis-prevent", "");
  pal.innerHTML = '<div class="pal-box"><div class="pal-in">' + A.icon("search") + '<label class="sr-only" for="pal-q">Search</label><input id="pal-q" type="search" placeholder="Search services, questions, pages…" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="pal-list"><kbd>Esc</kbd></div>' +
    '<div class="pal-list" id="pal-list" role="listbox"></div><div class="pal-foot"><span>↑ ↓ to move</span><span>↵ to open</span><span>Ask Physio for anything else</span></div></div>';
  document.body.appendChild(pal);
  const q = pal.querySelector("#pal-q"), list = pal.querySelector(".pal-list");
  let items = [], sel = 0;

  function render() {
    const v = q.value.trim().toLowerCase();
    const m = x => !v || x.toLowerCase().includes(v);
    const svc = D.services.filter(s => m(s.title + " " + s.desc + " " + s.works.join(" "))).slice(0, 6);
    const pg = PAGES.filter(p => m(p.t + " " + p.d)).slice(0, 5);
    const fq = v ? D.faq.filter(f => m(f.q + " " + f.a)).slice(0, 4) : [];
    let h = "", n = 0;
    if (svc.length) h += '<div class="grp">Services</div>' + svc.map(s => '<a role="option" href="' + s.url + '" data-n="' + (n++) + '"><span class="th" style="background-image:url(' + A.photo(s.photo, 120) + ')"></span><span><b>' + esc(s.title) + '</b><small>' + esc(s.desc) + '</small></span><span class="go">↵</span></a>').join("");
    if (pg.length) h += '<div class="grp">Pages</div>' + pg.map(p => '<a role="option" href="' + p.u + '" data-n="' + (n++) + '"><span class="th">' + A.icon(p.i) + '</span><span><b>' + p.t + '</b><small>' + p.d + '</small></span><span class="go">↵</span></a>').join("");
    if (fq.length) h += '<div class="grp">Questions</div>' + fq.map(f => '<a role="option" href="faq.html" data-n="' + (n++) + '"><span class="th">' + A.icon("chat") + '</span><span><b>' + esc(f.q) + '</b><small>' + esc(f.a) + '</small></span><span class="go">↵</span></a>').join("");
    if (v) h += '<div class="grp">Assistant</div><button type="button" role="option" data-n="' + (n++) + '" data-ask="' + esc(q.value) + '"><span class="th">' + A.icon("sparkle") + '</span><span><b>Ask Physio</b><small>“' + esc(q.value) + '”</small></span><span class="go">↵</span></button>';
    list.innerHTML = h || '<p class="pal-empty">Nothing found.</p>';
    items = A.$$("[data-n]", list); sel = 0; mark();
  }
  function mark() { items.forEach((el, i) => el.setAttribute("aria-selected", i === sel ? "true" : "false")); if (items[sel]) items[sel].scrollIntoView({ block: "nearest" }); }
  function openPal() { pal.classList.add("open"); q.value = ""; render(); if (A.lenis) A.lenis.stop(); setTimeout(() => q.focus(), 30); }
  function closePal() { pal.classList.remove("open"); if (A.lenis) A.lenis.start(); }
  A.openSearch = openPal;
  q.addEventListener("input", render);
  q.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
    else if (e.key === "Enter" && items[sel]) { e.preventDefault(); items[sel].click(); }
  });
  list.addEventListener("click", e => { const b = e.target.closest("[data-ask]"); if (b) { closePal(); document.dispatchEvent(new CustomEvent("aa:assistant", { detail: { intent: b.dataset.ask } })); } });
  list.addEventListener("pointermove", e => { const t = e.target.closest("[data-n]"); if (t) { sel = +t.dataset.n; mark(); } });
  pal.addEventListener("click", e => { if (e.target === pal) closePal(); });
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePal() : openPal(); }
    else if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "") && !pal.classList.contains("open")) { e.preventDefault(); openPal(); }
    else if (e.key === "Escape" && pal.classList.contains("open")) closePal();
  });
  document.addEventListener("click", e => { if (e.target.closest("[data-open-search]")) { e.preventDefault(); openPal(); } });

  /* ---------------- "What brings you in?" picker ---------------- */
  A.$$("[data-picker]").forEach(root => {
    const OPTS = [
      { k: "pain", ic: "knee", t: "Pain or an injury", photo: "bands", svc: "injuries", type: "initial", h: "Pain that's stopping you doing what you love.", p: "Acute, chronic, sports or work-related. An assessment finds where it comes from, then hands-on treatment and a plan." },
      { k: "preg", ic: "pelvis", t: "Pregnancy or after birth", photo: "reformer2", svc: "womens-health", type: "womens", h: "Pregnancy, postpartum and pelvic health.", p: "Support through pregnancy, recovery after birth and a confident return to movement. Babies welcome." },
      { k: "baby", ic: "child", t: "My baby or child", photo: "toys", svc: "paediatrics", type: "paeds", h: "Milestones, movement and play.", p: "Paediatric physio from birth, including chest physiotherapy and suctioning for babies, and help with pee and poo." },
      { k: "chest", ic: "lungs", t: "Chest or breathing", photo: "steth", svc: "chest-physio", type: "chest", h: "Clearer lungs, easier breathing.", p: "Clearing secretions, improving areas of lung collapse and reducing the effort of breathing, for babies to adults." },
      { k: "neuro", ic: "brain", t: "Stroke or neurological", photo: "gym", svc: "neuro-rehab", type: "neuro", h: "Balance, mobility and independence.", p: "Rehabilitation for nervous-system conditions, in the rooms or at home across Centurion." },
      { k: "surgery", ic: "muscle", t: "After surgery", photo: "reformer", svc: "rehab", type: "initial", h: "Rehab that grows with you.", p: "Post-operative and musculoskeletal rehabilitation, following your surgeon's guidance, back to full strength." }
    ];
    const tabs = root.querySelector(".pk-tabs"), imgs = root.querySelector(".pk-img"), copy = root.querySelector(".pk-copy");
    tabs.innerHTML = OPTS.map((o, i) => '<button type="button" role="tab" id="pk-' + o.k + '" aria-controls="pk-panel" aria-selected="' + (i ? "false" : "true") + '" tabindex="' + (i ? "-1" : "0") + '"><span class="pk-ic">' + A.icon(o.ic) + '</span><b>' + o.t + '</b><span class="pk-arr" aria-hidden="true">→</span></button>').join("");
    imgs.innerHTML = OPTS.map((o, i) => '<img src="' + A.photo(o.photo, 1400) + '" alt="" loading="' + (i ? "lazy" : "eager") + '"' + (i ? "" : ' class="on"') + ' style="object-position:' + ((A.photos[o.photo] || {}).pos || "center") + '">').join("");
    function show(i, focus) {
      const o = OPTS[i];
      A.$$("button", tabs).forEach((b, j) => { b.setAttribute("aria-selected", j === i ? "true" : "false"); b.tabIndex = j === i ? 0 : -1; if (j === i && focus) b.focus(); });
      A.$$("img", imgs).forEach((im, j) => im.classList.toggle("on", j === i));
      const s = D.services.find(x => x.id === o.svc);
      copy.classList.remove("swap"); void copy.offsetWidth; copy.classList.add("swap");
      copy.setAttribute("aria-labelledby", "pk-" + o.k);
      copy.innerHTML = '<span class="tape">' + esc(s.short) + '</span><h3>' + o.h + '</h3><p>' + o.p + '</p>' +
        '<div class="row"><a class="btn btn-light" href="book.html?type=' + o.type + '">Book this</a><a class="btn btn-ghost" href="' + s.url + '">About ' + esc(s.short.toLowerCase()) + '</a></div>';
    }
    tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(A.$$("button", tabs).indexOf(b)); });
    tabs.addEventListener("keydown", e => {
      const bs = A.$$("button", tabs), cur = bs.indexOf(document.activeElement);
      if (cur < 0) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); show((cur + 1) % bs.length, true); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); show((cur - 1 + bs.length) % bs.length, true); }
    });
    if (!A.isTouch) tabs.addEventListener("pointerover", e => { const b = e.target.closest("button"); if (b && b.getAttribute("aria-selected") !== "true") show(A.$$("button", tabs).indexOf(b)); });
    show(0);
  });

  /* ---------------- 60-second desk reset ---------------- */
  A.$$("[data-reset]").forEach(root => {
    const STEPS = [
      { t: "Sit tall, feet flat", s: 10, cue: "Settle" },
      { t: "Slow breaths: in for 4, out for 4", s: 16, cue: "Breathe" },
      { t: "Gentle shoulder rolls, backwards", s: 12, cue: "Roll" },
      { t: "Chin tucks: slide your head back", s: 10, cue: "Tuck" },
      { t: "Stand up and reach tall", s: 12, cue: "Reach" }
    ];
    const total = STEPS.reduce((a, b) => a + b.s, 0);
    const ol = root.querySelector(".rs-steps"), num = root.querySelector(".rs-mid b"), cue = root.querySelector(".rs-mid span"),
      prg = root.querySelector(".prg"), ball = root.querySelector(".rs-breath"), btn = root.querySelector("[data-reset-go]"), live = root.querySelector("[data-reset-live]");
    const C = 2 * Math.PI * 47; prg.style.strokeDasharray = C; prg.style.strokeDashoffset = C;
    ol.innerHTML = STEPS.map((s, i) => '<li><i>' + (i + 1) + '</i><b>' + s.t + '</b><small>' + s.s + 's</small></li>').join("");
    let timer = null, el = 0, breath = null;
    function stop(done) {
      clearInterval(timer); clearInterval(breath); timer = null; ball.classList.remove("in");
      btn.textContent = done ? "Do it again" : "Start the 60-second reset";
      if (done) { cue.textContent = "Done"; num.textContent = "✓"; live.textContent = "Reset complete. Nicely done."; A.$$("li", ol).forEach(li => { li.classList.remove("now"); li.classList.add("done"); }); }
    }
    function tick() {
      el += 1; const left = Math.max(0, total - el);
      num.textContent = left; prg.style.strokeDashoffset = C * (1 - el / total);
      let acc = 0, idx = 0; for (; idx < STEPS.length; idx++) { acc += STEPS[idx].s; if (el <= acc) break; }
      A.$$("li", ol).forEach((li, i) => { li.classList.toggle("now", i === idx); li.classList.toggle("done", i < idx); });
      if (STEPS[idx] && cue.textContent !== STEPS[idx].cue) { cue.textContent = STEPS[idx].cue; live.textContent = STEPS[idx].t; }
      if (el >= total) stop(true);
    }
    btn.addEventListener("click", () => {
      if (timer) { stop(false); return; }
      el = 0; A.$$("li", ol).forEach(li => li.classList.remove("done", "now"));
      btn.textContent = "Pause"; num.textContent = total; tick();
      timer = setInterval(tick, 1000);
      if (!A.reduced) { ball.classList.add("in"); breath = setInterval(() => ball.classList.toggle("in"), 4000); }
    });
    num.textContent = total;
  });
})();

/* =====================================================================
   Baby milestones  [data-milestones]
   Typical windows (WHO motor-development windows and common guidance).
   General information only; it never says a baby is "behind".
   ===================================================================== */
(function () {
  const A = window.AA; const root = document.querySelector("[data-milestones]"); if (!root || !A) return;
  const M = [
    { k: "head", t: "Holds head up", d: "Lifts and holds the head steady during tummy time and when held upright.", from: 2, to: 4, ic: "baby" },
    { k: "roll", t: "Rolls over", d: "Rolls from tummy to back, then back to tummy.", from: 4, to: 7, ic: "activity" },
    { k: "sit", t: "Sits without support", d: "Sits on the floor without hands for balance for a little while.", from: 4, to: 9, ic: "circledot" },
    { k: "crawl", t: "Crawls or shuffles", d: "Moves across the floor on hands and knees, by bottom-shuffling or commando crawling.", from: 6, to: 13, ic: "hand" },
    { k: "pull", t: "Pulls to stand", d: "Pulls up on furniture and stands holding on.", from: 7, to: 12, ic: "standing" },
    { k: "cruise", t: "Walks holding on", d: "Steps sideways along the couch or walks with hands held.", from: 7, to: 14, ic: "footprints" },
    { k: "stand", t: "Stands alone", d: "Stands without holding on for a few seconds.", from: 7, to: 17, ic: "standing" },
    { k: "walk", t: "Walks alone", d: "Takes independent steps across a room.", from: 8, to: 18, ic: "footprints" }
  ];
  const MAX = 24;
  root.innerHTML =
    '<div class="ms-ctrl"><label for="ms-age">Baby\'s age</label><output id="ms-out" for="ms-age"><b>6</b> months</output>' +
      '<input id="ms-age" type="range" min="0" max="' + MAX + '" step="1" value="6" aria-describedby="ms-tip">' +
      '<p id="ms-tip" class="ms-tip">Born early? Use the age from the due date (corrected age) until about two years.</p></div>' +
    '<div class="ms-chart" aria-hidden="true"><div class="ms-axis">' + Array.from({ length: MAX / 3 + 1 }, (_, i) => '<span style="--x:' + (i * 3 / MAX) + '">' + (i * 3) + 'm</span>').join("") + '</div>' +
      M.map((m, i) => '<div class="ms-row" style="--i:' + i + '"><span class="ms-name">' + m.t + '</span><span class="ms-track"><i class="ms-win" style="--a:' + (m.from / MAX) + ';--b:' + (m.to / MAX) + '"></i></span></div>').join("") +
      '<i class="ms-now"></i></div>' +
    '<div class="ms-cards" aria-live="polite"></div>' +
    '<div class="ms-foot"><p class="ms-note">' + A.icon("info") + '<span>General information, not a diagnosis. If your baby loses a skill they had, or you are worried at any age, speak to your doctor or book a paediatric session.</span></p>' +
      '<a class="btn" href="book.html?type=paeds">Book a paediatric session</a></div>';
  const age = root.querySelector("#ms-age"), out = root.querySelector("#ms-out b"), cards = root.querySelector(".ms-cards"), chart = root.querySelector(".ms-chart");
  function render() {
    const a = +age.value; out.textContent = a; root.querySelector("#ms-out").lastChild.textContent = a === 1 ? " month" : " months";
    chart.style.setProperty("--now", a / MAX);
    age.style.setProperty("--p", (a / MAX * 100) + "%");
    root.querySelectorAll(".ms-row").forEach((r, i) => { const m = M[i]; r.dataset.s = a < m.from ? "later" : a <= m.to ? "now" : "past"; });
    const now = M.filter(m => a >= m.from && a <= m.to), soon = M.filter(m => a < m.from && m.from - a <= 3), ask = M.filter(m => a > m.to);
    const card = (m, cls, lab) => '<article class="ms-card ' + cls + '"><span class="ms-ic">' + A.icon(m.ic) + '</span><div><span class="ms-lab">' + lab + '</span><h3>' + m.t + '</h3><p>' + m.d + '</p><small>Most babies: ' + m.from + '–' + m.to + ' months</small></div></article>';
    let h = now.map(m => card(m, "now", "Happening around now")).join("") + soon.map(m => card(m, "soon", "Coming up")).join("");
    if (!h && a > 18) h = '<article class="ms-card now"><span class="ms-ic">' + A.icon("footprints") + '</span><div><span class="ms-lab">After walking</span><h3>Running, climbing and stairs</h3><p>From here most toddlers work on running, squatting to play, climbing and stairs with a hand held.</p></div></article>';
    if (!h) h = '<article class="ms-card now"><span class="ms-ic">' + A.icon("baby") + '</span><div><span class="ms-lab">The first weeks</span><h3>Tummy time, little and often</h3><p>Short spells of supervised tummy time while awake build the neck and back strength for what comes next.</p></div></article>';
    if (ask.length) h += '<article class="ms-card ask"><span class="ms-ic">' + A.icon("chat") + '</span><div><span class="ms-lab">Worth a chat if not yet</span><h3>' + ask.map(m => m.t).join(", ") + '</h3><p>Most babies have done these by ' + Math.max.apply(null, ask.map(m => m.to)) + ' months. If yours hasn\'t, a play-based assessment can help you understand why and what helps.</p></div></article>';
    cards.innerHTML = h;
  }
  age.addEventListener("input", render); render();
})();

/* =====================================================================
   Desk set-up checker  [data-desk]  + optional move reminders
   ===================================================================== */
(function () {
  const A = window.AA; const root = document.querySelector("[data-desk]"); if (!root || !A) return;
  const Q = [
    { k: "hours", q: "How long do you sit at a screen on a work day?", o: [["lt4", "Under 4 hours"], ["4to7", "4 to 7 hours"], ["gt7", "More than 7 hours"]] },
    { k: "screen", q: "Where is the top of your screen?", o: [["low", "Below eye level, I look down"], ["eye", "About at eye level"], ["high", "Above eye level"], ["laptop", "Laptop screen only"]] },
    { k: "feet", q: "When you sit back, where are your feet?", o: [["flat", "Flat on the floor"], ["dangle", "Dangling or on tiptoe"], ["tucked", "Tucked under the chair"]] },
    { k: "breaks", q: "How often do you get up?", o: [["30", "About every 30 minutes"], ["hour", "About every hour"], ["rare", "Only for lunch or meetings"]] },
    { k: "feel", q: "Where do you notice it most at the end of the day?", o: [["neck", "Neck and shoulders"], ["low", "Lower back"], ["wrist", "Wrists or forearms"], ["none", "Nowhere really"]], multi: true }
  ];
  const ans = {}; let step = 0;
  root.innerHTML = '<div class="dk-card"><div class="dk-top"><span class="dk-count"></span><span class="dk-bar"><i></i></span></div><div class="dk-body" aria-live="polite"></div></div>' +
    '<aside class="dk-side"><div class="ph" data-photo="wall"></div></aside>';
  const body = root.querySelector(".dk-body"), cnt = root.querySelector(".dk-count"), bar = root.querySelector(".dk-bar i");
  if (A.fillPhotos) A.fillPhotos(root);
  function ask() {
    const q = Q[step];
    cnt.textContent = "Question " + (step + 1) + " of " + Q.length; bar.style.width = (step / Q.length * 100) + "%";
    body.innerHTML = '<fieldset><legend class="dk-q">' + q.q + (q.multi ? ' <small>Choose any that apply</small>' : '') + '</legend><div class="dk-opts">' +
      q.o.map(([v, l]) => '<button type="button" class="dk-opt" data-v="' + v + '" aria-pressed="false">' + l + '</button>').join("") + '</div>' +
      '<div class="dk-nav">' + (step ? '<button type="button" class="dk-back">' + A.icon("chevronl") + 'Back</button>' : '<span></span>') +
      (q.multi ? '<button type="button" class="btn dk-next" disabled>See my set-up</button>' : '') + '</div></fieldset>';
    const sel = new Set(ans[q.k] || []);
    body.querySelectorAll(".dk-opt").forEach(b => {
      if (q.multi && sel.has(b.dataset.v)) b.setAttribute("aria-pressed", "true");
      b.addEventListener("click", () => {
        if (!q.multi) { ans[q.k] = b.dataset.v; step++; step < Q.length ? ask() : result(); return; }
        const v = b.dataset.v;
        if (v === "none") sel.clear(); else sel.delete("none");
        sel.has(v) ? sel.delete(v) : sel.add(v);
        body.querySelectorAll(".dk-opt").forEach(x => x.setAttribute("aria-pressed", sel.has(x.dataset.v)));
        ans[q.k] = [...sel]; body.querySelector(".dk-next").disabled = !sel.size;
      });
    });
    const nx = body.querySelector(".dk-next"); if (nx) nx.addEventListener("click", result);
    const bk = body.querySelector(".dk-back"); if (bk) bk.addEventListener("click", () => { step--; ask(); });
    const first = body.querySelector(".dk-opt"); if (first && step) first.focus({ preventScroll: true });
  }
  function result() {
    bar.style.width = "100%"; cnt.textContent = "Your set-up";
    const tips = [];
    if (ans.screen === "low" || ans.screen === "laptop") tips.push(["Raise your screen", ans.screen === "laptop" ? "Put the laptop on a stand or a stack of books and use a separate keyboard and mouse, so the top of the screen sits at eye level." : "Lift the monitor so the top edge is at eye level, about an arm's length away."]);
    else if (ans.screen === "high") tips.push(["Lower your screen", "Bring the top of the screen down to eye level so you aren't tipping your head back."]);
    else tips.push(["Screen height looks right", "Keep the top of the screen at eye level, about an arm's length away."]);
    if (ans.feet === "dangle") tips.push(["Support your feet", "Use a footrest, a box or a sturdy file so your feet rest flat and your knees sit about level with your hips."]);
    else if (ans.feet === "tucked") tips.push(["Bring your feet forward", "Rest your feet flat in front of you, knees roughly over ankles, and sit back into the chair's backrest."]);
    else tips.push(["Feet are well placed", "Keep them flat, and sit back so the chair supports your lower back."]);
    const feel = ans.feel || [];
    if (feel.includes("neck")) tips.push(["Ease your neck and shoulders", "Keep elbows close to your sides and the keyboard near, so your shoulders can drop. Gentle shoulder rolls and chin tucks during breaks help."]);
    if (feel.includes("low")) tips.push(["Look after your lower back", "Use the chair's lumbar support or a small cushion in the curve of your back, and stand up to stretch tall at every break."]);
    if (feel.includes("wrist")) tips.push(["Keep wrists straight", "Lower the keyboard to elbow height, keep the mouse close, and rest your forearms rather than your wrists."]);
    const mins = ans.breaks === "30" ? 30 : ans.hours === "lt4" ? 45 : 30;
    tips.push(["Move every " + mins + " minutes", ans.breaks === "30" ? "You're already moving often. Keep it up: a short walk, a stretch or the stairs all count." : "Stand up, walk to fill your water bottle or do the 60-second desk reset. Changing position often matters more than one perfect posture."]);
    const sore = feel.length && !feel.includes("none");
    body.innerHTML = '<h3 class="dk-q">Here\'s your <em>personal set-up</em>.</h3><ol class="dk-tips">' +
      tips.map(([h, p], i) => '<li style="--i:' + i + '"><span class="dk-n">' + (i + 1) + '</span><div><b>' + h + '</b><p>' + p + '</p></div></li>').join("") + '</ol>' +
      '<div class="dk-remind"><div><b>Move reminder</b><p>A gentle nudge every ' + mins + ' minutes while this tab is open.</p></div><button type="button" class="dk-toggle" role="switch" aria-checked="false"><i></i><span class="sr-only">Remind me to move</span></button></div>' +
      '<div class="dk-actions"><a class="btn" href="index.html#rs-h">Do the 60-second desk reset</a>' + (sore ? '<a class="btn btn-ghost" href="book.html?type=initial">Book an assessment</a>' : '') + '<button type="button" class="dk-back dk-again">' + A.icon("chevronl") + 'Start again</button></div>' +
      '<p class="ms-note">' + A.icon("info") + '<span>General information, not a diagnosis.' + (sore ? ' Pain that keeps coming back is worth having assessed.' : '') + '</span></p>';
    body.querySelector(".dk-again").addEventListener("click", () => { step = 0; for (const k in ans) delete ans[k]; stopRemind(); ask(); });
    const tg = body.querySelector(".dk-toggle");
    if (timer) tg.setAttribute("aria-checked", "true");
    tg.addEventListener("click", () => { if (timer) { stopRemind(); tg.setAttribute("aria-checked", "false"); } else { startRemind(mins); tg.setAttribute("aria-checked", "true"); } });
    if (window.gsap && !A.reduced) gsap.from(body.querySelectorAll(".dk-tips li"), { y: 16, opacity: 0, stagger: .07, duration: .6, ease: "power3.out" });
  }
  let timer = null;
  function nudge() {
    const t = document.createElement("div"); t.className = "dk-toast"; t.setAttribute("role", "status");
    t.innerHTML = A.icon("standing") + '<div><b>Time to move</b><span>Stand up, roll your shoulders and take a few steps.</span></div><button type="button" aria-label="Dismiss">✕</button>';
    document.body.append(t); requestAnimationFrame(() => t.classList.add("in"));
    const close = () => { t.classList.remove("in"); setTimeout(() => t.remove(), 400); };
    t.querySelector("button").addEventListener("click", close); setTimeout(close, 12000);
    if ("Notification" in window && Notification.permission === "granted" && document.hidden) new Notification("Time to move", { body: "Stand up, roll your shoulders and take a few steps." });
  }
  function startRemind(m) {
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    timer = setInterval(nudge, m * 60000);
    const t = document.createElement("div"); t.className = "dk-toast in"; t.setAttribute("role", "status");
    t.innerHTML = A.icon("clock") + '<div><b>Reminder on</b><span>We\'ll nudge you every ' + m + ' minutes while this tab is open.</span></div>';
    document.body.append(t); setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 400); }, 3500);
  }
  function stopRemind() { clearInterval(timer); timer = null; }
  ask();
})();

/* =====================================================================
   Journey timeline  [data-journey]: the line fills with scroll, steps light
   up in turn, and the pinned photo and counter follow the active step
   ===================================================================== */
(function () {
  const A = window.AA; const root = document.querySelector("[data-journey]"); if (!root || !A) return;
  const steps = A.$$(".jr-step", root), pics = A.$$(".jr-frame .ph", root), big = root.querySelector(".jr-big b"), ring = root.querySelector(".jr-ring .p"), fill = root.querySelector(".jr-line i");
  let cur = -1;
  const set = i => {
    if (i === cur) return; cur = i;
    steps.forEach((s, k) => s.classList.toggle("on", k <= i));
    pics.forEach((p, k) => p.classList.toggle("on", k === i));
    if (big) big.textContent = "0" + (i + 1);
    if (ring) ring.style.strokeDashoffset = 289 - 289 * (i + 1) / steps.length;
  };
  if (A.reduced || !window.gsap || !window.ScrollTrigger) { steps.forEach(s => s.classList.add("on")); if (fill) fill.style.transform = "none"; set(0); return; }
  set(0);
  // build after the page's pinned sections exist, so trigger positions include their spacing
  const init = () => {
  gsap.to(fill, { scaleY: 1, ease: "none", scrollTrigger: { trigger: root.querySelector(".jr-steps"), start: "top 55%", end: "bottom 55%", scrub: .6 } });
  steps.forEach((s, k) => ScrollTrigger.create({ trigger: s, start: "top 58%", end: "bottom 58%", onEnter: () => set(k), onEnterBack: () => set(k), onLeaveBack: () => { if (k) set(k - 1); } }));
  steps.forEach(s => gsap.from(s.querySelector(".jr-txt").children, { y: 24, opacity: 0, stagger: .06, duration: .8, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 80%", once: true } }));
  ScrollTrigger.refresh();
  };
  if (document.readyState === "complete") setTimeout(init, 60); else window.addEventListener("load", () => setTimeout(init, 60));
})();
