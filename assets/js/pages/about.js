/* About page: content from data.js, built before core.js boots (so photos, reveals,
   accordions and the motion layer pick it up), plus the care-timeline line fill. */
(function () {
  const A = window.AA, D = A.data;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // inline icons
  $$("[data-i]").forEach(el => { el.outerHTML = A.icon(el.dataset.i); });

  // WhatsApp deep links
  $$("[data-wa]").forEach(a => { a.href = A.waLink(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; });

  // hours (Mon → Sun), today marked
  const today = new Date().getDay();
  const hrs = $("#ab-hrs");
  if (hrs) hrs.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
    const h = D.hours[d];
    return '<li' + (d === today ? ' class="today"' : "") + '><span>' + esc(h.label) + (d === today ? " · today" : "") + '</span><span class="mono">' + (h.open ? h.open + "–" + h.close : "Closed") + "</span></li>";
  }).join("");

  // home-visit suburbs
  const areas = $("#ab-areas");
  if (areas) areas.innerHTML = D.homeAreas.map(a => "<li>" + esc(a) + "</li>").join("");
  const cnt = $("#ab-count");
  if (cnt) { cnt.dataset.count = D.homeAreas.length; cnt.textContent = D.homeAreas.length; }

  // practice FAQs (core.js wires the accordion on boot)
  const want = ["Do I need a referral", "Where are the rooms", "Do you do home visits", "Do you see babies and children", "Can I come in during pregnancy", "Do I need to be injured", "Do you accept medical aid", "What is My Recovery"];
  const faq = $("#ab-faq");
  if (faq) faq.innerHTML = want.map(w => D.faq.find(f => f.q.indexOf(w) === 0)).filter(Boolean).map(f =>
    '<div class="acc-item"><button type="button" aria-expanded="false">' + esc(f.q) + '<span class="pm" aria-hidden="true">+</span></button><div class="acc-panel"><div><p>' + esc(f.a) + "</p></div></div></div>").join("");

  // care timeline: the line fills and each step lights as you scroll
  document.addEventListener("aa:ready", () => {
    const wrap = $("[data-ab-tl]"); if (!wrap) return;
    const fill = $(".ab-tl-fill", wrap), steps = $$(".ab-tl li", wrap);
    const G = window.gsap, ST = window.ScrollTrigger;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !G || !ST) { wrap.classList.add("done"); steps.forEach(s => s.classList.add("on")); return; }
    G.registerPlugin(ST);
    ST.create({
      trigger: wrap, start: "top 70%", end: "bottom 60%", scrub: .4,
      onUpdate: s => {
        fill.style.transform = "scaleY(" + s.progress.toFixed(3) + ")";
        steps.forEach((li, i) => li.classList.toggle("on", s.progress >= i / steps.length - .02));
      }
    });
  });
})();

/* google reviews: read more / less */
document.querySelectorAll(".rv-more").forEach(b => b.addEventListener("click", () => {
  const q = b.previousElementSibling, open = q.classList.toggle("clamp") === false;
  b.setAttribute("aria-expanded", String(open)); b.textContent = open ? "Show less" : "Read more";
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}));

/* google reviews: one at a time, auto-advancing; pauses on hover, focus or while a review is opened */
(function () {
  const sl = document.querySelector(".rv-slider"); if (!sl) return;
  const track = sl.querySelector(".rv-grid"), cards = Array.from(track.children), dots = sl.querySelector(".rv-dots"), count = sl.querySelector(".rv-count");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0, timer = null, hold = false;
  cards.forEach((c, k) => {
    c.setAttribute("role", "group"); c.setAttribute("aria-roledescription", "slide"); c.setAttribute("aria-label", (k + 1) + " of " + cards.length);
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-label", "Review " + (k + 1));
    b.addEventListener("click", () => { go(k); restart(); }); dots.appendChild(b);
  });
  function go(n) {
    i = (n + cards.length) % cards.length;
    track.style.transform = "translateX(" + (-100 * i) + "%)";
    cards.forEach((c, k) => { c.setAttribute("aria-hidden", String(k !== i)); c.querySelectorAll("button").forEach(b => b.tabIndex = k === i ? 0 : -1); });
    Array.from(dots.children).forEach((d, k) => d.setAttribute("aria-selected", String(k === i)));
    if (count) count.textContent = String(i + 1).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0");
  }
  function restart() { clearInterval(timer); if (!reduced) timer = setInterval(() => { if (!hold && !document.hidden) go(i + 1); }, 6500); }
  sl.addEventListener("pointerenter", () => hold = true); sl.addEventListener("pointerleave", () => hold = false);
  sl.addEventListener("focusin", () => hold = true); sl.addEventListener("focusout", () => hold = false);
  sl.querySelector('[data-rv="prev"]').addEventListener("click", () => { go(i - 1); restart(); });
  sl.querySelector('[data-rv="next"]').addEventListener("click", () => { go(i + 1); restart(); });
  sl.addEventListener("keydown", e => { if (e.key === "ArrowLeft") { go(i - 1); restart(); } if (e.key === "ArrowRight") { go(i + 1); restart(); } });
  let x0 = null;
  track.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; hold = true; }, { passive: true });
  track.addEventListener("touchend", e => { if (x0 !== null) { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); } x0 = null; hold = false; restart(); });
  track.addEventListener("click", e => { if (e.target.closest(".rv-more")) { hold = e.target.closest(".rv-more").getAttribute("aria-expanded") === "true"; } });
  go(0); restart();
})();
