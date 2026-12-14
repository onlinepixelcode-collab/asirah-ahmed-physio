/* =====================================================================
   BOOK YOUR VISIT: Service → Where → Date & time → Your details → Confirm.
   Live summary (sticky card on desktop, bottom bar + sheet on phones),
   month calendar, grouped time pills, inline validation, success state,
   .ics, WhatsApp confirm (time and place only), manage a booking.
   Availability + double-booking guard live in AA.store.
   ===================================================================== */
(function () {
  const A = window.AA;
  const D = A.data, S = A.store;
  const $ = A.$, $$ = A.$$;
  const STEPS = 5;
  const NAMES = ["Service", "Where", "Date & time", "Your details", "Confirm"];
  const PLACE = D.practice.address;
  const ADDR = PLACE.line1 + ", " + PLACE.suburb + ", " + PLACE.city + ", " + PLACE.code;
  const WHO = { me: "Me", child: "My child", care: "Someone I care for" };
  const BRING = ["Comfortable clothes you can move in", "Any scans, reports or referral letters", "A list of your medication", "Medical aid details, if you plan to claim"];
  const SVC = {
    initial: { ico: "clipboard", photo: "studio", line: "A first, full look at how you move, and a plan to start." },
    follow: { ico: "activity", photo: "bright", line: "Carry on with your plan and progress your exercises." },
    paeds: { ico: "baby", photo: "toys", line: "Play-based sessions for babies, children and teens." },
    womens: { ico: "flower", photo: "mats", line: "Pregnancy, postpartum and pelvic health." },
    chest: { ico: "wind", photo: "steth", line: "Chest physiotherapy for adults, children and babies." },
    neuro: { ico: "brain", photo: "gym", line: "Balance, mobility and coordination work." },
    home: { ico: "house", photo: "home", line: "A full session at home when travelling is hard." }
  };
  const PHONE_RE = /^(\+?27|0)\d{9}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const DAYS_AHEAD = 60;
  const motionOK = () => !A.reduced && !!window.gsap;

  const st = { step: 1, max: 1, who: "me", type: null, where: null, address: "", suburb: "", date: null, time: null };
  let booked = null, animating = false;

  /* ---------- small helpers ---------- */
  const dt = ds => new Date(ds + "T00:00:00");
  const fmtDay = ds => dt(ds).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" });
  const fmtShort = ds => dt(ds).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
  const norm = s => String(s || "").trim().toLowerCase();
  const knownArea = s => D.homeAreas.find(a => norm(a) === norm(s));
  const typeOf = id => D.appointmentTypes.find(t => t.id === id);
  const mins = () => (typeOf(st.type) || {}).mins || 45;
  const endTime = (t, m) => S.fromMin(S.toMin(t) + m);
  const placeText = b => b.place === "home" ? "Home visit" + (b.suburb ? ", " + b.suburb : "") : "The rooms, " + ADDR;
  const placeShort = b => b.place === "home" ? "a home visit" + (b.suburb ? " in " + b.suburb : "") : "the rooms at " + PLACE.line1 + ", " + PLACE.suburb;
  const cleanPhone = v => String(v || "").replace(/[\s\-().]/g, "");
  const ico = (n, c) => A.icon(n, c || "");
  function icons(root) { $$("[data-ico]", root).forEach(el => { if (!el.firstElementChild) el.innerHTML = A.icon(el.dataset.ico, "ico"); }); }

  /* ---------- step validity (used by rail, summary, jump) ---------- */
  function stepOK(n) {
    if (n === 1) return !!(st.who && st.type);
    if (n === 2) return st.where === "rooms" || (st.where === "home" && !!knownArea(st.suburb) && st.address.trim().length > 3);
    if (n === 3) return !!(st.date && st.time);
    if (n === 4) return detailsErrors(false).length === 0;
    if (n === 5) return !!booked;
    return false;
  }
  const doneCount = () => [1, 2, 3, 4, 5].filter(stepOK).length;

  /* ---------- rail + meter ---------- */
  function rail() {
    $$("#bk-rail li").forEach(li => {
      const s = +li.dataset.s, b = $("button", li);
      const done = s < st.step && stepOK(s), cur = s === st.step, reach = s <= st.max;
      li.classList.toggle("on", cur); li.classList.toggle("done", done && !cur);
      $(".bk-num", li).innerHTML = done && !cur ? ico("check", "ico") : "<b>" + s + "</b>";
      b.disabled = !reach || cur;
      b.setAttribute("aria-label", "Step " + s + ", " + NAMES[s - 1] + (done ? ", done" : cur ? ", current" : reach ? "" : ", not yet available"));
      if (cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    $(".bk-meter").style.setProperty("--v", ((st.step - 1) / (STEPS - 1)).toFixed(3));
    $("#bk-stepcount").textContent = "Step " + st.step + " of " + STEPS + ", " + NAMES[st.step - 1];
    $("#bk-back").hidden = st.step === 1;
    const nx = $("#bk-next");
    nx.innerHTML = st.step === STEPS ? ico("check", "ico") + "Book my visit" : st.step === 4 ? "Review booking" + ico("arrow", "ico") : "Continue" + ico("arrow", "ico");
    nx.classList.toggle("btn-teal", st.step === STEPS);
  }

  /* ---------- live summary ---------- */
  function summary() {
    const t = typeOf(st.type), sv = t && SVC[t.id];
    $("#bk-sum-svc").innerHTML = t
      ? '<span class="bk-sum-thumb"><img src="' + A.photo(sv.photo, 240) + '" alt="" loading="lazy" decoding="async" style="object-position:' + (A.photos[sv.photo] || {}).pos + '"></span><span><small>Service</small><b>' + A.esc(t.label) + '</b><em>' + ico("clock", "ico") + t.mins + ' min</em></span>'
      : '<span class="bk-sum-thumb empty">' + ico("calendar", "ico") + '</span><span><small>Service</small><b class="muted">Not chosen yet</b></span>';
    const where = st.where === "home" ? "Home visit" + (st.suburb ? ", " + st.suburb : "") : st.where === "rooms" ? "The rooms, " + PLACE.line1 : null;
    const rows = [
      ["pin", "Where", where],
      ["calendar", "Date", st.date ? fmtDay(st.date) : null],
      ["clock", "Time", st.time ? st.time + " to " + endTime(st.time, mins()) : null],
      ["activity", "Duration", t ? t.mins + " minutes" : null],
      ["user", "Who", WHO[st.who] + (st.who === "child" && $("#f-cname").value.trim() ? " (" + $("#f-cname").value.trim() + ")" : "")]
    ];
    $("#bk-sum-list").innerHTML = rows.map(r => '<li class="' + (r[2] ? "set" : "") + '"><span class="k">' + ico(r[0], "ico") + r[1] + '</span><b' + (r[1] === "Time" ? ' class="mono"' : '') + '>' + (r[2] ? A.esc(r[2]) : '<span class="muted">-</span>') + '</b></li>').join("");
    const n = doneCount();
    $("#bk-sum-count").textContent = (booked ? 5 : n) + " of 5 steps done";
    $(".bk-sum-meter").style.setProperty("--v", ((booked ? 5 : n) / 5).toFixed(2));
    // phone bar
    const ring = $(".bk-mbar-ring .v"); ring.style.strokeDashoffset = String(100 - (booked ? 100 : n * 20));
    $("#bk-mbar-n").textContent = booked ? "✓" : st.step;
    $("#bk-mbar-k").textContent = booked ? "Booked" : "Step " + st.step + " of 5 · " + NAMES[st.step - 1];
    const bits = [t ? t.label : null, st.date ? fmtShort(st.date) : null, st.time].filter(Boolean);
    $("#bk-mbar-t").textContent = bits.length ? bits.join(" · ") : "Choose a service";
  }
  function refresh() { rail(); summary(); }

  /* ---------- navigation ---------- */
  function go(n, opts) {
    opts = opts || {};
    const from = st.step, oldEl = $('.bk-step[data-step="' + from + '"]'), newEl = $('.bk-step[data-step="' + n + '"]');
    st.step = n; st.max = Math.max(st.max, n);
    clearErrors();
    if (n === 1) renderServices();
    if (n === 2) renderWhere();
    if (n === 3) renderWhen();
    if (n === 5) renderReview();
    refresh();
    const swap = () => { $$(".bk-step").forEach(f => { f.hidden = f !== newEl; }); };
    const after = () => {
      if (opts.focus !== false) {
        const card = $("#bk-card"), top = card.getBoundingClientRect().top;
        if (top < 0 || top > innerHeight * .45) { if (A.lenis) A.lenis.scrollTo(card, { offset: -110, immediate: A.reduced }); else card.scrollIntoView({ block: "start" }); }
        $("legend", newEl).focus({ preventScroll: true });
      }
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    if (!motionOK() || from === n || opts.instant || !oldEl || oldEl.hidden) { swap(); after(); return; }
    const dir = n > from ? 1 : -1;
    animating = true;
    gsap.to(oldEl, { opacity: 0, x: -14 * dir, duration: .16, ease: "power1.in", onComplete: () => {
      gsap.set(oldEl, { clearProps: "opacity,transform" });
      swap(); after();
      gsap.fromTo(newEl, { opacity: 0, x: 18 * dir }, { opacity: 1, x: 0, duration: .34, ease: "power2.out", clearProps: "opacity,transform", onComplete: () => { animating = false; } });
      const kids = $$(".bk-svc, .bk-place, .bk-cal, .bk-times, .bk-fields, .bk-review", newEl);
      if (kids.length) gsap.from(kids, { opacity: 0, y: 8, duration: .4, stagger: .025, ease: "power2.out", clearProps: "opacity,transform" });
    } });
  }
  function next() {
    if (animating) return;
    if (!validate(st.step)) return;
    if (st.step < STEPS) go(st.step + 1); else submit();
  }
  function jump(n) {
    if (n >= st.step) { for (let s = st.step; s < n; s++) { if (!validate(s)) return; } }
    go(n);
  }

  /* ---------- errors ---------- */
  function clearErrors() {
    $$("#bk-form .err").forEach(e => { e.hidden = true; });
    $$("#bk-form [aria-invalid]").forEach(e => e.removeAttribute("aria-invalid"));
    const sum = $(".bk-errsum"); sum.hidden = true; sum.textContent = "";
  }
  function setErr(el, id, msg) {
    const e = $("#" + id); if (!e) return;
    if (msg) e.textContent = msg;
    e.hidden = false; if (el) el.setAttribute("aria-invalid", "true");
  }
  function clearErr(el, id) { const e = $("#" + id); if (e) e.hidden = true; if (el) el.removeAttribute("aria-invalid"); }
  function fail(list) {
    list.forEach(x => setErr(x.el, x.err, x.msg));
    const sum = $(".bk-errsum");
    sum.textContent = list.length === 1 ? "Please fix 1 thing before you continue." : "Please fix " + list.length + " things before you continue.";
    sum.hidden = list.length < 2;
    const first = list[0].el || list[0].focus;
    if (first) first.focus();
  }

  function detailsErrors(withMsgs) {
    const errs = [];
    const nm = $("#f-name"), ph = $("#f-phone"), em = $("#f-email"), c = $("#f-consent");
    if (nm.value.trim().length < 2) errs.push({ el: nm, err: "err-name" });
    if (!PHONE_RE.test(cleanPhone(ph.value))) errs.push({ el: ph, err: "err-phone" });
    if (em.value.trim() && !EMAIL_RE.test(em.value.trim())) errs.push({ el: em, err: "err-email" });
    if (st.who === "child") {
      const cn = $("#f-cname"), ca = $("#f-cage");
      if (!cn.value.trim()) errs.push({ el: cn, err: "err-cname" });
      if (!ca.value.trim()) errs.push({ el: ca, err: "err-cage" });
    }
    if (!c.checked) errs.push({ el: c, err: "err-consent" });
    return errs;
  }

  function validate(n) {
    const errs = [];
    if (n === 1 && !st.type) errs.push({ err: "err-type", focus: $('#bk-services input') });
    if (n === 2) {
      if (!st.where) errs.push({ err: "err-where", focus: $('input[name="where"]:not([disabled])') });
      if (st.where === "home") {
        const ad = $("#f-address"), sb = $("#f-suburb");
        if (!sb.value.trim()) errs.push({ el: sb, err: "err-suburb", msg: "Please add your suburb." });
        else if (!knownArea(sb.value)) errs.push({ el: sb, err: "err-suburb", msg: "We can't confirm home visits in this suburb online. WhatsApp the practice to check, or choose the rooms." });
        if (ad.value.trim().length < 4) errs.push({ el: ad, err: "err-address" });
      }
    }
    if (n === 3 && (!st.date || !st.time)) errs.push({ err: "err-when", msg: st.date ? "Please choose a time." : "Please choose a day, then a time.", focus: $("#bk-slots .bk-pill:not([disabled])") || $("#bk-cal .bk-d[tabindex='0']") });
    if (n === 4) errs.push.apply(errs, detailsErrors(true));
    if (errs.length) { fail(errs); return false; }
    return true;
  }

  /* ---------- 1. service ---------- */
  function renderServices() {
    const list = D.appointmentTypes.filter(t => t.for.includes(st.who));
    if (st.type && !list.some(t => t.id === st.type)) st.type = null;
    $("#bk-services").innerHTML = list.map(t => {
      const sv = SVC[t.id] || SVC.initial, p = A.photos[sv.photo] || {};
      return '<label class="bk-svc"><input type="radio" name="type" value="' + t.id + '"' + (st.type === t.id ? " checked" : "") + '>' +
        '<span class="bk-svc-img"><img src="' + A.photo(sv.photo, 560) + '" alt="" loading="lazy" decoding="async" style="object-position:' + p.pos + '"><span class="bk-svc-ico">' + ico(sv.ico, "ico") + '</span></span>' +
        '<span class="bk-svc-body"><b>' + A.esc(t.label) + '</b><small>' + A.esc(sv.line) + '</small><em>' + ico("clock", "ico") + '<span class="mono">' + t.mins + ' min</span></em></span>' +
        '<span class="bk-tick" aria-hidden="true">' + ico("check", "ico") + '</span></label>';
    }).join("");
    $$("#bk-services input").forEach(r => r.addEventListener("change", () => {
      st.type = r.value; clearErr(null, "err-type");
      if (st.type === "home") { st.where = "home"; }
      else if (st.where === "home" && typeOf(st.type)) { /* keep their place choice */ }
      if (st.date && st.time && !S.isFree(st.date, st.time, mins())) { st.time = null; A.toast("Your time no longer fits this session length. Please choose another."); }
      refresh();
    }));
  }

  /* ---------- 2. where ---------- */
  function renderWhere() {
    const homeOnly = st.type === "home";
    const rooms = $('input[name="where"][value="rooms"]');
    rooms.disabled = homeOnly;
    rooms.closest(".bk-place").classList.toggle("off", homeOnly);
    if (homeOnly) st.where = "home";
    $$('input[name="where"]').forEach(r => { r.checked = r.value === st.where; });
    const note = $("#bk-where-note");
    note.hidden = !homeOnly;
    note.textContent = homeOnly ? "You chose a home visit, so the session will be at your home. To be seen in the rooms, go back and choose another service." : "";
    $("#bk-home").hidden = st.where !== "home";
  }
  function suburbMsg() {
    const v = $("#f-suburb").value, m = $("#bk-suburb-msg");
    st.suburb = knownArea(v) || v.trim();
    if (!v.trim()) { m.innerHTML = ""; m.className = "bk-suburb-msg"; }
    else if (knownArea(v)) { m.innerHTML = ico("check", "ico") + "Yes, Asirah visits " + A.esc(knownArea(v)) + "."; m.className = "bk-suburb-msg ok"; clearErr($("#f-suburb"), "err-suburb"); }
    else if (v.trim().length >= 3) { m.innerHTML = ico("info", "ico") + '<span>Not on the list yet. <a href="' + A.waLink("Hi, do you do home visits in " + v.trim() + "?") + '" target="_blank" rel="noopener">WhatsApp to check</a> or choose the rooms.</span>'; m.className = "bk-suburb-msg maybe"; }
    else { m.innerHTML = ""; m.className = "bk-suburb-msg"; }
    summary();
  }

  /* ---------- 3. calendar + time pills (shared with Manage) ---------- */
  function picker(calEl, slotsEl, opts) {
    // opts: { mins, get(), set(date,time), current:{date,time}, label }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayS = S.ymd(today), lastS = S.ymd(S.addDays(today, DAYS_AHEAD));
    const free = ds => { if (ds < todayS || ds > lastS) return 0; return S.slots(ds, opts.mins).filter(s => s.free).length; };
    const isOpenDay = ds => !!D.hours[dt(ds).getDay()].open;
    const firstFree = () => { for (let i = 0; i <= DAYS_AHEAD; i++) { const ds = S.ymd(S.addDays(today, i)); if (free(ds)) return ds; } return null; };
    const sel0 = opts.get();
    const startDs = sel0.date || firstFree() || todayS;
    let view = new Date(dt(startDs).getFullYear(), dt(startDs).getMonth(), 1);
    const minView = new Date(today.getFullYear(), today.getMonth(), 1);
    const maxD = dt(lastS), maxView = new Date(maxD.getFullYear(), maxD.getMonth(), 1);
    let focusDs = null;

    function draw(keepFocus) {
      const sel = opts.get();
      const y = view.getFullYear(), m = view.getMonth();
      const first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, nDays = new Date(y, m + 1, 0).getDate();
      const monthLbl = first.toLocaleDateString("en-ZA", { month: "long", year: "numeric" });
      const nf = firstFree();
      let cells = "";
      for (let i = 0; i < lead; i++) cells += '<span class="bk-d pad" aria-hidden="true"></span>';
      const days = [];
      for (let d = 1; d <= nDays; d++) days.push(S.ymd(new Date(y, m, d)));
      // roving tabindex target: selected → first free in month → today
      const freeMap = {}; days.forEach(ds => { freeMap[ds] = free(ds); });
      let tabDs = focusDs && days.includes(focusDs) && freeMap[focusDs] ? focusDs : sel.date && days.includes(sel.date) && freeMap[sel.date] ? sel.date : days.find(ds => freeMap[ds]) || null;
      days.forEach(ds => {
        const n = freeMap[ds], open = isOpenDay(ds), past = ds < todayS, isToday = ds === todayS, on = sel.date === ds, cur = opts.current && opts.current.date === ds;
        const state = past ? "past" : ds > lastS ? "not open for booking yet" : !open ? "closed" : n ? n + (n === 1 ? " time free" : " times free") : "fully booked";
        const lbl = fmtDay(ds) + (isToday ? ", today" : "") + ", " + state + (on ? ", selected" : "") + (cur ? ", your current day" : "");
        cells += '<button type="button" class="bk-d' + (isToday ? " today" : "") + (on ? " on" : "") + (cur ? " cur" : "") + (n ? " free" : "") + '" data-d="' + ds + '"' + (n ? "" : " disabled") + ' aria-pressed="' + on + '" aria-label="' + lbl + '" tabindex="' + (ds === tabDs ? 0 : -1) + '"><span>' + dt(ds).getDate() + '</span>' + (n ? '<i aria-hidden="true"></i>' : '') + '</button>';
      });
      calEl.innerHTML =
        '<div class="bk-cal-head"><p class="bk-cal-m" aria-live="polite">' + monthLbl + '</p>' +
        '<div class="bk-cal-nav"><button type="button" class="bk-cal-btn" data-nav="-1" aria-label="Previous month"' + (view <= minView ? " disabled" : "") + '>' + ico("chevronl", "ico") + '</button>' +
        '<button type="button" class="bk-cal-btn" data-nav="1" aria-label="Next month"' + (view >= maxView ? " disabled" : "") + '>' + ico("chevron", "ico") + '</button></div></div>' +
        '<div class="bk-cal-dow" aria-hidden="true"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>' +
        '<div class="bk-cal-grid" role="group" aria-label="' + monthLbl + ', choose a day">' + cells + '</div>' +
        '<div class="bk-cal-foot"><span class="lg"><i class="lg-free"></i>Available</span><span class="lg"><i class="lg-today"></i>Today</span><span class="lg"><i class="lg-off"></i>Closed or full</span>' +
        (nf && nf !== sel.date ? '<button type="button" class="bk-next-free" data-d="' + nf + '">Next available: ' + fmtShort(nf) + '</button>' : '') + '</div>';
      $$("[data-nav]", calEl).forEach(b => b.addEventListener("click", () => { view = new Date(view.getFullYear(), view.getMonth() + (+b.dataset.nav), 1); focusDs = null; draw(); const nb = $('[data-nav="' + b.dataset.nav + '"]', calEl); if (nb && !nb.disabled) nb.focus(); else { const t = $(".bk-d[tabindex='0']", calEl); if (t) t.focus(); } }));
      $$(".bk-d[data-d]", calEl).forEach(b => {
        b.addEventListener("click", () => pickDay(b.dataset.d, true));
        b.addEventListener("keydown", keyNav);
      });
      const nfb = $(".bk-next-free", calEl); if (nfb) nfb.addEventListener("click", () => { const d0 = dt(nfb.dataset.d); view = new Date(d0.getFullYear(), d0.getMonth(), 1); pickDay(nfb.dataset.d, true); });
      if (keepFocus && focusDs) { const f = $('.bk-d[data-d="' + focusDs + '"]', calEl); if (f) f.focus(); }
      drawSlots();
    }
    function pickDay(ds, moveFocus) {
      const sel = opts.get();
      opts.set(ds, sel.date === ds ? sel.time : null);
      focusDs = ds; draw(true);
      if (moveFocus && window.matchMedia("(max-width: 960px)").matches) { const h = $(".bk-times-h", slotsEl); if (h && h.scrollIntoView) h.scrollIntoView({ block: "nearest", behavior: A.reduced ? "auto" : "smooth" }); }
    }
    function keyNav(e) {
      const map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault(); const all = $$(".bk-d[data-d]:not([disabled])", calEl); const t = e.key === "Home" ? all[0] : all[all.length - 1]; if (t) { focusDs = t.dataset.d; move(t); } return;
      }
      if (!(e.key in map)) return;
      e.preventDefault();
      let d = dt(e.currentTarget.dataset.d);
      for (let i = 0; i < 62; i++) {
        d = S.addDays(d, map[e.key]); const ds = S.ymd(d);
        if (ds < todayS || ds > lastS) return;
        if (free(ds)) {
          focusDs = ds;
          if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) { view = new Date(d.getFullYear(), d.getMonth(), 1); draw(true); }
          else move($('.bk-d[data-d="' + ds + '"]', calEl));
          return;
        }
        if (Math.abs(map[e.key]) === 7 && i > 8) return;
      }
    }
    function move(btn) { $$(".bk-d[data-d]", calEl).forEach(b => b.setAttribute("tabindex", b === btn ? "0" : "-1")); btn.focus(); }
    function drawSlots() {
      const sel = opts.get();
      if (!sel.date) { slotsEl.innerHTML = '<div class="bk-times-empty">' + ico("calendar", "ico") + '<p><b>Choose a day</b><br>Free times for that day appear here.</p></div>'; return; }
      const list = S.slots(sel.date, opts.mins);
      const cur = opts.current;
      const pill = s => {
        const isCur = cur && cur.date === sel.date && cur.time === s.time, on = sel.time === s.time;
        return '<button type="button" class="bk-pill' + (on ? " on" : "") + (isCur ? " cur" : "") + '" data-t="' + s.time + '"' + (s.free ? "" : " disabled") + ' aria-pressed="' + on + '"><span class="mono">' + s.time + '</span>' + (isCur ? '<span class="sr-only">, your current time</span>' : s.free ? "" : '<span class="sr-only">, taken</span>') + '</button>';
      };
      const am = list.filter(s => S.toMin(s.time) < 720), pm = list.filter(s => S.toMin(s.time) >= 720);
      const grp = (lbl, icn, arr) => arr.length ? '<div class="bk-tgrp" role="group" aria-label="' + lbl + '"><p class="bk-tgrp-h">' + ico(icn, "ico") + lbl + '<span>' + arr.filter(s => s.free).length + ' free</span></p><div class="bk-pills">' + arr.map(pill).join("") + '</div></div>' : "";
      const nFree = list.filter(s => s.free).length;
      slotsEl.innerHTML = '<p class="bk-times-h"><b>' + fmtDay(sel.date) + '</b><span>' + (opts.label || (opts.mins + " min session")) + '</span></p>' +
        (nFree ? grp("Morning", "sun", am) + grp("Afternoon", "moon", pm) + '<p class="bk-times-key"><span class="k-taken"></span>Taken times are crossed out</p>'
          : '<div class="bk-times-empty"><p>No times left on this day. Please choose another.</p></div>');
      $$(".bk-pill:not([disabled])", slotsEl).forEach(b => b.addEventListener("click", () => {
        opts.set(sel.date, b.dataset.t); drawSlots();
        const again = $('[data-t="' + b.dataset.t + '"]', slotsEl); if (again) again.focus();
      }));
    }
    draw();
    return { draw, drawSlots };
  }

  let mainPicker = null;
  function renderWhen() {
    const t = typeOf(st.type);
    mainPicker = picker($("#bk-cal"), $("#bk-slots"), {
      mins: mins(),
      label: (t ? t.label + " · " : "") + mins() + " min" + (st.where === "home" ? " · at home" : " · in the rooms"),
      get: () => ({ date: st.date, time: st.time }),
      set: (d, tm) => { st.date = d; st.time = tm; if (tm) clearErr(null, "err-when"); refresh(); }
    });
  }

  /* ---------- 4. details: inline validation ---------- */
  function bindDetails() {
    const live = (id, check, err) => {
      const el = $("#" + id);
      el.addEventListener("blur", () => { if (!el.value.trim() && id !== "f-email") return; const bad = check(el); if (bad) setErr(el, err); else clearErr(el, err); summary(); });
      el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true" && !check(el)) clearErr(el, err); summary(); });
    };
    live("f-name", el => el.value.trim().length < 2, "err-name");
    live("f-phone", el => !PHONE_RE.test(cleanPhone(el.value)), "err-phone");
    live("f-email", el => !!el.value.trim() && !EMAIL_RE.test(el.value.trim()), "err-email");
    live("f-cname", el => !el.value.trim(), "err-cname");
    live("f-cage", el => !el.value.trim(), "err-cage");
    $("#f-consent").addEventListener("change", e => { if (e.target.checked) clearErr(e.target, "err-consent"); summary(); });
    $("#f-notes").addEventListener("input", e => { $("#notes-count").textContent = e.target.value.length; });
  }

  /* ---------- 5. review ---------- */
  function renderReview() {
    const t = typeOf(st.type), sv = SVC[t.id];
    const ph = cleanPhone($("#f-phone").value);
    const rows = [
      [1, "Service", t.label + " · " + t.mins + " min"],
      [2, "Where", st.where === "home" ? "Home visit, " + $("#f-address").value.trim() + ", " + st.suburb : "The rooms, " + ADDR],
      [3, "Date and time", fmtDay(st.date) + " at " + st.time + " to " + endTime(st.time, t.mins)],
      [4, "Who", WHO[st.who] + (st.who === "child" ? ": " + $("#f-cname").value.trim() + ", " + $("#f-cage").value.trim() : "")],
      [4, "Contact", $("#f-name").value.trim() + " · " + ph + ($("#f-email").value.trim() ? " · " + $("#f-email").value.trim() : "")],
      [4, "Visit", ($('input[name="first"]:checked').value === "yes" ? "First visit" : "Been before") + " · " + ($('input[name="aid"]:checked').value === "yes" ? "Claiming from medical aid" : "Not claiming from medical aid")]
    ];
    const notes = $("#f-notes").value.trim();
    if (notes) rows.push([4, "For the day", notes]);
    $("#bk-review").innerHTML =
      '<div class="bk-review-hero"><span class="bk-review-img"><img src="' + A.photo(sv.photo, 480) + '" alt="" decoding="async" style="object-position:' + A.photos[sv.photo].pos + '"></span>' +
      '<div><small>' + fmtDay(st.date) + '</small><b>' + A.esc(t.label) + '</b><span class="mono">' + st.time + ' to ' + endTime(st.time, t.mins) + '</span></div></div>' +
      '<dl class="bk-review-list">' + rows.map(r => '<div><dt>' + r[1] + '</dt><dd>' + A.esc(r[2]) + '</dd><button type="button" class="bk-edit" data-go="' + r[0] + '" aria-label="Edit ' + r[1].toLowerCase() + '">Edit</button></div>').join("") + '</dl>';
    $$("#bk-review [data-go]").forEach(b => b.addEventListener("click", () => go(+b.dataset.go)));
  }

  /* ---------- submit ---------- */
  function submit() {
    const data = {
      type: st.type, date: st.date, time: st.time, place: st.where, who: st.who,
      name: $("#f-name").value.trim(), phone: cleanPhone($("#f-phone").value), email: $("#f-email").value.trim() || null,
      firstVisit: $('input[name="first"]:checked').value === "yes",
      medicalAid: $('input[name="aid"]:checked').value === "yes",
      dayNotes: $("#f-notes").value.trim() || null,
      reminders: $("#f-remind").checked, consent: true, consentAt: Date.now(), source: "website"
    };
    if (st.where === "home") { data.address = $("#f-address").value.trim(); data.suburb = st.suburb; }
    if (st.who === "child") { data.childName = $("#f-cname").value.trim(); data.childAge = $("#f-cage").value.trim(); }
    const btn = $("#bk-next"); btn.disabled = true;
    const res = S.book(data);
    btn.disabled = false;
    if (!res.ok) {
      st.time = null;
      go(3);
      setTimeout(() => fail([{ err: "err-when", msg: res.error, focus: $("#bk-slots .bk-pill:not([disabled])") }]), motionOK() ? 560 : 0);
      A.toast(res.error);
      return;
    }
    booked = res.booking;
    showDone();
  }

  function summaryRows(b) {
    const t = typeOf(b.type);
    const rows = [["Service", t.label + " · " + b.mins + " min"], ["Day", fmtDay(b.date)], ["Time", b.time + " to " + endTime(b.time, b.mins)], ["Place", placeText(b)]];
    if (b.childName) rows.push(["For", b.childName]);
    if (b.ref) rows.push(["Reference", b.ref]);
    return rows.map(r => '<div><dt>' + r[0] + '</dt><dd' + (r[0] === "Time" || r[0] === "Reference" ? ' class="mono"' : '') + '>' + A.esc(r[1]) + '</dd></div>').join("");
  }
  const waConfirm = b => A.waLink("Hi, I've booked online (ref " + b.ref + "): " + fmtDay(b.date) + " at " + b.time + ", " + placeShort(b) + ". Please confirm.");

  function showDone() {
    $("#bk-form").hidden = true;
    $(".bk-rail-wrap").hidden = true;
    const d = $("#bk-done"); d.hidden = false;
    $("#bk-ref").textContent = booked.ref;
    $("#bk-summary").innerHTML = summaryRows(Object.assign({}, booked, { ref: null }));
    $("#bk-wa-confirm").href = waConfirm(booked);
    d.classList.remove("draw"); void d.offsetWidth; d.classList.add("draw");
    if (motionOK()) gsap.from($$(".bk-kicker, .bk-done-h, .bk-done-lead, .bk-ref, .bk-summary, .bk-done-actions, .form-note", d), { opacity: 0, y: 12, duration: .6, stagger: .06, delay: .45, ease: "power2.out", clearProps: "opacity,transform" });
    if (A.lenis) A.lenis.scrollTo($("#bk-card"), { offset: -110, immediate: A.reduced }); else $("#bk-card").scrollIntoView();
    d.focus({ preventScroll: true });
    renderPreview(booked);
    $("#bk-preview").hidden = false;
    sheet(false);
    refresh();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  function reset() {
    Object.assign(st, { step: 1, max: 1, who: "me", type: null, where: null, address: "", suburb: "", date: null, time: null });
    booked = null;
    $("#bk-form").reset(); $("#bk-form").hidden = false; $(".bk-rail-wrap").hidden = false;
    $("#bk-done").hidden = true; $("#bk-preview").hidden = true; $("#bk-home").hidden = true; $("#bk-child").hidden = true;
    $("#bk-suburb-msg").innerHTML = ""; $("#notes-count").textContent = "0";
    $$(".bk-step").forEach(f => { f.hidden = f.dataset.step !== "1"; });
    go(1, { instant: true });
  }

  /* ---------- .ics (time and place only) ---------- */
  function ics(b) {
    const start = new Date(b.date + "T" + b.time + ":00+02:00"); // SAST, no daylight saving
    const end = new Date(start.getTime() + b.mins * 60000);
    const f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const esc = s => String(s).replace(/([,;\\])/g, "\\$1");
    const loc = b.place === "home" ? "Home visit" + (b.suburb ? ", " + b.suburb : "") : ADDR;
    const body = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Asirah Ahmed Physiotherapy//Booking//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT", "UID:" + b.ref + "@asirahahmedphysio", "DTSTAMP:" + f(new Date()), "DTSTART:" + f(start), "DTEND:" + f(end),
      "SUMMARY:" + esc("Appointment: Asirah Ahmed Physiotherapy"), "LOCATION:" + esc(loc),
      "DESCRIPTION:" + esc("Reference " + b.ref + ". To move or cancel, WhatsApp " + D.practice.phone + "."),
      "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:" + esc("Physiotherapy appointment"), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "asirah-ahmed-physio-" + b.ref + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    A.toast("Calendar file saved. Open it to add the visit.");
  }

  /* ---------- message preview ---------- */
  function renderPreview(b) {
    const first = (b.name || "").split(" ")[0] || "there";
    const day = fmtDay(b.date);
    const where = b.place === "home" ? "At your home" + (b.suburb ? " in " + b.suburb : "") : ADDR;
    const manageUrl = "book.html?ref=" + encodeURIComponent(b.ref) + "#manage";
    $("#pv-mail").innerHTML =
      '<div class="pv-bar"><span></span><span></span><span></span><small>Email preview</small></div>' +
      '<div class="pv-meta"><p><b>From</b> Asirah Ahmed Physiotherapy</p><p><b>Subject</b> Your visit is booked: ' + A.esc(day) + ' at ' + b.time + '</p></div>' +
      '<div class="pv-body">' +
      '<div class="pv-brand">' + (A.monogram ? A.monogram({ id: "pv" }) : "") + '<span>MOVE · HEAL · THRIVE</span></div>' +
      '<h3>Hi ' + A.esc(first) + ', your visit is booked.</h3>' +
      '<div class="pv-when"><div><small>Day</small><b>' + A.esc(day) + '</b></div><div><small>Time</small><b class="mono">' + b.time + '</b></div><div><small>Place</small><b>' + A.esc(where) + '</b></div></div>' +
      '<p class="pv-k">What to bring</p><ul>' + BRING.map(x => '<li>' + x + '</li>').join("") + '</ul>' +
      '<div class="pv-btns"><a href="' + manageUrl + '">Reschedule</a><a href="' + manageUrl + '">Cancel</a></div>' +
      '<p class="pv-small">Reference <span class="mono">' + b.ref + '</span> · ' + D.practice.phone + ' · ' + D.practice.email + '</p>' +
      '</div>';
    $("#pv-wa").innerHTML =
      '<div class="pv-wa-top">' + ico("whatsapp", "ico") + '<b>Asirah Ahmed Physiotherapy</b><small>WhatsApp preview</small></div>' +
      '<div class="pv-bubble">Hi ' + A.esc(first) + ', your visit is booked.<br><br><b>Day:</b> ' + A.esc(day) + '<br><b>Time:</b> ' + b.time + '<br><b>Place:</b> ' + A.esc(where) + '<br><br>Please bring comfortable clothes, any scans or letters, your medication list and medical aid details.<br><br>Need to change it? Reply here or use: <u>' + A.esc(manageUrl) + '</u><br>Ref ' + b.ref + '<span class="pv-time mono">' + new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" }) + '</span></div>' +
      '<p class="pv-small">Reminders go out 24 hours and 2 hours before, if you asked for them.</p>';
  }

  /* ---------- manage a booking ---------- */
  let manageFind = null;
  function manage() {
    const form = $("#mg-find"), input = $("#mg-ref"), err = $("#mg-err"), out = $("#mg-result");
    let cur = null, pick = { date: null, time: null };
    function showErr(m) { err.textContent = m; err.hidden = !m; if (m) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); if (m) input.focus(); }
    function card(msg) {
      out.hidden = false;
      out.innerHTML = (msg ? '<p class="mg-msg" role="status">' + msg + '</p>' : '') +
        '<dl class="bk-summary">' + summaryRows(cur) + '</dl>' +
        '<div class="row"><button type="button" class="btn btn-teal btn-sm" id="mg-move">' + ico("calendar", "ico") + 'Reschedule</button><button type="button" class="btn btn-ghost btn-sm" id="mg-cancel">Cancel visit</button></div>' +
        '<div id="mg-panel"></div>';
      $("#mg-move").addEventListener("click", moveUI);
      $("#mg-cancel").addEventListener("click", cancelUI);
    }
    function moveUI() {
      pick = { date: null, time: null };
      const p = $("#mg-panel");
      p.innerHTML = '<h3 class="h4 mg-h">Pick a new day and time</h3><div class="bk-when"><div class="bk-cal" id="mg-cal"></div><div class="bk-times" id="mg-slots"></div></div><div class="row"><button type="button" class="btn btn-sm" id="mg-save">Move my visit</button><span class="err" id="mg-perr" hidden role="alert"></span></div>';
      picker($("#mg-cal"), $("#mg-slots"), { mins: cur.mins, label: cur.mins + " min", current: { date: cur.date, time: cur.time }, get: () => pick, set: (d, t) => { pick.date = d; pick.time = t; } });
      $("#mg-save").addEventListener("click", () => {
        const pe = $("#mg-perr");
        if (!pick.date || !pick.time) { pe.textContent = "Please choose a day and a time."; pe.hidden = false; return; }
        const r = S.reschedule(cur.id, pick.date, pick.time);
        if (!r.ok) { pe.textContent = r.error; pe.hidden = false; return; }
        cur = r.booking; card("Moved. Your visit is now " + fmtDay(cur.date) + " at " + cur.time + ".");
        A.toast("Your visit has been moved.");
      });
      const f = $("#mg-cal .bk-d[tabindex='0']"); if (f) f.focus();
    }
    function cancelUI() {
      const p = $("#mg-panel");
      p.innerHTML = '<div class="mg-confirm"><p>Cancel your visit on <b>' + A.esc(fmtDay(cur.date)) + '</b> at <b class="mono">' + cur.time + '</b>? The time will open up for someone else.</p><div class="row"><button type="button" class="btn btn-tape btn-sm" id="mg-yes">Yes, cancel it</button><button type="button" class="btn btn-ghost btn-sm" id="mg-no">Keep my visit</button></div></div>';
      $("#mg-yes").focus();
      $("#mg-no").addEventListener("click", () => { p.innerHTML = ""; $("#mg-cancel").focus(); });
      $("#mg-yes").addEventListener("click", () => {
        const r = S.cancel(cur.id);
        if (!r.ok) { A.toast(r.error); return; }
        out.innerHTML = '<p class="mg-msg" role="status" tabindex="-1">Your visit (' + A.esc(cur.ref) + ') is cancelled. <a href="#book" class="link-arrow">Book a new time</a></p>';
        $(".mg-msg", out).focus(); cur = null;
      });
    }
    function find(v) {
      v = String(v || "").trim();
      if (!v) { showErr("Please enter your booking reference."); out.hidden = true; return; }
      const b = S.findBooking(v.toUpperCase().startsWith("AA-") ? v : "AA-" + v);
      if (!b) { showErr("We couldn't find an active booking with that reference. Check it, or WhatsApp " + D.practice.phone + "."); out.hidden = true; return; }
      showErr(""); cur = b; card();
    }
    form.addEventListener("submit", e => { e.preventDefault(); find(input.value); });
    manageFind = ref => { input.value = ref; find(ref); };
    const ref = new URLSearchParams(location.search).get("ref");
    if (ref) { input.value = ref; find(ref); }
  }

  /* ---------- phone: summary sheet ---------- */
  function sheet(open) {
    const btn = $("#bk-mbar-btn");
    document.body.classList.toggle("bk-sheet-open", open);
    btn.setAttribute("aria-expanded", String(open));
    $("#bk-scrim").hidden = !open;
    if (open) { const c = $("#bk-sum-close"); if (c) c.focus(); }
  }
  function mobileBar() {
    const bar = $("#bk-mbar");
    $("#bk-mbar-btn").addEventListener("click", () => sheet(!document.body.classList.contains("bk-sheet-open")));
    $("#bk-sum-close").addEventListener("click", () => { sheet(false); $("#bk-mbar-btn").focus(); });
    $("#bk-scrim").addEventListener("click", () => sheet(false));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("bk-sheet-open")) { sheet(false); $("#bk-mbar-btn").focus(); } });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => es.forEach(en => { bar.classList.toggle("show", en.isIntersecting); if (!en.isIntersecting) sheet(false); }), { rootMargin: "-20% 0px -35% 0px" }).observe($("#book"));
    } else bar.classList.add("show");
  }

  /* ---------- motion (page level) ---------- */
  function motion() {
    if (!motionOK()) return;
    A.heroIn("#bk-title");
    gsap.from(".bk-hero-photo", { opacity: 0, scale: .97, duration: 1.2, ease: "power2.out", clearProps: "opacity,transform" });
    gsap.from([".bk-flow", ".bk-aside"], { opacity: 0, y: 24, duration: .9, delay: .2, stagger: .1, ease: "power2.out", clearProps: "opacity,transform" });
    if (window.ScrollTrigger) {
      gsap.from("#bring-list li", { opacity: 0, y: 24, duration: .8, stagger: .08, ease: "power2.out", clearProps: "opacity,transform", scrollTrigger: { trigger: "#bring-list", start: "top 88%" } });
      gsap.from(".bm-card", { opacity: 0, y: 24, duration: .8, ease: "power2.out", clearProps: "opacity,transform", scrollTrigger: { trigger: "#manage", start: "top 88%" } });
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    icons(document);
    $("#bk-addr").textContent = ADDR;
    $("#bk-hero-addr").textContent = PLACE.line1 + ", " + PLACE.suburb + ", " + PLACE.city;
    $$(".bk-place-img[data-img]").forEach(el => { const k = el.dataset.img; el.innerHTML = '<img src="' + A.photo(k, 640) + '" alt="" loading="lazy" decoding="async" style="object-position:' + A.photos[k].pos + '">'; });
    $("#bk-areas").innerHTML = D.homeAreas.map(a => '<option value="' + A.esc(a) + '">').join("");
    $("#bk-area-list").textContent = D.homeAreas.join(", ") + ".";
    $("#bk-wa").href = A.waLink("Hi, I'd like some help choosing a physiotherapy appointment.");

    // who → filters services; child fields
    $$('input[name="who"]').forEach(r => r.addEventListener("change", () => {
      st.who = r.value; $("#bk-child").hidden = st.who !== "child"; renderServices(); refresh();
    }));
    $$('input[name="where"]').forEach(r => r.addEventListener("change", () => {
      st.where = r.value; clearErr(null, "err-where"); $("#bk-home").hidden = st.where !== "home";
      if (st.where === "home") setTimeout(() => $("#f-suburb").focus(), 50);
      refresh();
    }));
    $("#f-suburb").addEventListener("input", suburbMsg);
    $("#f-address").addEventListener("input", e => { st.address = e.target.value; if (e.target.value.trim().length >= 4) clearErr(e.target, "err-address"); summary(); });
    bindDetails();
    $("#bk-form").addEventListener("submit", e => { e.preventDefault(); next(); });
    $("#bk-back").addEventListener("click", () => { if (!animating) go(Math.max(1, st.step - 1)); });
    $$("#bk-rail button").forEach(b => b.addEventListener("click", () => { if (!animating) jump(+b.closest("li").dataset.s); }));
    $("#bk-ics").addEventListener("click", () => booked && ics(booked));
    $("#bk-again").addEventListener("click", reset);
    $("#bk-copy").addEventListener("click", () => {
      if (!booked) return;
      const ok = () => A.toast("Reference " + booked.ref + " copied.");
      if (navigator.clipboard) navigator.clipboard.writeText(booked.ref).then(ok, () => A.toast("Your reference is " + booked.ref + ".")); else A.toast("Your reference is " + booked.ref + ".");
    });
    $("#bk-manage-btn").addEventListener("click", () => {
      if (!booked) return;
      const m = $("#manage");
      if (A.lenis) A.lenis.scrollTo(m, { offset: -100, immediate: A.reduced }); else m.scrollIntoView();
      if (manageFind) manageFind(booked.ref);
      setTimeout(() => { const b = $("#mg-move"); if (b) b.focus({ preventScroll: true }); }, A.reduced ? 0 : 900);
    });

    // ?who= and ?type= preselect
    const q = new URLSearchParams(location.search);
    const qWho = q.get("who"), qType = q.get("type");
    if (qWho && WHO[qWho]) { st.who = qWho; $$('input[name="who"]').forEach(r => { r.checked = r.value === qWho; }); $("#bk-child").hidden = qWho !== "child"; }
    if (qType && typeOf(qType) && typeOf(qType).for.includes(st.who)) { st.type = qType; if (qType === "home") st.where = "home"; }
    renderServices();
    st.step = 1;
    if (st.type) { st.max = 2; go(2, { focus: false, instant: true }); } else go(1, { focus: false, instant: true });

    // realtime: another tab / person books → refresh times, drop a slot that is no longer free
    S.on(evt => {
      if (!evt || !["booking", "sync", "blockout", "reset"].includes(evt.t)) return;
      if (st.step === 3 && !$("#bk-form").hidden && mainPicker) {
        if (st.date && st.time && !S.isFree(st.date, st.time, mins())) { st.time = null; refresh(); A.toast("The time you picked has just been taken. Please choose another."); }
        mainPicker.draw();
      }
    });

    manage();
    mobileBar();
    motion();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
