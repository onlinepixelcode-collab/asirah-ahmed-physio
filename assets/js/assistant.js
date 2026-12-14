/* =====================================================================
   AA ASSISTANT: the practice's chat helper.
   Answers only from the practice's own information (AA.data), books real
   slots through AA.store, hands over to WhatsApp, and never diagnoses.
   Red-flag words always return emergency guidance first.
   Opened by the desktop launcher, the mobile bar disc, any
   [data-open-assistant] element, or document event "aa:assistant".
   ===================================================================== */
(function () {
  const A = window.AA, D = A.data, P = D.practice, ST = A.store;
  if (!A || document.querySelector(".aa-panel")) return;
  const esc = A.esc;
  const KEY = "aa-chat-v2";
  const DISCLAIMER = "General information, not a diagnosis. Book an assessment.";

  /* ---------- launcher + panel ---------- */
  const orb = document.createElement("button");
  orb.type = "button"; orb.className = "aa-orb"; orb.setAttribute("aria-label", "Open Ask Physio");
  orb.innerHTML = '<span class="disc">' + A.icon("sparkle") + '</span>';
  orb.title = "Ask Physio";

  const panel = document.createElement("section");
  panel.className = "aa-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "false"); panel.setAttribute("aria-label", "Ask Physio");
  panel.setAttribute("data-lenis-prevent", "");
  panel.innerHTML =
    '<div class="aa-head"><span class="av">' + A.icon("sparkle") + '</span>' +
      '<span class="t"><b>Ask Physio</b></span>' +
      '<button class="aa-hbook" type="button" data-say="Book an assessment">Book now</button>' +
      '<button class="aa-reset" type="button" aria-label="Restart the chat" title="Restart the chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></button>' +
      '<a class="aa-wa" href="' + A.waLink("Hi Asirah, I'd like to book an appointment.") + '" target="_blank" rel="noopener" aria-label="Chat on WhatsApp" title="Chat on WhatsApp">' + A.WA_SVG + '</a>' +
      '<button class="x" type="button" aria-label="Close the assistant">✕</button></div>' +
    '<div class="aa-log" aria-live="polite"></div>' +
    '<div class="aa-chips" role="group" aria-label="Suggestions"></div>' +
    '<div><form class="aa-form" novalidate><label class="sr-only" for="aa-in">Message</label><input id="aa-in" type="text" autocomplete="off" placeholder="Type or tap the mic to talk…" maxlength="400"><button class="aa-mic" type="button" aria-pressed="false" aria-label="Speak your message" title="Speak your message"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></button><button type="submit" aria-label="Send">' + A.icon("arrow") + '</button></form>' +
    '</div>';
  document.body.append(orb, panel);

  const log = panel.querySelector(".aa-log"), chips = panel.querySelector(".aa-chips"), form = panel.querySelector(".aa-form"), input = panel.querySelector("#aa-in");
  let state = { step: null, data: {} };
  let history = [];
  try { history = JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) {}

  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-40))); } catch (e) {} }
  function scroll() { requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; }); }
  function add(role, html, opts) {
    opts = opts || {};
    const m = document.createElement("div");
    m.className = "msg " + role + (opts.alert ? " alert" : "");
    m.innerHTML = html;
    log.appendChild(m);
    if (!opts.temp) { history.push({ role, html, alert: !!opts.alert }); persist(); }
    scroll();
    return m;
  }
  function me(text) { add("me", esc(text)); }

  /* ---------- voice input: speak your message ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = panel.querySelector(".aa-mic");
  let rec = null, listening = false;
  if (!SR) { micBtn.hidden = true; }
  else micBtn.addEventListener("click", () => {
    if (listening) { rec && rec.stop(); return; }
    rec = new SR(); rec.lang = "en-ZA"; rec.interimResults = true; rec.maxAlternatives = 1;
    let finalTxt = "";
    rec.onstart = () => { listening = true; micBtn.classList.add("live"); micBtn.setAttribute("aria-pressed", "true"); input.placeholder = "Listening…"; };
    rec.onresult = e => { let t = ""; for (const r of e.results) { t += r[0].transcript; if (r.isFinal) finalTxt = t; } input.value = t; };
    rec.onerror = e => { if (e.error === "not-allowed") bot("<p>I can't hear you yet: allow the microphone for this site, or type your message instead.</p>"); };
    rec.onend = () => { listening = false; micBtn.classList.remove("live"); micBtn.setAttribute("aria-pressed", "false"); input.placeholder = "Type or tap the mic to talk…"; const v = (finalTxt || input.value).trim(); if (v) { input.value = ""; handle(v); } };
    rec.start();
  });
  function bot(html, opts) {
    return new Promise(res => {
      const t = document.createElement("div"); t.className = "msg bot typing"; t.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(t); scroll();
      setTimeout(() => { t.remove(); const m = add("bot", html, opts); wire(m); res(m); }, A.reduced ? 0 : Math.min(900, 280 + html.length * 1.2));
    });
  }
  function setChips(list) {
    chips.innerHTML = (list || []).map(c => '<button type="button" class="chip" data-say="' + esc(c) + '">' + esc(c) + '</button>').join("");
  }
  const HOME_CHIPS = ["Book an assessment", "Home visit", "My baby or child", "Pregnancy & postpartum", "Hours & location", "Medical aid"];

  /* ---------- open / close ---------- */
  let opened = false;
  function open(intent) {
    panel.classList.add("open"); orb.setAttribute("aria-expanded", "true");
    if (A.lenis) A.lenis.stop();
    if (!opened) {
      opened = true;
      if (history.length) { history.forEach(h => { const m = document.createElement("div"); m.className = "msg " + h.role + (h.alert ? " alert" : ""); m.innerHTML = h.html; log.appendChild(m); wire(m); }); scroll(); setChips(HOME_CHIPS); }
      else greet();
    }
    if (intent) setTimeout(() => handle(intent, true), 300);
    setTimeout(() => input.focus({ preventScroll: true }), 350);
  }
  function close() { panel.classList.remove("open"); orb.setAttribute("aria-expanded", "false"); if (A.lenis) A.lenis.start(); orb.focus({ preventScroll: true }); }
  orb.addEventListener("click", () => panel.classList.contains("open") ? close() : open());
  panel.querySelector(".x").addEventListener("click", close);
  panel.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  document.addEventListener("aa:assistant", e => open(e.detail && e.detail.intent));

  function greet() {
    bot("<p>Hi, I'm Ask Physio. I can book an appointment, check if Asirah visits your suburb, and answer questions about the practice.</p><p>What can I help with?</p>");
    setChips(HOME_CHIPS);
  }

  /* ---------- input ---------- */
  form.addEventListener("submit", e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.value = ""; handle(v); });
  panel.querySelector(".aa-reset").addEventListener("click", () => {
    if (rec && listening) rec.stop();
    history = []; persist(); state = { step: null, data: {} };
    log.innerHTML = ""; input.value = ""; greet(); input.focus();
  });
  panel.querySelector(".aa-hbook").addEventListener("click", () => handle("Book an assessment"));
  chips.addEventListener("click", e => { const b = e.target.closest("[data-say]"); if (b) handle(b.dataset.say); });

  /* buttons inside bot messages */
  function wire(m) {
    m.querySelectorAll("[data-say]").forEach(b => b.addEventListener("click", () => handle(b.dataset.say)));
    m.querySelectorAll("[data-type]").forEach(b => b.addEventListener("click", () => pickType(b.dataset.type, b.textContent)));
    m.querySelectorAll("[data-day]").forEach(b => b.addEventListener("click", () => pickDay(b.dataset.day, b)));
    m.querySelectorAll("[data-slot]").forEach(b => b.addEventListener("click", () => pickSlot(b.dataset.slot)));
    const f = m.querySelector("form[data-details]");
    if (f) f.addEventListener("submit", ev => { ev.preventDefault(); submitDetails(f); });
    const r = m.querySelector("form[data-ref]");
    if (r) r.addEventListener("submit", ev => { ev.preventDefault(); lookup(r); });
  }

  /* ---------- helpers ---------- */
  const has = (t, words) => words.some(w => t.includes(w));
  const fmtDay = d => new Date(d + "T00:00:00").toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" });
  const wa = (text, label) => '<a class="wa" href="' + A.waLink(text) + '" target="_blank" rel="noopener">' + A.WA_SVG + (label || "WhatsApp Asirah") + '</a>';
  const link = (href, label, cls) => '<a class="' + (cls || "") + '" href="' + href + '">' + label + '</a>';
  const svcBy = id => D.services.find(s => s.id === id);

  /* ---------- intent router ---------- */
  function handle(raw, silent) {
    const text = String(raw || "").trim(); if (!text) return;
    if (!silent) me(text);
    const t = text.toLowerCase();

    // 1. red flags: always first
    if (A.isRedFlag(t)) {
      state.step = null;
      return bot('<p><b>' + D.emergency + '</b></p><p>The practice does not provide emergency care. Please get help now; you can contact Asirah afterwards to arrange follow-up physiotherapy.</p><div class="acts"><a class="pri" href="tel:10177">Call 10177</a><a href="tel:112">Call 112</a></div>', { alert: true });
    }

    // 2. inside a booking flow, free text for reference lookups
    if (state.step === "ref" && /aa-?[a-z0-9]{5}/i.test(text)) { return lookupRef(text.match(/aa-?[a-z0-9]{5}/i)[0].replace(/^aa-?/i, "AA-")); }

    // 3. intents
    if (has(t, ["reschedul", "move my", "change my booking", "change my appointment", "cancel"])) return startManage(t.includes("cancel") ? "cancel" : "reschedule");
    if (has(t, ["book", "appointment", "assessment", "slot", "available", "make a time", "see asirah"]) && !has(t, ["how long", "what happens"])) return startBooking();
    if (has(t, ["home visit", "come to my", "come to me", "at home", "my house", "do you visit", "suburb", "area"])) return homeVisit(t);
    if (has(t, ["baby", "infant", "newborn", "child", "kid", "toddler", "son", "daughter", "milestone", "crawl", "sitting up"])) {
      if (has(t, ["pee", "poo", "wet", "toilet", "potty", "constipat", "bladder", "bowel", "bedwet"])) return serviceAnswer("pee-and-poo-health", "paeds");
      if (has(t, ["chest", "phlegm", "mucus", "suction", "cough", "breath"])) return serviceAnswer("chest-physio", "chest", "<p>Asirah offers chest physiotherapy and suctioning for babies.</p>");
      return serviceAnswer("paediatrics", "paeds");
    }
    if (has(t, ["pregnan", "postpartum", "post-partum", "after birth", "pelvic", "c-section", "caesar", "women", "leak", "diastasis", "prenatal", "antenatal"])) return serviceAnswer("womens-health", "womens");
    if (has(t, ["hour", "open", "close", "when are you", "saturday", "sunday", "weekend", "time do"])) return hours();
    if (has(t, ["where", "address", "location", "direction", "map", "park", "find you", "lochner", "raslouw"])) return locationAns();
    if (has(t, ["medical aid", "medical-aid", "discovery", "bonitas", "momentum", "gems", "fedhealth", "claim", "insurance", "scheme"])) return medicalAid();
    if (has(t, ["price", "cost", "fee", "how much", "rate", "charge"])) return pricing();
    if (has(t, ["referral", "refer", "doctor's letter", "gp letter"])) return faqAns("referral");
    if (has(t, ["bring", "wear", "first visit", "first session", "what happens", "how long", "session length"])) return firstVisit();
    if (has(t, ["chest", "lung", "phlegm", "mucus", "breath", "copd", "asthma", "pneumonia"])) return serviceAnswer("chest-physio", "chest");
    if (has(t, ["stroke", "parkinson", "neuro", "nerve", "brain", "spinal cord", "ms ", "multiple sclerosis", "balance", "cerebral"])) return serviceAnswer("neuro-rehab", "neuro");
    if (has(t, ["surgery", "post-op", "operation", "replacement", "acl", "rehab", "return to sport", "prevent"])) return serviceAnswer("rehab", "initial");
    if (has(t, ["muscle", "weak", "dystrophy", "neuromuscular"])) return serviceAnswer("neuromuscular", "initial");
    if (has(t, ["pain", "sore", "injur", "sprain", "strain", "back", "neck", "knee", "shoulder", "ankle", "hip", "sport", "hurt", "ache"])) return serviceAnswer("injuries", "initial");
    if (has(t, ["service", "what do you", "treat", "offer", "help with"])) return services();
    if (has(t, ["my recovery", "portal", "exercise", "my plan", "log in", "login", "sign in"])) return portal();
    if (has(t, ["about", "who is", "qualif", "asirah", "experience", "wits"])) return about();
    if (has(t, ["whatsapp", "human", "talk to", "speak to", "call", "phone", "contact", "email"])) return contact();
    if (has(t, ["thank", "thanks", "great", "perfect", "awesome"])) return bot("<p>You're welcome. Anything else I can help with?</p>");
    if (has(t, ["hi", "hello", "hey", "good morning", "good afternoon", "sawubona", "dumela", "hallo", "goeie"])) return bot("<p>Hello! I can book an appointment, check home visits, or answer questions about the practice.</p>").then(() => setChips(HOME_CHIPS));
    if (has(t, ["popia", "privacy", "data", "information safe"])) return bot('<p>Your details are used only to manage your appointment, under the practice\'s ' + link("popia.html", "POPIA notice") + '. Please never send health details by email or WhatsApp; share them at your session instead.</p>');

    return bot('<p>I\'m not sure I understood that. I can help with bookings, home visits, babies and children, pregnancy and postpartum, hours, location and medical aid.</p><p>For anything else, Asirah can answer on WhatsApp.</p><div class="acts">' + wa("Hi Asirah, I have a question.") + '</div>').then(() => setChips(HOME_CHIPS));
  }

  /* ---------- answers ---------- */
  function serviceAnswer(id, typeId, extra) {
    const s = svcBy(id), ty = ST.type(typeId) || ST.type("initial");
    return bot('<p><b>' + esc(s.title) + '</b>: ' + esc(s.desc) + '</p>' + (extra || "") +
      '<p>A good first step would be a <b>' + esc(ty.label.toLowerCase()) + '</b>, where Asirah assesses you properly before suggesting a plan.</p>' +

      '<div class="acts"><button type="button" class="pri" data-type="' + ty.id + '">Book ' + esc(ty.label.toLowerCase()) + '</button>' + link(s.url, "Read more") + '</div>');
  }
  function services() {
    return bot('<p>Asirah offers:</p><p>' + D.services.map(s => '• ' + link(s.url, esc(s.short))).join("<br>") + '</p><div class="acts"><button type="button" class="pri" data-say="Book an assessment">Book an assessment</button></div>');
  }
  function hours() {
    const o = A.isOpenNow();
    return bot('<p><span class="live-dot ' + (o ? "open" : "") + '"></span><b>' + (o ? "Open now" : "Closed now") + '</b></p><p>Monday to Friday 09:00–17:00<br>Saturday 09:00–13:00<br>Sunday closed</p><div class="acts"><button type="button" class="pri" data-say="Book an assessment">Book a time</button></div>');
  }
  function locationAns() {
    return bot('<p>The rooms are at <b>' + P.address.line1 + ', ' + P.address.suburb + ', ' + P.address.city + ', ' + P.address.code + '</b>.</p><p>Asirah also does home visits if travelling is hard.</p><div class="acts"><a class="pri" href="' + P.mapsUrl + '" target="_blank" rel="noopener">Get directions</a>' + link("contact.html", "Contact page") + '</div>');
  }
  function medicalAid() {
    return bot('<p>The practice will confirm how claims work for your scheme before your first visit, so there are no surprises. Some schemes ask for a referral for certain benefits.</p><div class="acts">' + wa("Hi Asirah, could you confirm how my medical aid works with your practice? My scheme is: ") + '</div><span class="note">Please share your scheme name only, not your member number or health details.</span>');
  }
  function pricing() {
    return bot('<p>I can\'t quote fees here. The practice will confirm the cost of your session type when you book, including what your medical aid may cover.</p><div class="acts">' + wa("Hi Asirah, could you share your fees for an initial assessment?") + '<button type="button" data-say="Book an assessment">Book an assessment</button></div>');
  }
  function faqAns(kind) {
    const f = D.faq.find(x => x.q.toLowerCase().includes(kind));
    return bot('<p>' + esc(f ? f.a : "Asirah can confirm this on WhatsApp.") + '</p>');
  }
  function firstVisit() {
    const f = D.faq.find(x => x.q.toLowerCase().includes("wear"));
    return bot('<p>' + esc(f.a) + '</p><p>Your first session is an assessment: a conversation about what\'s going on, a movement and hands-on examination, then a plan you agree on together.</p><div class="acts">' + link("first-visit.html", "Your first visit", "pri") + '<button type="button" data-say="Book an assessment">Book</button></div>');
  }
  function portal() {
    return bot('<p><b>My Recovery</b> is a private space for patients: your plan, today\'s exercises with demonstrations, progress and messages. Access is given after your assessment.</p><div class="acts">' + link("my-recovery.html", "About My Recovery", "pri") + link("login.html", "Sign in") + '</div><span class="note">The demo sign-in uses sample data only.</span>');
  }
  function about() {
    return bot('<p><b>Asirah Ahmed</b> is a physiotherapist (' + esc(P.qualification) + ') with a special interest in women &amp; child health and a hands-on approach to body wellness.</p><div class="acts">' + link("about.html", "About Asirah", "pri") + '</div>');
  }
  function contact() {
    return bot('<p>You can reach the practice directly:</p><div class="acts">' + wa("Hi Asirah, I'd like to chat about booking.") + '<a href="tel:' + P.phoneIntl + '">Call ' + P.phone + '</a><a href="mailto:' + P.email + '">Email</a></div><span class="note">For your privacy, share times and places only on WhatsApp or email, never health details.</span>');
  }
  function homeVisit(t) {
    const hit = D.homeAreas.find(a => t.includes(a.toLowerCase()));
    if (hit) return bot('<p>Yes, <b>' + esc(hit) + '</b> is in the home-visit area.</p><div class="acts"><button type="button" class="pri" data-type="home">Book a home visit</button>' + link("home-visits.html", "How home visits work") + '</div>');
    state.step = "suburb";
    return bot('<p>Asirah visits homes across Centurion and nearby suburbs. Which suburb are you in?</p><div class="acts">' + ["Raslouw", "Eldoraigne", "Rooihuiskraal", "Irene"].map(s => '<button type="button" data-say="Home visit in ' + s + '">' + s + '</button>').join("") + '</div>');
  }

  /* ---------- booking flow ---------- */
  function startBooking() {
    state = { step: "type", data: {} };
    return bot('<p>Let\'s find you a time. What kind of appointment?</p><div class="acts">' +
      D.appointmentTypes.map(ty => '<button type="button" data-type="' + ty.id + '">' + esc(ty.label) + '</button>').join("") + '</div><span class="note">Not sure? Choose initial assessment.</span>');
  }
  function pickType(id, label) {
    const ty = ST.type(id); if (!ty) return;
    state = { step: "day", data: { type: id, mins: ty.mins } };
    me(ty.label);
    const days = ST.nextOpenDays(8);
    return bot('<p><b>' + esc(ty.label) + '</b>. Pick a day:</p><div class="aa-days">' + days.map((d, i) => {
      const dt = new Date(d + "T00:00:00");
      return '<button type="button" data-day="' + d + '" aria-pressed="false">' + dt.toLocaleDateString("en-ZA", { weekday: "short" }) + '<b>' + dt.getDate() + '</b>' + dt.toLocaleDateString("en-ZA", { month: "short" }) + '</button>';
    }).join("") + '</div><div class="aa-slot-host"></div>');
  }
  function pickDay(d, btn) {
    state.data.date = d; state.step = "slot";
    const host = btn.closest(".msg"); host.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
    const slots = ST.slots(d, state.data.mins).filter(s => s.free);
    const box = host.querySelector(".aa-slot-host");
    box.innerHTML = slots.length ? '<div class="aa-slots">' + slots.slice(0, 12).map(s => '<button type="button" data-slot="' + s.time + '">' + s.time + '</button>').join("") + '</div>' : '<p class="note" style="margin-top:10px">No free times that day. Try another day.</p>';
    box.querySelectorAll("[data-slot]").forEach(b => b.addEventListener("click", () => pickSlot(b.dataset.slot)));
    scroll();
  }
  function pickSlot(time) {
    state.data.time = time; state.step = "details";
    me(fmtDay(state.data.date) + " at " + time);
    return bot('<p>Great. Last step: your name and a phone number so the practice can confirm.</p>' +
      '<form class="aa-mini" data-details novalidate>' +
        '<label class="sr-only" for="aa-n">Full name</label><input id="aa-n" name="name" autocomplete="name" placeholder="Full name" required>' +
        '<label class="sr-only" for="aa-p">Mobile number</label><input id="aa-p" name="phone" type="tel" autocomplete="tel" placeholder="Mobile number" required>' +
        '<label class="check"><input type="checkbox" name="consent" required><span>I agree that my name and number may be used to manage this appointment (' + link("popia.html", "POPIA notice") + ').</span></label>' +
        '<button class="btn btn-sm" type="submit">Confirm booking</button></form>' +
      '<span class="note">Only your name and number. Health details are discussed at your session.</span>');
  }
  function submitDetails(f) {
    const name = f.name.value.trim(), phone = f.phone.value.replace(/\s+/g, "");
    const bad = [];
    if (name.length < 2) bad.push(f.name);
    if (!/^(\+?27|0)\d{9}$/.test(phone)) bad.push(f.phone);
    [f.name, f.phone].forEach(i => i.setAttribute("aria-invalid", bad.includes(i) ? "true" : "false"));
    if (bad.length) { A.toast(bad.includes(f.phone) ? "Please enter a South African mobile number, e.g. 082 123 4567." : "Please enter your name."); return; }
    if (!f.consent.checked) { A.toast("Please tick the consent box to continue."); return; }
    const r = ST.book({ type: state.data.type, date: state.data.date, time: state.data.time, name, phone, who: "me", source: "assistant", consent: true });
    f.querySelectorAll("input,button").forEach(i => i.disabled = true);
    if (!r.ok) { bot('<p>' + esc(r.error) + '</p><div class="acts"><button type="button" class="pri" data-say="Book an assessment">Choose another time</button></div>'); return; }
    const b = r.booking, ty = ST.type(b.type);
    state = { step: null, data: {} };
    bot('<p><b>You\'re booked.</b></p><p>' + esc(ty.label) + '<br>' + fmtDay(b.date) + ' at ' + b.time + '<br>' + (b.type === "home" ? "Home visit" : P.address.line1 + ", " + P.address.suburb) + '</p><p>Reference <b class="mono">' + b.ref + '</b></p>' +
      '<div class="acts">' + wa("Hi Asirah, I've booked " + ty.label + " on " + fmtDay(b.date) + " at " + b.time + " (ref " + b.ref + ").", "Send to WhatsApp") + '<button type="button" data-say="Reschedule ' + b.ref + '">Reschedule</button></div>' +
      '<span class="note">Sample booking in this demo. The practice confirms every booking personally.</span>');
    setChips(["Hours & location", "What should I bring?", "Home visit"]);
  }

  /* ---------- reschedule / cancel ---------- */
  function startManage(kind) {
    state = { step: "ref", data: { kind } };
    const m = /aa-?[a-z0-9]{5}/i.exec(input.value || "");
    return bot('<p>Sure. What\'s your booking reference? It starts with AA-.</p><form class="aa-mini" data-ref novalidate><label class="sr-only" for="aa-r">Booking reference</label><input id="aa-r" name="ref" placeholder="AA-XXXXX" autocapitalize="characters" required><button class="btn btn-sm" type="submit">Find booking</button></form>');
  }
  function lookup(f) { lookupRef(f.ref.value); }
  function lookupRef(ref) {
    ref = String(ref || "").trim().toUpperCase().replace(/^AA-?/, "AA-");
    const b = ST.findBooking(ref);
    if (!b) return bot('<p>I couldn\'t find an active booking with <b>' + esc(ref) + '</b>. Please check the reference, or WhatsApp the practice.</p><div class="acts">' + wa("Hi Asirah, I need help with my booking " + ref + ".") + '</div>');
    const ty = ST.type(b.type) || { label: "Appointment" };
    state = { step: "manage", data: { ref: b.ref, type: b.type, mins: b.mins } };
    return bot('<p>Found it: <b>' + esc(ty.label) + '</b> on ' + fmtDay(b.date) + ' at ' + b.time + '.</p><div class="acts"><button type="button" class="pri" data-say="Move booking ' + b.ref + '">Move to another time</button><button type="button" data-say="Cancel booking ' + b.ref + ' now">Cancel it</button></div>');
  }
  // "Move booking AA-XXXXX" and "Cancel booking AA-XXXXX now" are internal follow-ups
  const _handle = handle;
  handle = function (raw, silent) {
    const t = String(raw || "");
    let m = /^Move booking (AA-[A-Z0-9]{5})$/i.exec(t);
    if (m) { me(t); state = { step: "moving", data: { ref: m[1] } }; return moveFlow(m[1]); }
    m = /^Cancel booking (AA-[A-Z0-9]{5}) now$/i.exec(t);
    if (m) { me(t); const r = ST.cancel(m[1]); state = { step: null, data: {} }; return bot(r.ok ? '<p>Your booking <b>' + m[1] + '</b> is cancelled. Thank you for letting the practice know.</p><div class="acts"><button type="button" class="pri" data-say="Book an assessment">Book a new time</button></div>' : '<p>' + esc(r.error) + '</p>'); }
    m = /^Reschedule (AA-[A-Z0-9]{5})$/i.exec(t);
    if (m) { me(t); return lookupRef(m[1]); }
    return _handle(raw, silent);
  };
  function moveFlow(ref) {
    const b = ST.findBooking(ref); if (!b) return lookupRef(ref);
    const days = ST.nextOpenDays(8);
    const msgP = bot('<p>Choose a new day for <b>' + ref + '</b>:</p><div class="aa-days">' + days.map(d => { const dt = new Date(d + "T00:00:00"); return '<button type="button" data-mday="' + d + '" aria-pressed="false">' + dt.toLocaleDateString("en-ZA", { weekday: "short" }) + '<b>' + dt.getDate() + '</b>' + dt.toLocaleDateString("en-ZA", { month: "short" }) + '</button>'; }).join("") + '</div><div class="aa-slot-host"></div>');
    msgP.then(m => {
      m.querySelectorAll("[data-mday]").forEach(btn => btn.addEventListener("click", () => {
        m.querySelectorAll("[data-mday]").forEach(x => x.setAttribute("aria-pressed", x === btn ? "true" : "false"));
        const slots = ST.slots(btn.dataset.mday, b.mins).filter(s => s.free);
        const host = m.querySelector(".aa-slot-host");
        host.innerHTML = slots.length ? '<div class="aa-slots">' + slots.slice(0, 12).map(s => '<button type="button" data-ms="' + s.time + '">' + s.time + '</button>').join("") + '</div>' : '<p class="note" style="margin-top:10px">No free times that day.</p>';
        host.querySelectorAll("[data-ms]").forEach(sb => sb.addEventListener("click", () => {
          const r = ST.reschedule(ref, btn.dataset.mday, sb.dataset.ms);
          me(fmtDay(btn.dataset.mday) + " at " + sb.dataset.ms);
          state = { step: null, data: {} };
          bot(r.ok ? '<p>Done. <b>' + ref + '</b> is now on ' + fmtDay(r.booking.date) + ' at ' + r.booking.time + '.</p><div class="acts">' + wa("Hi Asirah, I've moved booking " + ref + " to " + fmtDay(r.booking.date) + " at " + r.booking.time + ".", "Let Asirah know") + '</div>' : '<p>' + esc(r.error) + '</p>');
        }));
        scroll();
      }));
    });
    return msgP;
  }

  /* first-visit nudge: a single, quiet hint on the launcher after a while (desktop only) */
  if (!A.isTouch && !sessionStorage.getItem("aa-hint")) {
    setTimeout(() => { if (!panel.classList.contains("open")) { orb.animate([{ transform: "translateY(0)" }, { transform: "translateY(-4px)" }, { transform: "translateY(0)" }], { duration: 700, iterations: 2 }); try { sessionStorage.setItem("aa-hint", "1"); } catch (e) {} } }, 9000);
  }
})();
