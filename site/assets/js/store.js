/* =====================================================================
   DATA LAYER (demo): bookings + availability, auth, sample patients,
   plans, exercise library, messages, notes. localStorage + BroadcastChannel
   for "realtime" between tabs. In production: Supabase (RLS per patient).
   ALL PATIENT DATA HERE IS FICTIONAL SAMPLE DATA, DEMO ONLY.
   ===================================================================== */
(function () {
  const A = window.AA;
  const KEY = "aa-store-v1";
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("aa-live") : null;
  const listeners = [];
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const toMin = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fromMin = m => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
  const uid = p => (p || "id") + "_" + Math.random().toString(36).slice(2, 9);

  /* ---------------- exercise library ---------------- */
  const EX = [
    { id: "ex-heel", name: "Knee mobilisation (heel slides)", cat: "Knee", clip: "heelSlide", sets: 3, reps: 12, hold: 0, equip: "babymat", desc: "Lying on your back, slide your heel towards you to bend the knee, then slide it back." },
    { id: "ex-quad", name: "Quad strengthening", cat: "Knee", clip: "quadSet", sets: 3, reps: 10, hold: 3, equip: "band", desc: "Lift the straight leg forward slowly, hold, and lower with control." },
    { id: "ex-ham", name: "Hamstring stretch", cat: "Knee", clip: "hamstring", sets: 2, reps: 3, hold: 30, equip: "plinth", desc: "Hinge gently from the hips with a long spine until you feel a stretch behind the thigh." },
    { id: "ex-bal", name: "Balance training", cat: "Knee", clip: "balance", sets: 3, reps: 1, hold: 30, equip: "balance", desc: "Stand on one leg near a support, arms out for balance." },
    { id: "ex-squat", name: "Supported squat", cat: "Hip", clip: "squat", sets: 3, reps: 10, hold: 0, equip: "kettlebell", desc: "Sit back as if onto a chair, keeping knees in line with toes, then stand." },
    { id: "ex-bridge", name: "Glute bridge", cat: "Hip", clip: "bridge", sets: 3, reps: 12, hold: 2, equip: "babymat", desc: "Lying with knees bent, lift your hips, pause, and lower slowly." },
    { id: "ex-calf", name: "Calf raise", cat: "Hip", clip: "calf", sets: 3, reps: 15, hold: 0, equip: "balance", desc: "Rise up onto your toes with control, then lower." },
    { id: "ex-tilt", name: "Pelvic floor & breath", cat: "Pelvic floor", clip: "pelvicTilt", sets: 2, reps: 8, hold: 5, equip: "babymat", desc: "Breathe in to relax; as you breathe out, gently lift the pelvic floor and tilt the pelvis." },
    { id: "ex-shoulder", name: "Shoulder raise", cat: "Shoulder", clip: "shoulder", sets: 3, reps: 10, hold: 0, equip: "band", desc: "Raise both arms out to the side and overhead within a comfortable range." },
    { id: "ex-spine", name: "Spinal hinge", cat: "Spine", clip: "hamstring", sets: 2, reps: 10, hold: 0, equip: "foamroller", desc: "Hinge forward from the hips with a long spine, then return to standing." },
    { id: "ex-breath", name: "Breathing exercise (4 · 2 · 6)", cat: "Breathing", clip: "breathing", sets: 1, reps: 6, hold: 2, equip: "stethoscope", desc: "Breathe in for 4, hold for 2, breathe out for 6." },
    { id: "ex-crawl", name: "Play-based crawl", cat: "Paediatric play-based", clip: "play", sets: 1, reps: 5, hold: 0, equip: "babymat", desc: "Crawling games across the mat to build strength and coordination." }
  ];

  /* ---------------- seed ---------------- */
  function seed() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = n => ymd(addDays(today, n));
    const users = [
      { id: "u_owner", email: "asirah@aa.demo", pass: "move2026", role: "owner", name: "Asirah Ahmed", initials: "AA" },
      { id: "u_locum", email: "locum@aa.demo", pass: "move2026", role: "locum", name: "Locum Physio", initials: "LP" },
      { id: "u_admin", email: "reception@aa.demo", pass: "move2026", role: "admin", name: "Reception", initials: "RE" },
      { id: "u_pat", email: "patient@aa.demo", pass: "move2026", role: "patient", name: "Sample Patient", initials: "SP", patients: ["p01", "p11"] }
    ];
    const C = ["#BFE8EE", "#F3D9D4", "#FFE7B3", "#D8E6F7", "#D7F0E1", "#EBDDF6", "#FBE0CF", "#D5EEF1", "#F7D6E0", "#E2EBC9", "#FFF0C7"];
    const mk = (id, first, last, cond, region, phase, progress, therapist, extra) => Object.assign({ id, first, last, initials: first[0] + last[0], color: C[parseInt(id.slice(1)) % C.length], condition: cond, region, phase, progress, therapist, sample: true }, extra);
    const patients = [
      mk("p01", "Sample", "Patient", "Post-op knee (ACL), week 4", "knee", "Active rehab", 62, "u_owner", { goals: ["Less pain", "Better mobility", "Back to running"], metricLabel: "Knee flexion",
        journey: [{ k: "Initial Assessment", s: "done", date: d(-30) }, { k: "Treatment Plan", s: "done", date: d(-27) }, { k: "Active Rehabilitation", s: "active", note: "week 4 of 8" }, { k: "Strength & Mobility", s: "todo" }, { k: "Full Recovery", s: "todo", est: d(32) }],
        rom: [{ w: "W1", v: 62 }, { w: "W2", v: 74 }, { w: "W3", v: 85 }, { w: "W4", v: 92 }], romTarget: 120, pain: [{ w: "W1", v: 6 }, { w: "W2", v: 5 }, { w: "W3", v: 3.5 }, { w: "W4", v: 2.5 }],
        plan: { name: "Post-op knee: phase 2", weeks: 8, week: 4, days: { Mon: ["ex-heel", "ex-quad", "ex-ham"], Tue: ["ex-heel", "ex-bal"], Wed: ["ex-heel", "ex-quad", "ex-bridge"], Thu: ["ex-heel", "ex-bal", "ex-calf"], Fri: ["ex-heel", "ex-quad", "ex-ham"], Sat: ["ex-heel", "ex-bal"], Sun: [] } },
        notes: [{ date: d(-2), by: "u_owner", text: "Great progress on bending this week. Keep the heel slides slow and smooth, and ice for 10 minutes if the knee feels warm after." }, { date: d(-9), by: "u_owner", text: "Added balance training. Stand near a kitchen counter so you can hold on if you need to." }] }),
      mk("p02", "Kagiso", "Sample", "Lower back pain", "spine", "Mobility", 48, "u_owner", { goals: ["Less pain", "Sit longer"] }),
      mk("p03", "Fatima", "Sample", "Postpartum pelvic health", "pelvis", "Active rehab", 55, "u_owner", { goals: ["Stronger core", "Confident movement"] }),
      mk("p04", "Baby", "Sample", "Infant chest physiotherapy", "lungs", "Recovery", 88, "u_owner", { child: true, age: "8 months", goals: ["Breathe easier"] }),
      mk("p05", "Liam", "Sample", "Shoulder pain", "shoulder", "Strength", 71, "u_locum", { goals: ["Reach overhead"] }),
      mk("p06", "Nomsa", "Sample", "Neuro rehab: balance", "neuro", "Active rehab", 39, "u_owner", { goals: ["Walk with confidence"] }),
      mk("p07", "Yusuf", "Sample", "Ankle sprain (sport)", "knee", "Strength", 80, "u_locum", { goals: ["Back to football"] }),
      mk("p08", "Ruth", "Sample", "Chest physio after illness", "lungs", "Assessment", 12, "u_owner", { goals: ["Breathe easier"] }),
      mk("p09", "Zara", "Sample", "Toileting (pee & poo health)", "pelvis", "Active rehab", 46, "u_owner", { child: true, age: "5 years", goals: ["Dry days", "Confidence"] }),
      mk("p10", "Pieter", "Sample", "Post-op hip, home visits", "pelvis", "Mobility", 58, "u_owner", { goals: ["Walk to the shops"], home: "Rooihuiskraal" }),
      mk("p11", "Little", "Sample", "Gross motor milestones", "child", "Active rehab", 51, "u_owner", { child: true, age: "3 years", goals: ["Little steps", "Climb stairs"],
        journey: [{ k: "Initial Assessment", s: "done", date: d(-21) }, { k: "Play Plan", s: "done", date: d(-20) }, { k: "Active Play Therapy", s: "active", note: "week 3 of 6" }, { k: "Milestones", s: "todo" }, { k: "Thriving", s: "todo", est: d(25) }],
        rom: [{ w: "W1", v: 2 }, { w: "W2", v: 4 }, { w: "W3", v: 5 }], romTarget: 8, metricLabel: "Stairs climbed", metricUnit: "", pain: [],
        plan: { name: "Little Steps: play plan", weeks: 6, week: 3, days: { Mon: ["ex-crawl", "ex-bal"], Tue: ["ex-crawl"], Wed: ["ex-crawl", "ex-squat"], Thu: ["ex-crawl"], Fri: ["ex-crawl", "ex-bal"], Sat: ["ex-crawl"], Sun: [] } },
        notes: [{ date: d(-3), by: "u_owner", text: "Lots of crawling games through the tunnel this week. Make it fun, and stop when your little one has had enough." }] })
    ];
    // default journey/plan for others
    patients.forEach(p => {
      if (!p.journey) {
        const ph = ["Assessment", "Active rehab", "Mobility", "Strength", "Recovery"];
        const at = ph.indexOf(p.phase);
        p.journey = [{ k: "Initial Assessment", s: at >= 0 ? "done" : "active", date: d(-20) }, { k: "Treatment Plan", s: at >= 1 ? "done" : "todo", date: d(-18) }, { k: "Active Rehabilitation", s: at === 1 ? "active" : at > 1 ? "done" : "todo" }, { k: "Strength & Mobility", s: at === 2 || at === 3 ? "active" : at > 3 ? "done" : "todo" }, { k: "Full Recovery", s: at === 4 ? "active" : "todo", est: d(30) }];
        p.rom = [{ w: "W1", v: 40 }, { w: "W2", v: 52 }, { w: "W3", v: 61 }]; p.romTarget = 90; p.pain = [{ w: "W1", v: 6 }, { w: "W2", v: 5 }, { w: "W3", v: 4 }];
        p.plan = { name: "Home programme", weeks: 6, week: 3, days: { Mon: ["ex-bridge", "ex-spine"], Tue: ["ex-breath"], Wed: ["ex-bridge", "ex-spine"], Thu: ["ex-breath"], Fri: ["ex-bridge", "ex-spine"], Sat: [], Sun: [] } };
        p.notes = [{ date: d(-4), by: p.therapist, text: "Keep going with the home programme. Message the practice if anything feels worse." }];
      }
      p.log = {}; // date -> { exId: true }
      p.feedback = [];
    });
    // completion so far this week for p01
    const p1 = patients[0];
    for (let i = 1; i <= 3; i++) { const day = d(-i); p1.log[day] = {}; ["ex-heel", "ex-quad", "ex-ham"].forEach((e, j) => { if ((i + j) % 4) p1.log[day][e] = true; }); }

    // bookings (today + next days), fictional
    const bookings = [];
    const B = (day, time, pid, type, place, mins) => bookings.push({ id: uid("bk"), date: d(day), time, mins: mins || 45, patientId: pid, name: pid ? patients.find(p => p.id === pid).first + " " + patients.find(p => p.id === pid).last : "Sample booking", type, place: place || "rooms", status: "confirmed", sample: true, created: Date.now() });
    const wd = new Date().getDay();
    const base = wd === 0 ? 1 : 0; // if Sunday, start tomorrow
    B(base, "09:00", "p02", "follow"); B(base, "10:00", "p01", "follow"); B(base, "11:00", "p03", "womens", "rooms", 60); B(base, "12:30", "p10", "home", "home", 60);
    B(base, "14:00", "p04", "chest"); B(base, "15:00", "p11", "paeds"); B(base + 1, "09:30", "p05", "follow"); B(base + 1, "11:00", "p06", "neuro", "rooms", 60);
    B(base + 2, "10:00", "p01", "follow"); B(base + 2, "13:00", "p09", "paeds"); B(base + 3, "09:00", "p07", "follow"); B(base + 4, "10:30", "p08", "chest");
    const messages = [
      { id: uid("m"), thread: "p01", from: "practice", text: "Hi! Your session is confirmed for " + d(base + 2) + " at 10:00 in the rooms.", at: Date.now() - 86400000 * 2, read: true },
      { id: uid("m"), thread: "p01", from: "patient", text: "Thank you! The heel slides feel easier this week.", at: Date.now() - 86400000 * 1.5, read: true },
      { id: uid("m"), thread: "p01", from: "practice", text: "That's great to hear. Keep them slow and smooth.", at: Date.now() - 3600000 * 5, read: false },
      { id: uid("m"), thread: "p03", from: "patient", text: "Can I bring my baby to the session?", at: Date.now() - 3600000 * 3, read: false },
      { id: uid("m"), thread: "p10", from: "patient", text: "Gate code for the home visit is at the front desk sign.", at: Date.now() - 3600000 * 20, read: false }
    ];
    return { v: 1, users, patients, bookings, messages, blockouts: [], audit: [], callbacks: [], applications: [], seededAt: Date.now() };
  }

  let db = A.ls.get(KEY, null);
  if (!db || db.v !== 1) { db = seed(); A.ls.set(KEY, db); }
  function save(evt) { A.ls.set(KEY, db); if (bc) bc.postMessage(evt || { t: "sync" }); listeners.forEach(f => f(evt || { t: "sync" })); }
  if (bc) bc.onmessage = e => { db = A.ls.get(KEY, db); listeners.forEach(f => f(e.data)); };
  window.addEventListener("storage", e => { if (e.key === KEY) { db = A.ls.get(KEY, db); listeners.forEach(f => f({ t: "sync" })); } });

  function audit(action, detail) { db.audit.unshift({ at: Date.now(), who: (S.session() || {}).id || "public", action, detail }); db.audit = db.audit.slice(0, 200); }

  const S = {
    ymd, addDays, toMin, fromMin, uid, EX,
    get db() { return db; },
    on(fn) { listeners.push(fn); },
    reset() { db = seed(); save({ t: "reset" }); },
    exercise: id => EX.find(e => e.id === id),
    type: id => A.data.appointmentTypes.find(t => t.id === id),

    /* -------- availability -------- */
    slots(dateStr, mins) {
      const dt = new Date(dateStr + "T00:00:00");
      const h = A.data.hours[dt.getDay()];
      if (!h.open) return [];
      const open = toMin(h.open), close = toMin(h.close);
      const now = new Date(); const isToday = ymd(now) === dateStr; const nowMin = now.getHours() * 60 + now.getMinutes() + 60; // 1h lead
      const taken = db.bookings.filter(b => b.date === dateStr && b.status !== "cancelled").map(b => [toMin(b.time), toMin(b.time) + b.mins]);
      const blocks = db.blockouts.filter(b => b.date === dateStr).map(b => [toMin(b.from), toMin(b.to)]);
      const out = [];
      for (let m = open; m + mins <= close; m += 30) {
        const clash = taken.concat(blocks).some(([a, b]) => m < b && m + mins > a);
        if (isToday && m < nowMin) continue;
        out.push({ time: fromMin(m), free: !clash });
      }
      return out;
    },
    nextOpenDays(n) {
      const out = []; let d = new Date(); d.setHours(0, 0, 0, 0);
      while (out.length < n) { if (A.data.hours[d.getDay()].open) out.push(ymd(d)); d = addDays(d, 1); }
      return out;
    },
    isFree(date, time, mins, ignoreId) {
      const a = toMin(time), b = a + mins;
      const h = A.data.hours[new Date(date + "T00:00:00").getDay()];
      if (!h.open || a < toMin(h.open) || b > toMin(h.close)) return false;
      return !db.bookings.some(x => x.id !== ignoreId && x.date === date && x.status !== "cancelled" && a < toMin(x.time) + x.mins && b > toMin(x.time))
        && !db.blockouts.some(x => x.date === date && a < toMin(x.to) && b > toMin(x.from));
    },
    book(data) {
      const t = S.type(data.type); const mins = (t && t.mins) || 45;
      if (!S.isFree(data.date, data.time, mins)) return { ok: false, error: "That time has just been taken. Please choose another slot." };
      const b = Object.assign({ id: uid("bk"), mins, status: "confirmed", created: Date.now(), ref: "AA-" + Math.random().toString(36).slice(2, 7).toUpperCase() }, data);
      db.bookings.push(b); audit("booking.create", b.ref); save({ t: "booking", id: b.id });
      return { ok: true, booking: b };
    },
    reschedule(id, date, time) {
      const b = db.bookings.find(x => x.id === id || x.ref === id); if (!b) return { ok: false, error: "Booking not found." };
      if (!S.isFree(date, time, b.mins, b.id)) return { ok: false, error: "That time is not available." };
      b.date = date; b.time = time; audit("booking.reschedule", b.ref || b.id); save({ t: "booking", id: b.id });
      return { ok: true, booking: b };
    },
    cancel(id) {
      const b = db.bookings.find(x => x.id === id || x.ref === id); if (!b) return { ok: false, error: "Booking not found." };
      b.status = "cancelled"; audit("booking.cancel", b.ref || b.id); save({ t: "booking", id: b.id }); return { ok: true, booking: b };
    },
    findBooking(q) { q = String(q || "").trim().toUpperCase(); return db.bookings.find(b => (b.ref || "").toUpperCase() === q && b.status !== "cancelled"); },
    addBlockout(date, from, to) { db.blockouts.push({ id: uid("bo"), date, from, to }); save({ t: "blockout" }); },
    callback(data) { db.callbacks.push(Object.assign({ id: uid("cb"), at: Date.now() }, data)); audit("callback.create", data.name); save({ t: "callback" }); },
    apply(data) { db.applications.push(Object.assign({ id: uid("ap"), at: Date.now() }, data)); save({ t: "application" }); },

    /* -------- auth (demo only: production uses Supabase Auth + 2FA for staff) -------- */
    login(email, pass) {
      const u = db.users.find(x => x.email.toLowerCase() === String(email).trim().toLowerCase() && x.pass === pass);
      if (!u) return { ok: false, error: "That email and password don't match. Try the demo sign-ins below." };
      A.ls.set("aa-session", { id: u.id, at: Date.now() }); audit("auth.login", u.email); save({ t: "auth" });
      return { ok: true, user: u };
    },
    loginAs(role) { const u = db.users.find(x => x.role === role); A.ls.set("aa-session", { id: u.id, at: Date.now() }); return u; },
    logout() { A.ls.del("aa-session"); },
    session() {
      const s = A.ls.get("aa-session", null); if (!s) return null;
      if (Date.now() - s.at > 1000 * 60 * 60 * 8) { A.ls.del("aa-session"); return null; } // 8h timeout
      return db.users.find(u => u.id === s.id) || null;
    },
    touch() { const s = A.ls.get("aa-session", null); if (s) { s.at = Date.now(); A.ls.set("aa-session", s); } },

    /* -------- patients -------- */
    patient: id => db.patients.find(p => p.id === id),
    // RLS-style guard: patients only see their own records
    canSee(user, pid) { if (!user) return false; if (user.role === "patient") return (user.patients || []).includes(pid); return true; },
    toggleExercise(pid, exId, date) {
      const p = S.patient(pid); date = date || ymd(new Date());
      p.log[date] = p.log[date] || {}; p.log[date][exId] = !p.log[date][exId];
      audit("exercise.toggle", pid + ":" + exId); save({ t: "exercise", pid, exId, done: p.log[date][exId] });
      return p.log[date][exId];
    },
    logPain(pid, v) { const p = S.patient(pid); p.painNow = v; p.painAt = Date.now(); save({ t: "pain", pid, v }); },
    feedback(pid, exId, text) { const p = S.patient(pid); p.feedback.unshift({ at: Date.now(), exId, text }); save({ t: "feedback", pid }); S.sendMessage(pid, "patient", "Exercise note (" + S.exercise(exId).name + "): " + text); },
    todays(pid) { const p = S.patient(pid); const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()]; return (p.plan.days[day] || []).map(S.exercise).filter(Boolean); },
    completion(pid, days) {
      const p = S.patient(pid); let done = 0, total = 0; days = days || 7;
      for (let i = 0; i < days; i++) {
        const dt = addDays(new Date(), -i); const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()];
        const list = p.plan.days[day] || []; total += list.length; const lg = p.log[ymd(dt)] || {}; done += list.filter(e => lg[e]).length;
      }
      return total ? Math.round(done / total * 100) : 0;
    },
    publishPlan(pid, plan) { const p = S.patient(pid); p.plan = plan; p.notes.unshift({ date: ymd(new Date()), by: (S.session() || {}).id, text: "Your plan has been updated: " + plan.name + "." }); audit("plan.publish", pid); save({ t: "plan", pid }); },
    addNote(pid, text) { const p = S.patient(pid); p.notes.unshift({ date: ymd(new Date()), by: (S.session() || {}).id, text }); save({ t: "note", pid }); },

    /* -------- messages -------- */
    thread: pid => db.messages.filter(m => m.thread === pid).sort((a, b) => a.at - b.at),
    sendMessage(pid, from, text) { const m = { id: uid("m"), thread: pid, from, text, at: Date.now(), read: false }; db.messages.push(m); save({ t: "message", pid, from }); return m; },
    markRead(pid, side) { db.messages.forEach(m => { if (m.thread === pid && m.from !== side) m.read = true; }); save({ t: "read", pid }); },
    unread(pid, side) { return db.messages.filter(m => (!pid || m.thread === pid) && m.from !== side && !m.read).length; }
  };
  A.store = S;
})();
