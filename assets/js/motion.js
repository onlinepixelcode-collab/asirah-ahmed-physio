/* =====================================================================
   MOTION LAYER: entrances, scroll-driven reveals, pointer interactions.
   Loaded by core.js on every page. Rests completely under reduced motion.
   ===================================================================== */
(function () {
  const A = window.AA;
  if (!A || A.motionReady) return; A.motionReady = true;
  const reduced = A.reduced, touch = A.isTouch;
  const G = window.gsap, ST = window.ScrollTrigger;
  if (G && ST) G.registerPlugin(ST);
  // CSS transitions on transform fight GSAP tweens: switch them off on targets while a tween runs
  const calm = els => { els = [].concat(els).filter(Boolean); els.forEach(e => e.classList.add("no-trans")); return () => els.forEach(e => e.classList.remove("no-trans")); };

  /* 1. scroll progress bar */
  const bar = document.createElement("div"); bar.className = "scroll-prog"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const setProg = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (h > 0 ? scrollY / h : 0) + ")"; };
  addEventListener("scroll", setProg, { passive: true }); setProg();

  if (reduced || !G || !ST) { A.$$("[data-count]").forEach(el => el.textContent = el.dataset.count); return; }

  /* 2. hero headline: words rise in, once on load */
  A.$$(".hero-photo h1, .phero h1, .legal-head h1").forEach(h => {
    const words = A.splitWords(h);
    words.forEach(w => { w.style.display = "inline-block"; w.style.willChange = "transform"; });
    h.style.overflow = "visible";
    G.from(words, { yPercent: 70, opacity: 0, rotate: 2, duration: 1.1, ease: "expo.out", stagger: .045, delay: .15 });
  });

  /* 3. hero photo: settles from a slow zoom, then drifts with scroll */
  A.$$(".hero-photo, .phero.has-photo").forEach(sec => {
    const img = sec.querySelector(".hp-img img, :scope > img.fill"); if (!img) return;
    G.fromTo(img, { scale: 1.18 }, { scale: 1.06, duration: 2.4, ease: "power3.out" });
    G.to(img, { yPercent: 10, ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: "bottom top", scrub: true } });
    const wrap = sec.querySelector(".wrap");
    if (wrap) G.to(wrap, { y: -60, opacity: .2, ease: "none", scrollTrigger: { trigger: sec, start: "40% top", end: "bottom top", scrub: true } });
  });

  /* 4. photographs wipe open as they arrive */
  A.$$(".ph, .duo-card, .cta-band, .portal-band").forEach(el => {
    if (el.closest(".hero-photo, .phero, .mega, .phone-card, .aa-panel, .hs-track, .pk-stage")) return;
    const img = el.querySelector(":scope > img, :scope > img.fill");
    G.fromTo(el, { clipPath: "inset(12% 8% 12% 8% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.3, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true }, onComplete: () => { el.style.clipPath = ""; } });
    if (img) G.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%", once: true }, clearProps: "transform" });
  });

  /* 5. section headings: words lift in */
  A.$$("main h2.h2, main .quote").forEach(h => {
    if (h.closest(".hero-photo, .phero")) return;
    const words = A.splitWords(h); words.forEach(w => w.style.display = "inline-block");
    if (h.classList.contains("quote")) {
      // scroll-driven: each word brightens as you read down the page
      G.fromTo(words, { opacity: .14 }, { opacity: 1, stagger: .1, ease: "none", scrollTrigger: { trigger: h, start: "top 80%", end: "bottom 45%", scrub: .6 } });
    } else {
      G.from(words, { yPercent: 60, opacity: 0, duration: .9, ease: "expo.out", stagger: .035, scrollTrigger: { trigger: h, start: "top 86%", once: true } });
    }
  });

  /* 6. counters */
  A.$$("[data-count]").forEach(el => {
    const to = parseFloat(el.dataset.count), o = { v: 0 };
    G.to(o, { v: to, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true }, onUpdate: () => el.textContent = Math.round(o.v) });
  });

  /* 7. lists and step cards stagger in */
  A.$$(".ticks, .step-cards, .steps ol, .hrs, .fh-days, .foot-cols").forEach(list => {
    const kids = Array.from(list.children);
    G.from(kids, { y: 26, opacity: 0, duration: .8, ease: "expo.out", stagger: .07, scrollTrigger: { trigger: list, start: "top 88%", once: true }, clearProps: "transform,opacity",
      onStart: function () { this._undo = calm(kids); }, onComplete: function () { this._undo && this._undo(); } });
  });

  /* 8. marquees speed up with scroll velocity */
  const tracks = A.$$(".strip-track, .fs-track, .fw-track");
  if (tracks.length) {
    let boost = 1;
    ST.create({ onUpdate: s => { boost = Math.min(5, 1 + Math.abs(s.getVelocity()) / 600); } });
    G.ticker.add(() => {
      boost += (1 - boost) * .06;
      tracks.forEach(t => t.getAnimations().forEach(a => a.playbackRate = boost));
    });
  }

  /* 9. pointer: magnetic buttons and a spotlight on cards (desktop only) */
  if (!touch) {
    A.$$(".svc, .plinth, .step-cards li, .next-svc, .visit-card, .fv-card").forEach(c => {
      c.classList.add("spot");
      c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); c.style.setProperty("--sx", (e.clientX - r.left) + "px"); c.style.setProperty("--sy", (e.clientY - r.top) + "px"); });
    });
    // floating photo preview follows the pointer over the footer service marquee
    const prev = document.createElement("div"); prev.className = "hover-prev"; prev.setAttribute("aria-hidden", "true"); document.body.appendChild(prev);
    const px = G.quickTo(prev, "x", { duration: .45, ease: "power3" }), py = G.quickTo(prev, "y", { duration: .45, ease: "power3" });
    A.$$(".fs-w").forEach(a => {
      const s = A.data.services.find(x => a.getAttribute("href") === x.url); if (!s) return;
      a.addEventListener("pointerenter", () => { prev.style.backgroundImage = "url(" + A.photo(s.photo, 480) + ")"; prev.classList.add("on"); });
      a.addEventListener("pointerleave", () => prev.classList.remove("on"));
      a.addEventListener("pointermove", e => { px(e.clientX + 24); py(e.clientY - 150); });
    });
  }

  /* 11. horizontal slides: [data-hslides] pins and moves its track sideways as the page scrolls,
         on every screen size. Under reduced motion it becomes a plain swipe row. */
  A.$$("[data-hslides]").forEach(sec => {
    const track = sec.querySelector(".hs-track"); if (!track) return;
    const bar = sec.querySelector(".hs-bar i"), fill = sec.querySelector(".hs-fill");
    const slides = A.$$(".hs-slide", track), view = track.parentElement;
    const lit = () => { const edge = innerWidth * .62; slides.forEach(sl => sl.classList.toggle("on", sl.getBoundingClientRect().left < edge)); };
    if (A.reduced) { sec.classList.add("hs-swipe"); slides.forEach(sl => sl.classList.add("on")); if (fill) fill.style.transform = "none"; return; }
    const dist = () => Math.max(0, track.scrollWidth - view.clientWidth);
    // on phones a [data-hs-snap] row settles on one whole slide at a time, so its text is never cut
    const snap = sec.hasAttribute("data-hs-snap") && innerWidth < 901 && slides.length > 1
      ? { snapTo: 1 / (slides.length - 1), duration: { min: .2, max: .5 }, ease: "power1.inOut", delay: .05 } : undefined;
    const tw = G.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), pin: true, scrub: .8, snap, invalidateOnRefresh: true,
      onUpdate: st => { const t = "scaleX(" + st.progress + ")"; if (bar) bar.style.transform = t; if (fill) fill.style.transform = t; lit(); }, onRefresh: lit } });
    slides.forEach(sl => {
      const img = sl.querySelector(".ph img"); const txt = sl.querySelector(".hs-txt");
      if (img) G.fromTo(img, { scale: 1.25, xPercent: 6 }, { scale: 1, xPercent: -3, ease: "none", scrollTrigger: { trigger: sl, containerAnimation: tw, start: "left right", end: "right left", scrub: true } });
      if (txt) G.from(txt.children, { y: 30, opacity: 0, stagger: .07, ease: "expo.out", duration: 1, scrollTrigger: { trigger: sl, containerAnimation: tw, start: "left 85%" } });
    });
    lit();
  });

  /* 12. cards and split blocks slide in from alternating sides */
  A.$$(".svc-grid, .svc-grid3, .grid.g3, .grid.g4, .duo, .mosaic").forEach(grid => {
    const kids = Array.from(grid.children).filter(k => !k.closest(".hs-track"));
    kids.forEach(k => k.classList.remove("rv"));
    G.from(kids, { y: 90, rotate: (i) => (i % 2 ? 1.5 : -1.5), opacity: 0, duration: 1.15, ease: "expo.out", stagger: .09,
      scrollTrigger: { trigger: grid, start: "top 85%", once: true }, clearProps: "transform,opacity",
      onStart: function () { this._u = calm(kids); }, onComplete: function () { this._u && this._u(); } });
  });
  A.$$(".split, .intro, .steps, .homev, .visit, .about-split, .svc-who, .faq-split, .reset, .picker").forEach(sp => {
    const kids = Array.from(sp.children); if (kids.length < 2) return;
    kids.forEach(k => k.classList.remove("rv"));
    G.from(kids[0], { x: -80, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: sp, start: "top 82%", once: true }, clearProps: "transform,opacity" });
    G.from(kids.slice(1), { x: 80, opacity: 0, duration: 1.2, ease: "expo.out", delay: .1, scrollTrigger: { trigger: sp, start: "top 82%", once: true }, clearProps: "transform,opacity" });
  });

  /* 13. eyebrows draw their rule, leads fade up */
  A.$$("main .eyebrow").forEach(e => G.from(e, { opacity: 0, x: -24, duration: .9, ease: "expo.out", scrollTrigger: { trigger: e, start: "top 90%", once: true }, clearProps: "transform,opacity" }));
  A.$$("main .lead").forEach(e => { if (e.closest(".hero-photo, .phero")) return; G.from(e, { opacity: 0, y: 30, duration: 1, ease: "expo.out", scrollTrigger: { trigger: e, start: "top 90%", once: true }, clearProps: "transform,opacity" }); });

  /* 14. big footer word rises as the footer arrives */
  A.$$(".foot-word").forEach(w => G.from(w, { yPercent: 60, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: w, start: "top 95%", once: true } }));
  A.$$(".foot-made .foot-pill").forEach(p => G.from(p, { scale: .6, opacity: 0, duration: 1, ease: "back.out(1.8)", scrollTrigger: { trigger: p, start: "top 98%", once: true }, clearProps: "transform,opacity" }));

  /* 15. full-bleed bands lift and grow out of the page */
  A.$$(".portal-band, .cta-band, .homev").forEach(b => G.fromTo(b, { scale: .92, borderRadius: "48px" }, { scale: 1, borderRadius: "32px", ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "top 35%", scrub: true } }));

  /* 10. bands fill when they scroll into view */
  A.$$(".band > i").forEach(i => { const v = i.style.getPropertyValue("--v"); i.style.setProperty("--v", 0);
    ST.create({ trigger: i, start: "top 92%", once: true, onEnter: () => i.style.setProperty("--v", v) }); });

  addEventListener("load", () => ST.refresh());
})();
