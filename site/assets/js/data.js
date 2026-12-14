/* =====================================================================
   SITE CONTENT — real facts only (see BRIEF.md section 2).
   Items marked confirm:true are waiting for the client's confirmation.
   ===================================================================== */
window.AA = window.AA || {};
/* storage helpers (try/catch: private mode, blocked storage) */
AA.ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
AA.data = {
  practice: {
    name: "Asirah Ahmed Physiotherapy",
    line: "MOVE · HEAL · THRIVE",
    practitioner: "Asirah Ahmed",
    qualification: "BSc Physiotherapy (Hons), Wits",
    phone: "079 179 9676",
    phoneIntl: "+27791799676",
    whatsapp: "27791799676",
    email: "asirahahmedphysiotherapy@gmail.com",
    // Address A is the current Instagram bio + Fresha listing. Address B ("The Health Pod", 218 Baard Road)
    // appears on Facebook, Medpages and the flyer. CLIENT TO CONFIRM which is current.
    address: { line1: "238 Lochner Road", suburb: "Raslouw", city: "Centurion", code: "0157", province: "Gauteng" },
    addressAlt: { line1: "218 Baard Road (The Health Pod)", suburb: "Raslouw", city: "Centurion", code: "0157", confirm: true },
    geo: { lat: -25.8606, lng: 28.1384 },
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=238+Lochner+Road+Raslouw+Centurion+0157",
    hpcsa: null, // CLIENT TO SUPPLY
    social: {
      instagram: "https://www.instagram.com/asirahahmedphysiotherapy/",
      facebook: "https://www.facebook.com/asirahahmedphysiotherapy/",
      linkedin: "https://za.linkedin.com/in/asirah-ahmed-181abb169",
      fresha: "https://www.fresha.com/lvp/asirah-ahmed-physiotherapy-lochner-road-pretoria-rw7XDo"
    }
  },
  // Fresha hours. 0 = Sunday
  hours: [
    { d: 0, label: "Sunday", open: null, close: null },
    { d: 1, label: "Monday", open: "09:00", close: "17:00" },
    { d: 2, label: "Tuesday", open: "09:00", close: "17:00" },
    { d: 3, label: "Wednesday", open: "09:00", close: "17:00" },
    { d: 4, label: "Thursday", open: "09:00", close: "17:00" },
    { d: 5, label: "Friday", open: "09:00", close: "17:00" },
    { d: 6, label: "Saturday", open: "09:00", close: "13:00" }
  ],
  quotes: {
    bio: "Helping you move, heal & live better",
    approach: "A hands-on approach to body wellness",
    interest: "Special interest in Women & Child Health",
    founder: "A hands on approach to help achieve a better quality of life.",
    live: "We were made to LIVE. And our bodies were made to MOVE. Let us help improve your movement, so you can live.",
    child: "Your child's movement is telling you a story – let's pay attention.",
    noInjury: "You don't need to be injured to benefit from physiotherapy.",
    covered: "We've got you & your little ones covered",
    growing: "Growing my knowledge to support little bodies"
  },
  // Services from the Instagram "Services" highlight + flyer. #4 and #7 still to be confirmed by the client.
  services: [
    { id: "injuries", n: "01", url: "injuries.html", region: "knee", audience: ["adults"],
      title: "Assessment & Treatment of Injuries", short: "Injury assessment",
      desc: "Assessment and treatment of injuries: acute, chronic, sports or career-related.",
      works: ["Acute injuries", "Chronic pain", "Sports injuries", "Career-related strain"] },
    { id: "neuromuscular", n: "02", url: "neuromuscular.html", region: "muscle", audience: ["adults", "children"],
      title: "Neuromuscular Conditions", short: "Neuromuscular",
      desc: "Physiotherapy for conditions that impair the functioning of the muscles.",
      works: ["Muscle weakness", "Movement control", "Function", "Daily activities"] },
    { id: "neuro-rehab", n: "03", url: "neuro-rehab.html", region: "neuro", audience: ["adults", "children"],
      title: "Neurological Rehabilitation", short: "Neuro rehab",
      desc: "Rehabilitation for nervous-system or neurological diseases.",
      works: ["Balance", "Mobility", "Coordination", "Independence"] },
    { id: "chest-physio", n: "04", url: "chest-physio.html", region: "lungs", audience: ["adults", "children"],
      title: "Cardiopulmonary Rehabilitation & Chest Physiotherapy", short: "Chest physio",
      desc: "Clearing lung secretions, preventing or improving areas of lung collapse, and reducing the effort of breathing.",
      works: ["Clearing secretions", "Lung expansion", "Breathing effort", "Infant chest physio"] },
    { id: "paediatrics", n: "05", url: "paediatrics.html", region: "child", audience: ["children"],
      title: "Paediatric Physiotherapy", short: "Paediatrics",
      desc: "From birth to optimal physical development, including chest physiotherapy and suctioning for babies.",
      works: ["Milestones", "Infant chest physio & suctioning", "Movement & play", "Posture"] },
    { id: "womens-health", n: "06", url: "womens-health.html", region: "pelvis", audience: ["women"],
      title: "Women's Health", short: "Women's health",
      desc: "A special interest: pregnancy, postpartum and pelvic health.",
      works: ["Pregnancy", "Postpartum", "Pelvic health", "Return to movement"] },
    { id: "pee-and-poo-health", n: "07", url: "pee-and-poo-health.html", region: "child", audience: ["children"],
      title: "Paediatric Pelvic Floor", short: "Pee & poo health",
      desc: "A supportive, child-centred approach to bladder, bowel and toileting challenges.",
      works: ["Bladder", "Bowel", "Toileting", "Parent guidance"] },
    { id: "rehab", n: "08", url: "rehab.html", region: "knee", audience: ["adults"],
      title: "Rehabilitation & Injury Prevention", short: "Rehab & prevention",
      desc: "Rehabilitation and injury prevention, including musculoskeletal and post-operative rehab.",
      works: ["Post-operative rehab", "Strength", "Return to sport", "Prevention"], confirm: true },
    { id: "home-visits", n: "09", url: "home-visits.html", region: "map", audience: ["adults", "women", "children"],
      title: "Visits in Rooms & Home Visits", short: "Home visits",
      desc: "Sessions in the rooms in Raslouw, or at home when travelling is hard.",
      works: ["In rooms", "At home", "Families", "After surgery"] }
  ],
  // CLIENT TO CONFIRM: types and durations. Durations below are placeholders used for slot length only.
  appointmentTypes: [
    { id: "initial", label: "Initial assessment", mins: 60, for: ["me", "child", "care"] },
    { id: "follow", label: "Follow-up session", mins: 45, for: ["me", "child", "care"] },
    { id: "paeds", label: "Paediatric session", mins: 45, for: ["child"] },
    { id: "womens", label: "Women's health", mins: 60, for: ["me", "care"] },
    { id: "chest", label: "Chest physiotherapy", mins: 45, for: ["me", "child", "care"] },
    { id: "neuro", label: "Neuro rehabilitation", mins: 60, for: ["me", "child", "care"] },
    { id: "home", label: "Home visit", mins: 60, for: ["me", "child", "care"] }
  ],
  // CLIENT TO CONFIRM home-visit suburbs.
  homeAreas: ["Raslouw", "Centurion", "Rooihuiskraal", "Heuweloord", "Wierda Park", "Eldoraigne", "Laudium", "Erasmia", "Hennopspark", "Lyttelton", "Clubview", "Kosmosdal", "Olievenhoutbosch", "Thatchfield", "Amberfield", "Irene"],
  redFlags: [
    "chest pain", "chest tightness", "heart attack", "can't breathe", "cannot breathe", "struggling to breathe", "not breathing", "blue lips", "turning blue",
    "sudden weakness", "sudden numbness", "face drooping", "slurred speech", "stroke", "loss of bladder", "loss of bowel", "can't control my bladder", "numb saddle", "saddle numbness",
    "baby struggling", "baby can't breathe", "baby not breathing", "seizure", "unconscious", "fainted", "collapsed", "head injury", "severe bleeding", "suicidal", "overdose", "broken bone", "bone sticking out"
  ],
  emergency: "Seek emergency care now: call 10177 or 112, or go to your nearest emergency unit.",
  faq: [
    { q: "Do I need a referral to see a physiotherapist?", a: "In South Africa you can book a physiotherapist directly. Some medical aids ask for a referral for certain benefits, so check with your scheme. The practice can confirm on WhatsApp.", tags: ["booking"] },
    { q: "Do you do home visits?", a: "Yes. Visits are offered in the rooms in Raslouw and at home. Use the area checker on the Home Visits page or WhatsApp 079 179 9676 to confirm your suburb.", tags: ["home"] },
    { q: "What are your hours?", a: "Monday to Friday 09:00 to 17:00, Saturday 09:00 to 13:00. Closed on Sundays.", tags: ["hours"] },
    { q: "Where are the rooms?", a: "238 Lochner Road, Raslouw, Centurion, 0157.", tags: ["location"] },
    { q: "Do you see babies and children?", a: "Yes. Paediatric physiotherapy runs from birth to optimal physical development, and includes chest physiotherapy and suctioning for babies. Asirah also supports children with bladder, bowel and toileting challenges.", tags: ["kids"] },
    { q: "Can I come in during pregnancy or after birth?", a: "Yes. Women's health, including pregnancy, postpartum and pelvic health, is a special interest of the practice.", tags: ["women"] },
    { q: "Do I need to be injured to see a physio?", a: "No. You don't need to be injured to benefit from physiotherapy. Many people come in to move better, prevent injury or understand their body.", tags: ["general"] },
    { q: "What should I wear and bring?", a: "Comfortable clothes you can move in, any scans, reports or referral letters you have, a list of your medication, and your medical aid details if you plan to claim.", tags: ["first"] },
    { q: "Do you accept medical aid?", a: "The practice will confirm how medical aid claims work for your scheme. Please WhatsApp 079 179 9676 before your first visit.", tags: ["medical aid"], confirm: true },
    { q: "How long is a session?", a: "The practice will confirm session lengths when you book. An initial assessment usually takes longer than a follow-up.", tags: ["booking"], confirm: true },
    { q: "What is your cancellation policy?", a: "The practice will share its cancellation policy when you book. Please give as much notice as you can so someone else can use the slot.", tags: ["booking"], confirm: true },
    { q: "What is My Recovery?", a: "My Recovery is a private patient space where you can see your plan, today's exercises with demonstrations, your progress and upcoming sessions between visits. Access is given after your assessment.", tags: ["portal"] }
  ]
};

/* Helpers that depend on data */
AA.isOpenNow = function (date) {
  const now = date || new Date();
  const h = AA.data.hours[now.getDay()];
  if (!h.open) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = h.open.split(":").map(Number); const [ch, cm] = h.close.split(":").map(Number);
  return m >= oh * 60 + om && m < ch * 60 + cm;
};
AA.waLink = function (text) { return "https://wa.me/" + AA.data.practice.whatsapp + (text ? "?text=" + encodeURIComponent(text) : ""); };

/* =====================================================================
   PHOTOGRAPHS: licensed Unsplash stand-ins (rooms, equipment, places).
   No people anywhere (owner rule). Replace with the practice's own photos.
   AA.photo(key, width) returns a sized URL; [data-photo="key"] fills itself.
   ===================================================================== */
AA.photos = {
  room:      { id: "1797119993453-26e226f67a91", by: "Andreas Conrad", alt: "A treatment bed in a quiet room with a large window onto trees", pos: "50% 55%" },
  studio:    { id: "1665231795856-769fb08a90bc", by: "Marios Gkortsilas", alt: "A calm consulting room with a treatment bed and desk", pos: "50% 50%" },
  bright:    { id: "1630835425197-50feeba99ecd", by: "Cherosi", alt: "A bright treatment room with a padded bed by the window", pos: "60% 60%" },
  plinth:    { id: "1787651343620-8d5303006ecb", by: "Mayur Roxan", alt: "A treatment bed made up with a fresh linen sheet", pos: "50% 60%" },
  wall:      { id: "1771270786606-f5a0e57db762", by: "Caroline Badran", alt: "Exercise balls, rings and handles neatly hung on a timber wall", pos: "50% 35%" },
  bands:     { id: "1584735935682-2f2b69dff9d2", by: "Kelly Sikkema", alt: "Two dumbbells and a resistance band on a timber floor", pos: "50% 50%" },
  band:      { id: "1515775538093-d2d95c5ee4f5", by: "Kelly Sikkema", alt: "A rolled resistance band with handles", pos: "50% 50%" },
  reformer:  { id: "1717500252709-05a73fc4f1da", by: "Ahmet Kurt", alt: "Timber rehabilitation frames in a bright studio", pos: "50% 55%" },
  reformer2: { id: "1717500252297-b09508db7ceb", by: "Ahmet Kurt", alt: "A rehabilitation frame beside a plant in a white studio", pos: "50% 50%" },
  gym:       { id: "1758448756350-3d0eec02ba37", by: "Aalo Lens", alt: "A rehab gym with timber walls and a city view", pos: "50% 50%" },
  mats:      { id: "1763004871583-4183d64096b1", by: "Tuaans", alt: "Two rolled exercise mats in morning light", pos: "50% 45%" },
  roller:    { id: "1653617748437-895c016e88b1", by: "Alexey Demidov", alt: "A textured foam roller close up", pos: "50% 50%" },
  toys:      { id: "1618842676088-c4d48a6a7c9d", by: "Tomáš Petz", alt: "A wooden stacking toy in bright colours", pos: "30% 55%" },
  boats:     { id: "1560859251-d563a49c5e4a", by: "Baby Natur", alt: "A row of small wooden toy boats on a floor", pos: "50% 50%" },
  steth:     { id: "1655913197692-012897652d13", by: "Etactics Inc", alt: "A stethoscope on a pale blue surface", pos: "50% 50%" },
  jacaranda: { id: "1738427420868-27d77e5e0871", by: "Clayton Majona", alt: "A jacaranda tree in full bloom beside a Pretoria road", pos: "55% 45%" },
  home:      { id: "1783628376510-0de24d5b18a5", by: "Clay Banks", alt: "A bright open-plan living room seen from above", pos: "50% 50%" },
  lounge:    { id: "1794435544578-303142600406", by: "Keithen Schwahn", alt: "A quiet lounge with a paper lantern and a sofa", pos: "50% 50%" }
};
AA.photo = function (key, w) {
  const p = AA.photos[key] || AA.photos.room;
  return "https://images.unsplash.com/photo-" + p.id + "?auto=format&fit=crop&q=72&w=" + (w || 1600);
};
AA.photoTag = function (key, opts) {
  opts = opts || {};
  const p = AA.photos[key] || AA.photos.room;
  const ws = opts.widths || [480, 800, 1200, 1800];
  return '<img src="' + AA.photo(key, ws[1]) + '" srcset="' + ws.map(w => AA.photo(key, w) + " " + w + "w").join(", ") + '" sizes="' + (opts.sizes || "100vw") + '" alt="' + (opts.alt != null ? opts.alt : p.alt) + '"' + (opts.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" style="object-position:' + p.pos + '">';
};
/* each service gets its own photograph */
(function () {
  const map = { "injuries": "bands", "neuromuscular": "roller", "neuro-rehab": "gym", "chest-physio": "steth", "paediatrics": "toys", "womens-health": "mats", "pee-and-poo-health": "plinth", "rehab": "reformer", "home-visits": "home" };
  AA.data.services.forEach(s => { s.photo = map[s.id] || "room"; });
})();
