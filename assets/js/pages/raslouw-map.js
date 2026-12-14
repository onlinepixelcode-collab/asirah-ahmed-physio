/* =====================================================================
   Line-drawn map of Raslouw (stylised, illustrative, NOT a real map tile).
   Shared by contact.html and home-visits.html.
   AA.raslouwMap(container, { idPrefix }) → { svg, streets, majors, pin, ripples, zone, labels, drawTo(tl), finish() }
   ===================================================================== */
(function () {
  const A = window.AA;
  // [d, class, label?] : majors first, then the street grid, drawn in this order
  const MAJOR = [
    ["M-10 318 C 120 300 250 332 380 318 S 640 286 810 272", "lochner"],
    ["M432 -10 C 440 120 414 220 436 330 S 452 480 446 570", ""],
    ["M-10 120 C 140 150 260 118 360 160 S 560 250 810 200", ""],
    ["M90 570 C 160 470 230 420 330 400 S 560 420 810 470", ""]
  ];
  const MINOR = [
    "M120 -10 C 130 120 120 240 140 330", "M240 40 C 250 140 236 230 250 320", "M330 170 C 322 240 340 300 330 400",
    "M520 60 C 520 140 540 220 530 300", "M620 210 C 616 260 630 300 620 285", "M640 40 C 650 120 636 180 650 240",
    "M560 300 C 570 360 556 420 566 430", "M700 270 C 690 340 706 400 700 460", "M200 330 C 214 380 196 420 210 445",
    "M20 220 C 120 230 220 214 330 236", "M450 220 C 520 214 600 236 700 224", "M460 380 C 540 372 620 390 760 380",
    "M150 470 C 220 486 280 470 340 490", "M480 120 C 560 110 640 130 760 110", "M30 400 C 80 392 140 404 190 410",
    "M500 500 C 560 492 640 510 700 500", "M360 250 C 380 270 400 268 430 262", "M250 40 C 320 60 380 50 440 64"
  ];
  // soft coverage blob around the rooms
  const ZONE = "M466 92 C 610 96 742 180 748 300 C 754 420 640 520 488 524 C 330 528 196 470 168 352 C 140 236 250 120 360 100 C 400 94 430 92 466 92 Z";
  const PIN = { x: 452, y: 312 };

  A.raslouwMap = function (el, opts) {
    opts = opts || {};
    const id = opts.idPrefix || "rm";
    const svg =
      '<svg class="rmap" viewBox="0 0 800 560" role="img" aria-labelledby="' + id + '-t ' + id + '-d" preserveAspectRatio="xMidYMid slice">' +
      '<title id="' + id + '-t">Illustrative map of Raslouw, Centurion</title>' +
      '<desc id="' + id + '-d">A stylised line drawing, not to scale. A pin marks the rooms at ' + A.esc(A.data.practice.address.line1) + ', ' + A.esc(A.data.practice.address.suburb) + '. A soft teal area shows the general home-visit area, which the practice confirms per suburb.</desc>' +
      '<defs><radialGradient id="' + id + '-zg" cx="55%" cy="55%" r="60%"><stop offset="0" stop-color="var(--teal)" stop-opacity=".42"/><stop offset="1" stop-color="var(--teal)" stop-opacity=".14"/></radialGradient></defs>' +
      '<g class="rmap-grid" aria-hidden="true">' + Array.from({ length: 15 }, (_, i) => '<path d="M' + (i * 60) + ' 0V560"/>').join("") + Array.from({ length: 10 }, (_, i) => '<path d="M0 ' + (i * 60) + 'H800"/>').join("") + '</g>' +
      '<path class="rmap-zone" d="' + ZONE + '" fill="url(#' + id + '-zg)"/>' +
      '<path class="rmap-zone-edge" d="' + ZONE + '"/>' +
      '<g class="rmap-minor">' + MINOR.map(d => '<path d="' + d + '" pathLength="1"/>').join("") + '</g>' +
      '<g class="rmap-major">' + MAJOR.map((m, i) => '<path id="' + id + '-m' + i + '" class="' + m[1] + '" d="' + m[0] + '" pathLength="1"/>').join("") + '</g>' +
      '<text class="rmap-road"><textPath href="#' + id + '-m0" startOffset="10%">Lochner Road</textPath></text>' +
      '<text class="rmap-area" x="196" y="282">RASLOUW</text>' +
      '<text class="rmap-area faint" x="772" y="172" text-anchor="end">towards Centurion</text>' +
      '<g class="rmap-compass" transform="translate(744 56)"><circle r="20"/><path d="M0 -13 L5 4 L0 1 L-5 4 Z"/><text y="-26" text-anchor="middle">N</text></g>' +
      '<g class="rmap-ripples" transform="translate(' + PIN.x + ' ' + PIN.y + ')"><circle r="16"/><circle r="16"/><circle r="16"/></g>' +
      '<g class="rmap-pin" transform="translate(' + PIN.x + ' ' + PIN.y + ')"><g class="pin-body"><path d="M0 0 C -6 -10 -18 -20 -18 -34 A18 18 0 0 1 18 -34 C 18 -20 6 -10 0 0 Z"/><circle cy="-34" r="7"/></g></g>' +
      '<g class="rmap-label" transform="translate(' + (PIN.x + 22) + ' ' + (PIN.y - 58) + ')"><rect width="168" height="40" rx="20"/><text x="16" y="25">' + A.esc(A.data.practice.address.line1) + '</text></g>' +
      '</svg>' +
      '<p class="rmap-note mono">Illustrative map, not to scale</p>';
    el.innerHTML = svg;
    const root = el.querySelector("svg");
    const q = s => Array.from(root.querySelectorAll(s));
    const api = {
      svg: root,
      majors: q(".rmap-major path"),
      streets: q(".rmap-minor path"),
      zone: root.querySelector(".rmap-zone"),
      zoneEdge: root.querySelector(".rmap-zone-edge"),
      pin: root.querySelector(".pin-body"),
      ripples: q(".rmap-ripples circle"),
      labels: q(".rmap-road, .rmap-area, .rmap-label, .rmap-compass"),
      finish() { el.classList.add("rmap-done"); },
      // add the draw sequence to a gsap timeline (street by street)
      drawTo(tl) {
        const gs = window.gsap;
        gs.set(api.majors.concat(api.streets), { strokeDasharray: 1, strokeDashoffset: 1 });
        gs.set(api.zoneEdge, { opacity: 0 });
        gs.set(api.zone, { opacity: 0, scale: .6, transformOrigin: "56% 56%" });
        gs.set(api.labels, { opacity: 0 });
        gs.set(api.pin, { y: -160, opacity: 0 });
        gs.set(api.ripples, { opacity: 0 });
        tl.to(api.majors, { strokeDashoffset: 0, duration: 1, stagger: .35, ease: "none" })
          .to(api.streets, { strokeDashoffset: 0, duration: .6, stagger: .08, ease: "none" }, "-=.6")
          .to(api.labels, { opacity: 1, duration: .4, stagger: .1 }, "-=.6")
          .to(api.pin, { y: 0, opacity: 1, duration: .6, ease: "bounce.out" })
          .add(() => { if (!A.reduced) api.ripple(); })
          .to(api.zone, { opacity: 1, scale: 1, duration: 1, ease: "sine.inOut" }, "+=.1")
          .to(api.zoneEdge, { opacity: .8, duration: 1, ease: "none" }, "<");
        return tl;
      },
      ripple() {
        if (!window.gsap) return;
        gsap.killTweensOf(api.ripples);
        api.ripples.forEach((c, i) => gsap.fromTo(c, { attr: { r: 10 }, opacity: .7 }, { attr: { r: 70 }, opacity: 0, duration: 2.4, delay: i * .6, ease: "power2.out", repeat: 2 }));
      }
    };
    return api;
  };
})();
