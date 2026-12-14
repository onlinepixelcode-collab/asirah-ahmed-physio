/* =====================================================================
   PORTAL KIT: shared helpers for My Recovery (portal.js) and the
   Clinic Workspace (workspace.js). Command palette, exercise player,
   visual placeholders, avatars, charts, date helpers.
   ALL PATIENT DATA SHOWN IS FICTIONAL SAMPLE DATA, DEMO ONLY.
   ===================================================================== */
const A = window.AA;
export const S = A.store;
/* Per-tab identity (demo): store.js keeps ONE shared session in localStorage, so signing in as the
   patient in one tab and Asirah in another would overwrite each other. login.html also writes the
   signed-in user id to sessionStorage (per tab); pages prefer it while a shared session exists. */
export function tabUser() {
  const s = S.session(); if (!s) return null;
  let id = null; try { id = sessionStorage.getItem("aa-tab-user"); } catch (e) {}
  return (id && S.db.users.find(u => u.id === id)) || s;
}
export const esc = A.esc;
export const $ = A.$, $$ = A.$$;
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/* ---------------- dates ---------------- */
export const today = () => S.ymd(new Date());
export const parse = s => new Date(s + "T00:00:00");
export const fmtShort = s => { const d = parse(s); return d.getDate() + " " + MON[d.getMonth()].charAt(0) + MON[d.getMonth()].slice(1).toLowerCase(); };
export const fmtLong = s => { const d = parse(s); return DAYL[d.getDay()] + " " + d.getDate() + " " + MONL[d.getMonth()]; };
export const fmtDay = s => { const d = parse(s); return DAYS[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()].charAt(0) + MON[d.getMonth()].slice(1).toLowerCase(); };
export const tile = s => { const d = parse(s); return '<span class="dtile"><b class="mono">' + String(d.getDate()).padStart(2, "0") + '</b><small>' + MON[d.getMonth()] + '</small></span>'; };
export const weekStart = s => { const d = parse(s); const off = (d.getDay() + 6) % 7; return S.ymd(S.addDays(d, -off)); };
export const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
export const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.round(m / 60); if (h < 24) return h + " h ago"; return Math.round(h / 24) + " d ago"; };
export const nextWeekday = (name) => {
  const i = DAYL.findIndex(d => d.toLowerCase().startsWith(name.toLowerCase().slice(0, 3)));
  if (i < 0) return null;
  let d = new Date(); d.setHours(0, 0, 0, 0);
  for (let k = 1; k <= 7; k++) { const x = S.addDays(d, k); if (x.getDay() === i) return S.ymd(x); }
  return null;
};

/* ---------------- misc UI ---------------- */
export const avatar = (p, cls) => '<span class="av ' + (cls || "") + '" style="--c:' + esc(p.color || "#D5EEF1") + '" aria-hidden="true">' + esc(p.initials || "?") + '</span>';
export const fullName = p => p.first + " " + p.last;
export const PHASES = ["Assessment", "Active rehab", "Mobility", "Strength", "Recovery"];
export const phaseChip = ph => '<span class="phase" data-ph="' + PHASES.indexOf(ph) + '">' + esc(ph) + '</span>';
export const pctPill = v => '<span class="pct ' + (v >= 70 ? "g" : v >= 40 ? "a" : "r") + '">' + v + '%</span>';
export const visitType = b => b.place === "home" ? "Home visit" : "In-rooms";
export const typeKey = b => b.place === "home" ? "home" : b.type === "paeds" ? "paeds" : b.type === "womens" ? "womens" : "rooms";
export const typeLabel = b => { const t = S.type(b.type); return t ? t.label : "Session"; };
export const dose = (ex, plan) => { const o = (plan && plan.dose && plan.dose[ex.id]) || {}; return { sets: o.sets ?? ex.sets, reps: o.reps ?? ex.reps, hold: o.hold ?? ex.hold }; };
export const doseText = d => d.sets + " × " + d.reps + (d.hold ? " · " + d.hold + "s hold" : "");
export const regionIcon = r => ({ knee: "knee", spine: "spine", pelvis: "pelvis", lungs: "lungs", shoulder: "muscle", neuro: "brain", child: "child", hip: "pelvis" }[r] || "figure");
export const catIcon = c => ({ Knee: "knee", Hip: "pelvis", Spine: "spine", Shoulder: "muscle", "Pelvic floor": "pelvis", Breathing: "lungs", "Paediatric play-based": "child" }[c] || "figure");
/* Same theme toggle as the website header (core.js themeBtn, styled by app.css): sun / moon swap. */
export const themeBtn = () => '<button class="theme-toggle" type="button" aria-label="Switch theme"><svg class="th-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="th-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></button>';
export function wireTheme(root) {
  $$(".theme-toggle", root).forEach(b => b.addEventListener("click", () => A.setTheme(document.documentElement.getAttribute("data-theme") === "night" ? "day" : "night", true)));
  const lbl = document.documentElement.getAttribute("data-theme") === "night" ? "Switch to day theme" : "Switch to night theme";
  $$(".theme-toggle", root).forEach(b => b.setAttribute("aria-label", lbl));
}
/* run a store action without toasting our own realtime echo */
let own = false;
export const mine = fn => { own = true; try { return fn(); } finally { own = false; } };
export const isOwn = () => own;

/* ---------------- replaceable visual containers ----------------
   Every visual is <div class="visual" data-visual="ID">. The real visual
   source (to be decided) mounts into these; until then they show a calm
   soft-gradient placeholder with a line icon.                         */
export const REGION_PHOTO = { knee: "reformer", spine: "roller", pelvis: "mats", lungs: "steth", shoulder: "band", neuro: "gym", child: "toys", hip: "reformer2" };
export const EQUIP_PHOTO = { babymat: "mats", band: "band", plinth: "plinth", balance: "wall", kettlebell: "bands", foamroller: "roller", stethoscope: "steth" };
export const exPhoto = ex => ex.cat === "Paediatric play-based" ? "toys" : (EQUIP_PHOTO[ex.equip] || "wall");
export function visual(id, opts) {
  opts = opts || {};
  return '<div class="visual ' + (opts.cls || "") + '" data-visual="' + esc(id) + '"' + (opts.photo ? ' data-photo="' + esc(opts.photo) + '"' : "") + (opts.data ? " " + opts.data : "") + ' role="img" aria-label="' + esc(opts.label || "Illustration") + '">' +
    '<span class="v-glow" aria-hidden="true"></span>' + (opts.icon ? '<span class="v-ico" aria-hidden="true">' + A.icon(opts.icon) + '</span>' : "") + (opts.inner || "") + '</div>';
}

if (window.MutationObserver) {
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; if (A.fillPhotos) A.fillPhotos(document.body); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
}

/* ---------------- bar chart (SVG) ---------------- */
export function barChart(data, o) {
  o = o || {};
  const W = 560, H = 250, L = 40, R = 14, T = 22, B = 30;
  const unit = o.unit ?? "°";
  const vals = data.map(d => d.v);
  let max = Math.max(o.target || 0, ...vals, 1) * 1.12;
  const step = max > 60 ? 30 : max > 20 ? 10 : max > 8 ? 2 : 1;
  max = Math.ceil(max / step) * step;
  const pw = W - L - R, ph = H - T - B;
  const y = v => T + ph - (v / max) * ph;
  let g = "";
  for (let v = 0; v <= max; v += step) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" class="ch-grid"/><text x="' + (L - 8) + '" y="' + (y(v) + 4).toFixed(1) + '" class="ch-ax" text-anchor="end">' + v + '</text>';
  const n = Math.max(data.length, o.slots || 0);
  const bw = Math.min(54, pw / n * 0.56);
  let bars = "";
  data.forEach((d, i) => {
    const cx = L + pw / n * (i + .5), top = y(d.v), cur = i === data.length - 1;
    bars += '<g class="ch-bar' + (cur ? " cur" : "") + '" style="--i:' + i + '"><rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (T + ph - top).toFixed(1) + '" rx="' + Math.min(12, bw / 2).toFixed(1) + '"/>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (top - 7).toFixed(1) + '" text-anchor="middle" class="ch-val">' + d.v + unit + '</text>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" class="ch-ax">' + esc(d.w) + '</text></g>';
  });
  for (let i = data.length; i < n; i++) { const cx = L + pw / n * (i + .5); bars += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" class="ch-ax faint">W' + (i + 1) + '</text>'; }
  const tl = o.target ? '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(o.target).toFixed(1) + '" y2="' + y(o.target).toFixed(1) + '" class="ch-target"/><text x="' + (W - R) + '" y="' + (y(o.target) - 7).toFixed(1) + '" text-anchor="end" class="ch-tl">Target ' + o.target + unit + '</text>' : "";
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || "Bar chart") + '">' + g + tl + bars + '</svg>';
}
export function dataTable(data, label, unit) {
  return '<table class="dtable"><caption class="sr-only">' + esc(label) + '</caption><thead><tr><th scope="col">Week</th><th scope="col">' + esc(label) + '</th></tr></thead><tbody>' +
    data.map(d => '<tr><th scope="row">' + esc(d.w) + '</th><td class="mono">' + d.v + (unit ?? "") + '</td></tr>').join("") + '</tbody></table>';
}

/* ---------------- dialog helper ---------------- */
export function dialog(html, o) {
  o = o || {};
  const last = document.activeElement;
  const ov = document.createElement("div");
  ov.className = "ov " + (o.cls || "");
  ov.innerHTML = '<div class="ov-card pcard" role="dialog" aria-modal="true" aria-label="' + esc(o.label || "Dialog") + '" tabindex="-1">' + html + '</div>';
  document.body.appendChild(ov);
  document.body.classList.add("noscroll");
  const card = ov.firstChild;
  const close = () => { ov.classList.remove("open"); document.body.classList.remove("noscroll"); setTimeout(() => ov.remove(), 250); if (last && last.focus) last.focus(); o.onClose && o.onClose(); };
  ov.addEventListener("click", e => { if (e.target === ov || e.target.closest("[data-close]")) close(); });
  ov.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); close(); } if (e.key === "Tab") trap(e, card); });
  requestAnimationFrame(() => { ov.classList.add("open"); (card.querySelector("[autofocus]") || card.querySelector("input, button, select, textarea") || card).focus(); });
  return { el: card, close };
}
export function confirmBox(title, text, yes, no) {
  return new Promise(res => {
    let done = false;
    const d = dialog('<h2 class="h4">' + esc(title) + '</h2><p class="muted" style="margin:10px 0 20px">' + text + '</p><div class="row-btns"><button class="btn btn-sm" data-yes autofocus>' + esc(yes || "Yes") + '</button><button class="btn btn-sm btn-ghost" data-close>' + esc(no || "Keep it") + '</button></div>',
      { label: title, cls: "ov-sm", onClose: () => { if (!done) res(false); } });
    d.el.querySelector("[data-yes]").addEventListener("click", () => { done = true; res(true); d.close(); });
  });
}
function trap(e, root) {
  const f = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', root).filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); }
  else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
}

/* ---------------- exercise player (one shared overlay) ----------------
   Controls are wired to the placeholder (Web Animations API) and also
   dispatched as a "visual:control" CustomEvent on the [data-visual]
   element so the real visual can listen: {playing, speed, mirror, clip}. */
export function openPlayer(ex, plan) {
  const d0 = dose(ex, plan);
  const st = { playing: !A.reduced, speed: 1, mirror: false };
  const d = dialog(
    '<div class="pl-head"><div><span class="eyebrow">' + esc(ex.cat) + '</span><h2 class="h3">' + esc(ex.name) + '</h2></div><button class="icon-btn" data-close aria-label="Close player (Esc)">' + A.icon("x") + '</button></div>' +
    '<div class="pl-stage">' + visual("exercise-player", { cls: "v-player", photo: exPhoto(ex), data: 'data-clip="' + esc(ex.clip) + '" data-ex="' + esc(ex.id) + '"', icon: catIcon(ex.cat), label: "Exercise demonstration: " + ex.name, inner: '<span class="v-motion" aria-hidden="true"><i></i></span>' }) +
      '<span class="pl-state mono" aria-live="polite"></span></div>' +
    '<div class="pl-ctrl" role="group" aria-label="Player controls">' +
      '<button class="pl-b" data-a="play" aria-pressed="' + st.playing + '">' + A.icon(st.playing ? "pause" : "play") + '<span>' + (st.playing ? "Pause" : "Play") + '</span></button>' +
      '<button class="pl-b" data-a="slow" aria-pressed="false">' + A.icon("slow") + '<span>Slow-mo 0.5×</span></button>' +
      '<button class="pl-b" data-a="mirror" aria-pressed="false">' + A.icon("mirror") + '<span>Mirror</span></button></div>' +
    '<div class="pl-info"><div class="pl-dose"><span><small>Sets</small><b class="mono">' + d0.sets + '</b></span><span><small>Reps</small><b class="mono">' + d0.reps + '</b></span><span><small>Hold</small><b class="mono">' + (d0.hold ? d0.hold + "s" : "–") + '</b></span><span><small>Equipment</small>' + A.icon(ex.equip) + '</span></div>' +
      '<p>' + esc(ex.desc) + '</p><p class="form-note">Follow the dose Asirah set for you. Stop and message the practice if anything hurts more than expected.</p></div>',
    { cls: "ov-player", label: "Exercise player: " + ex.name });
  const vis = d.el.querySelector("[data-visual]"), mo = d.el.querySelector(".v-motion"), stEl = d.el.querySelector(".pl-state");
  if (A.fillPhotos) A.fillPhotos(d.el);
  const img = vis.querySelector("img.fill");
  const anim = img ? img.animate([{ transform: "scale(1.04) translate(-2%, 1%)" }, { transform: "scale(1.14) translate(2%, -2%)" }, { transform: "scale(1.04) translate(-2%, 1%)" }], { duration: 9000, iterations: Infinity, easing: "ease-in-out" })
    : mo.animate([{ transform: "translate(-38%, 18%) scale(.9)" }, { transform: "translate(0, -22%) scale(1.08)" }, { transform: "translate(38%, 18%) scale(.9)" }, { transform: "translate(-38%, 18%) scale(.9)" }],
    { duration: 3600, iterations: Infinity, easing: "ease-in-out" });
  const apply = () => {
    st.playing ? anim.play() : anim.pause();
    anim.playbackRate = st.speed;
    (img || mo).style.scale = st.mirror ? "-1 1" : "1 1";
    if (img) mo.hidden = true;
    vis.classList.toggle("mirrored", st.mirror);
    stEl.textContent = (st.playing ? "Playing" : "Paused") + (st.speed !== 1 ? " · 0.5×" : "") + (st.mirror ? " · mirrored" : "");
    vis.dispatchEvent(new CustomEvent("visual:control", { bubbles: true, detail: Object.assign({ clip: ex.clip, ex: ex.id }, st) }));
    const pb = d.el.querySelector('[data-a="play"]');
    pb.setAttribute("aria-pressed", st.playing); pb.innerHTML = A.icon(st.playing ? "pause" : "play") + "<span>" + (st.playing ? "Pause" : "Play") + "</span>";
    d.el.querySelector('[data-a="slow"]').setAttribute("aria-pressed", st.speed !== 1);
    d.el.querySelector('[data-a="mirror"]').setAttribute("aria-pressed", st.mirror);
  };
  d.el.querySelector(".pl-ctrl").addEventListener("click", e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    if (b.dataset.a === "play") st.playing = !st.playing;
    if (b.dataset.a === "slow") st.speed = st.speed === 1 ? 0.5 : 1;
    if (b.dataset.a === "mirror") st.mirror = !st.mirror;
    apply();
  });
  d.el.addEventListener("keydown", e => { if (e.key === " " && e.target === d.el) { e.preventDefault(); st.playing = !st.playing; apply(); } });
  apply();
  return d;
}

/* ---------------- command palette (the AI command bar) ---------------- */
export function commandBar(o) {
  // o: { placeholder, suggestions: [string], handle(q, out, api) }
  const trigger = '<div class="cmd" role="search"><button class="cmd-open" type="button" aria-haspopup="dialog" aria-label="' + esc(o.placeholder.replace(/…$/, "")) + ' (Command K)">' + A.icon(o.icon || "sparkle") + '<span class="cmd-ph">' + esc(o.placeholder) + '</span><kbd class="mono">⌘K</kbd></button>' +
    '<button class="cmd-mic" type="button" aria-label="Ask by voice">' + A.icon("mic") + '</button></div>';
  let pal = null;
  function open(prefill, voice) {
    if (pal) return;
    const d = dialog(
      '<div class="pal-in">' + A.icon(o.icon || "sparkle") + '<label class="sr-only" for="pal-q">Ask Physio</label><input id="pal-q" type="text" autocomplete="off" placeholder="' + esc(o.placeholder.replace(" ⌘K", "")) + '" value="' + esc(prefill || "") + '"><button class="icon-btn pal-mic" type="button" aria-label="Ask by voice">' + A.icon("mic") + '</button><button class="icon-btn" data-close aria-label="Close">' + A.icon("x") + '</button></div>' +
      '<div class="pal-sug" role="list" aria-label="Suggestions">' + o.suggestions.map(s => '<button class="pal-s" role="listitem" type="button">' + A.icon("arrow") + '<span>' + esc(s) + '</span></button>').join("") + '</div>' +
      '<div class="pal-out" aria-live="polite"></div>' +
      '<p class="pal-foot">Ask Physio only restates what the practice has written. It never diagnoses or changes clinical advice. Emergencies: <b class="mono">10177</b> / <b class="mono">112</b>.</p>',
      { cls: "ov-pal", label: "Ask Physio command bar", onClose: () => { pal = null; } });
    pal = d;
    const inp = d.el.querySelector("#pal-q"), out = d.el.querySelector(".pal-out");
    const run = q => { q = (q || "").trim(); if (!q) return; inp.value = q; out.innerHTML = ""; d.el.classList.add("has-out"); o.handle(q, out, { close: d.close }); };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") run(inp.value); });
    d.el.querySelector(".pal-sug").addEventListener("click", e => { const b = e.target.closest(".pal-s"); if (b) run(b.textContent); });
    d.el.querySelector(".pal-mic").addEventListener("click", () => listen(inp, run));
    if (prefill) run(prefill);
    if (voice) listen(inp, run);
  }
  function mount(host) {
    host.innerHTML = trigger;
    host.querySelector(".cmd-open").addEventListener("click", () => open());
    host.querySelector(".cmd-mic").addEventListener("click", () => open("", true));
  }
  document.addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); } });
  return { mount, open };
}
function listen(inp, run) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { A.toast("Voice input works in browsers that support speech recognition. Type your question instead."); inp.focus(); return; }
  const r = new SR(); r.lang = "en-ZA"; r.interimResults = false;
  inp.placeholder = "Listening…";
  r.onresult = e => { const t = e.results[0][0].transcript; inp.value = t; run(t); };
  r.onend = () => { inp.placeholder = "Ask Physio"; };
  r.onerror = () => A.toast("Couldn't hear that. Try typing instead.");
  r.start();
}
export const emergencyHtml = () => '<div class="emergency" role="alert">' + A.icon("heart") + '<div><b>' + esc(A.data.emergency) + '</b><br>This portal is not monitored for emergencies.</div></div>';
export const say = (out, html) => { const p = document.createElement("div"); p.className = "pal-say"; p.innerHTML = html; out.appendChild(p); return p; };

/* ---------------- printable view ---------------- */
export function printHtml(title, html) {
  let pr = $("#print-area");
  if (!pr) { pr = document.createElement("section"); pr.id = "print-area"; pr.setAttribute("aria-hidden", "true"); document.body.appendChild(pr); }
  pr.innerHTML = '<header class="pr-head">' + A.monogram() + '<div><b>Asirah Ahmed Physiotherapy</b><br><small>' + esc(A.data.practice.address.line1 + ", " + A.data.practice.address.suburb + ", " + A.data.practice.address.city) + ' · ' + esc(A.data.practice.phone) + '</small></div></header><h1>' + esc(title) + '</h1>' + html +
    '<p class="pr-foot">Sample data, demo only. Follow the dose your physiotherapist set. Emergencies: 10177 / 112.</p>';
  document.body.classList.add("printing");
  setTimeout(() => { window.print(); document.body.classList.remove("printing"); }, 60);
}

/* ---------------- CSV download ---------------- */
export function downloadCSV(name, rows) {
  const csv = rows.map(r => r.map(c => { const s = String(c ?? ""); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* pain trend helpers shared by both views */
export function painNow(p) {
  const last = (p.pain || []).slice(-1)[0];
  const isToday = p.painAt && S.ymd(new Date(p.painAt)) === today();
  return { v: isToday ? p.painNow : last ? last.v : null, today: isToday, prev: isToday ? (last ? last.v : null) : ((p.pain || []).slice(-2)[0] || {}).v };
}
export function weekCompletion(p, offsetDays) {
  let done = 0, total = 0;
  for (let i = offsetDays; i < offsetDays + 7; i++) {
    const dt = S.addDays(new Date(), -i); const list = p.plan.days[DAYS[dt.getDay()]] || [];
    total += list.length; const lg = p.log[S.ymd(dt)] || {}; done += list.filter(e => lg[e]).length;
  }
  return total ? Math.round(done / total * 100) : 0;
}
export function journeyHtml(p) {
  return '<ol class="stepper">' + p.journey.map(j => {
    const st = j.s === "done" ? "done" : j.s === "active" ? "active" : "todo";
    const meta = st === "done" ? '<span class="mono">' + (j.date ? fmtShort(j.date) : "") + '</span>' : st === "active" ? '<span class="st-live">In progress' + (j.note ? " · " + esc(j.note) : "") + '</span>' : j.est ? '<span>Est. <span class="mono">' + fmtShort(j.est) + '</span></span>' : '<span>Pending</span>';
    return '<li class="st ' + st + '"><span class="st-dot" aria-hidden="true">' + (st === "done" ? A.icon("check") : "") + '</span><div><b>' + esc(j.k) + '</b>' + meta + '</div><span class="sr-only">' + (st === "done" ? "completed" : st === "active" ? "in progress" : "pending") + '</span></li>';
  }).join("") + '</ol>';
}
export function metricsHtml(p, opts) {
  opts = opts || {};
  const pn = painNow(p);
  const delta = pn.v != null && pn.prev ? Math.round((pn.v - pn.prev) / pn.prev * 100) : null;
  const rom = p.rom || [], cur = rom.slice(-1)[0], prev = rom.slice(-2)[0];
  const unit = p.metricUnit ?? "°";
  const mGain = cur && prev && rom.length > 1 ? cur.v - prev.v : 0;
  const c = weekCompletion(p, 0), cp = weekCompletion(p, 7);
  const isDeg = unit === "°";
  return '<article class="metric pcard"><header><span class="m-ico">' + A.icon("heart") + '</span><h3>Pain level</h3>' + (delta != null ? '<span class="delta ' + (delta <= 0 ? "good" : "bad") + '">' + (delta <= 0 ? "↓" : "↑") + Math.abs(delta) + '%<small> vs last week</small></span>' : "") + '</header>' +
      '<div class="m-val"><b class="mono">' + (pn.v != null ? pn.v : "–") + '</b><span class="mono">/10</span>' + (pn.v != null ? '<span class="m-face" aria-hidden="true">' + A.painFace(Math.round(pn.v)) + '</span>' : "") + '</div>' +
      '<p class="m-sub">' + (pn.today ? "Logged today" : pn.v != null ? "Last weekly average" : "Nothing logged yet") + '</p>' +
      (opts.logPain ? '<button class="btn-link" data-act="log-pain" aria-expanded="false">' + A.icon("plus") + ' Log today\'s pain</button><div class="pain-log" hidden></div>' : "") + '</article>' +
    '<article class="metric pcard"><header><span class="m-ico">' + A.icon(isDeg ? "goniometer" : "footprints") + '</span><h3>' + esc(p.metricLabel || "Mobility") + '</h3>' + (mGain ? '<span class="delta good">+' + mGain + unit + '<small> vs last week</small></span>' : "") + '</header>' +
      (isDeg ? '<div class="m-gonio"><div class="gonio" data-deg="' + (cur ? cur.v : 0) + '">' + A.gonioSVG(0) + '</div><div class="m-val"><b class="mono">' + (cur ? cur.v : "–") + '</b><span class="mono">°</span></div></div>'
        : '<div class="m-val"><b class="mono">' + (cur ? cur.v : "–") + '</b><span class="mono">/ ' + (p.romTarget || "") + '</span></div>') +
      '<p class="m-sub">Measured by ' + (p.therapist === "u_locum" ? "the locum physio" : "Asirah") + (p.romTarget && isDeg ? ' · target <span class="mono">' + p.romTarget + '°</span>' : "") + '</p></article>' +
    '<article class="metric pcard"><header><span class="m-ico">' + A.icon("band") + '</span><h3>Exercise completion</h3><span class="delta ' + (c >= cp ? "good" : "bad") + '">' + (c >= cp ? "+" : "−") + Math.abs(c - cp) + '%<small> vs last week</small></span></header>' +
      '<div class="m-val"><b class="mono">' + c + '</b><span class="mono">%</span></div>' +
      '<div class="band ' + (c >= 70 ? "g" : c >= 40 ? "y" : "r") + '" role="progressbar" aria-label="Exercise completion this week" aria-valuenow="' + c + '" aria-valuemin="0" aria-valuemax="100" style="--v:0" data-v="' + (c / 100) + '"><i></i></div>' +
      '<p class="m-sub">Last 7 days of the home programme</p></article>';
}
/* animate bands + goniometers after render */
export function settle(root) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$(".band[data-v]", root).forEach(b => b.style.setProperty("--v", b.dataset.v));
    $$(".gonio[data-deg]", root).forEach(g => A.setGonio(g, Math.min(180, +g.dataset.deg)));
  }));
}
export function entrance(els) {
  if (A.reduced || !window.gsap || !els.length) return;
  gsap.from(els, { y: 18, opacity: 0, duration: .9, ease: "power2.out", stagger: .05, clearProps: "transform,opacity" });
}
