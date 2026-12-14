/* =====================================================================
   MY RECOVERY: patient portal. Mobile-first. Reads/writes AA.store and
   refreshes live when the Clinic Workspace changes things in another tab.
   ALL PATIENT DATA IS FICTIONAL SAMPLE DATA, DEMO ONLY.
   ===================================================================== */
import * as K from "./portal-kit.js";
const A = window.AA, S = A.store, esc = A.esc, $ = A.$, $$ = A.$$;

const user = K.tabUser();

let pid, chartMode = "rom", first = true;
const notifs = [];
const P = () => S.patient(pid);
const isKid = p => !!p.child;
const by = id => id === "u_locum" ? "Locum physio" : "Asirah";

function boot() {
  const saved = A.ls.get("aa-portal-pid", null);
  pid = (user.patients || []).includes(saved) ? saved : user.patients[0];
  topbar();
  shell();
  renderAll();
  live();
  // keep the session alive while in use; bounce to sign-in when it times out
  let lt = 0;
  document.addEventListener("pointerdown", () => { if (Date.now() - lt > 60000) { lt = Date.now(); S.touch(); } }, { passive: true });
  setInterval(() => { if (!S.session()) location.replace("login.html"); }, 60000);
}

/* ---------------- top bar ---------------- */
const cmd = K.commandBar({
  placeholder: "Ask Physio or search anything…",
  suggestions: ["What are today's exercises?", "Move my session to Friday", "Explain my plan in simple words"],
  handle: assistant
});
function topbar() {
  const tb = $("#topbar");
  tb.innerHTML = '<a class="brand" href="portal.html" aria-label="My Recovery home">' + A.monogram() + '<span class="word"><b>ASIRAH AHMED</b><small>MY RECOVERY</small></span></a>' +
    '<div class="cmd-host"></div>' +
    '<div class="tb-right">' +
      '<div class="rel"><button class="icon-btn" id="bell" aria-haspopup="true" aria-expanded="false" aria-label="Notifications">' + A.icon("bell") + '<span class="count" data-n="0"></span></button>' +
        '<div class="menu-pop glass" id="bell-pop"><div class="mp-who"><b>Notifications</b><small>Live updates from the practice</small></div><div class="notif-list"></div></div></div>' +
      K.themeBtn() +
      '<div class="rel"><button class="icon-btn" id="acct" aria-haspopup="true" aria-expanded="false" aria-label="Account menu"><span class="av sm" style="--c:#BFE8EE">' + esc(user.initials) + '</span></button>' +
        '<div class="menu-pop glass" id="acct-pop"><div class="mp-who"><b>' + esc(user.name) + '</b><small class="mono">' + esc(user.email) + '</small></div>' +
        '<a href="index.html">' + A.icon("home") + 'Practice website</a><a href="book.html">' + A.icon("calendar") + 'Book a session</a>' +
        '<button class="mp-i" id="signout" type="button">' + A.icon("logout") + 'Sign out</button></div></div>' +
    '</div>';
  cmd.mount($(".cmd-host", tb));
  $(".cmd-host", tb).style.cssText = "flex:1;min-width:0;display:flex";
  K.wireTheme(tb);
  pop("#bell", "#bell-pop", () => { renderNotifs(); notifs.forEach(n => n.seen = true); badge(); });
  pop("#acct", "#acct-pop");
  $("#signout").addEventListener("click", () => { S.logout(); try { sessionStorage.removeItem("aa-tab-user"); } catch (e) {} location.replace("login.html"); });
}
function pop(btnSel, popSel, onOpen) {
  const b = $(btnSel), p = $(popSel);
  const set = v => { p.classList.toggle("open", v); b.setAttribute("aria-expanded", v); if (v && onOpen) onOpen(); };
  b.addEventListener("click", e => { e.stopPropagation(); const v = !p.classList.contains("open"); $$(".menu-pop.open").forEach(x => x !== p && x.classList.remove("open")); set(v); });
  document.addEventListener("click", e => { if (!e.target.closest(popSel)) set(false); });
  p.addEventListener("keydown", e => { if (e.key === "Escape") { set(false); b.focus(); } });
}
function notify(text) { notifs.unshift({ text, at: Date.now(), seen: false }); A.toast(text, 3800); badge(); }
function badge() {
  const n = user.patients.reduce((s, id) => s + S.unread(id, "patient"), 0) + notifs.filter(x => !x.seen).length;
  const c = $("#bell .count"); c.textContent = n || ""; c.dataset.n = n;
  $("#bell").setAttribute("aria-label", "Notifications" + (n ? ", " + n + " new" : ""));
}
function renderNotifs() {
  const unread = user.patients.map(id => ({ id, n: S.unread(id, "patient"), p: S.patient(id) })).filter(x => x.n);
  $("#bell-pop .notif-list").innerHTML = unread.map(u => '<button class="mp-i" data-goto="' + u.id + '">' + A.icon("chat") + '<span><b>' + u.n + ' unread</b> · ' + esc(u.p.first) + '\'s messages</span></button>').join("") +
    (notifs.length ? notifs.slice(0, 8).map(n => '<div class="ni ' + (n.seen ? "" : "new") + '">' + esc(n.text) + '<small>' + K.ago(n.at) + '</small></div>').join("") : (unread.length ? "" : '<div class="ni">You\'re all caught up.</div>'));
  $$("#bell-pop [data-goto]").forEach(b => b.addEventListener("click", () => { switchTo(b.dataset.goto); $("#bell-pop").classList.remove("open"); setTimeout(() => go("messages"), 50); }));
}

/* ---------------- page shell ---------------- */
function shell() {
  $("#main").innerHTML =
    '<div class="p-hello"><div class="ph-text"></div><div class="ptabs" role="tablist" aria-label="Family profiles"></div></div>' +
    '<div class="pgrid">' +
      sec("a-journey", "journey", "Recovery journey", "plan") +
      '<div class="a-metrics" id="metrics" aria-label="Your progress at a glance"></div>' +
      sec("a-today", "today", "Today's exercises", "check") +
      sec("a-chart", "progress", "Progress", "chart") +
      sec("a-prog", "programme", "Exercise programme", "play") +
      sec("a-sessions", "sessions", "Upcoming sessions", "calendar") +
      sec("a-notes", "notes", "Latest notes from Asirah", "doc") +
      sec("a-msgs", "messages", "Messages", "chat") +
      sec("a-docs", "documents", "Documents", "download") +
    '</div>' +
    '<footer class="p-foot"><span>Sample data, demo only. All patients are fictional. Your health information is protected under POPIA.</span><span><a href="popia.html">POPIA notice</a> · <a href="privacy.html">Privacy</a> · Emergencies <b class="mono">10177</b> / <b class="mono">112</b></span></footer>';
}
const sec = (cls, id, title, icon) => '<section class="' + cls + ' pcard" id="' + id + '" aria-labelledby="h-' + id + '"><div class="c-head"><h2 id="h-' + id + '">' + A.icon(icon) + title + '</h2><div class="c-extra"></div></div><div class="c-body"></div></section>';
const body = id => $("#" + id + " .c-body");
const extra = id => $("#" + id + " .c-extra");
function go(id) { const el = $("#" + id); if (el) { el.scrollIntoView({ behavior: A.reduced ? "auto" : "smooth", block: "start" }); el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); } }

function renderAll() {
  const p = P();
  $("#main").classList.toggle("kids-on", isKid(p));
  rHello(); rJourney(); rMetrics(); rToday(); rChart(); rProg(); rSessions(); rNotes(); rMsgs(); rDocs(); badge();
  if (first) { first = false; K.entrance($$(".p-hello, .pgrid > *, .a-metrics > *")); }
}
function switchTo(id) {
  if (id === pid || !(user.patients || []).includes(id)) return;
  pid = id; A.ls.set("aa-portal-pid", id); renderAll();
  A.toast("Showing " + (isKid(P()) ? P().first + "'s plan" : "your plan"));
}

/* ---------------- hello + profile tabs ---------------- */
function rHello() {
  const p = P(), act = p.journey.find(j => j.s === "active");
  $(".ph-text").innerHTML = '<span class="pill-sample">Sample data, demo only</span>' +
    (isKid(p) ? '<h1 class="kids-h">' + K.greet() + '. Here\'s <em>' + esc(p.first) + '</em>\'s plan.</h1>' : '<h1>' + K.greet() + ', <em>' + esc(user.name.split(" ")[0]) + '</em>.</h1>') +
    '<p>' + esc(p.plan.name) + ' · week <span class="mono">' + p.plan.week + '</span> of <span class="mono">' + p.plan.weeks + '</span>' + (act ? " · " + esc(act.k) : "") + '</p>';
  const tabs = $(".ptabs");
  tabs.innerHTML = user.patients.map(id => { const x = S.patient(id); return '<button role="tab" aria-selected="' + (id === pid) + '" data-pid="' + id + '">' + K.avatar(x, "sm") + (x.child ? esc(x.first) + ' <span class="muted mono">' + esc(x.age || "") + '</span>' : "Me") + '</button>'; }).join("");
  $$("button", tabs).forEach(b => b.addEventListener("click", () => switchTo(b.dataset.pid)));
  tabs.onkeydown = e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const bs = $$("button", tabs), i = bs.indexOf(document.activeElement); const n = bs[(i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length]; n.focus(); n.click(); };
}

/* ---------------- journey + visual ---------------- */
function rJourney() {
  const p = P();
  const regionName = { knee: "knee", child: "whole body", spine: "lower back", pelvis: "pelvis", lungs: "chest", shoulder: "shoulder", neuro: "balance" }[p.region] || p.region;
  body("journey").innerHTML = '<div class="jr"><div>' + K.journeyHtml(p) +
    '<div class="jr-plan">Steps set by <b>' + by(p.therapist) + '</b> for ' + (isKid(p) ? esc(p.first) : "you") + '. Plan: <b>' + esc(p.plan.name) + '</b>.</div></div>' +
    '<div class="jr-visual">' + K.visual("portal-" + p.region, { photo: K.REGION_PHOTO[p.region], icon: K.regionIcon(p.region), label: "Treated area: " + regionName }) +
      (p.goals || []).slice(0, 3).map((g, i) => '<span class="float-chip"><i>' + ["✓", "↗", "★"][i] + '</i>' + esc(g) + '</span>').join("") + '</div></div>';
  extra("journey").innerHTML = '<span class="tape' + (isKid(p) ? " sun" : "") + ' flat">Week ' + p.plan.week + ' of ' + p.plan.weeks + '</span>';
}

/* ---------------- metrics ---------------- */
function rMetrics() {
  const host = $("#metrics");
  host.innerHTML = K.metricsHtml(P(), { logPain: true });
  K.settle(host);
  const btn = $('[data-act="log-pain"]', host), box = $(".pain-log", host);
  btn.addEventListener("click", () => {
    const open = box.hidden; box.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (open && !box.innerHTML) {
      const kid = isKid(P());
      box.innerHTML = '<p class="form-note" id="pl-h">' + (kid ? "How much does it hurt for " + esc(P().first) + " today?" : "How much does it hurt today?") + ' Tap a face.</p>' +
        '<div class="pain" role="group" aria-labelledby="pl-h">' + Array.from({ length: 11 }, (_, i) => '<button type="button" aria-pressed="false" aria-label="' + i + ' out of 10">' + A.painFace(i) + '<b>' + i + '</b></button>').join("") + '</div>' +
        '<div class="pain-legend"><span>No pain</span><span>Worst pain</span></div><div class="pl-out"></div>';
      $$(".pain button", box).forEach((b, i) => b.addEventListener("click", () => {
        K.mine(() => S.logPain(pid, i));
        A.toast("Pain logged: " + i + "/10. Thank you.");
        rMetrics();
        if (i >= 8) setTimeout(() => { const m = $("#metrics .metric"); if (m) m.insertAdjacentHTML("beforeend", '<div class="emergency slim" style="margin-top:12px">' + A.icon("heart") + '<div>That sounds sore. Please message the practice. If you have chest pain, sudden weakness or numbness, or lose bladder or bowel control, call <b>10177</b> or <b>112</b> now.</div></div>'); }, 50);
      }));
    }
    if (open) $(".pain button", box).focus();
  });
}

/* ---------------- today's exercises ---------------- */
function rToday() {
  const p = P(), list = S.todays(pid), lg = p.log[K.today()] || {};
  const done = list.filter(e => lg[e.id]).length;
  if (!list.length) {
    let nx = null, nd = "";
    for (let i = 1; i <= 7 && !nx; i++) { const d = S.addDays(new Date(), i); const l = p.plan.days[K.DAYS[d.getDay()]] || []; if (l.length) { nx = l.map(S.exercise).filter(Boolean); nd = K.DAYS[d.getDay()]; } }
    body("today").innerHTML = '<div class="rest empty"><b>Rest day.</b> Nothing on the programme today. ' + (nx ? "Next up on " + nd + ": " + nx.map(e => esc(e.name)).join(", ") + "." : "") + '</div>';
    extra("today").innerHTML = ""; return;
  }
  extra("today").innerHTML = '<span class="mono muted">' + K.fmtDay(K.today()) + '</span>';
  body("today").innerHTML = '<div class="t-prog"><div class="band g" role="progressbar" aria-label="Today\'s exercises done" aria-valuemin="0" aria-valuemax="' + list.length + '" aria-valuenow="' + done + '" style="--v:0" data-v="' + (done / list.length) + '"><i></i></div><span class="mono"><b class="t-done">' + done + '</b> of ' + list.length + ' done</span></div>' +
    '<ul class="tlist">' + list.map(e => {
      const d = K.dose(e, p.plan), on = !!lg[e.id];
      return '<li class="tx' + (on ? " done" : "") + '" data-ex="' + e.id + '">' +
        '<button class="vbtn" type="button" aria-label="Watch the ' + esc(e.name) + ' demo" style="padding:0;border-radius:16px">' + K.visual("exercise-" + e.clip, { cls: "v-thumb", photo: K.exPhoto(e), data: 'data-ex="' + e.id + '"', icon: K.catIcon(e.cat), label: "Demo: " + e.name, inner: '<span class="v-play">' + A.icon("play") + '</span>' }) + '</button>' +
        '<div><h3>' + esc(e.name) + '</h3><span class="dose">' + K.doseText(d) + '</span>' +
          '<div class="tx-acts"><button class="btn-link" type="button" data-act="note" aria-expanded="false">' + A.icon("chat") + 'Tell Asirah how it felt</button></div></div>' +
        '<button class="tick" type="button" aria-pressed="' + on + '" aria-label="Mark ' + esc(e.name) + ' as done">' + A.icon("check") + '</button>' +
        '<span class="snap" aria-hidden="true"></span>' +
        '<div class="tx-note" hidden></div></li>';
    }).join("") + '</ul>';
  K.settle(body("today"));
  $$(".tx", body("today")).forEach(row => {
    const ex = S.exercise(row.dataset.ex);
    $(".tick", row).addEventListener("click", () => {
      const on = K.mine(() => S.toggleExercise(pid, ex.id));
      row.classList.toggle("done", on);
      $(".tick", row).setAttribute("aria-pressed", on);
      if (on && !A.reduced) { row.classList.remove("snapping"); void row.offsetWidth; row.classList.add("snapping"); setTimeout(() => row.classList.remove("snapping"), 1000); }
      const lg2 = P().log[K.today()] || {}, n = list.filter(e => lg2[e.id]).length;
      const band = $(".t-prog .band", body("today")); band.style.setProperty("--v", n / list.length); band.setAttribute("aria-valuenow", n);
      $(".t-done", body("today")).textContent = n;
      rMetrics();
      if (on && n === list.length) A.toast(isKid(P()) ? "All done for today. Well played, " + P().first + "!" : "All done for today. Nice work.");
    });
    $(".vbtn", row).addEventListener("click", () => K.openPlayer(ex, P().plan));
    $('[data-act="note"]', row).addEventListener("click", e => {
      const box = $(".tx-note", row), b = e.currentTarget, open = box.hidden;
      box.hidden = !open; b.setAttribute("aria-expanded", open);
      if (open && !box.innerHTML) {
        const fid = "fb-" + ex.id;
        box.innerHTML = '<label class="sr-only" for="' + fid + '">How did ' + esc(ex.name) + ' feel?</label><textarea class="textarea" id="' + fid + '" placeholder="E.g. easier today, a little stiff at the end…"></textarea>' +
          '<div class="row-btns"><button class="btn btn-sm" type="button">Send to Asirah</button><span class="form-note" style="align-self:center">Goes to your secure messages.</span></div><div class="fb-out"></div>';
        $(".btn", box).addEventListener("click", () => {
          const ta = $("textarea", box), t = ta.value.trim(); if (!t) { ta.focus(); return; }
          if (A.isRedFlag(t)) $(".fb-out", box).innerHTML = K.emergencyHtml();
          K.mine(() => S.feedback(pid, ex.id, t));
          ta.value = ""; A.toast("Sent to Asirah with your exercise note.");
          rMsgs();
          if (!A.isRedFlag(t)) { box.hidden = true; b.setAttribute("aria-expanded", false); }
        });
      }
      if (open) $("textarea", box).focus();
    });
  });
}

/* ---------------- progress chart ---------------- */
function rChart() {
  const p = P();
  const hasPain = (p.pain || []).length > 0;
  if (!hasPain) chartMode = "rom";
  const rom = chartMode === "rom";
  const data = rom ? p.rom : p.pain;
  const unit = rom ? (p.metricUnit ?? "°") : "";
  const label = rom ? (p.metricLabel || "Mobility") : "Pain level (0–10)";
  extra("progress").innerHTML = hasPain ? '<div class="seg" role="group" aria-label="Chart"><button aria-pressed="' + rom + '" data-m="rom">' + esc(p.metricLabel || "Mobility") + '</button><button aria-pressed="' + !rom + '" data-m="pain">Pain</button></div>' : "";
  $$("[data-m]", extra("progress")).forEach(b => b.addEventListener("click", () => { chartMode = b.dataset.m; rChart(); }));
  let chips = "";
  if (data.length > 1) {
    const deltas = data.slice(1).map((d, i) => ({ d: d.v - data[i].v, from: data[i].w, to: d.w }));
    const last = deltas[deltas.length - 1];
    const best = rom ? deltas.reduce((a, b) => b.d > a.d ? b : a) : deltas.reduce((a, b) => b.d < a.d ? b : a);
    chips = '<span class="chip">Weekly ' + (rom ? "gain" : "change") + ' <b>' + (last.d > 0 ? "+" : "") + +last.d.toFixed(1) + unit + '</b></span>' +
      '<span class="chip">Best week <b>' + best.from + '→' + best.to + '</b></span>' +
      (rom && p.romTarget ? '<span class="chip">Target <b>' + p.romTarget + unit + '</b></span>' : '<span class="chip">Lower is better</span>');
  }
  body("progress").innerHTML = K.barChart(data, { target: rom ? p.romTarget : null, unit, slots: p.plan.weeks, label: label + " by week, " + data.map(d => d.w + " " + d.v + unit).join(", ") }) +
    '<div class="sum-chips">' + chips + '</div>' +
    '<details class="dt"><summary>Show as a table</summary>' + K.dataTable(data, label, unit) + '</details>';
}

/* ---------------- programme ---------------- */
function rProg() {
  const p = P(), plan = p.plan, seen = new Map();
  K.WEEK.forEach(d => (plan.days[d] || []).forEach(id => { if (!seen.has(id)) seen.set(id, []); seen.get(id).push(d); }));
  const items = [...seen.entries()].map(([id, days]) => ({ ex: S.exercise(id), days })).filter(x => x.ex);
  extra("programme").innerHTML = '<span class="muted">' + items.length + ' exercises · tap to play</span>';
  body("programme").innerHTML = '<div class="prog-row" role="list">' + items.map(({ ex, days }) => '<button class="pc" role="listitem" type="button" data-ex="' + ex.id + '" aria-label="Play ' + esc(ex.name) + ' demo">' +
    K.visual("exercise-" + ex.clip, { photo: K.exPhoto(ex), data: 'data-ex="' + ex.id + '"', icon: K.catIcon(ex.cat), label: "Demo: " + ex.name, inner: '<span class="v-play">' + A.icon("play") + '</span>' }) +
    '<span class="eyebrow">' + days.join(" · ") + '</span><h3>' + esc(ex.name) + '</h3>' +
    '<span class="pc-meta"><span class="mono">' + K.doseText(K.dose(ex, plan)) + '</span><span title="Equipment">' + A.icon(ex.equip) + '</span></span></button>').join("") + '</div>';
  $$(".pc", body("programme")).forEach(b => b.addEventListener("click", () => K.openPlayer(S.exercise(b.dataset.ex), P().plan)));
}

/* ---------------- sessions ---------------- */
const upcoming = id => S.db.bookings.filter(b => b.patientId === id && b.status !== "cancelled" && b.date >= K.today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
function rSessions() {
  const list = upcoming(pid);
  extra("sessions").innerHTML = '<a class="btn-link" href="book.html">' + A.icon("plus") + 'Book</a>';
  body("sessions").innerHTML = list.length ? '<ul class="slist">' + list.slice(0, 4).map(b => '<li class="si ' + (b.place === "home" ? "home" : "") + '" data-id="' + b.id + '">' + K.tile(b.date) +
    '<div><h3>' + esc(K.typeLabel(b)) + '</h3><p><span class="mono">' + b.time + '</span> · ' + K.fmtDay(b.date) + ' · <span class="mono">' + b.mins + '</span> min</p><span class="vtag">' + K.visitType(b) + '</span></div>' +
    '<div class="si-acts"><button type="button" data-act="move" aria-expanded="false">Reschedule</button><button type="button" data-act="cancel">Cancel</button></div><div class="resched" hidden></div></li>').join("") + '</ul>'
    : '<div class="empty">No upcoming sessions. <a class="btn-link" href="book.html">Book a session →</a></div>';
  $$(".si", body("sessions")).forEach(li => {
    const b = S.db.bookings.find(x => x.id === li.dataset.id);
    $('[data-act="cancel"]', li).addEventListener("click", async () => {
      if (!await K.confirmBox("Cancel this session?", esc(K.typeLabel(b)) + " on " + K.fmtLong(b.date) + " at <span class='mono'>" + b.time + "</span>. You can book again at any time.", "Yes, cancel it", "Keep it")) return;
      const r = K.mine(() => S.cancel(b.id)); A.toast(r.ok ? "Session cancelled. The practice has been notified." : r.error); rSessions();
    });
    $('[data-act="move"]', li).addEventListener("click", e => {
      const box = $(".resched", li), open = box.hidden; box.hidden = !open; e.currentTarget.setAttribute("aria-expanded", open);
      if (open) slotPicker(box, b, () => rSessions());
    });
  });
}
function slotPicker(box, b, done) {
  const days = S.nextOpenDays(9).filter(d => d >= K.today()).slice(0, 7);
  box.innerHTML = '<p class="form-note" style="margin:0">Pick a new day, then a time. Only free times are shown.</p><div class="slot-row days">' + days.map(d => '<button type="button" data-d="' + d + '" aria-pressed="false">' + K.fmtDay(d) + '</button>').join("") + '</div><div class="slot-row times"></div>';
  $$(".days button", box).forEach(db => db.addEventListener("click", () => {
    $$(".days button", box).forEach(x => x.setAttribute("aria-pressed", x === db));
    const sl = S.slots(db.dataset.d, b.mins).filter(s => s.free);
    $(".times", box).innerHTML = sl.length ? sl.map(s => '<button type="button" data-t="' + s.time + '">' + s.time + '</button>').join("") : '<span class="form-note">No free times that day. Try another day.</span>';
    $$(".times button", box).forEach(tb => tb.addEventListener("click", async () => {
      const d = db.dataset.d, t = tb.dataset.t;
      if (!await K.confirmBox("Move your session?", "From " + K.fmtLong(b.date) + " <span class='mono'>" + b.time + "</span> to <b>" + K.fmtLong(d) + " <span class='mono'>" + t + "</span></b>.", "Yes, move it", "Keep current time")) return;
      const r = K.mine(() => S.reschedule(b.id, d, t));
      A.toast(r.ok ? "Moved to " + K.fmtDay(d) + " at " + t + ". The practice has been notified." : r.error);
      done && done(r);
    }));
  }));
}

/* ---------------- notes ---------------- */
function rNotes() {
  const p = P();
  body("notes").innerHTML = p.notes.length ? '<ul class="nlist">' + p.notes.slice(0, 4).map(n => '<li><div class="n-meta"><span class="av sm" style="--c:#BFE8EE">' + (n.by === "u_locum" ? "LP" : "AA") + '</span><b>' + by(n.by) + '</b><span class="mono">' + K.fmtShort(n.date) + '</span></div><p>' + esc(n.text) + '</p></li>').join("") + '</ul>' : '<div class="empty">No notes yet.</div>';
}

/* ---------------- messages ---------------- */
let msgIO = null;
function rMsgs() {
  const n = S.unread(pid, "patient");
  extra("messages").innerHTML = n ? '<span class="ubadge" aria-label="' + n + ' unread">' + n + '</span>' : "";
  let b = body("messages");
  if (!$(".thread", b)) {
    b.innerHTML = '<div class="emergency slim">' + A.icon("heart") + '<div><b>Not for emergencies.</b> Call <b class="mono">10177</b> / <b class="mono">112</b> or go to your nearest emergency unit.</div></div>' +
      '<div class="thread" role="log" aria-live="polite" aria-label="Messages with the practice"></div><div class="m-alert"></div>' +
      '<form class="msend"><label class="sr-only" for="m-in">Message the practice</label><input class="input" id="m-in" autocomplete="off" placeholder="Message the practice…"><button type="submit" aria-label="Send">' + A.icon("arrow") + '</button></form>' +
      '<p class="form-note" style="margin:8px 0 0">The practice replies during opening hours. Secure and private (POPIA).</p>';
    $(".msend", b).addEventListener("submit", e => {
      e.preventDefault();
      const inp = $("#m-in"), t = inp.value.trim(); if (!t) return;
      $(".m-alert", b).innerHTML = A.isRedFlag(t) ? K.emergencyHtml() : "";
      K.mine(() => S.sendMessage(pid, "patient", t)); inp.value = ""; rMsgs();
    });
    $("#m-in").addEventListener("focus", markRead);
    if (msgIO) msgIO.disconnect();
    let tmr;
    msgIO = new IntersectionObserver(es => { clearTimeout(tmr); if (es[0].isIntersecting) tmr = setTimeout(markRead, 1800); }, { threshold: .5 });
    msgIO.observe($(".thread", b));
  }
  const th = $(".thread", b), list = S.thread(pid);
  th.innerHTML = list.length ? list.map(m => '<div class="bub ' + (m.from === "patient" ? "me" : "") + (m.from !== "patient" && !m.read ? " unread" : "") + '">' + esc(m.text) + '<small>' + (m.from === "patient" ? "You" : "Practice") + ' · ' + K.ago(m.at) + '</small></div>').join("") : '<div class="empty">No messages yet. Say hello.</div>';
  th.scrollTop = th.scrollHeight;
  badge();
}
function markRead() { if (S.unread(pid, "patient")) { K.mine(() => S.markRead(pid, "patient")); rMsgs(); } }

/* ---------------- documents ---------------- */
function rDocs() {
  const p = P();
  body("documents").innerHTML = '<div class="docs">' +
    '<button class="doc" type="button" data-doc="prog"><span class="ico-badge">' + A.icon("doc") + '</span><span><b>Home programme</b><small>' + esc(p.plan.name) + ' · printable / save as PDF</small></span></button>' +
    '<button class="doc" type="button" data-doc="log"><span class="ico-badge">' + A.icon("chart") + '</span><span><b>This week\'s exercise log</b><small>Printable summary</small></span></button>' +
    '<div class="doc" aria-disabled="true"><span class="ico-badge">' + A.icon("lock") + '</span><span><b>Intake forms &amp; receipts</b><small>Added by the practice in the live version</small></span></div></div>';
  $('[data-doc="prog"]').addEventListener("click", printProgramme);
  $('[data-doc="log"]').addEventListener("click", printLog);
}
function printProgramme() {
  const p = P(), plan = p.plan;
  const rows = K.WEEK.map(d => { const l = (plan.days[d] || []).map(S.exercise).filter(Boolean); return '<tr><th>' + d + '</th><td>' + (l.length ? l.map(e => '<b>' + esc(e.name) + '</b> · ' + K.doseText(K.dose(e, plan))).join("<br>") : "Rest") + '</td></tr>'; }).join("");
  const exs = [...new Set(K.WEEK.flatMap(d => plan.days[d] || []))].map(S.exercise).filter(Boolean);
  K.printHtml("Home programme: " + plan.name, '<p>' + esc(p.first + " " + p.last) + ' · week ' + plan.week + ' of ' + plan.weeks + ' · printed ' + K.fmtLong(K.today()) + '</p><h2>Your week</h2><table>' + rows + '</table><h2>How to do each exercise</h2><table>' + exs.map(e => '<tr><th>' + esc(e.name) + '</th><td>' + esc(e.desc) + '</td></tr>').join("") + '</table>' + (p.notes[0] ? '<h2>Latest note from ' + by(p.notes[0].by) + '</h2><p>' + esc(p.notes[0].text) + '</p>' : ""));
}
function printLog() {
  const p = P();
  const rows = Array.from({ length: 7 }, (_, i) => { const d = S.addDays(new Date(), -6 + i), key = S.ymd(d), l = (p.plan.days[K.DAYS[d.getDay()]] || []).map(S.exercise).filter(Boolean), lg = p.log[key] || {}; return '<tr><th>' + K.fmtDay(key) + '</th><td>' + (l.length ? l.map(e => (lg[e.id] ? "✓ " : "○ ") + esc(e.name)).join("<br>") : "Rest") + '</td></tr>'; }).join("");
  K.printHtml("Exercise log: last 7 days", '<p>' + esc(p.first + " " + p.last) + ' · completion ' + K.weekCompletion(p, 0) + '%</p><table>' + rows + '</table>');
}

/* ---------------- Ask Physio (patient intents) ---------------- */
function assistant(q, out, api) {
  const ql = q.toLowerCase(), p = P();
  if (A.isRedFlag(q)) { K.say(out, K.emergencyHtml()); return; }
  const wd = ql.match(/\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b/);
  if (/\b(move|resched|change|shift|another time|different time)\b/.test(ql) && /session|appointment|booking|visit|to\b/.test(ql)) return moveFlow(out, wd ? wd[1] : null, api);
  if (/cancel/.test(ql)) { K.say(out, "<p>You can cancel from your session card. I'll take you there.</p>"); api.close(); setTimeout(() => go("sessions"), 200); return; }
  if (/explain|simple|plain|what does my plan|my plan/.test(ql)) return explain(out, api);
  if (/today|exercise|programme|program|what (do|should) i do/.test(ql)) {
    const list = S.todays(pid), lg = p.log[K.today()] || {};
    if (!list.length) { K.say(out, "<p>Today is a rest day on " + (isKid(p) ? esc(p.first) + "'s" : "your") + " programme.</p>"); return; }
    K.say(out, "<p>" + (isKid(p) ? esc(p.first) + "'s" : "Your") + " exercises for today:</p>");
    const r = K.say(out, '<div class="pal-res">' + list.map(e => '<button data-ex="' + e.id + '">' + (lg[e.id] ? "✓" : "○") + '<span>' + esc(e.name) + '<small class="mono">' + K.doseText(K.dose(e, p.plan)) + '</small></span></button>').join("") + '</div><p style="margin-top:8px"><button class="btn btn-sm btn-teal" data-go>Go to today\'s checklist</button></p>');
    $$("[data-ex]", r).forEach(b => b.addEventListener("click", () => { api.close(); setTimeout(() => K.openPlayer(S.exercise(b.dataset.ex), P().plan), 260); }));
    $("[data-go]", r).addEventListener("click", () => { api.close(); setTimeout(() => go("today"), 200); });
    return;
  }
  if (/pain|hurt|sore/.test(ql)) { K.say(out, "<p>You can log today's pain on the Pain level card. If it's getting worse, message the practice.</p>"); api.close(); setTimeout(() => { go("metrics"); $('[data-act="log-pain"]').click(); }, 200); return; }
  if (/message|ask asirah|talk|contact/.test(ql)) { api.close(); setTimeout(() => { go("messages"); $("#m-in").focus(); }, 200); return; }
  if (/session|appointment|next/.test(ql)) {
    const b = upcoming(pid)[0];
    K.say(out, b ? "<p>Next session: <b>" + K.fmtLong(b.date) + "</b> at <b class='mono'>" + b.time + "</b>, " + K.visitType(b).toLowerCase() + ".</p>" : "<p>No upcoming sessions. <a href='book.html'>Book one</a>.</p>"); return;
  }
  const hits = S.EX.filter(e => e.name.toLowerCase().includes(ql) || ql.split(/\s+/).some(w => w.length > 3 && e.name.toLowerCase().includes(w)));
  if (hits.length) {
    const r = K.say(out, '<p>Exercises matching "' + esc(q) + '":</p><div class="pal-res">' + hits.slice(0, 5).map(e => '<button data-ex="' + e.id + '">' + A.icon(e.equip) + '<span>' + esc(e.name) + '<small>' + esc(e.cat) + '</small></span></button>').join("") + '</div>');
    $$("[data-ex]", r).forEach(b => b.addEventListener("click", () => { api.close(); setTimeout(() => K.openPlayer(S.exercise(b.dataset.ex), P().plan), 260); }));
    return;
  }
  K.say(out, "<p>I can help with today's exercises, your sessions and explaining your plan as Asirah wrote it. For anything about symptoms or treatment, please <button class='btn-link' data-msg>message Asirah</button>.</p>");
  $("[data-msg]", out).addEventListener("click", () => { api.close(); setTimeout(() => { go("messages"); $("#m-in").focus(); }, 200); });
}
function explain(out, api) {
  const p = P(), plan = p.plan, act = p.journey.find(j => j.s === "active"), list = S.todays(pid), who = isKid(p) ? esc(p.first) : "you";
  const kid = isKid(p);
  K.say(out, '<p>Here is ' + (kid ? esc(p.first) + "'s" : "your") + ' plan in plain words, using only what ' + by(p.therapist) + ' wrote:</p>' +
    '<ul><li><b>' + esc(plan.name) + '</b>. This is week ' + plan.week + ' of ' + plan.weeks + '.</li>' +
    (act ? '<li>Right now ' + who + (kid ? " is" : " are") + ' in the <b>' + esc(act.k) + '</b> step' + (act.note ? ' (' + esc(act.note) + ')' : "") + '.</li>' : "") +
    (list.length ? '<li>Today: ' + list.map(e => { const d = K.dose(e, plan); return esc(e.name) + ' (' + d.sets + ' rounds of ' + d.reps + (d.hold ? ', hold ' + d.hold + ' seconds' : '') + ')'; }).join("; ") + '.</li>' : '<li>Today is a rest day.</li>') +
    '</ul>' + (p.notes[0] ? '<p>' + by(p.notes[0].by) + '\'s latest note:</p><div class="q">' + esc(p.notes[0].text) + '</div>' : "") +
    '<p class="form-note">I can\'t change the plan or give medical advice. If something doesn\'t feel right, <button class="btn-link" data-msg>message ' + by(p.therapist) + '</button>.</p>');
  $("[data-msg]", out).addEventListener("click", () => { api.close(); setTimeout(() => { go("messages"); $("#m-in").focus(); }, 200); });
}
function moveFlow(out, wd, api) {
  const b = upcoming(pid)[0];
  if (!b) { K.say(out, "<p>There's no upcoming session to move. <a class='btn-link' href='book.html'>Book a session</a></p>"); return; }
  K.say(out, "<p>Your next session is <b>" + K.fmtLong(b.date) + "</b> at <b class='mono'>" + b.time + "</b> (" + K.visitType(b).toLowerCase() + ").</p>");
  const showDay = date => {
    const h = A.data.hours[K.parse(date).getDay()];
    if (!h.open) { K.say(out, "<p>The practice is closed on " + h.label + "s. Pick another day:</p>"); return pickDay(); }
    const sl = S.slots(date, b.mins).filter(s => s.free);
    if (!sl.length) { K.say(out, "<p>No free times on " + K.fmtLong(date) + ". Try another day:</p>"); return pickDay(); }
    const r = K.say(out, "<p>Free times on <b>" + K.fmtLong(date) + "</b>:</p><div class='slot-row'>" + sl.map(s => "<button data-t='" + s.time + "'>" + s.time + "</button>").join("") + "</div>");
    $$("[data-t]", r).forEach(tb => tb.addEventListener("click", () => {
      $$("[data-t]", r).forEach(x => x.setAttribute("aria-pressed", x === tb));
      $$(".pal-confirm", out).forEach(x => x.remove());
      const c = K.say(out, "<div class='pal-confirm'><p>Move it to <b>" + K.fmtLong(date) + " at <span class='mono'>" + tb.dataset.t + "</span></b>?</p><div class='row-btns'><button class='btn btn-sm' data-yes>Yes, move it</button><button class='btn btn-sm btn-ghost' data-no>Keep current time</button></div></div>");
      $("[data-yes]", c).addEventListener("click", () => {
        const res = K.mine(() => S.reschedule(b.id, date, tb.dataset.t));
        c.innerHTML = res.ok ? "<p>Done. Your session is now <b>" + K.fmtLong(date) + " at <span class='mono'>" + tb.dataset.t + "</span></b>. The practice can see the change.</p>" : "<p class='err'>" + esc(res.error) + "</p>";
        if (res.ok) { rSessions(); A.toast("Session moved to " + K.fmtDay(date) + " at " + tb.dataset.t); }
      });
      $("[data-no]", c).addEventListener("click", () => { c.innerHTML = "<p>No problem, your session stays as it is.</p>"; });
      $("[data-yes]", c).focus();
    }));
  };
  const pickDay = () => {
    const days = S.nextOpenDays(8).filter(d => d > K.today()).slice(0, 6);
    const r = K.say(out, "<div class='slot-row'>" + days.map(d => "<button data-d='" + d + "'>" + K.fmtDay(d) + "</button>").join("") + "</div>");
    $$("[data-d]", r).forEach(x => x.addEventListener("click", () => showDay(x.dataset.d)));
  };
  const date = wd ? K.nextWeekday(wd) : null;
  if (date) showDay(date); else { K.say(out, "<p>Which day suits you?</p>"); pickDay(); }
}

/* ---------------- realtime ---------------- */
function live() {
  let lastTyped = 0;
  S.on(evt => {
    const own = K.isOwn(), t = evt && evt.t;
    // another tab fires both a typed BroadcastChannel event and a generic storage "sync"; only fully re-render on a lone sync
    if (t === "sync") { setTimeout(() => { if (Date.now() - lastTyped > 900) renderAll(); }, 400); return; }
    lastTyped = Date.now();
    if (!S.session()) { location.replace("login.html"); return; }
    if (!(user.patients || []).includes(pid)) return;
    const mineP = id => (user.patients || []).includes(id);
    const who = id => { const x = S.patient(id); return x && x.child ? x.first + "'s" : "Your"; };
    switch (t) {
      case "exercise": if (!own && evt.pid === pid) { rToday(); rMetrics(); } break;
      case "pain": if (!own && evt.pid === pid) rMetrics(); break;
      case "plan": if (mineP(evt.pid)) { if (evt.pid === pid) { rHello(); rJourney(); rToday(); rProg(); rChart(); rNotes(); rMetrics(); rDocs(); } if (!own) notify(who(evt.pid) + " plan was updated by the practice."); } break;
      case "note": if (mineP(evt.pid)) { if (evt.pid === pid) rNotes(); if (!own) notify("New note from the practice."); } break;
      case "message": if (mineP(evt.pid)) { if (evt.pid === pid) rMsgs(); else badge(); if (!own && evt.from !== "patient") notify("New message from the practice."); } break;
      case "read": if (!own && mineP(evt.pid)) { if (evt.pid === pid) rMsgs(); else badge(); } break;
      case "booking": {
        const b = S.db.bookings.find(x => x.id === evt.id);
        if (b && mineP(b.patientId)) { rSessions(); if (!own) notify("Session update: " + (b.status === "cancelled" ? "cancelled" : K.fmtDay(b.date) + " at " + b.time) + "."); }
        break;
      }
      case "feedback": break;
      case "reset": renderAll(); break;
      default: break;
    }
  });
}

/* ---------------- start (guard: patients only) ---------------- */
if (!user || user.role !== "patient") location.replace(user ? "workspace.html" : "login.html");
else boot();
