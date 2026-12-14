/*
 * Hairline host: mounts the service-page line figures.
 *
 *   <div class="svc-figure" data-figure="injuries"></div>
 *   <script src="assets/js/hairline-host.js" defer></script>
 *
 * For every [data-figure] element it loads assets/hairline/kernel.js once and
 * assets/hairline/<id>.js, then mounts that figure into the element with the
 * kernel's public API only (HL.inject, HL.mk, HL.tour, HL.reducedMotion): no
 * slider, no theme button, no caption. The figure files end with
 * hairline({ name, ... }); this host defines window.hairline to collect them by
 * name, and each file's name is its service id.
 *
 * - Lazy: a figure is fetched and mounted when its element comes within 300px
 *   of the viewport.
 * - Responsive: the drawing fills the element's width at the 400 x 320 (5:4)
 *   aspect ratio. Size the element, not the svg.
 * - Theme: strokes follow the site's Day / Night theme (html[data-theme]).
 *   Plates are filled with the colour behind the figure, read from the nearest
 *   ancestor with a solid background; set --svc-figure-ground on the element
 *   to choose it yourself.
 * - Motion: while the figure is on screen, an unseen pointer walks its tour
 *   until a real pointer arrives; nothing tours under prefers-reduced-motion.
 * - Access: the drawing is aria-hidden; the figure's one-sentence meaning is
 *   kept in a visually hidden label beside it.
 */
(() => {
  "use strict";
  if (window.__hairlineHost) return;
  window.__hairlineHost = true;

  const script = document.currentScript;
  const base = new URL("../hairline/", script && script.src ? script.src : location.href);

  /* palettes: the kernel's five stroke roles, in the site's colours */
  const DAY = { hi: "#12343D", edge: "#8DA2A6", mid: "#B8C6C8", lo: "#DCE4E5", plate: "#FFFFFF" };
  const NIGHT = { hi: "#D4E8E9", edge: "#5E7D81", mid: "#3B5458", lo: "#20363A", plate: "#0A1618" };

  /* figure files call hairline({...}); collect them by name */
  const figures = new Map(), waiting = new Map();
  window.hairline = (figure) => {
    if (!figure || !figure.name) return;
    figures.set(figure.name, figure);
    (waiting.get(figure.name) || []).forEach((resolve) => resolve(figure));
    waiting.delete(figure.name);
  };

  let kernel = null;
  function loadKernel() {
    if (window.HL) return Promise.resolve();
    if (!kernel) kernel = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = new URL("kernel.js", base).href;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("hairline: kernel failed to load"));
      document.head.appendChild(s);
    });
    return kernel;
  }

  const requested = new Set();
  function loadFigure(id) {
    if (figures.has(id)) return Promise.resolve(figures.get(id));
    /* the kernel first: a figure reads HL as it starts */
    return loadKernel().then(() => new Promise((resolve, reject) => {
      const list = waiting.get(id) || [];
      list.push(resolve);
      waiting.set(id, list);
      if (requested.has(id)) return;
      requested.add(id);
      const s = document.createElement("script");
      s.type = "module"; // each figure keeps its own scope
      s.src = new URL(encodeURIComponent(id) + ".js", base).href;
      s.onerror = () => reject(new Error("hairline: no figure for " + id));
      document.head.appendChild(s);
    }));
  }

  /* host styles, at the lowest specificity so the page can override them */
  function styles() {
    if (document.querySelector("style[data-hairline-host]")) return;
    const st = document.createElement("style");
    st.setAttribute("data-hairline-host", "");
    st.textContent =
      ":where(.svc-figure){display:block;position:relative;width:100%;aspect-ratio:5/4;background:transparent}" +
      ":where(.svc-figure)>[data-hairline]{width:100%;cursor:default}" +
      ":where(.svc-figure-label){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}";
    document.head.appendChild(st);
  }

  const night = () => document.documentElement.getAttribute("data-theme") === "night";
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the colour behind the figure: the nearest ancestor with a solid background */
  function ground(el, pal) {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const m = c && c.match(/rgba?\(([^)]+)\)/);
      if (!m) continue;
      const parts = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      if (parts.length < 4 || parts[3] >= 0.95) return c;
    }
    return pal.plate;
  }

  function paint(el) {
    const pal = night() ? NIGHT : DAY;
    const s = el.style;
    s.setProperty("--hairline-hi", pal.hi);
    s.setProperty("--hairline-edge", pal.edge);
    s.setProperty("--hairline-mid", pal.mid);
    s.setProperty("--hairline-lo", pal.lo);
    s.setProperty("--hairline-plate", "var(--svc-figure-ground, " + ground(el, pal) + ")");
  }

  const live = new Set();

  /* the tour runs only while the figure is on screen, and never under reduced motion */
  const seen = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      const f = e.target.__hairline;
      if (!f) continue;
      if (e.isIntersecting && !f.tour && !reduced() && f.figure.tour !== null) f.tour = HL.tour(f.stage, f.figure.tour || HL.LAP);
      else if (!e.isIntersecting && f.tour) { f.tour.stop(); f.tour = null; }
    }
  }, { threshold: 0.2 }) : null;

  function mount(el, figure) {
    if (el.__hairline) return;
    HL.inject(document);
    el.replaceChildren();

    const label = document.createElement("span");
    label.className = "svc-figure-label";
    label.textContent = figure.means;
    el.appendChild(label);

    const stage = document.createElement("div");
    stage.setAttribute("data-hairline", figure.name);
    stage.setAttribute("aria-hidden", "true");
    el.appendChild(stage);
    const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true", focusable: "false" }, stage);

    /* the read-out has no place on the page; it is kept on the stage for anyone who wants it */
    const read = {
      get textContent() { return stage.getAttribute("data-read") || ""; },
      set textContent(v) { stage.setAttribute("data-read", v == null ? "" : String(v)); },
    };

    paint(el);
    const value = Array.isArray(figure.range) ? figure.range[1] : 0.5;
    const handle = figure.mount({ stage, svg, read }, value);
    if (!stage.hasAttribute("data-read")) read.textContent = "rest";
    el.__hairline = { figure, stage, handle, tour: null };
    el.setAttribute("data-mounted", "");
    live.add(el);
    if (seen) seen.observe(el);
  }

  function boot(el) {
    const id = (el.getAttribute("data-figure") || "").trim();
    if (!/^[a-z0-9-]+$/.test(id)) return;
    loadFigure(id).then((figure) => mount(el, figure)).catch((err) => {
      el.setAttribute("data-error", String(err.message || err));
    });
  }

  function start() {
    styles(); // reserves each figure's 5:4 box before it mounts, so lazy mounting can see where it is
    const els = Array.from(document.querySelectorAll("[data-figure]")).filter((el) => !el.__hairlineQueued);
    if (!els.length) return;
    const near = "IntersectionObserver" in window ? new IntersectionObserver((entries, obs) => {
      for (const e of entries) if (e.isIntersecting) { obs.unobserve(e.target); boot(e.target); }
    }, { rootMargin: "300px 0px" }) : null;
    for (const el of els) { el.__hairlineQueued = true; if (near) near.observe(el); else boot(el); }
  }

  /* the theme: repaint on a switch, and again once the page's colour transition has settled */
  new MutationObserver(() => {
    live.forEach(paint);
    setTimeout(() => live.forEach(paint), 500);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });

  /* reduced motion switched on while a tour runs: stop it */
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const onMotion = () => { if (mq.matches) live.forEach((el) => { const f = el.__hairline; if (f.tour) { f.tour.stop(); f.tour = null; } }); };
  if (mq.addEventListener) mq.addEventListener("change", onMotion);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.hairlineHost = { scan: start };
})();
