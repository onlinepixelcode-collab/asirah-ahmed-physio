/* =====================================================================
   HOME VISITS: route hero, map + suburb checker, steps on a movement
   line, who it suits, CTA band.
   ===================================================================== */
(function () {
  const A = window.AA, D = A.data;
  const $ = A.$, $$ = A.$$;
  // gsap.from + elements that carry CSS transform transitions (plinth, chip, btn) end in the wrong place;
  // switch the transition off while tweening and clear the inline styles afterwards.
  const gfrom = (t, v) => { gsap.set(t, { transition: "none" }); return gsap.from(t, Object.assign({ clearProps: "transform,opacity,transition" }, v)); };
  const norm = s => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  const find = s => D.homeAreas.find(a => norm(a) === norm(s));

  function icons(root) { $$("[data-ico]", root).forEach(el => { if (!el.firstElementChild) el.innerHTML = A.icon(el.dataset.ico, "ico"); }); }

  function checker(map) {
    const input = $("#hv-suburb"), out = $("#hv-result");
    $("#hv-areas").innerHTML = D.homeAreas.map(a => '<option value="' + A.esc(a) + '">').join("");
    $("#hv-chips").innerHTML = D.homeAreas.map(a => '<button type="button" class="chip" data-a="' + A.esc(a) + '">' + A.esc(a) + '</button>').join("");
    $$("#hv-chips .chip").forEach(c => c.addEventListener("click", () => { input.value = c.dataset.a; check(); input.focus(); }));
    function check() {
      const v = input.value.trim();
      $$("#hv-chips .chip").forEach(c => c.setAttribute("aria-pressed", String(norm(c.dataset.a) === norm(v))));
      if (!v) { out.className = "hv-result"; out.innerHTML = '<p>Please type your suburb first.</p>'; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
      input.removeAttribute("aria-invalid");
      const hit = find(v);
      if (hit) {
        out.className = "hv-result ok";
        out.innerHTML = '<span class="hv-r-ico">' + A.icon("check", "ico") + '</span><div><b>Yes, we visit your area.</b><p>' + A.esc(hit) + ' is on the home-visit list. The practice confirms each visit.</p><a class="btn btn-sm" href="book.html?type=home">Book a home visit</a></div>';
        const w = $("#hv-map"); w.classList.remove("hit"); void w.offsetWidth; w.classList.add("hit");
        if (map.ripple && !A.reduced) map.ripple();
      } else {
        out.className = "hv-result maybe";
        out.innerHTML = '<span class="hv-r-ico">' + A.icon("whatsapp", "ico") + '</span><div><b>WhatsApp us to check.</b><p>' + A.esc(v) + ' isn\'t on our list yet, but it may still be possible.</p><a class="btn btn-sm btn-teal" target="_blank" rel="noopener" href="' + A.waLink("Hi, do you do home visits in " + v + "?") + '">WhatsApp the practice</a></div>';
      }
      if (window.gsap && !A.reduced) gfrom(out.children, { y: 12, opacity: 0, duration: .6, stagger: .08, ease: "power2.out" });
    }
    $("#hv-form").addEventListener("submit", e => { e.preventDefault(); check(); });
    input.addEventListener("change", () => { if (find(input.value)) check(); });
  }

  function motion(map) {
    const road = $(".hv-road"), house = $$(".hv-house path"), line = $(".hv-line path");
    if (A.reduced || !window.gsap) { map.finish(); $(".hv-band").style.setProperty("--v", 1); return; }
    A.heroIn("#hv-title");
    // hero: the pin drops at the rooms, the route runs to the house, which draws itself
    gsap.set([road].concat(house), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.timeline({ delay: .3 })
      .from(".hv-pin", { y: -90, opacity: 0, duration: .8, ease: "bounce.out" })
      .to(road, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut" })
      .to(house, { strokeDashoffset: 0, duration: .7, stagger: .12, ease: "power2.out" }, "-=.4")
      .from(".hv-mat", { scaleX: 0, transformOrigin: "50% 50%", duration: .8, ease: "elastic.out(1,.5)" }, "-=.2")
      .from(".hv-lbl, .hv-chip", { opacity: 0, y: 10, duration: .6, stagger: .1 }, "-=.4");
    gsap.to(".hv-hero-art", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hv-hero", start: "top top", end: "bottom top", scrub: true } });

    // scene 1: the map draws as the checker comes into view
    const tl = gsap.timeline({ paused: true }); map.drawTo(tl); tl.duration(4);
    ScrollTrigger.create({ trigger: "#hv-map", start: "top 75%", once: true, onEnter: () => tl.play() });

    // scene 2: the movement line draws with scroll, step cards rise onto it
    gsap.set(line, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.to(line, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".hv-steps-wrap", start: "top 80%", end: "bottom 50%", scrub: .6 } });
    gfrom("#hv-steps li", { y: 70, opacity: 0, duration: 1, stagger: .15, ease: "power2.out", scrollTrigger: { trigger: "#hv-steps", start: "top 80%" } });

    // scene 3: who it suits, tapes slap on
    gfrom("#hv-who li", { y: 60, opacity: 0, duration: 1, stagger: .14, ease: "power2.out", scrollTrigger: { trigger: "#hv-who", start: "top 82%" } });
    gfrom("#hv-who .tape", { x: -40, rotate: -10, opacity: 0, duration: .9, stagger: .14, delay: .3, ease: "power3.out", scrollTrigger: { trigger: "#hv-who", start: "top 82%" } });

    // scene 4: the band stretches (elastic) as the CTA arrives
    ScrollTrigger.create({ trigger: ".hv-cta", start: "top 75%", onEnter: () => $(".hv-band").style.setProperty("--v", 1), onLeaveBack: () => $(".hv-band").style.setProperty("--v", .08) });
    $(".hv-band").style.setProperty("--v", .08);
  }

  function boot() {
    icons(document);
    $("#hv-wa").href = A.waLink("Hi, I'd like to ask about a home visit.");
    const map = A.raslouwMap($("#hv-map"), { idPrefix: "hvm" });
    checker(map);
    motion(map);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
