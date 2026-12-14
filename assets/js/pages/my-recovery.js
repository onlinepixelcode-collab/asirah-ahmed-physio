/* =====================================================================
   MY RECOVERY (public tour page): app preview, exercise player demo,
   pain-log demo, sessions demo, family tabs, FAQ, scroll motion.
   Runs after pages.js and before core.js boots (DOMContentLoaded).
   Everything here is sample data for the demo only.
   ===================================================================== */
(function () {
  const A = window.AA; if (!A) return;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const painWord = n => n === 0 ? "No pain" : n <= 3 ? "Mild" : n <= 6 ? "Moderate" : n <= 8 ? "Severe" : "Very severe";

  /* ---------- small static fills: faces, goniometer ---------- */
  $$("[data-face]").forEach(el => { el.innerHTML = A.painFace(parseFloat(el.dataset.face)); });
  $$("[data-gonio]").forEach(el => { if (A.gonioSVG) el.innerHTML = A.gonioSVG(parseFloat(el.dataset.gonio)); });
  const mpf = $("#mp-faces");
  if (mpf) mpf.innerHTML = [0, 2, 4, 6, 8, 10].map(n => '<span class="' + (n === 2 ? "on" : "") + '">' + A.painFace(n) + '<b>' + n + '</b></span>').join("");

  /* ---------- desktop mock: scale a fixed 1120px canvas into its frame ---------- */
  const screen = $("#mr-screen"), scaleEl = $("#mr-scale");
  function fit() {
    if (!screen || !scaleEl) return;
    const s = screen.clientWidth / 1120;
    scaleEl.style.transform = "scale(" + s + ")";
    screen.style.height = Math.round(scaleEl.offsetHeight * s) + "px";
  }
  fit();
  if ("ResizeObserver" in window && screen) new ResizeObserver(fit).observe(screen); else addEventListener("resize", fit);

  /* ---------- 1. exercise player: heel slide line figure ---------- */
  (function player() {
    const root = $("#mr-player"); if (!root) return;
    const el = id => document.getElementById(id);
    const thigh = el("pl-thigh"), shin = el("pl-shin"), foot = el("pl-foot"), hip = el("pl-hip"), knee = el("pl-knee"), ankle = el("pl-ankle"),
      deg = el("pl-deg"), arc = el("pl-arc"), glow = el("pl-glow"), prog = el("pl-prog"), flip = el("pl-flip"), stateEl = el("pl-state");
    const H = { x: 96, y: 186 }, L1 = 120, L2 = 112;
    const st = { playing: !reduced, speed: 1, mirror: false, t: 0.35 };
    function pose(flex) {
      // flex: knee flexion in degrees (0 = straight). Interior angle = 180 - flex
      const phi = (180 - flex) * Math.PI / 180;
      const d = Math.sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * Math.cos(phi));
      const a = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
      const K = { x: H.x + L1 * Math.cos(a), y: H.y - L1 * Math.sin(a) };
      const F = { x: H.x + d, y: H.y };
      const set = (n, o) => { for (const k in o) n.setAttribute(k, o[k].toFixed ? o[k].toFixed(1) : o[k]); };
      set(thigh, { x1: H.x, y1: H.y, x2: K.x, y2: K.y });
      set(shin, { x1: K.x, y1: K.y, x2: F.x, y2: F.y });
      set(foot, { x1: F.x, y1: F.y, x2: F.x + 16, y2: F.y - 22 });
      set(hip, { cx: H.x, cy: H.y }); set(knee, { cx: K.x, cy: K.y }); set(ankle, { cx: F.x, cy: F.y });
      set(glow, { cx: K.x, cy: K.y });
      // arc around the knee showing the flexion
      const r = 30, ang1 = Math.atan2(H.y - K.y, H.x - K.x), ang0 = ang1 + Math.PI; // extension line continues the thigh
      const ang2 = Math.atan2(F.y - K.y, F.x - K.x);
      const p = a => (K.x + r * Math.cos(a)).toFixed(1) + " " + (K.y + r * Math.sin(a)).toFixed(1);
      arc.setAttribute("d", "M" + p(ang0) + " A" + r + " " + r + " 0 0 1 " + p(ang2));
      set(deg, { x: K.x, y: K.y - 22 });
      deg.textContent = Math.round(flex) + "°";
      deg.setAttribute("transform", st.mirror ? "translate(" + (2 * K.x).toFixed(1) + " 0) scale(-1 1)" : "");
    }
    function frame(t) { // t: 0..1 cycle
      const e = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
      pose(8 + e * 84);
      prog.style.transform = "scaleX(" + t.toFixed(3) + ")";
    }
    let last = 0;
    function loop(now) {
      if (!last) last = now;
      const dt = Math.min(64, now - last); last = now;
      if (st.playing && visible) { st.t = (st.t + dt / 3600 * st.speed) % 1; frame(st.t); }
      requestAnimationFrame(loop);
    }
    let visible = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
    frame(st.t);
    requestAnimationFrame(loop);
    const bPlay = el("pl-play"), bSlow = el("pl-slow"), bMir = el("pl-mirror");
    function ui() {
      bPlay.setAttribute("aria-pressed", st.playing);
      bPlay.querySelector(".pl-ic").innerHTML = A.icon(st.playing ? "pause" : "play");
      bPlay.lastElementChild.textContent = st.playing ? "Pause" : "Play";
      bSlow.setAttribute("aria-pressed", st.speed !== 1);
      bMir.setAttribute("aria-pressed", st.mirror);
      flip.setAttribute("transform", st.mirror ? "translate(400 0) scale(-1 1)" : "");
      stateEl.textContent = (st.playing ? "Playing" : "Paused") + (st.speed !== 1 ? " · 0.5×" : "") + (st.mirror ? " · mirrored" : "");
      frame(st.t);
    }
    bPlay.addEventListener("click", () => { st.playing = !st.playing; ui(); });
    bSlow.addEventListener("click", () => { st.speed = st.speed === 1 ? 0.5 : 1; ui(); });
    bMir.addEventListener("click", () => { st.mirror = !st.mirror; ui(); });
    ui();
  })();

  /* ---------- 2. pain log demo ---------- */
  (function pain() {
    const range = $("#pd-range"); if (!range) return;
    const face = $("#pd-face"), out = $("#pd-out b"), word = $("#pd-word"), svg = $("#pd-svg"), alert = $("#pd-alert"), hint = $("#pd-hint");
    let logs = [6, 5.5, 5, 4.5, 4, 3.5, 3, 2.5];
    const W = 520, Hh = 220, pad = { l: 34, r: 16, t: 16, b: 30 };
    const x = i => pad.l + i * (W - pad.l - pad.r) / (logs.length - 1);
    const y = v => pad.t + (10 - v) / 10 * (Hh - pad.t - pad.b);
    function draw(animate) {
      const pts = logs.map((v, i) => [x(i), y(v)]);
      let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
      for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i], cx = (p0[0] + p1[0]) / 2; d += " C" + cx.toFixed(1) + " " + p0[1].toFixed(1) + " " + cx.toFixed(1) + " " + p1[1].toFixed(1) + " " + p1[0].toFixed(1) + " " + p1[1].toFixed(1); }
      const area = d + " L" + x(logs.length - 1).toFixed(1) + " " + (Hh - pad.b) + " L" + pad.l + " " + (Hh - pad.b) + " Z";
      let grid = "";
      [0, 5, 10].forEach(v => { grid += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g"/><text x="' + (pad.l - 10) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>'; });
      const labels = logs.map((v, i) => '<text x="' + x(i).toFixed(1) + '" y="' + (Hh - 8) + '" text-anchor="middle">' + (i === logs.length - 1 ? "Now" : "−" + (logs.length - 1 - i)) + '</text>').join("");
      const dots = pts.map((p, i) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === pts.length - 1 ? 7 : 4) + '" class="' + (i === pts.length - 1 ? "dot now" : "dot") + '"/>').join("");
      svg.innerHTML = '<title id="pd-svg-t">Pain scores over the last eight logs: ' + logs.join(", ") + '</title>' +
        '<defs><linearGradient id="pdA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD6DD" stop-opacity=".35"/><stop offset="1" stop-color="#7FD6DD" stop-opacity="0"/></linearGradient></defs>' +
        grid + '<path d="' + area + '" fill="url(#pdA)"/><path class="ln" d="' + d + '"/>' + dots + labels;
      if (animate && window.gsap && !reduced) {
        const ln = svg.querySelector(".ln"), len = ln.getTotalLength();
        gsap.fromTo(ln, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.out", onComplete: () => { ln.style.strokeDasharray = ""; } });
        gsap.from(svg.querySelector(".dot.now"), { scale: 0, transformOrigin: "center", duration: .6, ease: "back.out(2.5)", delay: .5 });
      }
      const first = logs[0], latest = logs[logs.length - 1], avg = logs.reduce((a, b) => a + b, 0) / logs.length, ch = latest - first;
      $("#pd-latest").textContent = +latest.toFixed(1);
      $("#pd-avg").textContent = avg.toFixed(1);
      $("#pd-change").textContent = (ch > 0 ? "+" : ch < 0 ? "−" : "") + Math.abs(+ch.toFixed(1));
    }
    function set() {
      const v = +range.value;
      face.innerHTML = A.painFace(v);
      face.style.setProperty("--h", (170 - v * 16) + "");
      out.textContent = v; word.textContent = painWord(v);
      range.style.setProperty("--p", (v * 10) + "%");
      range.setAttribute("aria-valuetext", v + " out of 10, " + painWord(v).toLowerCase());
      alert.hidden = v < 8;
      if (window.gsap && !reduced) gsap.fromTo(face, { scale: .92 }, { scale: 1, duration: .5, ease: "back.out(3)" });
    }
    range.addEventListener("input", set);
    $("#pd-log").addEventListener("click", () => {
      logs = logs.slice(1).concat(+range.value);
      draw(true);
      hint.textContent = "Logged " + range.value + "/10. In the app this goes to your progress chart.";
    });
    set(); draw(false);
    // draw the line when it first scrolls in
    if (window.IntersectionObserver && !reduced) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { draw(true); io.disconnect(); } }, { threshold: .4 }); io.observe(svg); }
  })();

  /* ---------- 3. sessions demo ---------- */
  (function sessions() {
    const list = $("#sx-list"); if (!list) return;
    const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const openDay = d => d.getDay() !== 0;
    const nextOpen = (from, n) => { const d = new Date(from); d.setHours(0, 0, 0, 0); let c = 0; while (c < n) { d.setDate(d.getDate() + 1); if (openDay(d)) c++; } return d; };
    const slotsFor = d => d.getDay() === 6 ? ["09:00", "10:30", "12:00"] : ["09:00", "10:30", "12:00", "14:00", "15:30"];
    const today = new Date();
    const items = [
      { d: nextOpen(today, 2), t: "10:30", type: "In-rooms", where: "238 Lochner Road, Raslouw", c: "rooms" },
      { d: nextOpen(today, 6), t: "14:00", type: "Home visit", where: "At your home", c: "home" },
      { d: nextOpen(today, 11), t: "09:00", type: "In-rooms", where: "238 Lochner Road, Raslouw", c: "rooms" }
    ];
    items.forEach(it => { if (it.d.getDay() === 6 && !slotsFor(it.d).includes(it.t)) it.t = "10:30"; });
    function render() {
      list.innerHTML = items.map((it, i) => '<li class="sx-item ' + it.c + (it.cancelled ? " off" : "") + '" data-k="' + i + '">' +
        '<span class="sx-date"><b class="mono">' + it.d.getDate() + '</b><small>' + MON[it.d.getMonth()] + '</small><em>' + WD[it.d.getDay()] + '</em></span>' +
        '<span class="sx-body"><b>' + esc(it.type) + (it.cancelled ? ' <span class="sx-tag">Cancelled</span>' : it.moved ? ' <span class="sx-tag ok">Moved</span>' : '') + '</b><small><span class="mono">' + it.t + '</span> · ' + esc(it.where) + '</small></span>' +
        '<span class="sx-acts">' + (it.cancelled
          ? '<button type="button" data-a="undo">Undo</button>'
          : '<button type="button" data-a="move" aria-expanded="' + !!it.open + '">Reschedule</button><button type="button" data-a="cancel">Cancel</button>') + '</span>' +
        (it.open && !it.cancelled ? picker(it) : '') + '</li>').join("");
    }
    function picker(it) {
      const days = []; for (let k = 1; days.length < 5; k++) { const d = nextOpen(today, k); days.push(d); }
      const sel = it.pick || null;
      return '<div class="sx-pick"><p>Pick a new day, then a time. Only free times are shown.</p><div class="sx-row" role="group" aria-label="Day">' +
        days.map(d => '<button type="button" data-a="day" data-v="' + d.getTime() + '" aria-pressed="' + (sel && sel.getTime() === d.getTime()) + '">' + WD[d.getDay()] + ' ' + d.getDate() + '</button>').join("") + '</div>' +
        (sel ? '<div class="sx-row" role="group" aria-label="Time">' + slotsFor(sel).filter((t, j) => (sel.getDate() + j) % 3 !== 0).map(t => '<button type="button" data-a="time" data-v="' + t + '">' + t + '</button>').join("") + '</div>' : '') + '</div>';
    }
    list.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const li = b.closest(".sx-item"), i = +li.dataset.k, it = items[i], a = b.dataset.a;
      let focus = null;
      if (a === "move") { it.open = !it.open; it.pick = null; focus = it.open ? '[data-a="day"]' : '[data-a="move"]'; }
      if (a === "cancel") { it.cancelled = true; it.open = false; focus = '[data-a="undo"]'; A.toast && A.toast("Demo only: in the app the practice is told straight away."); }
      if (a === "undo") { it.cancelled = false; focus = '[data-a="cancel"]'; }
      if (a === "day") { it.pick = new Date(+b.dataset.v); focus = '[data-a="time"]'; }
      if (a === "time") { it.d = it.pick; it.t = b.dataset.v; it.open = false; it.moved = true; focus = '[data-a="move"]'; A.toast && A.toast("Moved to " + WD[it.d.getDay()] + " " + it.d.getDate() + " " + MON[it.d.getMonth()] + " at " + it.t + ". Demo only."); }
      render();
      const nli = list.querySelector('[data-k="' + i + '"]');
      if (focus && nli) { const f = nli.querySelector(focus); if (f) f.focus(); }
      if (!reduced && window.gsap && nli && (a === "time" || a === "cancel")) gsap.fromTo(nli, { scale: .98 }, { scale: 1, duration: .5, ease: "back.out(2.5)" });
    });
    render();
  })();

  /* ---------- 5. family tabs ---------- */
  (function family() {
    const tabs = $$(".fam-tabs [role=tab]"); if (!tabs.length) return;
    const P = {
      me: { plan: "Post-op knee: phase 2", week: "Week 4 of 8", goals: ["Less pain", "Better mobility", "Back to running"], metric: 'Knee flexion <b class="mono">92°</b>',
        ex: [["babymat", "Knee mobilisation (heel slides)", "3 × 12"], ["band", "Quad strengthening", "3 × 10"], ["plinth", "Hamstring stretch", "2 × 3"]] },
      kid: { plan: "Little steps: play plan", week: "Week 3 of 6", goals: ["Little steps", "Climb stairs"], metric: 'Stairs climbed <b class="mono">5</b>',
        ex: [["babymat", "Play-based crawl", "5 rounds"], ["balance", "Balance games", "3 × 30 s"], ["ball", "Ball play", "5 minutes"]] }
    };
    const panel = $("#fp");
    function show(key, focus) {
      tabs.forEach(t => { const on = t.dataset.p === key; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); if (on) panel.setAttribute("aria-labelledby", t.id); });
      const p = P[key];
      $("#fp-plan").textContent = p.plan; $("#fp-week").textContent = p.week;
      $("#fp-goals").innerHTML = p.goals.map(g => "<span>" + esc(g) + "</span>").join("");
      $("#fp-list").innerHTML = p.ex.map(e => "<li>" + A.icon(e[0]) + esc(e[1]) + '<small class="mono">' + esc(e[2]) + "</small></li>").join("");
      $("#fp-metric").innerHTML = p.metric;
      panel.classList.toggle("kid", key === "kid");
      if (window.gsap && !reduced) gsap.from(panel.querySelectorAll(".fp-goals span, .fp-list li"), { y: 12, opacity: 0, duration: .45, stagger: .04, ease: "power3.out", clearProps: "all" });
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(t.dataset.p));
      t.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault(); const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]; show(n.dataset.p, true);
      });
    });
  })();

  /* ---------- FAQ: the site's own entry, plus page-specific answers ---------- */
  (function faq() {
    const box = $("#mr-faq"); if (!box) return;
    const fromData = (A.data.faq || []).filter(f => /my recovery/i.test(f.q));
    const own = [
      { q: "How do I get access?", a: "After your first assessment, the practice sets up your account and Asirah adds your plan. You then sign in with your email, and parents can add a child's profile to their own account." },
      { q: "Is the demo real patient data?", a: "No. The demo opens with fictional sample patients and is stored only in this browser. Nothing you do in the demo is booked or sent to the practice." },
      { q: "Do I need to download an app?", a: "No. My Recovery opens in the browser on your phone, tablet or computer. Sign in and your plan is there." },
      { q: "Can I message Asirah about an emergency?", a: "No. Messages are answered during opening hours (Monday to Friday 09:00 to 17:00, Saturday 09:00 to 13:00). In an emergency call 10177 or 112, or go to your nearest emergency unit." },
      { q: "What is Ask Physio?", a: "Ask Physio is the built-in assistant. It answers general questions and helps you find things in My Recovery. It doesn't diagnose; for anything about your own body, message Asirah." },
      { q: "Can I ask for my information to be deleted?", a: "Yes. You can ask the practice to delete your information at any time. The POPIA notice explains how your information is handled." }
    ];
    box.innerHTML = fromData.concat(own).map(f => '<div class="acc-item"><button type="button" aria-expanded="false">' + esc(f.q) + '<span class="pm" aria-hidden="true">+</span></button><div class="acc-panel"><div><p>' + esc(f.a) + '</p></div></div></div>').join("");
    // core.js wires every .acc on boot
  })();

  /* ---------- scroll motion (after core.js boot) ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    fit();
    const G = window.gsap, ST = window.ScrollTrigger;
    if (reduced || !G || !ST) return;
    G.registerPlugin(ST);
    const stage = $("#mr-stage");
    if (stage) {
      const desk = $(".mr-desk", stage), phone = $(".mr-phone", stage);
      G.fromTo(desk, { rotateX: 14, y: 60, scale: .94 }, { rotateX: 0, y: 0, scale: 1, ease: "none", scrollTrigger: { trigger: stage, start: "top bottom", end: "top 25%", scrub: .6 } });
      G.fromTo(phone, { y: 120, rotate: 4 }, { y: -30, rotate: 0, ease: "none", scrollTrigger: { trigger: stage, start: "top bottom", end: "bottom top", scrub: .6 } });
      // bars and band grow, ticks pop once the preview is in view
      const bars = $$(".mk-bar:not(.empty)", stage);
      G.from(bars, { scaleY: 0, transformOrigin: "50% 100%", duration: 1, ease: "expo.out", stagger: .08, scrollTrigger: { trigger: stage, start: "top 70%", once: true } });
      G.from($$(".mk-steps li", stage), { x: -16, opacity: 0, duration: .7, ease: "expo.out", stagger: .07, scrollTrigger: { trigger: stage, start: "top 70%", once: true } });
      G.from($$(".mk-tick, .mp-list .mk-tick", stage), { scale: 0, duration: .6, ease: "back.out(3)", stagger: .1, delay: .4, scrollTrigger: { trigger: stage, start: "top 70%", once: true } });
    }
    const idx = $(".mr-index");
    if (idx) G.from(idx.children, { y: 18, opacity: 0, duration: .7, ease: "expo.out", stagger: .05, scrollTrigger: { trigger: idx, start: "top 92%", once: true }, clearProps: "transform,opacity" });
    // chat bubbles arrive one by one
    const bubs = $$("[data-mx]");
    if (bubs.length) G.from(bubs, { y: 20, opacity: 0, scale: .96, duration: .6, ease: "back.out(1.6)", stagger: .35, scrollTrigger: { trigger: ".mx-chat", start: "top 75%", once: true } });
    // printable sheet settles onto the photo
    const sheet = $(".pr-sheet");
    if (sheet) G.fromTo(sheet, { rotate: 2, y: 80 }, { rotate: -3, y: 0, ease: "none", scrollTrigger: { trigger: ".pr-visual", start: "top bottom", end: "center 45%", scrub: .6 } });
    // privacy table rows
    const rows = $$(".pv-table tbody tr");
    if (rows.length) G.from(rows, { opacity: 0, y: 14, duration: .6, ease: "expo.out", stagger: .06, scrollTrigger: { trigger: ".pv-table", start: "top 80%", once: true }, clearProps: "transform,opacity" });
  });
})();
