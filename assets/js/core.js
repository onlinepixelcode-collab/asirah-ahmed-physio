/* =====================================================================
   CORE SHELL: theme, header + mega menu, mobile menu & bar, footer,
   Lenis + ScrollTrigger, reveals, cursor, scroll goniometer, toast.
   Every page loads: data.js → icons.js → core.js (+ vendor gsap/lenis).
   ===================================================================== */
(function () {
  const A = window.AA;
  const D = A.data;
  const doc = document.documentElement;
  doc.classList.remove("no-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  A.reduced = reduced;
  if (reduced) doc.classList.add("reduced");
  A.isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  /* ---------- storage (try/catch) ---------- */
  A.ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  A.ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- theme: Day 06–18, Night 18–06 or OS dark; choice remembered ---------- */
  function autoTheme() {
    const saved = A.ls.get("aa-theme", null);
    if (saved) return saved;
    const h = new Date().getHours();
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "night";
    return h >= 6 && h < 18 ? "day" : "night";
  }
  A.setTheme = function (t, save) {
    doc.setAttribute("data-theme", t);
    if (save) A.ls.set("aa-theme", t);
    document.dispatchEvent(new CustomEvent("aa:theme", { detail: t }));
    const btn = document.querySelector(".theme-toggle");
    if (btn) btn.setAttribute("aria-label", t === "night" ? "Switch to day theme" : "Switch to night theme");
  };
  A.setTheme(autoTheme(), false);

  /* ---------- small helpers ---------- */
  A.$ = (s, r) => (r || document).querySelector(s);
  A.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  A.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  A.toast = function (msg, ms) {
    let t = A.$(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), ms || 3200);
  };
  A.gonioSVG = function (deg, opts) {
    opts = opts || {};
    let ticks = "";
    for (let a = 0; a <= 180; a += 10) {
      const r1 = a % 30 === 0 ? 44 : 48, rad = Math.PI - a * Math.PI / 180;
      ticks += '<line x1="' + (60 + Math.cos(rad) * r1).toFixed(1) + '" y1="' + (60 - Math.sin(rad) * r1).toFixed(1) + '" x2="' + (60 + Math.cos(rad) * 52).toFixed(1) + '" y2="' + (60 - Math.sin(rad) * 52).toFixed(1) + '" stroke="currentColor" stroke-width="' + (a % 30 === 0 ? 1.6 : 1) + '" opacity="' + (a % 30 === 0 ? .7 : .35) + '"/>';
    }
    const arcLen = Math.PI * 40;
    return '<svg viewBox="0 0 120 68" aria-hidden="true" style="color:var(--text-3)">' +
      '<path d="M8 60a52 52 0 0 1 104 0" fill="none" stroke="var(--line-2)" stroke-width="1"/>' + ticks +
      '<path class="g-arc" d="M20 60a40 40 0 0 1 80 0" fill="none" stroke="var(--teal)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + arcLen.toFixed(1) + '" stroke-dashoffset="' + (arcLen * (1 - (deg || 0) / 180)).toFixed(1) + '" opacity=".9"/>' +
      '<g class="needle" style="transform:rotate(' + (deg || 0) + 'deg)"><line x1="60" y1="60" x2="14" y2="60" stroke="var(--ocean)" stroke-width="2.4" stroke-linecap="round"/></g>' +
      '<circle cx="60" cy="60" r="4.5" fill="var(--surface)" stroke="var(--ocean)" stroke-width="2"/></svg>';
  };
  A.setGonio = function (el, deg) {
    const arc = el.querySelector(".g-arc"), n = el.querySelector(".needle");
    const L = Math.PI * 40;
    if (arc) arc.style.strokeDashoffset = (L * (1 - deg / 180)).toFixed(1);
    if (n) n.style.transform = "rotate(" + deg + "deg)";
  };
  A.breathPath = function (w, h, phase, amp, waves) {
    let d = "M0 " + (h / 2);
    for (let x = 0; x <= w; x += 8) d += " L" + x + " " + (h / 2 + Math.sin(x / w * Math.PI * 2 * (waves || 3) + phase) * (amp || h * .3)).toFixed(1);
    return d;
  };

  /* ---------- header ---------- */
  const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const S = D.services;
  const svc = id => S.find(s => s.id === id);
  const regionIcon = { knee: "knee", muscle: "muscle", neuro: "brain", lungs: "lungs", child: "child", pelvis: "pelvis", map: "pin" };
  const CARET = '<svg class="caret" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  function megaServices() {
    const list = S.map((s, i) => '<a class="mg-item" href="' + s.url + '" data-mg="' + i + '" style="--i:' + i + '"><span class="mg-ic">' + A.icon(regionIcon[s.region] || "spine") + '</span><span><b>' + s.short + '</b><small>' + s.desc.split(":")[0].split(",")[0].slice(0, 54) + '</small></span></a>').join("");
    const s0 = S[0];
    return '<div class="mega mega-svc" role="region" aria-label="Services">' +
      '<div class="mg-main"><p class="mg-label">Nine services · birth onwards</p><div class="mg-list">' + list + '</div></div>' +
      '<a class="mg-feature" href="' + s0.url + '"><span class="mg-photo">' + S.map((s, i) => '<img src="' + A.photo(s.photo, 640) + '" alt="" loading="lazy"' + (i ? '' : ' class="on"') + '>').join("") + '</span>' +
        '<span class="mg-fcopy"><span class="mg-num">01 / 09</span><b>' + s0.title + '</b><small>' + s0.desc + '</small><span class="mg-go">See the service →</span></span></a>' +
      '<div class="mg-foot"><span class="mg-open"><i class="live-dot' + (A.isOpenNow() ? " open" : "") + '"></i>' + (A.isOpenNow() ? "Open now" : "Closed now") + ' · Mon–Fri 09:00–17:00 · Sat 09:00–13:00</span>' +
        '<span class="mg-links"><a href="' + A.waLink("Hi Asirah, I'd like to book.") + '" target="_blank" rel="noopener">WhatsApp</a><a href="services.html">All services</a><a class="mg-book" href="book.html">Book an assessment</a></span></div>' +
      '</div>';
  }
  function megaWomenKids() {
    const cards = [["womens-health", "Women's health", "Pregnancy, postpartum and pelvic health."], ["paediatrics", "Babies & children", "Milestones, play and infant chest physio."], ["pee-and-poo-health", "Pee & poo health", "Gentle help with bladder and bowel."]]
      .map(([id, tag, line], i) => { const s = svc(id); return '<a class="mg-card" href="' + s.url + '" style="--i:' + i + '"><span class="mg-cimg"><img src="' + A.photo(s.photo, 560) + '" alt="" loading="lazy"></span><span class="mg-ctxt"><span class="mg-tag">' + tag + '</span><b>' + line + '</b><span class="mg-go">Explore →</span></span></a>'; }).join("");
    return '<div class="mega mega-wk" role="region" aria-label="Women and kids">' +
      '<div class="mg-cards">' + cards + '</div>' +
      '<div class="mg-foot"><span class="mg-open">A special interest of Asirah\'s · babies welcome at postpartum sessions</span><span class="mg-links"><a href="home-visits.html">Home visits for new parents</a><a class="mg-book" href="book.html?type=paeds">Book a paediatric session</a></span></div></div>';
  }
  const themeBtn = '<button class="theme-toggle" type="button" aria-label="Switch theme"><svg class="th-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="th-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></button>';

  function header() {
    const h = document.createElement("header");
    h.className = "site-header";
    h.innerHTML =
      '<a class="brand" href="index.html" aria-label="Asirah Ahmed Physiotherapy home">' + A.monogram() + '<span class="word"><b>ASIRAH AHMED</b><small>PHYSIOTHERAPY</small></span></a>' +
      '<nav class="nav" aria-label="Main">' +
        '<div class="has-mega"><button type="button" aria-expanded="false">Services ' + CARET + '</button>' + megaServices() + '</div>' +
        '<div class="has-mega"><button type="button" aria-expanded="false">Women &amp; Kids ' + CARET + '</button>' + megaWomenKids() + '</div>' +
        '<a href="body-map.html">Body Map</a><a href="my-recovery.html">My Recovery</a><a href="about.html">About</a><a href="contact.html">Contact</a>' +
      '</nav>' +
      '<div class="head-actions"><button class="search-btn" type="button" data-open-search aria-label="Search the site (Ctrl K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></button>' + themeBtn + '<a class="signin" href="login.html">Sign in</a><a class="btn btn-sm" href="book.html">Book an assessment</a>' +
      '<button class="burger" type="button" aria-label="Open menu" aria-expanded="false"><span></span></button></div>';
    document.body.prepend(h);
    A.$$(".nav a", h).forEach(a => { if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page"); });

    // mega menus
    A.$$(".has-mega", h).forEach(m => {
      const b = m.querySelector("button");
      let t;
      const open = v => { m.classList.toggle("open", v); b.setAttribute("aria-expanded", v); };
      if (!A.isTouch) {
        m.addEventListener("mouseenter", () => { clearTimeout(t); A.$$(".has-mega.open", h).forEach(o => o !== m && o.classList.remove("open")); open(true); });
        m.addEventListener("mouseleave", () => { t = setTimeout(() => open(false), 180); });
      }
      b.addEventListener("click", () => open(!m.classList.contains("open")));
      m.addEventListener("keydown", e => { if (e.key === "Escape") { open(false); b.focus(); } });
    });
    // services mega: the feature card follows the hovered / focused service
    const feat = h.querySelector(".mg-feature");
    if (feat) {
      const setF = i => {
        const s = S[i]; feat.href = s.url;
        A.$$(".mg-photo img", feat).forEach((im, j) => im.classList.toggle("on", j === i));
        const c = feat.querySelector(".mg-fcopy");
        c.innerHTML = '<span class="mg-num">' + s.n + ' / 09</span><b>' + s.title + '</b><small>' + s.desc + '</small><span class="mg-go">See the service →</span>';
        c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap");
        A.$$(".mg-item", h).forEach((a, j) => a.classList.toggle("on", j === i));
      };
      A.$$(".mg-item", h).forEach(a => { const f = () => setF(+a.dataset.mg); a.addEventListener("pointerenter", f); a.addEventListener("focus", f); });
    }
    document.addEventListener("click", e => { if (!e.target.closest(".has-mega")) A.$$(".has-mega.open").forEach(m => { m.classList.remove("open"); m.querySelector("button").setAttribute("aria-expanded", false); }); });

    // theme toggle
    h.querySelector(".theme-toggle").addEventListener("click", () => {
      A.setTheme(doc.getAttribute("data-theme") === "night" ? "day" : "night", true);
    });

    // sticky header: always visible; gains a firmer surface once the page scrolls
    const onHead = () => h.classList.toggle("scrolled", window.scrollY > 40);
    window.addEventListener("scroll", onHead, { passive: true }); onHead();

    // mobile menu: side drawer
    const mm = document.createElement("div");
    mm.className = "mmenu"; mm.setAttribute("role", "dialog"); mm.setAttribute("aria-modal", "true"); mm.setAttribute("aria-label", "Menu");
    const openNow = A.isOpenNow();
    const mmLink = (href, label, n) => '<a class="mm-l" href="' + href + '"' + (href === here ? ' aria-current="page"' : '') + ' style="--i:' + n + '"><span class="mm-n">0' + n + '</span><span>' + label + '</span>' + A.icon("chevron") + '</a>';
    mm.innerHTML =
      '<div class="mm-scrim" data-mm-close></div>' +
      '<aside class="mm-sheet">' +
        '<div class="mm-head"><a class="brand" href="index.html" aria-label="Home">' + A.monogram({ id: "mmMono" }) + '<span class="word"><b>ASIRAH AHMED</b><small>PHYSIOTHERAPY</small></span></a>' +
          '<button class="close" type="button" aria-label="Close menu" data-mm-close>' + A.icon("x") + '</button></div>' +
        '<div class="mm-body">' +
          '<button type="button" class="mm-search" data-open-search data-mm-close>' + A.icon("search") + '<span>Search services, questions, pages…</span></button>' +
          '<p class="mm-open"><i class="live-dot' + (openNow ? " open" : "") + '"></i>' + (openNow ? "Open now" : "Closed now") + ' · Mon–Fri 09:00–17:00 · Sat 09:00–13:00</p>' +
          '<div class="mm-quick">' +
            '<a href="book.html" class="mm-q mm-q-main" style="--i:0">' + A.icon("calendar") + '<span>Book</span></a>' +
            '<a href="' + A.waLink("Hi Asirah, I'd like to book an appointment.") + '" target="_blank" rel="noopener" class="mm-q mm-q-wa" style="--i:1">' + WA_SVG + '<span>WhatsApp</span></a>' +
            '<button type="button" class="mm-q" data-open-assistant style="--i:2">' + A.icon("sparkle") + '<span>Ask Physio</span></button>' +
          '</div>' +
          '<nav aria-label="Mobile">' +
            mmLink("index.html", "Home", 1) +
            '<div class="mm-acc" style="--i:2"><button type="button" class="mm-l mm-t" aria-expanded="false" aria-controls="mm-svc"><span class="mm-n">02</span><span>Services</span>' + A.icon("plus") + '</button>' +
              '<div class="mm-panel" id="mm-svc" hidden><div class="mm-svcs">' + S.map(s => '<a href="' + s.url + '"><span class="mm-th"><img src="' + A.photo(s.photo, 160) + '" alt="" loading="lazy"></span><span><b>' + s.short + '</b><small>' + s.desc.split(":")[0].split(",")[0].slice(0, 40) + '</small></span></a>').join("") +
              '</div><a class="mm-all" href="services.html">See all nine services ' + A.icon("arrow") + '</a></div></div>' +
            mmLink("body-map.html", "Body Map", 3) + mmLink("my-recovery.html", "My Recovery", 4) + mmLink("about.html", "About Asirah", 5) + mmLink("contact.html", "Contact", 6) +
          '</nav>' +
          '<div class="mm-sub"><a href="first-visit.html">Your first visit</a><a href="home-visits.html">Home visits</a><a href="articles.html">Articles</a><a href="faq.html">FAQ</a><a href="careers.html">Careers</a></div>' +
          '<div class="mm-card"><span class="mm-ci">' + A.icon("pin") + '</span><div><b>238 Lochner Road, Raslouw</b><small>Centurion · rooms and home visits</small></div><a href="contact.html#map">Map</a></div>' +
        '</div>' +
        '<div class="mm-foot"><button class="mm-theme" type="button">' + A.icon("moon") + '<span>Night mode</span></button><a class="mm-sign" href="login.html">' + A.icon("user") + 'Sign in</a></div>' +
      '</aside>';
    document.body.appendChild(mm);
    const burger = h.querySelector(".burger");
    const setMM = v => { mm.classList.toggle("open", v); burger.setAttribute("aria-expanded", v); document.body.classList.toggle("noscroll", v); if (A.lenis) v ? A.lenis.stop() : A.lenis.start(); if (v) setTimeout(() => mm.querySelector(".close").focus(), 50); };
    burger.addEventListener("click", () => setMM(true));
    A.$$("[data-mm-close]", mm).forEach(b => b.addEventListener("click", () => { setMM(false); burger.focus(); }));
    mm.addEventListener("keydown", e => {
      if (e.key === "Escape") { setMM(false); burger.focus(); }
      if (e.key === "Tab") { const f = A.$$("a[href], button:not([hidden])", mm.querySelector(".mm-sheet")).filter(x => x.offsetParent); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    mm.querySelector("[data-open-assistant]").addEventListener("click", () => setMM(false));
    const accB = mm.querySelector(".mm-t"), accP = mm.querySelector("#mm-svc");
    accB.addEventListener("click", () => {
      const v = accB.getAttribute("aria-expanded") !== "true"; accB.setAttribute("aria-expanded", v);
      if (v) { accP.hidden = false; if (window.gsap && !A.reduced) gsap.fromTo(accP, { height: 0, opacity: 0 }, { height: "auto", opacity: 1, duration: .45, ease: "power3.out" }); }
      else if (window.gsap && !A.reduced) gsap.to(accP, { height: 0, opacity: 0, duration: .3, ease: "power2.in", onComplete: () => { accP.hidden = true; } });
      else accP.hidden = true;
    });
    const mmTheme = mm.querySelector(".mm-theme");
    const syncTheme = () => { const n = doc.getAttribute("data-theme") === "night"; mmTheme.innerHTML = A.icon(n ? "sun" : "moon") + '<span>' + (n ? "Day mode" : "Night mode") + '</span>'; };
    mmTheme.addEventListener("click", () => { A.setTheme(doc.getAttribute("data-theme") === "night" ? "day" : "night", true); syncTheme(); });
    syncTheme();

    // mobile bottom bar: Home, Services, Ask Physio (raised disc), Book, WhatsApp
    if (!document.body.hasAttribute("data-no-mbar")) {
      const mb = document.createElement("nav");
      mb.className = "mbar"; mb.setAttribute("aria-label", "Quick actions");
      const svcPages = S.map(s => s.url).concat(["services.html"]);
      const cur = k => (k === "home" && here === "index.html") || (k === "svc" && svcPages.includes(here)) || (k === "book" && here === "book.html") ? ' aria-current="page"' : "";
      mb.innerHTML =
        '<a href="index.html"' + cur("home") + '>' + A.icon("home") + '<span>Home</span></a>' +
        '<a href="services.html"' + cur("svc") + '>' + A.icon("grid") + '<span>Services</span></a>' +
        '<button type="button" class="mbar-ai" data-open-assistant aria-label="Ask Physio"><span class="mbar-disc">' + A.icon("sparkle") + '</span><span>Ask Physio</span></button>' +
        '<a href="book.html"' + cur("book") + '>' + A.icon("calendar") + '<span>Book</span></a>' +
        '<a class="mbar-wa" href="' + A.waLink("Hi Asirah, I'd like to book a physiotherapy appointment.") + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1 0-1.5.8-2.2 1-2.5.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.1 1.4z"/></svg><span>WhatsApp</span></a>';
      document.body.appendChild(mb);
    }
  }

  /* ---------- footer (Pixel Code demo pattern) ---------- */
  const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1 0-1.5.8-2.2 1-2.5.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.1 1.4z"/></svg>';
  A.WA_SVG = WA_SVG;
  function footer() {
    const p = D.practice;
    const f = document.createElement("footer");
    f.className = "foot";
    const words = S.map((s, i) => '<a class="fs-w fs-s' + (i % 3) + '" href="' + s.url + '">' + s.short + '</a>').join("");
    const fw = '<span>Asirah Ahmed</span><i></i><span>Physiotherapy</span><i></i><span>Move · Heal · Thrive</span><i></i>';
    f.innerHTML =
      '<div class="foot-services" aria-label="Services"><div class="fs-track"><div class="fs-grp">' + words + '</div><div class="fs-grp" aria-hidden="true">' + words.replace(/<a /g, '<a tabindex="-1" ') + '</div></div></div>' +
      '<div class="foot-in">' +
        '<div class="foot-cols">' +
          '<div class="foot-brand">' +
            '<a class="brand" href="index.html" aria-label="Asirah Ahmed Physiotherapy home">' + A.monogram({ id: "f" }) + '<span class="word"><b>ASIRAH AHMED</b><small>PHYSIOTHERAPY</small></span></a>' +
            '<p class="foot-tag">Hands-on physiotherapy in Raslouw, Centurion, with a special interest in <em>women &amp; child health</em>. In the rooms and at home.</p>' +
            '<form class="newsletter" novalidate><label class="sr-only" for="nl-email">Email address for movement notes</label>' +
              '<div class="nl-row"><input id="nl-email" type="email" placeholder="Email for movement notes" autocomplete="email" required><button type="submit">Join</button></div>' +
              '<label class="consent"><input type="checkbox" required><span>I agree that my email may be used for occasional educational notes, as set out in the <a href="popia.html">POPIA notice</a>. I can unsubscribe at any time.</span></label></form>' +
            '<div class="socials">' +
              '<a href="' + p.social.instagram + '" target="_blank" rel="noopener" aria-label="Instagram">' + A.icon("instagram") + '</a>' +
              '<a href="' + p.social.facebook + '" target="_blank" rel="noopener" aria-label="Facebook">' + A.icon("facebook") + '</a>' +
              '<a href="' + p.social.linkedin + '" target="_blank" rel="noopener" aria-label="LinkedIn">' + A.icon("linkedin") + '</a>' +
              '<a href="' + A.waLink("Hi Asirah") + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + WA_SVG + '</a>' +
            '</div>' +
          '</div>' +
          '<div><h4>Treatments</h4><ul>' + ["injuries", "neuromuscular", "neuro-rehab", "chest-physio", "rehab"].map(id => '<li><a href="' + svc(id).url + '">' + svc(id).short + '</a></li>').join("") + '<li><a href="services.html">All services</a></li></ul></div>' +
          '<div><h4>Women &amp; Kids</h4><ul><li><a href="womens-health.html">Women\'s health</a></li><li><a href="paediatrics.html">Paediatrics</a></li><li><a href="pee-and-poo-health.html">Pee &amp; poo health</a></li><li><a href="home-visits.html">Home visits</a></li><li><a href="body-map.html">Body map</a></li></ul></div>' +
          '<div><h4>Practice</h4><ul><li><a href="about.html">About Asirah</a></li><li><a href="first-visit.html">Your first visit</a></li><li><a href="articles.html">Articles</a></li><li><a href="faq.html">FAQ</a></li><li><a href="careers.html">Careers</a></li><li><a href="my-recovery.html">My Recovery</a></li><li><a href="login.html">Sign in</a></li></ul></div>' +
          '<div class="foot-visit"><h4>Visit the rooms</h4><div class="fv-card">' +
            '<a class="fv-addr" href="contact.html"><span class="fv-ic">' + A.icon("pin") + '</span><span><b>' + p.address.line1 + '</b><small>' + p.address.suburb + ', ' + p.address.city + ', ' + p.address.code + '</small></span></a>' +
            '<div class="fv-acts"><a class="fv-btn fv-wa" href="' + A.waLink("Hi Asirah, I'd like to book an appointment.") + '" target="_blank" rel="noopener">' + WA_SVG + 'WhatsApp ' + p.phone + '</a>' +
            '<a class="fv-btn" href="' + p.mapsUrl + '" target="_blank" rel="noopener">Get directions <span aria-hidden="true">↗</span></a>' +
            '<a class="fv-btn" href="mailto:' + p.email + '">Email the practice</a></div>' +
            '<p class="fv-note">Home visits across Centurion and nearby suburbs.</p>' +
          '</div></div>' +
        '</div>' +
        '<div class="fh"><div class="fh-top"><span class="fh-l">Practice hours · Raslouw, Centurion</span><span class="fh-s' + (A.isOpenNow() ? " open" : "") + '"><i></i><em>' + (A.isOpenNow() ? "Open now" : "Closed now") + '</em></span></div>' +
          '<div class="fh-days">' + [1, 2, 3, 4, 5, 6, 0].map(d => { const h = D.hours[d]; return '<div class="fh-d' + (h.open ? "" : " shut") + (d === new Date().getDay() ? " today" : "") + '"><span>' + h.label.slice(0, 3) + (d === new Date().getDay() ? " · Today" : "") + '</span><b>' + (h.open ? h.open + "–" + h.close : "Closed") + '</b></div>'; }).join("") + '</div></div>' +
        '<div class="foot-emer" role="note">' + A.icon("shield") + '<span>This practice does not provide emergency care. In an emergency call <b>10177</b> or <b>112</b>, or go to your nearest emergency unit.</span></div>' +
        '<div class="foot-word" aria-hidden="true"><div class="fw-track"><div class="fw-grp">' + fw + fw + '</div><div class="fw-grp">' + fw + fw + '</div></div></div>' +
        '<div class="foot-bottom"><span>© ' + new Date().getFullYear() + ' Asirah Ahmed Physiotherapy · ' + p.qualification + ' · HPCSA reg. no. ' + (p.hpcsa || "to be confirmed") + '</span>' +
          '<span>General information only, not a diagnosis.</span>' +
          '<span class="foot-legal"><a href="privacy.html">Privacy</a><a href="popia.html">POPIA</a><a href="terms.html">Terms</a><a href="sitemap.xml">Sitemap</a></span></div>' +
      '</div>' +
      '<div class="foot-made"><a class="foot-pill" href="https://pixelcode.co.za" target="_blank" rel="noopener" aria-label="Made with love by Pixel Code (opens in a new tab)"><span>Made with</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg><span>by</span><b>Pixel Code</b><span class="foot-arr" aria-hidden="true">↗</span></a></div>';
    document.body.appendChild(f);
    f.querySelector(".newsletter").addEventListener("submit", e => {
      e.preventDefault();
      const form = e.target, em = form.querySelector("input[type=email]"), c = form.querySelector("input[type=checkbox]");
      if (!em.value || !/^\S+@\S+\.\S+$/.test(em.value)) { em.setAttribute("aria-invalid", "true"); A.toast("Please enter a valid email address."); return; }
      if (!c.checked) { A.toast("Please tick the consent box first."); return; }
      em.removeAttribute("aria-invalid");
      const list = A.ls.get("aa-newsletter", []); list.push({ email: em.value, at: Date.now(), consent: true }); A.ls.set("aa-newsletter", list);
      form.reset(); A.toast("Thank you. You're on the movement notes list.");
    });
  }

  /* ---------- photographs: [data-photo] and legacy [data-visual] fill themselves ---------- */
  A.fillPhotos = function (root) {
    const pageSvc = S.find(s => s.url === here);
    A.$$("[data-photo], [data-visual]", root).forEach(el => {
      if (el.querySelector(":scope > img.fill")) return;
      let key = el.getAttribute("data-photo") || el.getAttribute("data-visual");
      if (!A.photos[key]) key = pageSvc ? pageSvc.photo : "room";
      const wide = el.classList.contains("phero") || el.classList.contains("hero-photo");
      const tmp = document.createElement("div");
      tmp.innerHTML = A.photoTag(key, { sizes: wide ? "100vw" : "(max-width: 860px) 100vw, 50vw", eager: wide });
      const img = tmp.firstChild; img.classList.add("fill");
      el.prepend(img);
      if (el.classList.contains("phero")) el.classList.add("has-photo");
    });
  };

  /* ---------- button glow follows the pointer ---------- */
  function btnGlow() {
    if (A.isTouch) return;
    document.addEventListener("pointermove", e => {
      const b = e.target.closest && e.target.closest(".btn"); if (!b) return;
      const r = b.getBoundingClientRect(); b.style.setProperty("--mx", (e.clientX - r.left) + "px"); b.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ---------- Lenis + GSAP ---------- */
  function smooth() {
    if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    if (reduced || !window.Lenis || document.body.hasAttribute("data-no-lenis")) return;
    const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    A.lenis = lenis;
    if (window.gsap && window.ScrollTrigger) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
    // anchor links through lenis
    document.addEventListener("click", e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute("href").length < 2) return;
      const el = document.querySelector(a.getAttribute("href"));
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -90 }); }
    });
  }

  /* ---------- reveals & split text ---------- */
  A.reveal = function (root) {
    const els = A.$$(".rv:not(.in)", root);
    if (reduced || !("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { const d = en.target.dataset.d; if (d) { en.target.style.transitionDelay = d + "s"; setTimeout(() => { en.target.style.transitionDelay = ""; }, 1500 + d * 1000); } en.target.classList.add("in"); io.unobserve(en.target); }
    }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(e => io.observe(e));
  };
  A.splitWords = function (el) {
    // wraps each word in a span (keeps <em>); returns spans
    const out = [];
    const walk = (node, parent) => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.appendChild(s); out.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(el);
    return out;
  };
  A.heroIn = function (sel) {
    // headline line reveal on load
    const el = typeof sel === "string" ? A.$(sel) : sel;
    if (!el || reduced || !window.gsap) return;
    const words = A.splitWords(el);
    words.forEach(w => { w.style.display = "inline-block"; });
    gsap.from(words, { yPercent: 60, opacity: 0, rotate: 2, duration: 1.1, ease: "power3.out", stagger: .06, delay: .15 });
  };

  /* ---------- accordion helper ---------- */
  A.accordion = function (root) {
    A.$$(".acc-item > button", root).forEach(b => {
      if (b.dataset.accBound) return; b.dataset.accBound = "1";
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", () => {
        const it = b.parentElement; const open = !it.classList.contains("open");
        it.classList.toggle("open", open); b.setAttribute("aria-expanded", open);
        if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 500);
      });
    });
  };

  /* ---------- emergency check (shared by forms + assistant) ---------- */
  A.isRedFlag = function (text) {
    const t = String(text || "").toLowerCase();
    return D.redFlags.some(f => t.includes(f));
  };

  /* ---------- boot ---------- */
  function boot() {
    if (!document.body.hasAttribute("data-bare")) { header(); footer(); }
    A.fillPhotos(); btnGlow(); smooth(); A.reveal();
    A.$$(".acc").forEach(a => A.accordion(a));
    // live hours widgets
    A.$$("[data-hours]").forEach(el => {
      const today = new Date().getDay();
      el.innerHTML = D.hours.slice(1).concat(D.hours[0]).map(h => '<li class="' + (h.d === today ? "today" : "") + '"><span>' + h.label + (h.d === today ? ' <span class="badge">Today</span>' : '') + '</span><span class="mono">' + (h.open ? h.open + " – " + h.close : "Closed") + '</span></li>').join("");
    });
    A.$$("[data-open-now]").forEach(el => { const o = A.isOpenNow(); el.innerHTML = '<span class="live-dot ' + (o ? "open" : "") + '"></span>' + (o ? "Open now" : "Closed now"); });
    document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-open-assistant]"); if (t) { e.preventDefault(); document.dispatchEvent(new CustomEvent("aa:assistant", { detail: { intent: t.getAttribute("data-open-assistant") || "" } })); } });
    document.dispatchEvent(new Event("aa:ready"));
    // motion layer and site features (search, picker, desk reset)
    ["assets/js/features.js", "assets/js/motion.js"].forEach(src => { const sc = document.createElement("script"); sc.src = src; sc.async = false; document.body.appendChild(sc); });
    // load the assistant lazily
    if (!document.body.hasAttribute("data-no-assistant")) {
      const s = document.createElement("script"); s.src = "assets/js/assistant.js"; s.defer = true; document.body.appendChild(s);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
