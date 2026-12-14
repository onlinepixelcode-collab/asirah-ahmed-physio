/* Small helpers for the generated pages: icons, FAQ lists, WhatsApp links. Runs after core.js. */
(function () {
  const A = window.AA, D = A.data;
  // <i data-i="name"> → inline icon
  A.$$("[data-i]").forEach(el => { el.outerHTML = A.icon(el.dataset.i); });
  // [data-wa="message"] → WhatsApp deep link
  A.$$("[data-wa]").forEach(a => { a.href = A.waLink(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; });
  // .acc[data-faq="*"|"word,word"] → accordion from data.js FAQs
  A.$$(".acc[data-faq]").forEach(box => {
    const want = box.dataset.faq;
    const list = want === "*" ? D.faq : D.faq.filter(f => want.split(",").some(w => f.q.toLowerCase().includes(w.trim())));
    box.innerHTML = list.map(f => '<div class="acc-item"><button type="button" aria-expanded="false">' + A.esc(f.q) + '<span class="pm" aria-hidden="true">+</span></button><div class="acc-panel"><div><p>' + A.esc(f.a) + '</p></div></div></div>').join("");
    if (A.accordion) A.accordion(box);
  });
})();
