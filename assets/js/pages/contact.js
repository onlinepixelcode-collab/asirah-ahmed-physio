/* =====================================================================
   CONTACT: live opening-hours card on the hero (Africa/Johannesburg time),
   one-tap contact methods, visit details, call-back form, visiting FAQ.
   ===================================================================== */
(function () {
  const A = window.AA, D = A.data, P = D.practice;
  const $ = A.$, $$ = A.$$;
  const TZ = "Africa/Johannesburg";
  const ADDR = P.address.line1 + ", " + P.address.suburb + ", " + P.address.city + ", " + P.address.code;
  const toMin = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const pad = n => String(n).padStart(2, "0");

  function icons(root) { $$("[data-ico]", root).forEach(el => { if (!el.firstElementChild) el.innerHTML = A.icon(el.dataset.ico, "ico"); }); }

  /* ---------- time in Raslouw, whatever the device's own time zone ---------- */
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  let fmt = null;
  try {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  } catch (e) { fmt = null; }
  function sast(ms) {
    if (fmt) {
      const o = {};
      fmt.formatToParts(new Date(ms)).forEach(p => { o[p.type] = p.value; });
      return { day: WD[o.weekday], h: +o.hour % 24, m: +o.minute, s: +o.second };
    }
    // fallback: South Africa is UTC+2 all year (no daylight saving)
    const d = new Date(ms + 2 * 3600e3);
    return { day: d.getUTCDay(), h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() };
  }
  const dur = mins => {
    const h = Math.floor(mins / 60), m = mins % 60;
    if (!h) return m + " min";
    return h + " h" + (m ? " " + m + " min" : "");
  };

  /* status for a moment in Raslouw: open, closing (last hour) or closed, plus the next opening */
  function status(t) {
    const today = D.hours[t.day], now = t.h * 60 + t.m;
    if (today.open) {
      const o = toMin(today.open), c = toMin(today.close);
      if (now >= o && now < c) {
        const left = c - now;
        return { state: left <= 60 ? "closing" : "open", left, o, c, now };
      }
    }
    // next opening: later today, or one of the next seven days
    for (let i = 0; i <= 7; i++) {
      const h = D.hours[(t.day + i) % 7];
      if (!h.open) continue;
      const o = toMin(h.open);
      if (i === 0 && now >= o) continue;
      return { state: "closed", inMin: i * 1440 + o - now, nextDay: i, next: h };
    }
    return { state: "closed", inMin: null };
  }

  function sentence(st) {
    if (st.state === "open") return "Open for another " + dur(st.left) + ".";
    if (st.state === "closing") return "Closing soon: " + dur(st.left) + " left.";
    if (st.inMin == null) return "Closed.";
    // within a day: count down; further away: name the day
    if (st.inMin < 24 * 60) return "Opens in " + dur(st.inMin) + ".";
    return "Opens " + st.next.label + " at " + st.next.open + ".";
  }
  function subline(st, t) {
    if (st.state !== "closed") return "Closes at " + D.hours[t.day].close + " today.";
    if (!st.next) return "";
    const when = st.nextDay === 0 ? "today" : st.nextDay === 1 ? "tomorrow" : st.next.label;
    return st.inMin < 24 * 60 ? "Next opening " + when + " at " + st.next.open + "." : "Until then, send a WhatsApp or ask for a call back below.";
  }

  /* ---------- the live card ---------- */
  function liveCard() {
    const card = $("#ct-live"), stateEl = $("#ct-state"), msg = $("#ct-msg"), sub = $("#ct-sub"), clock = $("#ct-clock"), bar = $("#ct-bar"), week = $("#ct-week");
    // week list starts on Monday
    const order = [1, 2, 3, 4, 5, 6, 0];
    week.innerHTML = order.map(d => { const h = D.hours[d];
      return '<li data-d="' + d + '"><span>' + h.label + '<span class="ct-tag">Today</span></span><span class="mono">' + (h.open ? h.open + "–" + h.close : "Closed") + '</span></li>'; }).join("");
    let last = { state: "", msg: "", sub: "", day: -1, minute: -1 };
    function tick() {
      const t = sast(Date.now());
      clock.textContent = pad(t.h) + ":" + pad(t.m) + ":" + pad(t.s);
      const minute = t.day * 1440 + t.h * 60 + t.m;
      if (minute === last.minute) return; // the rest only changes once a minute
      last.minute = minute;
      const st = status(t);
      if (st.state !== last.state) {
        card.dataset.state = st.state;
        stateEl.textContent = st.state === "closed" ? "Closed now" : st.state === "closing" ? "Closing soon" : "Open now";
        last.state = st.state;
      }
      const m = sentence(st), s = subline(st, t);
      if (m !== last.msg) { msg.textContent = m; last.msg = m; } // aria-live: only written when the words change
      if (s !== last.sub) { sub.textContent = s; last.sub = s; }
      const h = D.hours[t.day];
      if (t.day !== last.day) {
        $$("li", week).forEach(li => { const on = +li.dataset.d === t.day; li.classList.toggle("today", on); if (on) li.setAttribute("aria-current", "date"); else li.removeAttribute("aria-current"); });
        last.day = t.day;
      }
      // share of today's hours already gone
      let p = 0;
      if (h.open && st.state !== "closed") { const o = toMin(h.open), c = toMin(h.close), n = t.h * 60 + t.m; p = Math.max(0, Math.min(1, (n - o) / (c - o))); }
      bar.style.transform = "scaleX(" + p + ")";
    }
    // the photo ends part-way down the card on small screens: keep that in step with the card's height
    const setH = () => card.parentElement.parentElement.style.setProperty("--card-h", card.offsetHeight + "px");
    setH(); if ("ResizeObserver" in window) new ResizeObserver(setH).observe(card);
    tick();
    let timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", () => {
      clearInterval(timer);
      if (!document.hidden) { last.minute = -1; tick(); timer = setInterval(tick, 1000); }
    });
    // for checks in the console: AA.contactClock.tick()
    A.contactClock = { tick: () => { last.minute = -1; tick(); } };
  }

  /* ---------- ways to reach us ---------- */
  function methods() {
    const W = [
      { ico: "whatsapp", t: "WhatsApp", v: P.phone, href: A.waLink("Hi, I have a question about physiotherapy."), ext: true, k: "Quickest for bookings and questions.", go: "Send a message" },
      { ico: "phone", t: "Call", v: P.phone, href: "tel:" + P.phoneIntl, k: "During opening hours.", go: "Call the practice" },
      { ico: "mail", t: "Email", v: P.email, href: "mailto:" + P.email, k: "For letters, reports and referrals.", go: "Write an email" },
      { ico: "route", t: "Directions", v: P.address.line1 + ", " + P.address.suburb, href: P.mapsUrl, ext: true, k: "Opens Google Maps on your phone.", go: "Get directions" }
    ];
    $("#ct-methods").innerHTML = W.map(w =>
      '<li><a class="ct-method" href="' + w.href + '"' + (w.ext ? ' target="_blank" rel="noopener"' : "") + '>' +
      '<span class="ct-method-ico">' + A.icon(w.ico, "ico") + '</span>' +
      '<span class="ct-method-t">' + w.t + '</span>' +
      '<span class="ct-method-v' + (w.ico === "mail" ? " is-mail" : "") + '">' + A.esc(w.v).replace("@", "@<wbr>") + '</span>' +
      '<span class="ct-method-k">' + w.k + '</span>' +
      '<span class="ct-method-go">' + w.go + (w.ext ? '<span class="sr-only"> (opens in a new tab)</span>' : "") + A.icon("arrow", "ico") + '</span></a></li>').join("");
  }

  /* ---------- visit details ---------- */
  function visit() {
    $("#ct-address").innerHTML = A.esc(P.address.line1) + "<br>" + A.esc(P.address.suburb + ", " + P.address.city) + "<br>" + A.esc(P.address.code + ", " + P.address.province);
    $("#ct-dir").href = P.mapsUrl;
    $("#ct-dir").setAttribute("aria-label", "Directions to " + ADDR + " (opens Google Maps)");
    $("#ct-areas").innerHTML = D.homeAreas.map(a => '<li>' + A.esc(a) + '</li>').join("");
  }

  /* ---------- visiting FAQ (pages.js is not loaded here, so build it once) ---------- */
  function faq() {
    const box = $("#ct-faq");
    if (box.dataset.built) return; box.dataset.built = "1";
    const want = ["location", "hours", "home", "first", "medical aid"];
    const list = want.map(tag => D.faq.find(f => f.tags.includes(tag))).filter(Boolean);
    const ref = D.faq.find(f => /referral/i.test(f.q)); if (ref) list.splice(2, 0, ref);
    box.innerHTML = list.map((f, i) => '<div class="acc-item"><button type="button" aria-expanded="false" aria-controls="ct-faq-' + i + '">' + A.esc(f.q) + '<span class="pm" aria-hidden="true">+</span></button><div class="acc-panel" id="ct-faq-' + i + '"><div><p>' + A.esc(f.a) + '</p></div></div></div>').join("");
    A.accordion(box);
  }

  /* ---------- call back ---------- */
  function callback() {
    const f = $("#cb-form");
    const msg = $("#cb-msg"), em = $("#cb-emergency");
    msg.addEventListener("input", () => {
      const hit = A.isRedFlag(msg.value);
      if (hit && em.hidden) em.innerHTML = A.icon("bell", "ico") + '<div><b>' + A.esc(D.emergency) + '</b><br>Please don\'t wait for a call back. Call <a href="tel:10177">10177</a> or <a href="tel:112">112</a>.</div>';
      em.hidden = !hit;
    });
    f.addEventListener("submit", e => {
      e.preventDefault();
      $$(".err", f).forEach(x => x.hidden = true); $$("[aria-invalid]", f).forEach(x => x.removeAttribute("aria-invalid"));
      const errs = [];
      const n = $("#cb-name"), p = $("#cb-phone"), t = $("#cb-time"), c = $("#cb-consent");
      if (n.value.trim().length < 2) errs.push([n, "cb-e-name"]);
      const dg = p.value.replace(/[^\d]/g, ""); if (dg.length < 9 || dg.length > 13) errs.push([p, "cb-e-phone"]);
      if (!t.value) errs.push([t, "cb-e-time"]);
      if (!c.checked) errs.push([c, "cb-e-consent"]);
      const sum = $(".cb-errsum", f);
      if (errs.length) {
        errs.forEach(([el, id]) => { el.setAttribute("aria-invalid", "true"); $("#" + id).hidden = false; });
        sum.textContent = errs.length === 1 ? "Please fix 1 thing before sending." : "Please fix " + errs.length + " things before sending.";
        sum.hidden = false; errs[0][0].focus(); return;
      }
      sum.hidden = true;
      A.store.callback({ name: n.value.trim(), phone: p.value.trim(), best: t.value, message: msg.value.trim() || null, consent: true, consentAt: Date.now(), source: "contact" });
      f.hidden = true;
      const d = $("#cb-done"); d.hidden = false;
      $("#cb-done-text").textContent = "We'll call " + p.value.trim() + ". Best time: " + t.value + ". If it's urgent, WhatsApp " + P.phone + ".";
      d.classList.remove("draw"); void d.offsetWidth; d.classList.add("draw"); d.focus();
    });
    $("#cb-again").addEventListener("click", () => { f.reset(); em.hidden = true; f.hidden = false; $("#cb-done").hidden = true; $("#cb-name").focus(); });
    $("#ct-ai").addEventListener("click", () => document.dispatchEvent(new CustomEvent("aa:assistant", { detail: { open: true } })));
  }

  /* ---------- motion: calm entrances only, nothing under reduced motion ---------- */
  function motion() {
    if (A.reduced || !window.gsap) return;
    A.heroIn("#ct-title");
    gsap.from(".ct-live", { y: 40, opacity: 0, duration: 1.1, delay: .35, ease: "expo.out", clearProps: "transform,opacity" });
    gsap.fromTo(".ct-hero-media > img", { scale: 1.12 }, { scale: 1.02, duration: 2.4, ease: "power3.out" });
    if (window.ScrollTrigger) {
      gsap.from(".ct-methods li", { y: 28, opacity: 0, duration: .9, stagger: .08, ease: "expo.out", clearProps: "transform,opacity", scrollTrigger: { trigger: ".ct-methods", start: "top 90%", once: true } });
      gsap.from(".ct-cb", { y: 36, opacity: 0, duration: 1.1, ease: "expo.out", clearProps: "transform,opacity", scrollTrigger: { trigger: ".ct-ask", start: "top 75%", once: true } });
    }
  }

  function boot() {
    icons(document);
    // the hero photograph spans the full width: ask for a wide image
    const hp = $(".ct-hero-media > img");
    if (hp) { hp.sizes = "100vw"; hp.loading = "eager"; hp.setAttribute("fetchpriority", "high"); }
    $("#ct-wa-hero").href = A.waLink("Hi, I have a question about physiotherapy.");
    liveCard();
    methods();
    visit();
    faq();
    callback();
    icons(document);
    motion();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
