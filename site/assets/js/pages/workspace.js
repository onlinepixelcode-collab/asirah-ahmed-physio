/* =====================================================================
   CLINIC WORKSPACE: Asirah (owner), locum and reception. Tablet-first.
   Client-side views via the hash: #dashboard #patients #patient/p01
   #plans/p01 #exercises #calendar #messages/p01 #reports #settings
   ALL PATIENT DATA IS FICTIONAL SAMPLE DATA, DEMO ONLY.
   Extra demo-only storage owned by this page (not in store.js):
   - aa-ws-private-v1: private assessment notes per patient
   - aa-ws-custom-ex-v1: exercises Asirah adds to the library
   ===================================================================== */
import * as K from "./portal-kit.js";
const A = window.AA, S = A.store, esc = A.esc, $ = A.$, $$ = A.$$;

const user = K.tabUser();
const ROLE = user && user.role;
const isOwner = ROLE === "owner", isAdmin = ROLE === "admin";
/* Sidebar groups. Labels are plain words; icons are Lucide-style line icons from icons.js. */
const VIEWS = [
  { id: "dashboard", label: "Today", icon: "dashboard", group: "Daily", roles: ["owner", "locum", "admin"] },
  { id: "calendar", label: "Calendar", icon: "calendar", group: "Daily", roles: ["owner", "locum", "admin"] },
  { id: "messages", label: "Messages", icon: "chat", group: "Daily", roles: ["owner", "locum"] },
  { id: "patients", label: "Patients", icon: "users", group: "Clinical", roles: ["owner", "locum"] },
  { id: "plans", label: "Treatment plans", icon: "clipboard", group: "Plans & exercises", roles: ["owner", "locum"] },
  { id: "exercises", label: "Exercise library", icon: "dumbbell", group: "Plans & exercises", roles: ["owner", "locum"] },
  { id: "reports", label: "Reports", icon: "chartline", group: "Practice", roles: ["owner", "locum"] },
  { id: "settings", label: "Settings", icon: "sliders", group: "Practice", roles: ["owner"] }
];
const MY_VIEWS = VIEWS.filter(v => v.roles.includes(ROLE));
const allowed = id => { const v = VIEWS.find(x => x.id === (id === "patient" ? "patients" : id)); return v && v.roles.includes(ROLE); };
const ROLE_LABEL = { owner: "Owner · full access", locum: "Locum · clinical, limited", admin: "Reception · bookings & calendar" };
const ROLE_SHORT = { owner: "Practice owner", locum: "Locum physio", admin: "Reception" };
const TH = id => id === "u_locum" ? "Locum Physio" : "Asirah Ahmed";
const firstName = () => (user.name || "").split(" ")[0];

const st = { view: "dashboard", arg: null, date: K.today(), page: 1, q: "", phase: "", th: "", tab: "active", calMode: matchMedia("(max-width: 700px)").matches ? "day" : "week", libCat: "All", exCat: "All", prefill: null };
st.setDate = d => { st.date = d; };
const notifs = [];
let B = null; // plan builder state

/* ---------------- boot ---------------- */
function boot() {
  try { if (localStorage.getItem("aa-ws-side") === "mini") document.body.classList.add("side-mini"); } catch (e) {}
  const mq = matchMedia("(min-width: 768px) and (max-width: 1199px)"), auto = () => document.body.classList.toggle("side-auto", mq.matches);
  auto(); mq.addEventListener("change", auto);
  sidebar(); topbar(); bottomNav();
  window.addEventListener("hashchange", route);
  route();
  live();
  let lt = 0;
  document.addEventListener("pointerdown", () => { if (Date.now() - lt > 60000) { lt = Date.now(); S.touch(); } }, { passive: true });
  setInterval(() => { if (!S.session()) location.replace("login.html"); }, 60000);
  setInterval(tick, 30000);
}
function route() {
  const [v, arg] = (location.hash.slice(1) || "dashboard").split("/");
  st.view = allowed(v) ? v : "dashboard"; st.arg = arg || null;
  if (!allowed(v) && v && v !== "dashboard") A.toast("That area isn't available for your role.");
  render(true);
}
const nav = h => { if (location.hash === "#" + h) render(true); else location.hash = h; };
function render(scrollTop) {
  const cur = st.view === "patient" ? "patients" : st.view;
  $$(".ws-nav a[data-v], .wbnav a[data-v]").forEach(a => a.setAttribute("aria-current", a.dataset.v === cur ? "page" : "false"));
  const more = $(".wbnav [data-more]"); if (more) more.classList.toggle("on", !$(".wbnav a[aria-current='page']"));
  const m = $("#main");
  ({ dashboard, patients, patient: patientView, plans, exercises, calendar, messages, reports, settings })[st.view](m);
  K.settle(m);
  if (scrollTop) { window.scrollTo(0, 0); K.entrance($$(".wcard, .kpi", m).slice(0, 10)); }
  badge();
}
/* every 30 s: greeting, countdowns, "done" states on the Today timeline */
function tick() {
  const g = $(".tb-hi"); if (g) g.textContent = K.greet() + ", " + firstName();
  if (st.view !== "dashboard" || document.querySelector(".ov")) return;
  const tl = $(".tl"); if (!tl) return;
  const sig = tl.dataset.sig, now = timelineState(dayBookings(st.date)).sig;
  if (sig !== now) render(); else updateCountdowns();
}

/* ---------------- sidebar (desktop + tablet) ---------------- */
function navLink(v, cls) {
  return '<a href="#' + v.id + '" data-v="' + v.id + '" class="' + (cls || "") + '" data-tip="' + esc(v.label) + '">' + A.icon(v.icon) + '<span class="ws-lbl">' + esc(v.label) + '</span>' +
    (v.id === "messages" ? '<span class="ubadge nav-unread" hidden></span>' : "") + '</a>';
}
function sidebar() {
  const groups = [...new Set(MY_VIEWS.map(v => v.group))];
  $("#wside").innerHTML =
    '<div class="ws-top"><a class="ws-brand" href="#dashboard" aria-label="Clinic Workspace, Today">' + A.monogram() + '<span class="ws-word"><b>Asirah Ahmed</b><small>Clinic Workspace</small></span></a>' +
      '<button class="ws-collapse" type="button" aria-pressed="' + document.body.classList.contains("side-mini") + '" aria-label="Collapse sidebar" data-tip="Collapse sidebar">' + A.icon("chevronl") + '</button></div>' +
    '<nav class="ws-nav" aria-label="Workspace sections">' + groups.map(g => '<div class="ws-grp"><span class="ws-gl">' + esc(g) + '</span>' + MY_VIEWS.filter(v => v.group === g).map(v => navLink(v)).join("") + '</div>').join("") + '</nav>' +
    '<div class="ws-foot"><span class="pill-sample ws-sample">Sample data, demo only</span>' +
      '<div class="rel"><button class="ws-me" id="acct" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Account menu for ' + esc(user.name) + '" data-tip="' + esc(user.name) + '"><span class="av sm" style="--c:#BFE8EE">' + esc(user.initials) + '</span><span class="ws-me-t"><b>' + esc(user.name) + '</b><small>' + ROLE_SHORT[ROLE] + '</small></span>' + A.icon("chevron") + '</button>' +
        '<div class="menu-pop glass up" id="acct-pop"><div class="mp-who"><b>' + esc(user.name) + '</b><small>' + ROLE_LABEL[ROLE] + '</small></div>' +
        '<a href="index.html">' + A.icon("house") + 'Practice website</a><a href="login.html?switch=1">' + A.icon("users") + 'Switch demo role</a>' +
        '<button class="mp-i" data-signout type="button">' + A.icon("logout") + 'Sign out</button></div></div></div>';
  pop("#acct", "#acct-pop");
  $$("[data-signout]").forEach(b => b.addEventListener("click", signOut));
  $(".ws-collapse").addEventListener("click", e => {
    const mini = document.body.classList.toggle("side-mini");
    e.currentTarget.setAttribute("aria-pressed", mini); e.currentTarget.setAttribute("aria-label", mini ? "Expand sidebar" : "Collapse sidebar"); e.currentTarget.dataset.tip = mini ? "Expand sidebar" : "Collapse sidebar";
    try { localStorage.setItem("aa-ws-side", mini ? "mini" : "full"); } catch (er) {}
  });
}
function signOut() { S.logout(); try { sessionStorage.removeItem("aa-tab-user"); } catch (e) {} location.replace("login.html"); }

/* ---------------- bottom tab bar (phones) ---------------- */
function bottomNav() {
  const pick = ["dashboard", "calendar", "patients", "messages"].map(id => MY_VIEWS.find(v => v.id === id)).filter(Boolean);
  $("#wbnav").innerHTML = pick.map(v => navLink(v, "wb-i")).join("") +
    '<button type="button" class="wb-i" data-more aria-haspopup="dialog">' + A.icon("grid") + '<span class="ws-lbl">More</span></button>';
  $("#wbnav [data-more]").addEventListener("click", moreSheet);
}
function moreSheet() {
  const cur = st.view === "patient" ? "patients" : st.view;
  const d = K.dialog('<div class="sh-grab" aria-hidden="true"></div><div class="sh-me"><span class="av" style="--c:#BFE8EE">' + esc(user.initials) + '</span><span><b>' + esc(user.name) + '</b><small>' + ROLE_LABEL[ROLE] + '</small></span><button class="icon-btn" data-close aria-label="Close menu">' + A.icon("x") + '</button></div>' +
    '<nav class="sh-nav" aria-label="All workspace sections">' + MY_VIEWS.map(v => '<a href="#' + v.id + '" data-close' + (v.id === cur ? ' aria-current="page"' : "") + '>' + A.icon(v.icon) + '<span>' + esc(v.label) + '</span></a>').join("") + '</nav>' +
    '<div class="sh-acts"><div class="sh-theme"><span>Theme</span>' + K.themeBtn() + '</div><a class="mp-i" href="index.html">' + A.icon("house") + 'Practice website</a><a class="mp-i" href="login.html?switch=1">' + A.icon("users") + 'Switch demo role</a><button class="mp-i" type="button" data-signout>' + A.icon("logout") + 'Sign out</button></div>' +
    '<p class="form-note">Sample data, demo only.</p>', { cls: "ov-sheet", label: "Workspace menu" });
  K.wireTheme(d.el);
  $(".theme-toggle", d.el).addEventListener("click", () => setTimeout(() => { const n = document.documentElement.getAttribute("data-theme") === "night"; $$(".theme-toggle").forEach(b => b.setAttribute("aria-label", n ? "Switch to day theme" : "Switch to night theme")); }, 0));
  $("[data-signout]", d.el).addEventListener("click", signOut);
}

/* ---------------- top bar ---------------- */
const cmd = K.commandBar({
  icon: "search",
  placeholder: isAdmin ? "Search bookings or ask Physio…" : "Search patients or ask Physio…",
  suggestions: isAdmin ? ["Who's on my home-visit route today?", "Open the calendar"] : ["Show patients with no exercises logged this week", "Who's on my home-visit route today?", "Draft a home plan for post-op knee week 4"],
  handle: assistant
});
function topbar() {
  const tb = $("#topbar");
  tb.innerHTML = '<a class="tb-mono" href="#dashboard" aria-label="Clinic Workspace, Today">' + A.monogram() + '</a>' +
    '<div class="tb-greet"><b class="tb-hi">' + K.greet() + ", " + esc(firstName()) + '</b><span class="tb-date">' + K.fmtLong(K.today()) + '</span></div>' +
    '<div class="cmd-host"></div>' +
    '<div class="tb-right">' +
      '<button class="btn btn-sm tb-new" type="button" data-new-appt aria-label="New appointment" data-tip="New appointment">' + A.icon("plus") + '<span>New appointment</span></button>' +
      '<div class="rel"><button class="icon-btn tb-ib" id="bell" aria-haspopup="true" aria-expanded="false" aria-label="Notifications" data-tip="Notifications">' + A.icon("bell") + '<span class="count" data-n="0"></span></button>' +
        '<div class="menu-pop glass" id="bell-pop"><div class="mp-who"><b>Live updates</b><small>Bookings, exercises and messages</small></div><div class="notif-list"></div></div></div>' +
      '<span class="tb-theme" data-tip="Switch theme">' + K.themeBtn() + '</span>' +
    '</div>';
  cmd.mount($(".cmd-host", tb));
  K.wireTheme(tb);
  pop("#bell", "#bell-pop", () => { renderNotifs(); notifs.forEach(n => n.seen = true); badge(); });
  $("[data-new-appt]", tb).addEventListener("click", () => newAppointment());
}
function pop(btnSel, popSel, onOpen) {
  const b = $(btnSel), p = $(popSel);
  const set = v => { p.classList.toggle("open", v); b.setAttribute("aria-expanded", v); if (v && onOpen) onOpen(); };
  b.addEventListener("click", e => { e.stopPropagation(); const v = !p.classList.contains("open"); $$(".menu-pop.open").forEach(x => x !== p && x.classList.remove("open")); set(v); });
  document.addEventListener("click", e => { if (!e.target.closest(popSel)) set(false); });
  p.addEventListener("keydown", e => { if (e.key === "Escape") { set(false); b.focus(); } });
}
const totalUnread = () => isAdmin ? 0 : S.unread(null, "practice");
function badge() {
  const n = notifs.filter(x => !x.seen).length + totalUnread();
  const c = $("#bell .count"); c.textContent = n || ""; c.dataset.n = n;
  $("#bell").setAttribute("aria-label", "Notifications" + (n ? ", " + n + " new" : ""));
  const u = totalUnread();
  $$(".nav-unread").forEach(tu => { tu.hidden = !u; tu.textContent = u; tu.setAttribute("aria-label", u + " unread"); });
}
function notify(text, href) { notifs.unshift({ text, href, at: Date.now(), seen: false }); A.toast(text, 4000); badge(); }
function renderNotifs() {
  const u = totalUnread();
  $("#bell-pop .notif-list").innerHTML = (u ? '<a href="#messages">' + A.icon("chat") + '<span><b>' + u + ' unread</b> patient messages</span></a>' : "") +
    (notifs.length ? notifs.slice(0, 10).map(n => '<' + (n.href ? 'a href="' + n.href + '"' : "div") + ' class="ni ' + (n.seen ? "" : "new") + '">' + esc(n.text) + '<small>' + K.ago(n.at) + '</small></' + (n.href ? "a" : "div") + '>').join("") : '<div class="ni">No live updates yet. Open My Recovery in another tab and tick an exercise to see one arrive.</div>');
}

/* ---------------- new appointment ---------------- */
function newAppointment(pre) {
  pre = pre || {};
  const days = S.nextOpenDays(21);
  const want = pre.date && days.includes(pre.date) ? pre.date : (days.includes(st.date) ? st.date : days[0]);
  const d0 = days.filter(x => x >= want).find(x => S.slots(x, 45).some(s => s.free)) || want; // first day from the chosen one that still has room
  const types = A.data.appointmentTypes;
  const d = K.dialog('<div class="pl-head"><div><span class="eyebrow plain">Calendar</span><h2 class="h4">New appointment</h2></div><button class="icon-btn" data-close aria-label="Close">' + A.icon("x") + '</button></div>' +
    '<form class="stack-f" novalidate>' +
      '<div class="field"><label for="na-p">Patient</label><select class="select" id="na-p">' + pts().map(p => '<option value="' + p.id + '"' + (p.id === pre.pid ? " selected" : "") + '>' + esc(K.fullName(p)) + (isAdmin ? "" : " · " + esc(p.condition)) + '</option>').join("") + '</select></div>' +
      '<div class="field"><label for="na-t">Appointment type</label><select class="select" id="na-t">' + types.map(t => '<option value="' + t.id + '"' + (t.id === "follow" ? " selected" : "") + '>' + esc(t.label) + ' · ' + t.mins + ' min</option>').join("") + '</select></div>' +
      '<div class="pb-fields"><div class="field"><label for="na-d">Day</label><select class="select" id="na-d">' + days.map(x => '<option value="' + x + '"' + (x === d0 ? " selected" : "") + '>' + K.fmtDay(x) + (x === K.today() ? " · Today" : "") + '</option>').join("") + '</select></div>' +
      '<div class="field"><label for="na-h">Time</label><select class="select mono" id="na-h"></select></div></div>' +
      '<p class="form-note na-where"></p><p class="err" hidden></p>' +
      '<div class="row-btns"><button class="btn btn-sm">' + A.icon("check") + 'Book appointment</button><button type="button" class="btn btn-sm btn-ghost" data-close>Cancel</button></div>' +
      '<p class="form-note">Sample data, demo only. The patient sees the booking in My Recovery.</p></form>', { label: "New appointment", cls: "ov-sm" });
  const type = () => S.type($("#na-t").value);
  const fill = () => {
    const t = type(), sl = S.slots($("#na-d").value, t.mins).filter(s => s.free);
    $("#na-h").innerHTML = sl.length ? sl.map(s => '<option>' + s.time + '</option>').join("") : '<option value="">No free times</option>';
    const p = S.patient($("#na-p").value);
    $(".na-where", d.el).textContent = t.id === "home" ? "Home visit" + (p && p.home ? " in " + p.home : "") + ". Travel time is included in the slot." : "In the rooms at the practice in Raslouw.";
  };
  fill();
  ["#na-d", "#na-t", "#na-p"].forEach(s => $(s, d.el).addEventListener("change", fill));
  $("form", d.el).addEventListener("submit", e => {
    e.preventDefault();
    const t = type(), p = S.patient($("#na-p").value), time = $("#na-h").value, date = $("#na-d").value, er = $(".err", d.el);
    if (!time) { er.textContent = "No free times on that day. Choose another day."; er.hidden = false; return; }
    const r = K.mine(() => S.book({ date, time, patientId: p.id, name: K.fullName(p), type: t.id, place: t.id === "home" ? "home" : "rooms", sample: true }));
    if (!r.ok) { er.textContent = r.error; er.hidden = false; fill(); return; }
    d.close(); A.toast("Booked: " + K.fullName(p) + ", " + K.fmtDay(date) + " at " + time + ".");
    st.setDate(date); render();
  });
}

/* ---------------- shared bits ---------------- */
const pts = () => S.db.patients;
const nextBooking = pid => S.db.bookings.filter(b => b.patientId === pid && b.status !== "cancelled" && b.date >= K.today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
const dayBookings = d => S.db.bookings.filter(b => b.date === d && b.status !== "cancelled").sort((a, b) => a.time.localeCompare(b.time));
const weekBookings = d => { const ws = K.weekStart(d), we = S.ymd(S.addDays(K.parse(ws), 6)); return S.db.bookings.filter(b => b.status !== "cancelled" && b.date >= ws && b.date <= we); };
const loggedThisWeek = p => { for (let i = 0; i < 7; i++) { const lg = p.log[S.ymd(S.addDays(new Date(), -i))]; if (lg && Object.values(lg).some(Boolean)) return true; } return false; };
const card = (cls, title, icon, bodyHtml, extra) => '<section class="wcard pcard ' + (cls || "") + '"><div class="c-head"><h2>' + A.icon(icon) + title + '</h2>' + (extra ? '<div class="c-extra">' + extra + '</div>' : "") + '</div>' + bodyHtml + '</section>';
const head = (title, sub, actions) => '<div class="w-head"><div class="wh-txt"><h1>' + title + '</h1><p>' + (sub ? '<span>' + sub + '</span>' : "") + '<span class="pill-sample">Sample data, demo only</span></p></div>' + (actions ? '<div class="row-btns wh-act">' + actions + '</div>' : "") + '</div>';
const nameOf = b => { const p = b.patientId && S.patient(b.patientId); return p ? K.fullName(p) : b.name || "Booking"; };
const priv = { get: pid => (A.ls.get("aa-ws-private-v1", {})[pid] || []), add(pid, text) { const all = A.ls.get("aa-ws-private-v1", {}); (all[pid] = all[pid] || []).unshift({ at: Date.now(), by: user.name, text }); A.ls.set("aa-ws-private-v1", all); } };
const customEx = () => A.ls.get("aa-ws-custom-ex-v1", []);
const allEx = () => S.EX.concat(customEx());

function apptRow(b) {
  const p = b.patientId && S.patient(b.patientId);
  const inner = '<span class="ap-time mono">' + b.time + '</span><span class="ap-bar" data-k="' + K.typeKey(b) + '"></span>' + (p ? K.avatar(p) : '<span class="av">?</span>') +
    '<span class="ap-txt"><b>' + esc(nameOf(b)) + '</b><small>' + (isAdmin ? esc(K.typeLabel(b)) : esc(p ? p.condition : K.typeLabel(b))) + '</small></span>' +
    '<span class="ap-type">' + K.visitType(b) + '<small class="mono">' + b.mins + ' min</small></span>';
  return isAdmin || !p ? '<li class="ap">' + inner + '</li>' : '<li><a class="ap" href="#patient/' + p.id + '">' + inner + '</a></li>';
}

/* ======================= DASHBOARD (Today) ======================= */
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const dur = m => m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
function timelineState(list) {
  const isToday = st.date === K.today(), past = st.date < K.today(), n = nowMin();
  let nextId = null;
  const rows = list.map(b => {
    const s = S.toMin(b.time), e = s + b.mins;
    const state = past ? "done" : !isToday ? "later" : e <= n ? "done" : s <= n ? "now" : "later";
    return { b, s, e, state };
  });
  if (isToday) { const nx = rows.find(r => r.state === "now") || rows.find(r => r.state === "later"); if (nx) nextId = nx.b.id; }
  return { rows, nextId, sig: rows.map(r => r.state[0]).join("") + (nextId || "") };
}
function countdownText(s, e) {
  const n = nowMin();
  if (n >= s && n < e) return "In session · ends " + S.fromMin(e);
  const left = s - n; return left <= 0 ? "Starting now" : "Starts in " + dur(left);
}
function updateCountdowns() { $$(".tl-count[data-s]").forEach(el => { el.textContent = countdownText(+el.dataset.s, +el.dataset.e); }); }
function spark(vals, label) {
  const W = 120, H = 34, max = Math.max(...vals, 1), step = vals.length > 1 ? W / (vals.length - 1) : W;
  const pt = vals.map((v, i) => [(i * step).toFixed(1), (H - 3 - (v / max) * (H - 8)).toFixed(1)]);
  const line = pt.map(p => p.join(",")).join(" ");
  const last = pt[pt.length - 1];
  return '<div class="spark"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><polygon class="sp-a" points="0,' + H + ' ' + line + ' ' + W + ',' + H + '"/><polyline class="sp-l" points="' + line + '"/></svg><i class="sp-dot" style="left:' + (last[0] / W * 100) + '%;top:' + (last[1] / H * 100) + '%"></i><span class="sr-only">' + esc(label) + '</span></div>';
}
function kpi(o) {
  return '<article class="kpi pcard"' + (o.tip ? ' title="' + esc(o.tip) + '"' : "") + '><div class="kpi-h"><span class="kpi-ico">' + A.icon(o.icon) + '</span><h2>' + esc(o.label) + '</h2></div>' +
    '<div class="kpi-v"><b>' + o.value + '</b>' + (o.unit ? '<span>' + o.unit + '</span>' : "") + '</div><p class="kpi-s">' + o.sub + '</p>' + (o.foot || "") + '</article>';
}
const dateSel = () => '<div class="datesel" role="group" aria-label="Choose a day">' +
  '<button class="icon-btn ds-prev" type="button" aria-label="Previous day" data-tip="Previous day">' + A.icon("chevronl") + '</button>' +
  '<label class="ds-lbl"><span class="sr-only">Pick a date</span>' + A.icon("calendar") + '<span class="ds-txt">' + K.fmtDay(st.date) + '</span><input type="date" class="ds-in" value="' + st.date + '"></label>' +
  '<button class="icon-btn ds-next" type="button" aria-label="Next day" data-tip="Next day">' + A.icon("chevron") + '</button>' +
  (st.date !== K.today() ? '<button class="btn-link ds-today" type="button">Back to today</button>' : "") + '</div>';
function wireDate(m) {
  const go = d => { st.setDate(d); render(); };
  const i = $(".ds-in", m); if (!i) return;
  i.addEventListener("change", () => { if (i.value) go(i.value); });
  $(".ds-prev", m).addEventListener("click", () => go(S.ymd(S.addDays(K.parse(st.date), -1))));
  $(".ds-next", m).addEventListener("click", () => go(S.ymd(S.addDays(K.parse(st.date), 1))));
  const t = $(".ds-today", m); if (t) t.addEventListener("click", () => go(K.today()));
}
const placeChip = (b, p) => b.place === "home"
  ? '<span class="tchip" data-k="home">' + A.icon("house") + 'Home visit' + (p && p.home ? " · " + esc(p.home) : "") + '</span>'
  : '<span class="tchip" data-k="rooms">' + A.icon("pin") + 'In-rooms</span>';
function timeline(day) {
  const T = timelineState(day);
  if (!day.length) return '<div class="empty-s">' + A.icon("calendar") + '<div><b>No appointments on ' + (st.date === K.today() ? "today" : K.fmtDay(st.date)) + '.</b><p>Online booking stays open for patients. You can also add one yourself.</p><button class="btn btn-sm btn-ghost" type="button" data-new-appt>' + A.icon("plus") + 'New appointment</button></div></div>';
  return '<ol class="tl" data-sig="' + T.sig + '">' + T.rows.map(r => {
    const b = r.b, p = b.patientId && S.patient(b.patientId), next = b.id === T.nextId;
    const status = r.state === "done" ? '<span class="stat" data-s="done">' + A.icon("check") + 'Done</span>'
      : next ? '<span class="stat" data-s="' + (r.state === "now" ? "now" : "next") + '">' + (r.state === "now" ? "Now" : "Next") + '</span>' : "";
    const body = (p ? K.avatar(p) : '<span class="av">?</span>') +
      '<span class="tl-txt"><b>' + esc(nameOf(b)) + '</b><small>' + esc(isAdmin || !p ? K.typeLabel(b) : p.condition) + '</small>' +
        '<span class="tl-chips">' + (b.type === "home" ? "" : '<span class="tchip" data-k="' + K.typeKey(b) + '"><i class="kdot"></i>' + esc(K.typeLabel(b)) + '</span>') + placeChip(b, p) + '</span>' +
        (next ? '<span class="tl-count" data-s="' + r.s + '" data-e="' + r.e + '">' + countdownText(r.s, r.e) + '</span>' : "") + '</span>' + status;
    const inner = isAdmin || !p ? '<button type="button" class="tl-card" data-ev="' + b.id + '" aria-label="Booking options: ' + esc(nameOf(b) + ", " + b.time) + '">' + body + '</button>'
      : '<a class="tl-card" href="#patient/' + p.id + '">' + body + '</a>';
    return '<li class="tl-i ' + r.state + (next ? " next" : "") + '" data-k="' + K.typeKey(b) + '"><span class="tl-time"><b class="mono">' + b.time + '</b><small>' + dur(b.mins) + '</small></span><span class="tl-rail" aria-hidden="true"><i></i></span>' + inner + '</li>';
  }).join("") + '</ol>';
}
function attention() {
  const items = [];
  pts().filter(p => S.unread(p.id, "practice")).forEach(p => {
    const last = S.thread(p.id).filter(x => x.from === "patient").slice(-1)[0];
    items.push({ p, tone: "msg", icon: "chat", title: K.fullName(p) + " sent a message", sub: last ? "“" + last.text.slice(0, 70) + (last.text.length > 70 ? "…" : "") + "”" : "", chip: S.unread(p.id, "practice") + " unread", act: '<a class="btn btn-sm btn-ghost" href="#messages/' + p.id + '">Reply</a>' });
  });
  if (B && B.draft) { const p = S.patient(B.pid); items.push({ p, tone: "plan", icon: "sparkle", title: "Draft plan waiting for your review", sub: B.name + " · " + K.fullName(p), chip: "Draft", act: '<a class="btn btn-sm btn-ghost" href="#plans/' + B.pid + '">Review draft</a>' }); }
  pts().filter(p => p.plan && (p.plan.week >= p.plan.weeks - 1 || p.phase === "Assessment")).forEach(p => {
    items.push({ p, tone: "plan", icon: "clipboard", title: p.phase === "Assessment" ? K.fullName(p) + " is in assessment" : K.fullName(p) + "'s plan is nearly done", sub: p.phase === "Assessment" ? "Confirm the first home programme" : "Week " + p.plan.week + " of " + p.plan.weeks + " · " + p.plan.name, chip: "Plan to review", act: '<a class="btn btn-sm btn-ghost" href="#plans/' + p.id + '">Review plan</a>' });
  });
  pts().filter(p => !loggedThisWeek(p) && Object.values(p.plan.days || {}).some(l => l.length)).forEach(p => {
    items.push({ p, tone: "quiet", icon: "dumbbell", title: K.fullName(p) + " hasn't logged exercises", sub: "Nothing ticked in the last 7 days · " + p.condition, chip: "No exercises logged", act: '<button class="btn btn-sm btn-ghost" type="button" data-checkin="' + p.id + '">Send check-in</button>' });
  });
  if (!items.length) return '<div class="empty-s">' + A.icon("check") + '<div><b>You\'re all caught up.</b><p>Unread messages, plans to review and patients who go quiet will show up here.</p></div></div>';
  const row = it => '<li class="at-i"><span class="at-ico" data-tone="' + it.tone + '">' + A.icon(it.icon) + '</span><span class="at-t"><b>' + esc(it.title) + '</b><small>' + esc(it.sub) + '</small><span class="stat" data-s="' + it.tone + '">' + esc(it.chip) + '</span></span>' + it.act + '</li>';
  const SHOW = 5;
  return '<ul class="at">' + items.slice(0, SHOW).map(row).join("") + '</ul>' +
    (items.length > SHOW ? '<details class="at-more"><summary>Show ' + (items.length - SHOW) + ' more</summary><ul class="at">' + items.slice(SHOW).map(row).join("") + '</ul></details>' : "");
}
function quickActions() {
  const qa = (attr, icon, label, hint) => '<' + (attr.startsWith("href") ? "a " + attr : 'button type="button" ' + attr) + ' class="qa">' + '<span class="qa-ico">' + A.icon(icon) + '</span><span><b>' + label + '</b><small>' + hint + '</small></span></' + (attr.startsWith("href") ? "a" : "button") + '>';
  return '<div class="qa-grid">' + (isAdmin
    ? qa("data-new-appt", "calendar", "New appointment", "Book a free slot") + qa("data-blk", "clock", "Block out time", "Leave, admin, travel") + qa('href="#calendar"', "calendar", "Open calendar", "Drag to reschedule") + qa("data-ask", "search", "Search", "Find a booking by name")
    : qa("data-new-appt", "calendar", "New appointment", "Book a free slot") + qa('href="#plans"', "clipboard", "New treatment plan", "Build the week") + qa('href="#messages"', "chat", "Message a patient", "Secure messages") + qa("data-blk", "clock", "Block out time", "Leave, admin, travel") + qa('href="#exercises"', "dumbbell", "Exercise library", "Preview or add your own") + qa("data-ask", "sparkle", "Ask Physio", "Search or draft a plan")) + '</div>';
}
function dashboard(m) {
  const isToday = st.date === K.today();
  const day = dayBookings(st.date), wk = weekBookings(st.date);
  const ws = K.weekStart(st.date), wdays = Array.from({ length: 6 }, (_, i) => S.ymd(S.addDays(K.parse(ws), i)));
  const perDay = wdays.map(d => dayBookings(d).length), perDayHome = wdays.map(d => dayBookings(d).filter(b => b.place === "home").length);
  const trendTxt = (vals) => wdays.map((d, i) => K.DAYS[K.parse(d).getDay()] + " " + vals[i]).join(", ");
  const T = timelineState(day), done = T.rows.filter(r => r.state === "done").length;
  const homeN = day.filter(b => b.place === "home").length;
  const dayLbl = isToday ? "today" : "on " + K.fmtDay(st.date);
  let kpis;
  if (isAdmin) {
    const free = S.slots(st.date, 45).filter(s => s.free).length;
    kpis = [
      kpi({ icon: "calendar", label: "Appointments " + dayLbl, value: day.length, sub: isToday && day.length ? done + " done · " + (day.length - done) + " to go" : homeN + " home visit" + (homeN === 1 ? "" : "s"), foot: '<div class="band thin" role="progressbar" aria-label="Appointments done" aria-valuenow="' + done + '" aria-valuemin="0" aria-valuemax="' + day.length + '" style="--v:0" data-v="' + (day.length ? done / day.length : 0) + '"><i></i></div>' }),
      kpi({ icon: "clock", label: "Sessions this week", value: wk.length, sub: "Monday to Saturday", foot: spark(perDay, "Sessions per day: " + trendTxt(perDay)) }),
      kpi({ icon: "car", label: "Home visits this week", value: wk.filter(b => b.place === "home").length, sub: "Route planned per day", foot: spark(perDayHome, "Home visits per day: " + trendTxt(perDayHome)) }),
      kpi({ icon: "plus", label: "Free 45-min slots", value: free, sub: free ? "Still open " + dayLbl : "Fully booked " + dayLbl })
    ];
  } else {
    const comp = Array.from({ length: 7 }, (_, i) => { const dt = S.addDays(new Date(), i - 6); let dn = 0, tot = 0; pts().forEach(p => { const l = (p.plan.days || {})[K.DAYS[dt.getDay()]] || []; tot += l.length; const lg = p.log[S.ymd(dt)] || {}; dn += l.filter(e => lg[e]).length; }); return tot ? Math.round(dn / tot * 100) : 0; });
    const compAvg = Math.round(comp.reduce((s, v) => s + v, 0) / comp.length);
    const active = pts().filter(p => p.phase !== "Recovery");
    const avg = Math.round(active.reduce((s, p) => s + p.progress, 0) / Math.max(1, active.length));
    kpis = [
      kpi({ icon: "calendar", label: "Appointments " + dayLbl, value: day.length, sub: isToday && day.length ? done + " done · " + (day.length - done) + " to go" : homeN + " home visit" + (homeN === 1 ? "" : "s"), foot: '<div class="band thin" role="progressbar" aria-label="Appointments done" aria-valuenow="' + done + '" aria-valuemin="0" aria-valuemax="' + day.length + '" style="--v:0" data-v="' + (day.length ? done / day.length : 0) + '"><i></i></div>' }),
      kpi({ icon: "clock", label: "Sessions this week", value: wk.length, sub: wk.filter(b => b.place === "home").length + " of them home visits", foot: spark(perDay, "Sessions per day: " + trendTxt(perDay)) }),
      kpi({ icon: "dumbbell", label: "Home exercises done", value: compAvg, unit: "%", sub: "All patients, last 7 days", foot: spark(comp, "Daily completion, last 7 days: " + comp.join("%, ") + "%"), tip: "Share of prescribed home exercises that patients ticked off" }),
      kpi({ icon: "activity", label: "Average plan progress", value: avg, unit: "%", sub: "Across " + active.length + " active plans", foot: '<div class="band thin" role="progressbar" aria-label="Average plan progress" aria-valuenow="' + avg + '" aria-valuemin="0" aria-valuemax="100" style="--v:0" data-v="' + avg / 100 + '"><i></i></div>' })
    ];
  }
  const legend = '<div class="legend"><span data-k="rooms">In-rooms</span><span data-k="home">Home visit</span><span data-k="paeds">Paediatrics</span><span data-k="womens">Women\'s health</span></div>';
  const tlCard = card("d-tl", isToday ? "Today's schedule" : "Schedule · " + K.fmtDay(st.date), "clock", timeline(day) + (day.length ? '<div class="c-foot">' + legend + '<a class="btn-link" href="#calendar">Open calendar' + A.icon("arrow") + '</a></div>' : ""), '<span class="c-meta mono">' + day.length + ' booked</span>');
  const qaCard = card("d-qa", "Quick actions", "plus", quickActions());
  const routeCard = card("d-route", "Home-visit route", "car", routeMap(st.date));
  const sub = day.length + " appointment" + (day.length === 1 ? "" : "s") + (homeN ? " · " + homeN + " home visit" + (homeN === 1 ? "" : "s") : "");
  const title = isToday ? "Today" : K.fmtLong(st.date);
  if (isAdmin) {
    m.innerHTML = head(title, sub, dateSel()) + '<div class="kpis">' + kpis.join("") + '</div><div class="dgrid">' + tlCard + qaCard + routeCard.replace("d-route", "d-route wide") + '</div>';
  } else {
    const attnCard = card("d-attn", "Needs your attention", "bell", attention());
    m.innerHTML = head(title, sub, dateSel()) + '<div class="kpis">' + kpis.join("") + '</div><div class="dgrid">' + tlCard + attnCard + routeCard + qaCard + '</div>';
  }
  wireDate(m); wireBlk(m);
  $$("[data-new-appt]", m).forEach(b => b.addEventListener("click", () => newAppointment()));
  $$("[data-ask]", m).forEach(b => b.addEventListener("click", () => cmd.open()));
  $$("[data-ev]", m).forEach(b => b.addEventListener("click", () => evDialog(b.dataset.ev)));
  $$("[data-checkin]", m).forEach(b => b.addEventListener("click", () => {
    const p = S.patient(b.dataset.checkin);
    st.prefill = { pid: p.id, text: "Hi " + p.first + ", just checking in. How are the home exercises going this week? Reply here if anything feels difficult or sore." };
    nav("messages/" + p.id);
  }));
}
function wireBlk(m) { $$("[data-blk]", m).forEach(b => b.addEventListener("click", () => blockoutDialog())); }

/* schematic route map: suburbs placed on a simple grid, not to scale */
const SUB = { Raslouw: [205, 140], Centurion: [265, 135], Rooihuiskraal: [120, 175], Heuweloord: [150, 205], "Wierda Park": [235, 105], Eldoraigne: [255, 160], Laudium: [115, 85], Erasmia: [90, 120], Hennopspark: [250, 70], Lyttelton: [305, 115], Clubview: [285, 170], Kosmosdal: [215, 225], Olievenhoutbosch: [105, 230], Thatchfield: [170, 240], Amberfield: [160, 215], Irene: [335, 185] };
function routeMap(date) {
  const stops = dayBookings(date).filter(b => b.place === "home").map(b => { const p = b.patientId && S.patient(b.patientId); const sub = (p && p.home) || b.area || b.suburb || "Centurion"; return { b, p, sub, xy: SUB[sub] || SUB.Centurion }; });
  const home = SUB.Raslouw;
  const pts2 = [home].concat(stops.map(s => s.xy)).concat(stops.length ? [home] : []);
  const path = pts2.map((q, i) => (i ? "L" : "M") + q[0] + " " + q[1]).join(" ");
  const svg = '<svg class="rmap" viewBox="0 0 400 280" role="img" aria-label="Schematic route map: practice in Raslouw' + (stops.length ? " then " + stops.map(s => s.sub).join(", ") : ", no home visits") + '">' +
    '<path class="r-river" d="M0 60 C80 50 120 110 190 95 S300 40 400 70"/>' +
    '<path class="r-road" d="M20 150 C120 150 180 130 400 140"/><path class="r-road" d="M200 0 C205 90 195 180 210 280"/><path class="r-road" d="M60 260 C140 200 260 200 380 230"/><path class="r-road thin" d="M90 20 C140 90 120 200 160 280"/><path class="r-road thin" d="M320 0 C300 80 330 200 300 280"/>' +
    Object.entries(SUB).map(([n, q]) => '<text x="' + q[0] + '" y="' + (q[1] + 16) + '" class="r-lbl" text-anchor="middle">' + n + '</text><circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.2" class="r-dot"/>').join("") +
    (stops.length ? '<path class="r-path" d="' + path + '"/>' : "") +
    '<g class="r-home"><circle cx="' + home[0] + '" cy="' + home[1] + '" r="13"/><text x="' + home[0] + '" y="' + (home[1] + 4) + '" text-anchor="middle">AA</text></g>' +
    stops.map((s, i) => '<g class="r-stop"><circle cx="' + s.xy[0] + '" cy="' + s.xy[1] + '" r="11"/><text x="' + s.xy[0] + '" y="' + (s.xy[1] + 4) + '" text-anchor="middle">' + (i + 1) + '</text></g>').join("") + '</svg>';
  return '<div class="rwrap">' + svg + '<ol class="rstops"><li><span class="rs-n">AA</span><span><b>Practice</b><small>' + esc(A.data.practice.address.line1) + ', Raslouw</small></span></li>' +
    (stops.length ? stops.map((s, i) => '<li><span class="rs-n">' + (i + 1) + '</span><span><b><span class="mono">' + s.b.time + '</span> · ' + esc(nameOf(s.b)) + '</b><small>' + esc(s.sub) + ' · ' + s.b.mins + ' min</small></span></li>').join("") : '<li class="muted">No home visits on ' + K.fmtDay(date) + '.</li>') +
    '</ol></div><p class="form-note">Schematic, not to scale. Full addresses open on the day of the visit.</p>';
}

/* ======================= PATIENTS ======================= */
const isDone = p => p.phase === "Recovery" && p.progress >= 85;
function patients(m) {
  const per = 6;
  let list = pts().filter(p => st.tab === "done" ? isDone(p) : !isDone(p));
  const q = st.q.toLowerCase();
  if (q) list = list.filter(p => (K.fullName(p) + " " + p.condition).toLowerCase().includes(q));
  if (st.phase) list = list.filter(p => p.phase === st.phase);
  if (st.th) list = list.filter(p => p.therapist === st.th);
  const pages = Math.max(1, Math.ceil(list.length / per)); st.page = Math.min(st.page, pages);
  const rows = list.slice((st.page - 1) * per, st.page * per);
  m.innerHTML = head("Patients", pts().length + " sample patients · fictional data", '<a class="btn btn-sm" href="#plans">' + A.icon("plus") + 'New plan</a>') +
    '<section class="wcard pcard"><div class="pt-tools">' +
      '<div class="seg" role="tablist" aria-label="Status"><button role="tab" aria-selected="' + (st.tab === "active") + '" aria-pressed="' + (st.tab === "active") + '" data-tab="active">Active</button><button role="tab" aria-selected="' + (st.tab === "done") + '" aria-pressed="' + (st.tab === "done") + '" data-tab="done">Completed</button></div>' +
      '<label class="pt-search">' + A.icon("search") + '<span class="sr-only">Search patients</span><input class="input" type="search" placeholder="Search name or condition" value="' + esc(st.q) + '"></label>' +
      '<label class="sr-only" for="f-th">Therapist</label><select class="select" id="f-th"><option value="">All therapists</option><option value="u_owner"' + (st.th === "u_owner" ? " selected" : "") + '>Asirah Ahmed</option><option value="u_locum"' + (st.th === "u_locum" ? " selected" : "") + '>Locum Physio</option></select>' +
    '</div><div class="chips-wrap pt-phases" role="group" aria-label="Filter by phase"><button class="chip" aria-pressed="' + !st.phase + '" data-ph="">All phases</button>' + K.PHASES.map(ph => '<button class="chip" aria-pressed="' + (st.phase === ph) + '" data-ph="' + ph + '">' + ph + '</button>').join("") + '</div>' +
    (rows.length ? '<div class="tbl-wrap"><table class="ptable"><thead><tr><th scope="col">Name</th><th scope="col">Condition</th><th scope="col">Therapist</th><th scope="col">Phase</th><th scope="col">Progress</th><th scope="col">Next session</th></tr></thead><tbody>' +
      rows.map(p => { const nb = nextBooking(p.id); const bc = p.progress >= 70 ? "g" : p.progress >= 40 ? "y" : "r";
        return '<tr data-pid="' + p.id + '"><td data-l="Name"><a href="#patient/' + p.id + '" class="pt-name">' + K.avatar(p) + '<span><b>' + esc(K.fullName(p)) + '</b>' + (p.child ? '<small>' + esc(p.age) + '</small>' : "") + '</span></a></td>' +
          '<td data-l="Condition">' + esc(p.condition) + '</td><td data-l="Therapist">' + TH(p.therapist) + '</td><td data-l="Phase">' + K.phaseChip(p.phase) + '</td>' +
          '<td data-l="Progress"><div class="pt-prog"><div class="band thin ' + bc + '" role="progressbar" aria-label="Progress" aria-valuenow="' + p.progress + '" aria-valuemin="0" aria-valuemax="100" style="--v:0" data-v="' + p.progress / 100 + '"><i></i></div><span class="mono">' + p.progress + '%</span></div></td>' +
          '<td data-l="Next session" class="mono">' + (nb ? K.fmtDay(nb.date) + " · " + nb.time : "–") + '</td></tr>'; }).join("") + '</tbody></table></div>'
      : '<div class="empty">No patients match. Clear the search or filters.</div>') +
    '<div class="pager"><span class="muted">' + list.length + ' result' + (list.length === 1 ? "" : "s") + '</span><div class="row-btns"><button class="btn btn-sm btn-ghost" data-pg="-1"' + (st.page <= 1 ? " disabled" : "") + '>‹ Previous</button><span class="mono pg-n">' + st.page + ' / ' + pages + '</span><button class="btn btn-sm btn-ghost" data-pg="1"' + (st.page >= pages ? " disabled" : "") + '>Next ›</button></div></div></section>';
  $$("[data-tab]", m).forEach(b => b.addEventListener("click", () => { st.tab = b.dataset.tab; st.page = 1; render(); }));
  $$("[data-ph]", m).forEach(b => b.addEventListener("click", () => { st.phase = b.dataset.ph; st.page = 1; render(); }));
  $("#f-th", m).addEventListener("change", e => { st.th = e.target.value; st.page = 1; render(); });
  const si = $(".pt-search input", m); let t;
  si.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { st.q = si.value; st.page = 1; render(); const n = $(".pt-search input"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 220); });
  $$("[data-pg]", m).forEach(b => b.addEventListener("click", () => { st.page += +b.dataset.pg; render(); }));
  $$("tbody tr", m).forEach(tr => tr.addEventListener("click", e => { if (!e.target.closest("a")) nav("patient/" + tr.dataset.pid); }));
}

/* ======================= PATIENT DETAIL ======================= */
function patientView(m) {
  const p = S.patient(st.arg);
  if (!p) { m.innerHTML = head("Patient not found") + '<a class="btn btn-sm" href="#patients">Back to patients</a>'; return; }
  const lg = p.log[K.today()] || {}, today = S.todays(p.id);
  const pn = K.painNow(p);
  const hist = S.db.bookings.filter(b => b.patientId === p.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const unit = p.metricUnit ?? "°";
  m.innerHTML = '<a class="btn-link" href="#patients">← Patients</a>' +
    '<div class="pd-head pcard">' + K.avatar(p, "lg") + '<div class="pd-id"><span class="pill-sample">Sample patient, fictional</span><h1>' + esc(K.fullName(p)) + (p.child ? ' <small class="kids">' + esc(p.age) + '</small>' : "") + '</h1><p>' + esc(p.condition) + ' · ' + TH(p.therapist) + '</p></div>' +
      '<div class="pd-meta">' + K.phaseChip(p.phase) + K.pctPill(p.progress) + '</div><div class="row-btns pd-acts"><a class="btn btn-sm" href="#plans/' + p.id + '">' + A.icon("plan") + 'Edit plan</a><a class="btn btn-sm btn-ghost" href="#messages/' + p.id + '">' + A.icon("chat") + 'Message</a></div></div>' +
    '<div class="pd-grid">' +
      '<section class="wcard pcard pd-journey"><div class="c-head"><h2>' + A.icon("plan") + 'Recovery journey</h2><span class="tape flat">Week ' + p.plan.week + ' of ' + p.plan.weeks + '</span></div><div class="jr"><div>' + K.journeyHtml(p) + '</div>' +
        '<div class="jr-visual">' + K.visual("portal-" + p.region, { photo: K.REGION_PHOTO[p.region], icon: K.regionIcon(p.region), label: "Treated area: " + p.region }) + (p.goals || []).slice(0, 3).map((g, i) => '<span class="float-chip"><i>' + ["✓", "↗", "★"][i] + '</i>' + esc(g) + '</span>').join("") + '</div></div></section>' +
      '<div class="pd-metrics">' + K.metricsHtml(p) + '</div>' +
      card("pd-today", "Today's programme", "check", today.length ? '<ul class="todo-mini">' + today.map(e => '<li class="' + (lg[e.id] ? "done" : "") + '"><span class="tm-tick">' + (lg[e.id] ? A.icon("check") : "") + '</span><span><b>' + esc(e.name) + '</b><small class="mono">' + K.doseText(K.dose(e, p.plan)) + '</small></span></li>').join("") + '</ul><p class="form-note">Ticks appear live as the patient logs them.</p>' : '<div class="empty">Rest day on the plan.</div>') +
      card("pd-rom", esc(p.metricLabel || "Range of motion") + " over time", "goniometer", K.barChart(p.rom, { target: p.romTarget, unit, slots: p.plan.weeks, label: (p.metricLabel || "ROM") + " by week" }) + '<details class="dt"><summary>Measurements table</summary>' + K.dataTable(p.rom, p.metricLabel || "ROM", unit) + '</details>') +
      card("pd-pain", "Pain log", "heart", (p.pain && p.pain.length ? '<table class="dtable"><thead><tr><th>Week</th><th>Average</th><th></th></tr></thead><tbody>' + p.pain.map(x => '<tr><th scope="row">' + x.w + '</th><td class="mono">' + x.v + '/10</td><td class="pf">' + A.painFace(Math.round(x.v)) + '</td></tr>').join("") + '</tbody></table>' : '<div class="empty">No pain scores recorded.</div>') + (pn.today ? '<p class="form-note">Patient logged <b class="mono">' + pn.v + '/10</b> today.</p>' : "")) +
      card("pd-private", "Assessment notes (private)", "lock", '<p class="form-note">Only visible to clinicians. Never shown to the patient.</p><form class="note-form" data-f="priv"><label class="sr-only" for="pv-in">Add a private note</label><textarea class="textarea" id="pv-in" placeholder="Assessment findings, clinical reasoning…"></textarea><button class="btn btn-sm">Save private note</button></form><ul class="nlist">' + priv.get(p.id).map(n => '<li><div class="n-meta"><b>' + esc(n.by) + '</b><span class="mono">' + K.fmtShort(S.ymd(new Date(n.at))) + '</span></div><p>' + esc(n.text) + '</p></li>').join("") + '<li><div class="n-meta"><b>Asirah Ahmed</b><span class="mono">' + K.fmtShort(p.journey[0].date || K.today()) + '</span></div><p>Initial assessment recorded in the clinical system. (Sample note.)</p></li></ul>') +
      card("pd-notes", "Notes for the patient", "doc", '<form class="note-form" data-f="pub"><label class="sr-only" for="pn-in">Add a note the patient will see</label><textarea class="textarea" id="pn-in" placeholder="Short, plain-language note. The patient sees it in My Recovery."></textarea><button class="btn btn-sm btn-teal">Share with patient</button></form><ul class="nlist">' + p.notes.slice(0, 5).map(n => '<li><div class="n-meta"><b>' + TH(n.by) + '</b><span class="mono">' + K.fmtShort(n.date) + '</span></div><p>' + esc(n.text) + '</p></li>').join("") + '</ul>') +
      card("pd-fb", "Patient feedback", "chat", p.feedback.length ? '<ul class="nlist">' + p.feedback.slice(0, 5).map(f => '<li><div class="n-meta"><b>' + esc((S.exercise(f.exId) || {}).name || "Exercise") + '</b><span class="mono">' + K.ago(f.at) + '</span></div><p>' + esc(f.text) + '</p></li>').join("") + '</ul>' : '<div class="empty">No exercise feedback yet.</div>') +
      card("pd-hist", "Session history", "clock", hist.length ? '<ul class="hist">' + hist.map(b => '<li class="' + b.status + '">' + K.tile(b.date) + '<span><b>' + esc(K.typeLabel(b)) + '</b><small><span class="mono">' + b.time + '</span> · ' + K.visitType(b) + (b.date < K.today() ? " · attended" : "") + '</small></span><span class="st-tag">' + (b.status === "cancelled" ? "Cancelled" : b.date < K.today() ? "Past" : "Upcoming") + '</span></li>').join("") + '</ul>' : '<div class="empty">No sessions yet.</div>') +
    '</div>';
  $('[data-f="priv"]', m).addEventListener("submit", e => { e.preventDefault(); const t = $("#pv-in").value.trim(); if (!t) return; priv.add(p.id, t); A.toast("Private note saved."); render(); });
  $('[data-f="pub"]', m).addEventListener("submit", e => { e.preventDefault(); const t = $("#pn-in").value.trim(); if (!t) return; K.mine(() => S.addNote(p.id, t)); A.toast("Note shared. The patient sees it now."); render(); });
}

/* ======================= TREATMENT PLAN BUILDER ======================= */
const REGIONS = [["knee", "Knee", "Knee"], ["hip", "Hip", "Hip"], ["spine", "Spine", "Spine"], ["shoulder", "Shoulder", "Shoulder"], ["pelvis", "Pelvic floor", "Pelvic floor"], ["lungs", "Breathing", "Breathing"], ["child", "Paediatric", "Paediatric play-based"]];
const regionCat = r => (REGIONS.find(x => x[0] === r) || [])[2] || "All";
function loadB(pid, draft) {
  const p = S.patient(pid);
  const src = draft || p.plan;
  B = { pid, name: src.name, weeks: src.weeks, week: src.week, region: draft ? draft.region : (p.region === "neuro" ? "spine" : p.region), days: {}, dose: JSON.parse(JSON.stringify(src.dose || {})), draft: !!draft, reviewed: false, sel: "Mon" };
  K.WEEK.forEach(d => B.days[d] = (src.days[d] || []).slice());
  st.libCat = regionCat(B.region);
}
function plans(m) {
  const pid = st.arg && S.patient(st.arg) ? st.arg : (B ? B.pid : "p01");
  if (!B || B.pid !== pid) loadB(pid);
  const p = S.patient(pid);
  const lib = allEx().filter(e => !e.custom).filter(e => st.libCat === "All" || e.cat === st.libCat);
  m.innerHTML = head("Treatment plan builder", "Build the week, then publish to " + esc(K.fullName(p)) + "'s My Recovery.", "") +
    (B.draft ? '<div class="draft-banner" role="status">' + A.icon("sparkle") + '<div><b>Draft by Ask Physio.</b> Nothing has been sent. Check every exercise and dose against your assessment, then approve and publish.</div></div>' : "") +
    '<section class="wcard pcard pb-setup"><div class="pb-fields">' +
      '<div class="field"><label for="pb-p">Patient</label><select class="select" id="pb-p">' + pts().map(x => '<option value="' + x.id + '"' + (x.id === pid ? " selected" : "") + '>' + esc(K.fullName(x)) + ' · ' + esc(x.condition) + '</option>').join("") + '</select></div>' +
      '<div class="field"><label for="pb-n">Plan name</label><input class="input" id="pb-n" value="' + esc(B.name) + '"></div>' +
      '<div class="field pb-num"><label for="pb-w">Weeks</label><input class="input mono" id="pb-w" type="number" min="1" max="52" value="' + B.weeks + '"></div>' +
      '<div class="field pb-num"><label for="pb-c">Current week</label><input class="input mono" id="pb-c" type="number" min="1" max="52" value="' + B.week + '"></div></div>' +
      '<div class="pb-region"><span class="flabel">Body region</span><div class="region-pick" role="group" aria-label="Body region">' + REGIONS.map(r => '<button type="button" class="rp" aria-pressed="' + (B.region === r[0]) + '" data-r="' + r[0] + '">' + A.icon(K.regionIcon(r[0])) + '<span>' + r[1] + '</span></button>').join("") + '</div></div></section>' +
    '<div class="pb-main">' +
      '<section class="wcard pcard pb-lib" aria-labelledby="lib-h"><div class="c-head"><h2 id="lib-h">' + A.icon("band") + 'Exercise library</h2></div>' +
        '<div class="chips-wrap" role="group" aria-label="Category"><button class="chip" aria-pressed="' + (st.libCat === "All") + '" data-c="All">All</button>' + [...new Set(S.EX.map(e => e.cat))].map(c => '<button class="chip" aria-pressed="' + (st.libCat === c) + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join("") + '</div>' +
        '<p class="form-note">Drag onto a day, or select a day and tap <b>Add</b>.</p>' +
        '<ul class="lib">' + lib.map(e => '<li class="lib-i" draggable="true" data-ex="' + e.id + '">' + K.visual("exercise-" + e.clip, { cls: "v-thumb", photo: K.exPhoto(e), icon: K.catIcon(e.cat), label: e.name }) + '<span><b>' + esc(e.name) + '</b><small class="mono">' + K.doseText(e) + '</small></span><button class="btn-link" type="button" data-add="' + e.id + '" aria-label="Add ' + esc(e.name) + ' to ' + B.sel + '">' + A.icon("plus") + 'Add</button></li>').join("") + '</ul></section>' +
      '<section class="wcard pcard pb-board" aria-labelledby="wk-h"><div class="c-head"><h2 id="wk-h">' + A.icon("calendar") + 'Week plan</h2><span class="muted">Adding to <b class="sel-day">' + B.sel + '</b></span></div>' +
        '<div class="board">' + K.WEEK.map(d => '<div class="col" data-day="' + d + '"><button type="button" class="col-h" aria-pressed="' + (B.sel === d) + '" data-sel="' + d + '">' + d + ' <span class="mono">' + B.days[d].length + '</span></button><ul class="col-l">' +
          (B.days[d].length ? B.days[d].map((id, i) => { const e = allEx().find(x => x.id === id); if (!e) return ""; const ds = K.dose(e, B); return '<li class="bi" draggable="true" data-day="' + d + '" data-i="' + i + '"><div class="bi-top">' + A.icon("drag") + '<b>' + esc(e.name) + '</b><button type="button" class="bi-x" data-rm aria-label="Remove ' + esc(e.name) + ' from ' + d + '">' + A.icon("x") + '</button></div>' +
            '<div class="bi-dose"><label>Sets<input class="mono" type="number" min="1" max="10" value="' + ds.sets + '" data-k="sets" data-ex="' + id + '"></label><label>Reps<input class="mono" type="number" min="1" max="50" value="' + ds.reps + '" data-k="reps" data-ex="' + id + '"></label><label>Hold s<input class="mono" type="number" min="0" max="120" value="' + ds.hold + '" data-k="hold" data-ex="' + id + '"></label></div>' +
            '<div class="bi-mv"><button type="button" data-mv="-1" aria-label="Move to previous day">‹</button><button type="button" data-mv="1" aria-label="Move to next day">›</button></div></li>'; }).join("") : '<li class="col-empty">Rest day</li>') + '</ul></div>').join("") + '</div>' +
        '<div class="pb-foot">' + (B.draft ? '<label class="check"><input type="checkbox" id="pb-rev"' + (B.reviewed ? " checked" : "") + '> I have reviewed every exercise and dose in this draft.</label>' : '<span class="form-note">Dose changes apply to every day the exercise appears.</span>') +
          '<div class="row-btns"><button class="btn btn-sm btn-ghost" id="pb-reset">Reset to current plan</button><button class="btn btn-sm btn-tape" id="pb-pub"' + (B.draft && !B.reviewed ? " disabled" : "") + '>Publish to patient →</button></div></div></section></div>';
  // fields
  $("#pb-p", m).addEventListener("change", e => nav("plans/" + e.target.value));
  $("#pb-n", m).addEventListener("input", e => { B.name = e.target.value; });
  $("#pb-w", m).addEventListener("input", e => { B.weeks = Math.max(1, +e.target.value || 1); });
  $("#pb-c", m).addEventListener("input", e => { B.week = Math.max(1, +e.target.value || 1); });
  $$(".rp", m).forEach(b => b.addEventListener("click", () => { B.region = b.dataset.r; st.libCat = regionCat(B.region); render(); }));
  $$("[data-c]", m).forEach(b => b.addEventListener("click", () => { st.libCat = b.dataset.c; render(); }));
  $$("[data-sel]", m).forEach(b => b.addEventListener("click", () => { B.sel = b.dataset.sel; $$("[data-sel]", m).forEach(x => x.setAttribute("aria-pressed", x === b)); $(".sel-day", m).textContent = B.sel; $$("[data-add]", m).forEach(a => a.setAttribute("aria-label", a.getAttribute("aria-label").replace(/ to \w+$/, " to " + B.sel))); }));
  $$("[data-add]", m).forEach(b => b.addEventListener("click", () => addEx(b.dataset.add, B.sel)));
  $$(".bi-dose input", m).forEach(i => i.addEventListener("change", () => { const id = i.dataset.ex; B.dose[id] = Object.assign({}, K.dose(allEx().find(x => x.id === id), B), { [i.dataset.k]: Math.max(0, +i.value || 0) }); render(); }));
  $$(".bi", m).forEach(li => {
    const d = li.dataset.day, i = +li.dataset.i;
    $("[data-rm]", li).addEventListener("click", () => { B.days[d].splice(i, 1); render(); A.toast("Removed from " + d + "."); });
    $$("[data-mv]", li).forEach(b => b.addEventListener("click", () => { const to = K.WEEK[(K.WEEK.indexOf(d) + +b.dataset.mv + 7) % 7]; moveEx(d, i, to); }));
    li.addEventListener("dragstart", e => { e.dataTransfer.setData("text/plain", "day:" + d + ":" + i); e.dataTransfer.effectAllowed = "move"; li.classList.add("dragging"); });
    li.addEventListener("dragend", () => li.classList.remove("dragging"));
  });
  $$(".lib-i", m).forEach(li => li.addEventListener("dragstart", e => { e.dataTransfer.setData("text/plain", "lib:" + li.dataset.ex); e.dataTransfer.effectAllowed = "copy"; }));
  $$(".col", m).forEach(col => {
    col.addEventListener("dragover", e => { e.preventDefault(); col.classList.add("over"); });
    col.addEventListener("dragleave", e => { if (!col.contains(e.relatedTarget)) col.classList.remove("over"); });
    col.addEventListener("drop", e => {
      e.preventDefault(); col.classList.remove("over");
      const t = e.dataTransfer.getData("text/plain"), to = col.dataset.day;
      if (t.startsWith("lib:")) addEx(t.slice(4), to);
      else if (t.startsWith("day:")) { const [, d, i] = t.split(":"); moveEx(d, +i, to); }
    });
  });
  const rev = $("#pb-rev", m); if (rev) rev.addEventListener("change", () => { B.reviewed = rev.checked; $("#pb-pub", m).disabled = !rev.checked; });
  $("#pb-reset", m).addEventListener("click", () => { loadB(pid); render(); A.toast("Reset to the published plan."); });
  $("#pb-pub", m).addEventListener("click", async () => {
    const total = K.WEEK.reduce((s, d) => s + B.days[d].length, 0);
    if (!total) { A.toast("Add at least one exercise first."); return; }
    if (!B.name.trim()) { A.toast("Give the plan a name."); $("#pb-n").focus(); return; }
    if (!await K.confirmBox("Publish this plan?", esc(K.fullName(p)) + " will see <b>" + esc(B.name) + "</b> (" + total + " exercise slots over the week) in My Recovery straight away.", "Publish", "Not yet")) return;
    const plan = { name: B.name.trim(), weeks: B.weeks, week: Math.min(B.week, B.weeks), days: JSON.parse(JSON.stringify(B.days)), dose: B.dose, region: B.region };
    K.mine(() => S.publishPlan(pid, plan));
    B.draft = false; B.reviewed = false;
    A.toast("Published. " + p.first + " has been notified.");
    render();
  });
}
function addEx(id, day) { if (B.days[day].includes(id)) { A.toast("Already on " + day + "."); return; } B.days[day].push(id); render(); const e = allEx().find(x => x.id === id); A.toast((e ? e.name : "Exercise") + " added to " + day + "."); }
function moveEx(from, i, to) { if (from === to) return; const id = B.days[from][i]; if (B.days[to].includes(id)) { A.toast("Already on " + to + "."); return; } B.days[from].splice(i, 1); B.days[to].push(id); render(); }

/* ======================= EXERCISE LIBRARY ======================= */
function exercises(m) {
  const cats = ["All", ...new Set(S.EX.map(e => e.cat)), "Custom"];
  const list = allEx().filter(e => st.exCat === "All" || (st.exCat === "Custom" ? e.custom : e.cat === st.exCat));
  m.innerHTML = head("Exercise library", S.EX.length + " exercises with demos" + (customEx().length ? " · " + customEx().length + " of your own" : ""), '<button class="btn btn-sm" id="ex-add">' + A.icon("plus") + 'Add your own</button>') +
    '<div class="chips-wrap" role="group" aria-label="Category" style="margin-bottom:16px">' + cats.map(c => '<button class="chip" aria-pressed="' + (st.exCat === c) + '" data-c="' + esc(c) + '">' + A.icon(K.catIcon(c)) + esc(c) + '</button>').join("") + '</div>' +
    '<div class="exgrid">' + list.map(e => '<article class="exc pcard"><button class="exc-v" type="button" data-ex="' + e.id + '" aria-label="Preview ' + esc(e.name) + '">' + K.visual("exercise-" + (e.clip || "custom"), { photo: K.exPhoto(e), icon: K.catIcon(e.cat), label: "Demo: " + e.name, inner: '<span class="v-play">' + A.icon("play") + '</span>' }) + '</button>' +
      '<div class="exc-b"><span class="tape flat ' + (e.custom ? "" : "teal") + '">' + esc(e.custom ? "Custom" : e.cat) + '</span><h3>' + esc(e.name) + '</h3><p>' + esc(e.desc) + '</p><div class="exc-f"><span class="mono">' + K.doseText(e) + '</span><span class="eq">' + A.icon(e.equip) + '</span></div></div></article>').join("") + '</div>';
  $$("[data-c]", m).forEach(b => b.addEventListener("click", () => { st.exCat = b.dataset.c; render(); }));
  $$("[data-ex]", m).forEach(b => b.addEventListener("click", () => K.openPlayer(allEx().find(x => x.id === b.dataset.ex))));
  $("#ex-add", m).addEventListener("click", () => {
    const d = K.dialog('<h2 class="h4">Add your own exercise</h2><form class="stack-f" novalidate><div class="field"><label for="ce-n">Name</label><input class="input" id="ce-n" required></div>' +
      '<div class="field"><label for="ce-c">Category</label><select class="select" id="ce-c">' + [...new Set(S.EX.map(e => e.cat))].map(c => '<option>' + esc(c) + '</option>').join("") + '</select></div>' +
      '<div class="field"><label for="ce-d">How to do it</label><textarea class="textarea" id="ce-d"></textarea></div>' +
      '<div class="pb-fields"><div class="field pb-num"><label for="ce-s">Sets</label><input class="input mono" id="ce-s" type="number" value="3"></div><div class="field pb-num"><label for="ce-r">Reps</label><input class="input mono" id="ce-r" type="number" value="10"></div><div class="field pb-num"><label for="ce-h">Hold s</label><input class="input mono" id="ce-h" type="number" value="0"></div></div>' +
      '<p class="form-note">Demo: saved in this browser. In the live version you can upload your own demo video.</p><div class="row-btns"><button class="btn btn-sm">Save exercise</button><button type="button" class="btn btn-sm btn-ghost" data-close>Cancel</button></div></form>', { label: "Add your own exercise" });
    $("form", d.el).addEventListener("submit", e => {
      e.preventDefault(); const n = $("#ce-n").value.trim(); if (!n) { $("#ce-n").setAttribute("aria-invalid", "true"); $("#ce-n").focus(); return; }
      const list = customEx(); list.push({ id: "cx-" + Date.now().toString(36), custom: true, name: n, cat: $("#ce-c").value, clip: "custom", equip: "babymat", desc: $("#ce-d").value.trim() || "Custom exercise.", sets: +$("#ce-s").value || 1, reps: +$("#ce-r").value || 1, hold: +$("#ce-h").value || 0 });
      A.ls.set("aa-ws-custom-ex-v1", list); d.close(); st.exCat = "Custom"; render(); A.toast("Added to your library.");
    });
  });
}

/* ======================= CALENDAR ======================= */
const SLOT = 44, H0 = 8 * 60, H1 = 17 * 60;
function calendar(m) {
  const days = st.calMode === "day" ? [st.date] : Array.from({ length: 6 }, (_, i) => S.ymd(S.addDays(K.parse(K.weekStart(st.date)), i)));
  const rows = (H1 - H0) / 30;
  m.innerHTML = head("Calendar", st.calMode === "day" ? K.fmtLong(st.date) : "Week of " + K.fmtLong(days[0]), '<button class="btn btn-sm btn-ghost" data-blk>' + A.icon("plus") + 'Add block-out</button>') +
    '<section class="wcard pcard"><div class="cal-tools"><div class="seg" role="group" aria-label="View"><button aria-pressed="' + (st.calMode === "day") + '" data-cm="day">Day</button><button aria-pressed="' + (st.calMode === "week") + '" data-cm="week">Week</button></div>' +
      '<div class="row-btns"><button class="btn btn-sm btn-ghost" data-nav="-1">‹ Prev</button><button class="btn btn-sm btn-ghost" data-nav="0">Today</button><button class="btn btn-sm btn-ghost" data-nav="1">Next ›</button></div>' +
      '<div class="legend"><span data-k="rooms">In-rooms</span><span data-k="home">Home visit</span><span data-k="paeds">Paediatrics</span><span data-k="womens">Women\'s health</span><span data-k="block">Blocked</span></div></div>' +
    '<p class="form-note">Drag a booking to move it (only free times are accepted), or tap it for options. Sunday closed.</p>' +
    '<div class="cal-scroll"><div class="cal ' + st.calMode + '" style="--rows:' + rows + ';--slot:' + SLOT + 'px;--cols:' + days.length + '">' +
      '<div class="cal-times">' + Array.from({ length: rows + 1 }, (_, i) => i % 2 ? "" : '<span class="mono" style="top:' + (i * SLOT) + 'px">' + S.fromMin(H0 + i * 30) + '</span>').join("") + '</div>' +
      days.map(d => {
        const h = A.data.hours[K.parse(d).getDay()];
        const closedFrom = h.open ? (S.toMin(h.close) - H0) / 30 * SLOT : 0;
        return '<div class="cal-col" data-date="' + d + '"><div class="cal-dh' + (d === K.today() ? " today" : "") + '">' + K.fmtDay(d) + '</div><div class="cal-body">' +
          (h.open && S.toMin(h.close) < H1 ? '<div class="cal-closed" style="top:' + closedFrom + 'px;bottom:0">Closed</div>' : "") + (!h.open ? '<div class="cal-closed" style="top:0;bottom:0">Closed</div>' : "") +
          S.db.blockouts.filter(b => b.date === d).map(b => '<div class="cal-blk" style="top:' + (S.toMin(b.from) - H0) / 30 * SLOT + 'px;height:' + (S.toMin(b.to) - S.toMin(b.from)) / 30 * SLOT + 'px"><span class="mono">' + b.from + '–' + b.to + '</span> Blocked</div>').join("") +
          dayBookings(d).map(b => { const top = (S.toMin(b.time) - H0) / 30 * SLOT, hh = b.mins / 30 * SLOT - 4; const p = b.patientId && S.patient(b.patientId);
            return '<button type="button" class="cal-ev" data-k="' + K.typeKey(b) + '" data-id="' + b.id + '" style="top:' + top + 'px;height:' + hh + 'px" aria-label="' + esc(nameOf(b) + ", " + K.typeLabel(b) + ", " + K.fmtDay(b.date) + " " + b.time) + '"><span class="mono">' + b.time + '</span><b>' + esc(nameOf(b)) + '</b><small>' + esc(isAdmin || !p ? K.typeLabel(b) : p.condition) + '</small></button>'; }).join("") +
          '</div></div>';
      }).join("") + '</div></div></section>';
  wireBlk(m);
  $$("[data-cm]", m).forEach(b => b.addEventListener("click", () => { st.calMode = b.dataset.cm; render(); }));
  $$("[data-nav]", m).forEach(b => b.addEventListener("click", () => { const n = +b.dataset.nav; st.setDate(n ? S.ymd(S.addDays(K.parse(st.date), n * (st.calMode === "day" ? 1 : 7))) : K.today()); render(); }));
  $$(".cal-ev", m).forEach(ev => dragEv(ev, m));
}
function dragEv(ev, m) {
  let sx, sy, moved = false, cols, target = null;
  ev.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    sx = e.clientX; sy = e.clientY; moved = false; ev.setPointerCapture(e.pointerId);
    cols = $$(".cal-col", m).map(c => ({ c, r: $(".cal-body", c).getBoundingClientRect(), d: c.dataset.date }));
  });
  ev.addEventListener("pointermove", e => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true; ev.classList.add("dragging");
    ev.style.transform = "translate(" + dx + "px," + dy + "px)";
    const col = cols.find(c => e.clientX >= c.r.left && e.clientX <= c.r.right) || null;
    if (col) { const y = parseFloat(ev.style.top) + dy; const mins = Math.round(y / SLOT) * 30 + H0; target = { d: col.d, t: S.fromMin(Math.max(H0, Math.min(H1 - 30, mins))) }; ev.dataset.ghost = K.fmtDay(target.d) + " " + target.t; }
  });
  const end = async () => {
    if (sx == null) return; sx = null;
    if (!moved) { evDialog(ev.dataset.id); return; }
    ev.classList.remove("dragging"); ev.style.transform = "";
    const b = S.db.bookings.find(x => x.id === ev.dataset.id);
    if (target && b && (target.d !== b.date || target.t !== b.time)) {
      const r = K.mine(() => S.reschedule(b.id, target.d, target.t));
      A.toast(r.ok ? nameOf(b) + " moved to " + K.fmtDay(target.d) + " at " + target.t + ". Patient notified." : r.error + " The booking stays where it was.");
    }
    target = null; render();
  };
  ev.addEventListener("pointerup", end); ev.addEventListener("pointercancel", () => { sx = null; ev.classList.remove("dragging"); ev.style.transform = ""; });
  ev.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); evDialog(ev.dataset.id); } });
}
function evDialog(id) {
  const b = S.db.bookings.find(x => x.id === id); if (!b) return;
  const p = b.patientId && S.patient(b.patientId);
  const days = S.nextOpenDays(14).filter(d => d >= K.today());
  const d = K.dialog('<div class="pl-head"><div><span class="eyebrow">' + K.visitType(b) + '</span><h2 class="h4">' + esc(nameOf(b)) + '</h2></div><button class="icon-btn" data-close aria-label="Close">' + A.icon("x") + '</button></div>' +
    '<p class="muted">' + esc(K.typeLabel(b)) + ' · ' + K.fmtLong(b.date) + ' · <span class="mono">' + b.time + '</span> · <span class="mono">' + b.mins + '</span> min</p>' +
    '<div class="pb-fields"><div class="field"><label for="mv-d">Move to day</label><select class="select" id="mv-d">' + days.map(x => '<option value="' + x + '"' + (x === b.date ? " selected" : "") + '>' + K.fmtDay(x) + '</option>').join("") + '</select></div><div class="field"><label for="mv-t">Time</label><select class="select mono" id="mv-t"></select></div></div>' +
    '<div class="row-btns" style="margin-top:16px"><button class="btn btn-sm" data-mv>Move booking</button>' + (p && !isAdmin ? '<a class="btn btn-sm btn-ghost" href="#patient/' + p.id + '" data-close>Open patient</a>' : "") + '<button class="btn btn-sm btn-ghost danger" data-cx>Cancel booking</button></div>', { label: "Booking options", cls: "ov-sm" });
  const fill = () => { const sl = S.slots($("#mv-d").value, b.mins).filter(s => s.free || ($("#mv-d").value === b.date && s.time === b.time)); $("#mv-t").innerHTML = sl.length ? sl.map(s => '<option' + (s.time === b.time ? " selected" : "") + '>' + s.time + '</option>').join("") : '<option value="">No free times</option>'; };
  fill(); $("#mv-d").addEventListener("change", fill);
  $("[data-mv]", d.el).addEventListener("click", () => { const t = $("#mv-t").value; if (!t) return; const r = K.mine(() => S.reschedule(b.id, $("#mv-d").value, t)); A.toast(r.ok ? "Moved to " + K.fmtDay($("#mv-d").value) + " at " + t + "." : r.error); if (r.ok) { d.close(); render(); } });
  $("[data-cx]", d.el).addEventListener("click", async () => { d.close(); if (await K.confirmBox("Cancel this booking?", esc(nameOf(b)) + ", " + K.fmtLong(b.date) + " at <span class='mono'>" + b.time + "</span>.", "Cancel booking", "Keep it")) { K.mine(() => S.cancel(b.id)); A.toast("Booking cancelled."); render(); } });
}
function blockoutDialog() {
  const times = []; for (let x = H0; x <= H1; x += 30) times.push(S.fromMin(x));
  const d = K.dialog('<h2 class="h4">Add a block-out</h2><p class="muted" style="margin:6px 0 14px">Blocked times can\'t be booked online.</p><form novalidate><div class="pb-fields"><div class="field"><label for="bo-d">Date</label><input class="input" type="date" id="bo-d" value="' + st.date + '"></div>' +
    '<div class="field"><label for="bo-f">From</label><select class="select mono" id="bo-f">' + times.slice(0, -1).map(t => '<option' + (t === "12:00" ? " selected" : "") + '>' + t + '</option>').join("") + '</select></div><div class="field"><label for="bo-t">To</label><select class="select mono" id="bo-t">' + times.slice(1).map(t => '<option' + (t === "13:00" ? " selected" : "") + '>' + t + '</option>').join("") + '</select></div></div>' +
    '<p class="err" hidden></p><div class="row-btns" style="margin-top:16px"><button class="btn btn-sm">Block this time</button><button type="button" class="btn btn-sm btn-ghost" data-close>Cancel</button></div></form>', { label: "Add a block-out", cls: "ov-sm" });
  $("form", d.el).addEventListener("submit", e => {
    e.preventDefault(); const dt = $("#bo-d").value, f = $("#bo-f").value, t = $("#bo-t").value, er = $(".err", d.el);
    if (!dt || S.toMin(t) <= S.toMin(f)) { er.textContent = "Choose a date and an end time after the start."; er.hidden = false; return; }
    K.mine(() => S.addBlockout(dt, f, t)); d.close(); A.toast("Blocked " + K.fmtDay(dt) + " " + f + "–" + t + "."); render();
  });
}

/* ======================= MESSAGES ======================= */
function messages(m) {
  const threads = pts().map(p => ({ p, list: S.thread(p.id) })).filter(t => t.list.length || t.p.id === st.arg).sort((a, b) => ((b.list.slice(-1)[0] || {}).at || 0) - ((a.list.slice(-1)[0] || {}).at || 0));
  const cur = st.arg && S.patient(st.arg);
  m.innerHTML = head("Messages", "Secure patient messages. Patients are told this is not for emergencies.", "") +
    '<div class="msg-ui' + (cur ? " has-cur" : "") + '"><section class="wcard pcard th-list" aria-label="Conversations"><div class="field"><label for="nt">New conversation</label><select class="select" id="nt"><option value="">Choose a patient…</option>' + pts().map(p => '<option value="' + p.id + '">' + esc(K.fullName(p)) + '</option>').join("") + '</select></div><ul class="rplist">' +
      threads.map(t => { const n = S.unread(t.p.id, "practice"), last = t.list.slice(-1)[0]; return '<li><a href="#messages/' + t.p.id + '"' + (cur && cur.id === t.p.id ? ' aria-current="true"' : "") + '>' + K.avatar(t.p) + '<span><b>' + esc(K.fullName(t.p)) + '</b><small>' + esc(last ? last.text.slice(0, 50) : "No messages yet") + '</small></span>' + (n ? '<span class="ubadge">' + n + '</span>' : "") + '</a></li>'; }).join("") + '</ul></section>' +
    '<section class="wcard pcard th-conv" aria-label="Conversation">' + (cur ? '<div class="c-head"><h2><a class="btn-link th-back" href="#messages" aria-label="Back to conversations">‹</a>' + K.avatar(cur, "sm") + esc(K.fullName(cur)) + '</h2><a class="btn-link" href="#patient/' + cur.id + '">Patient →</a></div><div class="thread" role="log" aria-live="polite"></div>' +
      '<form class="msend"><label class="sr-only" for="ws-m">Reply</label><input class="input" id="ws-m" autocomplete="off" placeholder="Reply to ' + esc(cur.first) + '…"><button aria-label="Send">' + A.icon("arrow") + '</button></form><p class="form-note" style="margin-top:8px">POPIA: keep clinical detail in the portal; WhatsApp and email carry time and place only.</p>' : '<div class="empty">Choose a conversation.</div>') + '</section></div>';
  $("#nt", m).addEventListener("change", e => { if (e.target.value) nav("messages/" + e.target.value); });
  if (cur) {
    fillThread(cur.id);
    if (S.unread(cur.id, "practice")) { K.mine(() => S.markRead(cur.id, "practice")); badge(); }
    if (st.prefill && st.prefill.pid === cur.id) { const i = $("#ws-m"); i.value = st.prefill.text; st.prefill = null; i.focus(); i.setSelectionRange(i.value.length, i.value.length); A.toast("Check-in drafted. Edit it, then press send."); }
    $(".msend", m).addEventListener("submit", e => { e.preventDefault(); const i = $("#ws-m"), t = i.value.trim(); if (!t) return; K.mine(() => S.sendMessage(cur.id, "practice", t)); i.value = ""; fillThread(cur.id); i.focus(); });
  }
}
function fillThread(pid) {
  const th = $(".th-conv .thread"); if (!th) return;
  th.innerHTML = S.thread(pid).map(x => '<div class="bub ' + (x.from === "practice" ? "me" : "") + '">' + esc(x.text) + '<small>' + (x.from === "practice" ? "Practice" : "Patient") + ' · ' + K.ago(x.at) + '</small></div>').join("") || '<div class="empty">No messages yet.</div>';
  th.scrollTop = th.scrollHeight;
}

/* ======================= REPORTS ======================= */
function reports(m) {
  const ws0 = K.weekStart(K.today());
  const weeks = Array.from({ length: 6 }, (_, i) => { const s = S.ymd(S.addDays(K.parse(ws0), (i - 3) * 7)), e = S.ymd(S.addDays(K.parse(s), 6)); return { w: K.fmtShort(s), v: S.db.bookings.filter(b => b.status !== "cancelled" && b.date >= s && b.date <= e).length }; });
  const comp = pts().map(p => ({ p, c: S.completion(p.id, 7) })).sort((a, b) => b.c - a.c);
  const phases = K.PHASES.map(ph => [ph, pts().filter(p => p.phase === ph).length]);
  m.innerHTML = head("Reports", "Sample data only. Figures are computed live from the demo store.", isOwner ? '<button class="btn btn-sm" id="csv-p">' + A.icon("download") + 'Patients CSV</button><button class="btn btn-sm btn-ghost" id="csv-b">' + A.icon("download") + 'Bookings CSV</button>' : "") +
    (isOwner ? "" : '<p class="form-note" style="margin:-6px 0 16px">CSV exports are available to the practice owner.</p>') +
    '<div class="dgrid">' + card("r-sess", "Sessions per week", "chart", K.barChart(weeks, { unit: "", label: "Sessions per week: " + weeks.map(w => w.w + " " + w.v).join(", ") }) + '<p class="form-note">Weeks starting Monday. The last bar is the latest week with bookings shown in coral.</p><details class="dt"><summary>Show as a table</summary>' + K.dataTable(weeks, "Sessions", "") + '</details>') +
    card("r-comp", "Plan completion (last 7 days)", "band", '<ul class="comp">' + comp.map(x => '<li><a href="#patient/' + x.p.id + '">' + K.avatar(x.p, "sm") + '<span>' + esc(K.fullName(x.p)) + '</span></a><div class="band thin ' + (x.c >= 70 ? "g" : x.c >= 40 ? "y" : "r") + '" role="progressbar" aria-label="Completion" aria-valuenow="' + x.c + '" aria-valuemin="0" aria-valuemax="100" style="--v:0" data-v="' + x.c / 100 + '"><i></i></div><span class="mono">' + x.c + '%</span></li>').join("") + '</ul>') +
    card("r-phase", "Patients by phase", "users", '<div class="chips-wrap">' + phases.map(([ph, n]) => K.phaseChip(ph).replace("</span>", ' <b class="mono">' + n + '</b></span>')).join("") + '</div>') + '</div>';
  if (isOwner) {
    $("#csv-p", m).addEventListener("click", () => { K.downloadCSV("aa-patients-sample.csv", [["id", "name", "condition", "therapist", "phase", "progress", "completion_7d", "next_session"]].concat(pts().map(p => { const nb = nextBooking(p.id); return [p.id, K.fullName(p), p.condition, TH(p.therapist), p.phase, p.progress, S.completion(p.id, 7), nb ? nb.date + " " + nb.time : ""]; }))); A.toast("Patients CSV downloaded (sample data)."); });
    $("#csv-b", m).addEventListener("click", () => { K.downloadCSV("aa-bookings-sample.csv", [["date", "time", "minutes", "name", "type", "place", "status"]].concat(S.db.bookings.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(b => [b.date, b.time, b.mins, nameOf(b), K.typeLabel(b), K.visitType(b), b.status]))); A.toast("Bookings CSV downloaded (sample data)."); });
  }
}

/* ======================= SETTINGS (owner) ======================= */
function settings(m) {
  m.innerHTML = head("Settings", "Practice owner only.", "") + '<div class="dgrid">' +
    card("s-hours", "Practice hours", "clock", '<ul class="hours-l">' + A.data.hours.slice(1).concat(A.data.hours[0]).map(h => '<li><span>' + h.label + '</span><span class="mono">' + (h.open ? h.open + "–" + h.close : "Closed") + '</span></li>').join("") + '</ul><p class="form-note">Online booking uses these hours and your block-outs.</p>') +
    card("s-team", "Team & roles", "users", '<table class="dtable"><thead><tr><th>Name</th><th>Role</th><th>Access</th></tr></thead><tbody>' + S.db.users.map(u => '<tr><td>' + esc(u.name) + '</td><td>' + esc(u.role) + '</td><td>' + ({ owner: "Everything", locum: "Patients, plans, calendar, messages", admin: "Bookings and calendar", patient: "Own records only" }[u.role]) + '</td></tr>').join("") + '</tbody></table><p class="form-note">Live version: two-factor sign-in for staff and an 8-hour session timeout.</p>') +
    card("s-audit", "Audit log", "shield", (S.db.audit.length ? '<ul class="audit">' + S.db.audit.slice(0, 14).map(a => '<li><span class="mono">' + new Date(a.at).toLocaleString("en-ZA", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + '</span><span>' + esc(a.action) + '</span><small class="mono">' + esc(a.detail || "") + '</small></li>').join("") + '</ul>' : '<div class="empty">No events yet.</div>')) +
    card("s-demo", "Demo data", "settings", '<p class="muted">Reset all sample patients, bookings and messages to the starting state. Affects this browser only.</p><button class="btn btn-sm btn-ghost danger" id="reset">Reset demo data</button>') + '</div>';
  $("#reset", m).addEventListener("click", async () => { if (await K.confirmBox("Reset demo data?", "All sample changes in this browser (bookings, plans, messages, ticks) go back to the start. This can't be undone.", "Reset", "Cancel")) { K.mine(() => S.reset()); B = null; A.toast("Demo data reset."); render(); } });
}

/* ======================= AA ASSISTANT (staff intents) ======================= */
function assistant(q, out, api) {
  const ql = q.toLowerCase();
  const goto = h => { api.close(); setTimeout(() => nav(h), 150); };
  if (A.isRedFlag(q)) { K.say(out, '<div class="emergency" role="alert">' + A.icon("heart") + '<div>If a patient reports this, advise them: <b>' + esc(A.data.emergency) + '</b></div></div>'); return; }
  if (/route|home.?visit/.test(ql)) {
    const d = /tomorrow/.test(ql) ? S.ymd(S.addDays(new Date(), 1)) : st.date;
    const hv = dayBookings(d).filter(b => b.place === "home");
    const r = K.say(out, hv.length ? '<p>Home visits on <b>' + K.fmtLong(d) + '</b>:</p><div class="pal-res">' + hv.map(b => { const p = b.patientId && S.patient(b.patientId); return '<button data-go="dashboard">' + A.icon("home") + '<span><span class="mono">' + b.time + '</span> · ' + esc(nameOf(b)) + '<small>' + esc((p && p.home) || "Centurion") + ' · ' + b.mins + ' min</small></span></button>'; }).join("") + '</div>' : '<p>No home visits on ' + K.fmtLong(d) + '.</p>');
    $$("[data-go]", r).forEach(b => b.addEventListener("click", () => goto("dashboard")));
    return;
  }
  if (/calendar|block/.test(ql)) { goto("calendar"); return; }
  if (isAdmin) {
    const hits = S.db.bookings.filter(b => b.status !== "cancelled" && b.date >= K.today() && nameOf(b).toLowerCase().includes(ql)).slice(0, 6);
    K.say(out, hits.length ? '<div class="pal-res">' + hits.map(b => '<button>' + A.icon("calendar") + '<span>' + esc(nameOf(b)) + '<small>' + K.fmtDay(b.date) + ' · ' + b.time + '</small></span></button>').join("") + '</div>' : "<p>I can find bookings by name and show today's home-visit route.</p>");
    $$(".pal-res button", out).forEach(b => b.addEventListener("click", () => goto("calendar")));
    return;
  }
  if (/no exercise|not logged|nothing logged|haven.?t logged|no.*log/.test(ql)) {
    const quiet = pts().filter(p => !loggedThisWeek(p));
    const r = K.say(out, '<p><b>' + quiet.length + '</b> patients have no exercises logged in the last 7 days:</p><div class="pal-res">' + quiet.map(p => '<button data-p="' + p.id + '">' + K.avatar(p, "sm") + '<span>' + esc(K.fullName(p)) + '<small>' + esc(p.condition) + ' · ' + p.phase + '</small></span></button>').join("") + '</div>');
    $$("[data-p]", r).forEach(b => b.addEventListener("click", () => goto("patient/" + b.dataset.p)));
    return;
  }
  if (/draft|template/.test(ql) && /plan|programme|program/.test(ql)) {
    const wk = +((ql.match(/week\s*(\d+)/) || [])[1] || 4);
    const named = pts().find(p => ql.includes(p.first.toLowerCase()) && p.first !== "Sample");
    const region = /shoulder/.test(ql) ? "shoulder" : /back|spine/.test(ql) ? "spine" : /hip/.test(ql) ? "hip" : /pelvic|postpartum/.test(ql) ? "pelvis" : /chest|breath/.test(ql) ? "lungs" : "knee";
    const p = named || pts().find(p => p.region === region && /post-op/i.test(p.condition)) || pts().find(p => p.region === region) || S.patient("p01");
    const T = {
      knee: { a: ["ex-heel", "ex-quad", "ex-squat", "ex-bridge"], b: ["ex-heel", "ex-bal", "ex-calf", "ex-ham"], dose: { "ex-quad": { sets: 3, reps: 12, hold: 5 }, "ex-squat": { sets: 3, reps: 8, hold: 0 } } },
      hip: { a: ["ex-bridge", "ex-squat", "ex-calf"], b: ["ex-bal", "ex-bridge"], dose: {} },
      spine: { a: ["ex-spine", "ex-bridge", "ex-breath"], b: ["ex-ham", "ex-tilt"], dose: {} },
      shoulder: { a: ["ex-shoulder", "ex-breath"], b: ["ex-shoulder"], dose: {} },
      pelvis: { a: ["ex-tilt", "ex-bridge", "ex-breath"], b: ["ex-tilt"], dose: {} },
      lungs: { a: ["ex-breath", "ex-shoulder"], b: ["ex-breath"], dose: {} }
    }[region];
    const draft = { name: (region === "knee" ? "Post-op knee" : region[0].toUpperCase() + region.slice(1)) + " home plan: week " + wk + " (draft)", weeks: Math.max(p.plan.weeks, wk + 2), week: wk, region, dose: T.dose,
      days: { Mon: T.a.slice(), Tue: T.b.slice(), Wed: T.a.slice(), Thu: T.b.slice(), Fri: T.a.slice(), Sat: T.b.slice(0, 2), Sun: [] } };
    loadB(p.id, draft);
    const r = K.say(out, '<p>I\'ve drafted <b>' + esc(draft.name) + '</b> for <b>' + esc(K.fullName(p)) + '</b> from the ' + region + ' template in your library.</p><p class="form-note">It is a <b>draft only</b>. Nothing is sent to the patient until you review every exercise and dose, tick "reviewed" and publish.</p><p><button class="btn btn-sm btn-tape" data-open>Review the draft →</button></p>');
    $("[data-open]", r).addEventListener("click", () => goto("plans/" + p.id));
    return;
  }
  const words = ql.split(/\s+/).filter(w => w.length > 2);
  const hits = pts().filter(p => { const h = (K.fullName(p) + " " + p.condition + " " + p.phase).toLowerCase(); return h.includes(ql) || words.some(w => h.includes(w)); });
  const exh = allEx().filter(e => e.name.toLowerCase().includes(ql) || words.some(w => e.name.toLowerCase().includes(w)));
  if (hits.length || exh.length) {
    const r = K.say(out, (hits.length ? '<p>Patients:</p><div class="pal-res">' + hits.slice(0, 6).map(p => '<button data-p="' + p.id + '">' + K.avatar(p, "sm") + '<span>' + esc(K.fullName(p)) + '<small>' + esc(p.condition) + ' · ' + p.phase + '</small></span></button>').join("") + '</div>' : "") +
      (exh.length ? '<p style="margin-top:10px">Exercises:</p><div class="pal-res">' + exh.slice(0, 4).map(e => '<button data-e="' + e.id + '">' + A.icon(e.equip) + '<span>' + esc(e.name) + '<small>' + esc(e.cat) + '</small></span></button>').join("") + '</div>' : ""));
    $$("[data-p]", r).forEach(b => b.addEventListener("click", () => goto("patient/" + b.dataset.p)));
    $$("[data-e]", r).forEach(b => b.addEventListener("click", () => { api.close(); setTimeout(() => K.openPlayer(allEx().find(x => x.id === b.dataset.e)), 260); }));
    return;
  }
  K.say(out, "<p>Try a patient's name or condition, \"Show patients with no exercises logged this week\", \"Who's on my home-visit route today?\" or \"Draft a home plan for post-op knee week 4\". I never diagnose, and drafts always need your review.</p>");
}

/* ======================= REALTIME ======================= */
function live() {
  let lastTyped = 0, rt;
  const soft = () => { clearTimeout(rt); rt = setTimeout(() => { if (st.view !== "plans" && !document.querySelector(".ov")) render(); else badge(); }, 120); };
  S.on(evt => {
    const t = evt && evt.t, own = K.isOwn();
    if (t === "sync") { setTimeout(() => { if (Date.now() - lastTyped > 900) soft(); }, 400); return; }
    lastTyped = Date.now();
    if (t === "reset") { B = null; render(); return; }
    if (own) return;
    const pn = id => { const p = S.patient(id); return p ? K.fullName(p) : "A patient"; };
    if (t === "booking") {
      const b = S.db.bookings.find(x => x.id === evt.id);
      if (b) notify(b.status === "cancelled" ? "Cancelled: " + nameOf(b) + ", " + K.fmtDay(b.date) + " " + b.time : (Date.now() - (b.created || 0) < 15000 ? "New booking: " : "Rescheduled: ") + nameOf(b) + ", " + K.fmtDay(b.date) + " " + b.time, "#calendar");
    }
    if (!isAdmin) {
      if (t === "exercise" && evt.done) { const e = S.exercise(evt.exId); notify(pn(evt.pid) + " completed " + (e ? e.name : "an exercise") + ".", "#patient/" + evt.pid); }
      if (t === "message" && evt.from === "patient") notify("New message from " + pn(evt.pid) + ".", "#messages/" + evt.pid);
      if (t === "pain") notify(pn(evt.pid) + " logged pain " + evt.v + "/10.", "#patient/" + evt.pid);
      if (t === "message" && st.view === "messages" && st.arg === evt.pid) { fillThread(evt.pid); if (S.unread(evt.pid, "practice")) K.mine(() => S.markRead(evt.pid, "practice")); badge(); return; }
    }
    if (["booking", "blockout", "exercise", "message", "read", "pain", "plan", "note", "feedback"].includes(t)) soft();
  });
}

/* ---------------- start (guard: staff only) ---------------- */
if (!user || !["owner", "locum", "admin"].includes(ROLE)) location.replace(user ? "portal.html" : "login.html");
else boot();
