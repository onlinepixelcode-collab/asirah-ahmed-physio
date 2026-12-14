#!/usr/bin/env python3
"""Generates the service pages and info pages of the Asirah Ahmed Physiotherapy site
into ../site. Shared header, footer, mobile bar and assistant come from core.js at runtime.
Run: python3 tools/gen_pages.py   (from the project folder)"""
import os, html

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
U = "https://images.unsplash.com/photo-"
PH = {  # key -> photo id (mirrors AA.photos in data.js; used for og:image only)
    "room": "1797119993453-26e226f67a91", "bands": "1584735935682-2f2b69dff9d2", "roller": "1653617748437-895c016e88b1",
    "gym": "1758448756350-3d0eec02ba37", "steth": "1655913197692-012897652d13", "toys": "1618842676088-c4d48a6a7c9d",
    "mats": "1763004871583-4183d64096b1", "plinth": "1787651343620-8d5303006ecb", "reformer": "1717500252709-05a73fc4f1da",
    "home": "1783628376510-0de24d5b18a5", "studio": "1665231795856-769fb08a90bc", "bright": "1630835425197-50feeba99ecd",
    "wall": "1771270786606-f5a0e57db762", "jacaranda": "1738427420868-27d77e5e0871", "lounge": "1794435544578-303142600406",
    "reformer2": "1717500252297-b09508db7ceb", "band": "1515775538093-d2d95c5ee4f5", "boats": "1560859251-d563a49c5e4a",
}
FONTS = '<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,300..600,0..100,0..1;1,9..144,300..600,0..100,0..1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap" rel="stylesheet">'
ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ARROW_C = ARROW.replace("<svg", '<svg class="arr"')
DISC = "General information, not a diagnosis. Book an assessment."


def page(pid, title, desc, body, photo="room", extra_css="", extra_js="", ptype="service"):
    return f"""<!DOCTYPE html>
<html lang="en-ZA" class="no-js" data-theme="day" data-type="{ptype}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{html.escape(title)} | Asirah Ahmed Physiotherapy</title>
  <meta name="description" content="{html.escape(desc)}">
  <meta name="page-type" content="{ptype}">
  <meta name="site-kind" content="other">
  <meta name="theme-color" content="#0B2226">
  <meta property="og:title" content="{html.escape(title)} | Asirah Ahmed Physiotherapy">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:image" content="{U}{PH.get(photo, PH['room'])}?auto=format&amp;fit=crop&amp;q=72&amp;w=1200&amp;h=630">
  <meta property="og:type" content="website">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://images.unsplash.com">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  {FONTS}
  <link rel="stylesheet" href="assets/css/app.css">
  <link rel="stylesheet" href="assets/css/pages.css">{('<style>' + extra_css + '</style>') if extra_css else ''}
</head>
<body data-page="{pid}">
  <a class="skip" href="#main">Skip to content</a>
  <main id="main">
{body}
  </main>
  <script src="assets/vendor/gsap.min.js"></script>
  <script src="assets/vendor/ScrollTrigger.min.js"></script>
  <script src="assets/vendor/lenis.min.js"></script>
  <script src="assets/js/data.js"></script>
  <script src="assets/js/icons.js"></script>
  <script src="assets/js/store.js"></script>
  <script src="assets/js/core.js"></script>
  <script src="assets/js/pages.js"></script>{extra_js}
</body>
</html>
"""


def hero(photo, crumbs, eyebrow, h1, lead, actions):
    cr = ' <span aria-hidden="true">/</span> '.join(crumbs)
    return f"""    <section class="phero" data-photo="{photo}" aria-labelledby="h1">
      <div class="wrap" data-enter>
        <nav class="crumbs" aria-label="Breadcrumb">{cr}</nav>
        <span class="eyebrow">{eyebrow}</span>
        <h1 id="h1" class="h1" style="margin-top:20px;max-width:16ch">{h1}</h1>
        <p class="lead">{lead}</p>
        <div class="row" style="margin-top:32px">{actions}</div>
      </div>
    </section>
"""


def book_btns(type_id="initial", label="Book an assessment"):
    return (f'<a class="btn btn-light" href="book.html?type={type_id}">{label} {ARROW_C}</a>'
            '<button class="btn btn-glass" type="button" data-open-assistant>Ask Physio</button>')


# ------------------------------------------------------------------ services
SERVICES = [
    dict(id="injuries", photo="bands", photo2="band", photo3="roller", type="initial",
         title="Assessment &amp; Treatment of Injuries", h1="Injuries, assessed <em>properly</em> and treated by hand.",
         lead="Acute, chronic, sports or career-related injuries. Asirah looks at how the injury happened, how you move now, and what you need to get back to.",
         who=["A recent sprain, strain or knock", "Pain that has hung around for months", "Sports injuries and return to play", "Aches from work, desks, lifting or driving"],
         steps=[("Your story", "When it started, what makes it better or worse, and what you'd like to get back to."),
                ("Assessment", "Movement, strength, joints and soft tissue, explained as Asirah goes."),
                ("Hands-on treatment", "Manual therapy and exercise chosen for your assessment findings."),
                ("A plan you can follow", "Exercises in My Recovery and a clear idea of next steps.")],
         note="Physiotherapy is one part of recovery. If Asirah thinks you need a scan or a doctor's opinion, she will tell you and explain why."),
    dict(id="neuromuscular", photo="roller", photo2="gym", photo3="bands", type="initial",
         title="Neuromuscular Conditions", h1="Physio for conditions that affect <em>the muscles</em>.",
         lead="Physiotherapy for conditions that impair the functioning of the muscles, focused on strength, movement control and everyday function.",
         who=["Muscle weakness that affects daily tasks", "Difficulty with movement control", "Keeping up function and independence", "Children and adults"],
         steps=[("Listen", "How the condition affects your day, at home, school or work."),
                ("Assess", "Strength, range, balance and the movements that matter to you."),
                ("Treat", "Hands-on work and graded exercise at the right level."),
                ("Review", "Progress checked at each visit and the plan adjusted.")],
         note="Asirah works alongside your doctor and other therapists where that helps."),
    dict(id="neuro-rehab", photo="gym", photo2="reformer", photo3="wall", type="neuro",
         title="Neurological Rehabilitation", h1="Rehabilitation for the <em>nervous system</em>.",
         lead="Rehabilitation for people living with nervous-system or neurological conditions, working on balance, mobility, coordination and independence.",
         who=["After a stroke or brain injury", "Living with a progressive neurological condition", "Balance and walking difficulties", "Children with neurological conditions"],
         steps=[("Goals first", "What independence looks like for you or your family member."),
                ("Assessment", "Balance, walking, transfers, coordination and tone."),
                ("Practice", "Task-based practice of the movements you need most."),
                ("At home", "Visits at home when travelling is hard, and a plan for carers.")],
         note="Home visits are available for neuro rehabilitation across Centurion."),
    dict(id="chest-physio", photo="steth", photo2="boats", photo3="lounge", type="chest",
         title="Cardiopulmonary Rehabilitation &amp; Chest Physiotherapy", h1="Chest physiotherapy, for <em>babies</em> to adults.",
         lead="Clearing lung secretions, preventing or improving areas of lung collapse, and reducing the effort of breathing. Including chest physiotherapy and suctioning for babies.",
         who=["Babies and children with chesty coughs or mucus", "Adults recovering from a chest infection", "After surgery, to help the lungs re-expand", "Long-term lung conditions"],
         steps=[("Listen and look", "Breathing, coughing, sleep and feeding (for babies)."),
                ("Assess the chest", "Breath sounds and how hard breathing is working."),
                ("Treat", "Positioning, techniques to move secretions and, for babies, suctioning where needed."),
                ("Home advice", "Positions and breathing practice to continue at home.")],
         note="If your child is struggling to breathe, turning blue or very drowsy, seek emergency care now: 10177 or 112."),
    dict(id="paediatrics", photo="toys", photo2="boats", photo3="mats", type="paeds", kids=True,
         title="Paediatric Physiotherapy", h1="From birth to <em>confident</em> movement.",
         lead="Paediatric physiotherapy from birth to optimal physical development, including chest physiotherapy and suctioning for babies. Sessions use play, because that's how children move best.",
         who=["Milestones: rolling, sitting, crawling, walking", "Babies with a head preference or flat spot", "Posture, coordination and clumsiness", "Chest physiotherapy for babies and children"],
         steps=[("Parents first", "What you've noticed, and what you'd like your child to be able to do."),
                ("Play-based assessment", "Watching how your child moves, plays and balances."),
                ("Treatment through play", "Activities that feel like play and build the right skills."),
                ("Home ideas", "Simple, playful activities for home, shown in My Recovery.")],
         note="A parent or caregiver stays with the child for every session."),
    dict(id="womens-health", photo="mats", photo2="reformer2", photo3="plinth", type="womens",
         title="Women's Health", h1="Pregnancy, postpartum and <em>pelvic health</em>.",
         lead="A special interest of Asirah's. Support through the changes of pregnancy, recovery after birth, pelvic health and a confident return to the movement you enjoy.",
         who=["Back or pelvic pain in pregnancy", "Recovery after a vaginal birth or C-section", "Leaking, heaviness or pelvic floor concerns", "Returning to exercise after birth"],
         steps=[("A private conversation", "Your pregnancy or birth, your symptoms and your goals."),
                ("Assessment", "Posture, breathing, abdominal wall and pelvic floor, with your consent at every step."),
                ("Treatment", "Hands-on care and exercises that fit your stage and your day."),
                ("Back to moving", "A graded return to the activity you love.")],
         note="Babies are welcome at postpartum sessions."),
    dict(id="pee-and-poo-health", photo="plinth", photo2="toys", photo3="boats", type="paeds", kids=True,
         title="Paediatric Pelvic Floor: Pee &amp; Poo Health", h1="Gentle help with <em>pee and poo</em> challenges.",
         lead="A supportive, child-centred approach to bladder, bowel and toileting challenges, with plenty of guidance for parents.",
         who=["Daytime wetting or accidents", "Bedwetting", "Constipation or holding on", "Toilet training that has stalled"],
         steps=[("Parents and child", "A relaxed chat about habits, diet, drinks and routines."),
                ("Assessment", "Posture, breathing and how your child uses the toilet, with no pressure."),
                ("A plan", "Toilet routines, positions and playful exercises."),
                ("Check-ins", "Progress reviewed and the plan adjusted.")],
         note="Health details are discussed at the session only, never on WhatsApp or email."),
    dict(id="rehab", photo="reformer", photo2="gym", photo3="bands", type="initial",
         title="Rehabilitation &amp; Injury Prevention", h1="Rehab after surgery, and <em>staying</em> well.",
         lead="Rehabilitation and injury prevention, including musculoskeletal and post-operative rehabilitation, so you can move with confidence again.",
         who=["After joint replacement or ligament surgery", "After a fracture or time in a cast", "Getting back to sport or training", "Building strength to prevent injury"],
         steps=[("Your surgeon's guidance", "Asirah follows your surgeon's protocol where you have one."),
                ("Assessment", "Range, strength, swelling and how you walk or move."),
                ("Progressive rehab", "Exercises that grow with you, session by session."),
                ("Prevention", "A plan to keep you strong once you're back to normal.")],
         note="Bring your surgeon's notes or protocol to your first session."),
    dict(id="home-visits", photo="home", photo2="lounge", photo3="bright", type="home",
         title="Visits in Rooms &amp; Home Visits", h1="In the rooms, or <em>at home</em>.",
         lead="Sessions in the rooms on Lochner Road, Raslouw, or at home when travelling is hard: after surgery, with a new baby, or for neuro rehab.",
         who=["After surgery or a hospital stay", "New parents and their babies", "Neurological conditions", "Older adults who find travelling difficult"],
         steps=[("Check your suburb", "Use the area checker or use Ask Physio."),
                ("Book a home visit", "Choose a time online or on WhatsApp."),
                ("Asirah comes to you", "Assessment and treatment where you're most comfortable."),
                ("Keep going", "Your plan in My Recovery between visits.")],
         note="The home-visit area is still being confirmed by the practice."),
]



# interactive tools placed on some service pages (built by features.js)
TOOLS = {
    "paediatrics": """
    <section class="section alt" aria-labelledby="ms-h">
      <div class="wrap">
        <div class="sec-head split-head">
          <div><span class="eyebrow">Try it</span><h2 id="ms-h" class="h2" style="margin-top:18px">Baby <em>milestones</em>, month by month.</h2></div>
          <p class="lead">Slide to your baby's age to see which movement milestones most babies reach around then. Every baby is different.</p>
        </div>
        <div class="ms" data-milestones></div>
      </div>
    </section>
""",
    "injuries": """
    <section class="section alt" aria-labelledby="dk-h">
      <div class="wrap">
        <div class="sec-head split-head">
          <div><span class="eyebrow">Try it</span><h2 id="dk-h" class="h2" style="margin-top:18px">Check your <em>desk set-up</em>.</h2></div>
          <p class="lead">Five quick questions about where and how you work. You get a personal set-up list and, if you like, a reminder to move.</p>
        </div>
        <div class="dk" data-desk></div>
      </div>
    </section>
""",
}

def service_page(s, i):
    sid = s["id"]
    kids = s.get("kids")
    total = len(SERVICES)
    nxt = SERVICES[(i + 1) % total]
    by_id = {x["id"]: x for x in SERVICES}
    # mirrors AA.data.services in data.js (n, region, audience, works) plus page-only links
    META = {
        "injuries":           dict(fig="Knee", who="Adults", works=["Acute injuries", "Chronic pain", "Sports injuries", "Career-related strain"], rel=["rehab", "neuromuscular", "home-visits"], faq="referral,injured,medical aid,session"),
        "neuromuscular":      dict(fig="Muscle", who="Children and adults", works=["Muscle weakness", "Movement control", "Function", "Daily activities"], rel=["neuro-rehab", "rehab", "home-visits"], faq="referral,medical aid,session,home visits"),
        "neuro-rehab":        dict(fig="Nervous system", who="Children and adults", works=["Balance", "Mobility", "Coordination", "Independence"], rel=["neuromuscular", "home-visits", "rehab"], faq="referral,home visits,medical aid,session"),
        "chest-physio":       dict(fig="Lungs", who="Babies, children and adults", works=["Clearing secretions", "Lung expansion", "Breathing effort", "Infant chest physio"], rel=["paediatrics", "home-visits", "rehab"], faq="babies,referral,medical aid,session"),
        "paediatrics":        dict(fig="Child", who="Babies and children", works=["Milestones", "Infant chest physio & suctioning", "Movement & play", "Posture"], rel=["chest-physio", "pee-and-poo-health", "home-visits"], faq="babies,referral,medical aid,session"),
        "womens-health":      dict(fig="Pelvis", who="Women, in pregnancy and after birth", works=["Pregnancy", "Postpartum", "Pelvic health", "Return to movement"], rel=["paediatrics", "rehab", "home-visits"], faq="pregnancy,referral,medical aid,session"),
        "pee-and-poo-health": dict(fig="Child", who="Children and their parents", works=["Bladder", "Bowel", "Toileting", "Parent guidance"], rel=["paediatrics", "womens-health", "chest-physio"], faq="babies,referral,medical aid,session"),
        "rehab":              dict(fig="Knee", who="Adults", works=["Post-operative rehab", "Strength", "Return to sport", "Prevention"], rel=["injuries", "neuromuscular", "home-visits"], faq="referral,injured,medical aid,session"),
        "home-visits":        dict(fig="Map", who="Adults, families and children", works=["In rooms", "At home", "Families", "After surgery"], rel=["neuro-rehab", "rehab", "womens-health"], faq="home visits,referral,medical aid,session"),
    }
    m = META.get(sid, META["injuries"])
    num = f"{i + 1:02d}"
    short = s["title"].split(":")[0]
    plain = html.escape(s["title"].replace("&amp;", "and").split(":")[0])
    href = lambda x: x.get("url", x["id"] + ".html")

    crumbs = ' <span aria-hidden="true">/</span> '.join(['<a href="index.html">Home</a>', '<a href="services.html">Services</a>', f'<span aria-current="page">{short}</span>'])
    where = "Rooms in Raslouw, or at home" if sid != "home-visits" else "In the rooms or at your home"
    who = "".join(f'<li><i data-i="check"></i><span>{w}</span></li>' for w in s["who"])
    chips = "".join(f'<li class="chip">{html.escape(w)}</li>' for w in m["works"])
    steps = "".join(f'<li><span class="svc-step-n mono" aria-hidden="true">{k + 1:02d}</span><div><h3 class="h4">{t}</h3><p>{d}</p></div></li>' for k, (t, d) in enumerate(s["steps"]))
    is_emerg = "emergency" in s["note"].lower()
    note = (f'<p class="emergency svc-note"><i data-i="alert"></i><span>{s["note"]}</span></p>' if is_emerg
            else f'<p class="svc-note-plain"><i data-i="info"></i><span>{s["note"]}</span></p>')
    extra = []
    if sid == "rehab": extra.append("Your surgeon's notes or protocol, if you have one")
    if kids: extra.append("A parent or caregiver stays with your child for every session")
    if sid == "womens-health": extra.append("Your baby, if you like: babies are welcome at postpartum sessions")
    bring = ["Comfortable clothes you can move in", "Any scans, reports or referral letters you have", "A list of your medication", "Your medical aid details if you plan to claim"] + extra
    bring_li = "".join(f'<li><i data-i="check"></i><span>{b}</span></li>' for b in bring)
    rel = "".join(f"""<a class="svc-rel" href="{href(r)}">
            <div class="ph" data-photo="{r['photo']}"></div>
            <span class="svc-rel-n mono">{SERVICES.index(r) + 1:02d}</span>
            <b>{r['title'].split(':')[0]}</b>
            <span class="svc-rel-go" aria-hidden="true">{ARROW}</span>
          </a>""" for r in (by_id[x] for x in m["rel"] if x in by_id))

    body = f"""    <section class="svc-hero" id="overview" aria-labelledby="h1">
      <div class="wrap svc-hero-in">
        <div class="svc-hero-copy" data-enter>
          <nav class="crumbs" aria-label="Breadcrumb">{crumbs}</nav>
          <span class="eyebrow"><span class="mono svc-num">{num} <span>/ {total:02d}</span></span>{"Paediatrics" if kids else "Service"} · Raslouw, Centurion</span>
          <h1 id="h1" class="h1 svc-h1">{s['h1']}</h1>
          <p class="lead">{s['lead']}</p>
          <div class="row svc-actions">
            <a class="btn" href="book.html?type={s['type']}">Book {'a session' if kids else 'an assessment'} {ARROW_C}</a>
            <button class="btn btn-ghost" type="button" data-open-assistant><i data-i="sparkle"></i>Ask Physio</button>
          </div>
          <dl class="svc-facts">
            <div><dt><i data-i="clock"></i>Session</dt><dd data-mins="{s['type']}">Confirmed when you book</dd></div>
            <div><dt><i data-i="pin"></i>Where</dt><dd>{where}</dd></div>
            <div><dt><i data-i="users"></i>For</dt><dd>{m['who']}</dd></div>
          </dl>
        </div>
        <figure class="svc-plate" data-enter>
          <div class="svc-figure" data-figure="{sid}"></div>
          <figcaption class="mono"><span>Fig. {num}</span><span>{m['fig']}</span></figcaption>
        </figure>
      </div>
    </section>

    <nav class="svc-subnav" aria-label="On this page">
      <div class="svc-subnav-in">
        <a href="#overview">Overview</a><a href="#who">Who it's for</a><a href="#session">Session</a><a href="#faq">FAQ</a><a href="#book" class="svc-subnav-book">Book</a>
      </div>
    </nav>

    <div class="wrap-wide svc-band-wrap">
      <div class="ph svc-band" data-photo="{s['photo']}"></div>
    </div>

    <section class="section" id="who" aria-labelledby="who-h">
      <div class="wrap svc-who">
        <div class="rv">
          <span class="eyebrow">Who it's for</span>
          <h2 id="who-h" class="h2" style="margin:18px 0 26px">{"Is this right for <em>your child</em>?" if kids else "Is this <em>right</em> for you?"}</h2>
          <ul class="ticks">{who}</ul>
          <div class="svc-reasons">
            <h3 class="svc-label">Common reasons people come</h3>
            <ul class="svc-chips">{chips}</ul>
          </div>
          <p class="disclaimer" style="margin-top:28px"><i data-i="shield"></i><span>{DISC}</span></p>
        </div>
        <div class="svc-pair rv" data-d=".1">
          <div class="ph" data-photo="{s['photo2']}"></div>
          <div class="ph" data-photo="{s['photo3']}"></div>
        </div>
      </div>
    </section>

    <section class="section alt" id="session" aria-labelledby="how-h">
      <div class="wrap">
        <div class="sec-head split-head">
          <div><span class="eyebrow">What a session looks like</span><h2 id="how-h" class="h2" style="margin-top:18px">Four steps, <em>no surprises</em>.</h2></div>
          <div class="svc-note-wrap">{note}</div>
        </div>
        <ol class="svc-steps rv">{steps}</ol>
      </div>
    </section>

    <section class="section" id="faq" aria-labelledby="faq-h">
      <div class="wrap svc-prep">
        <aside class="svc-bring rv" aria-labelledby="bring-h">
          <span class="eyebrow plain svc-label">Before you come</span>
          <h2 id="bring-h" class="h3">What to bring and wear</h2>
          <ul class="svc-bring-list">{bring_li}</ul>
          <a class="link-arrow" href="first-visit.html">Your first visit, step by step {ARROW}</a>
        </aside>
        <div class="svc-faq">
          <span class="eyebrow">Questions</span>
          <h2 id="faq-h" class="h2" style="margin:18px 0 28px">Good to <em>know</em>.</h2>
          <div class="acc" data-faq="{m['faq']}"></div>
          <a class="link-arrow" href="faq.html" style="margin-top:24px">All questions {ARROW}</a>
        </div>
      </div>
    </section>

    <section class="section alt svc-related-sec" aria-labelledby="rel-h">
      <div class="wrap">
        <div class="sec-head split-head">
          <div><span class="eyebrow">Related services</span><h2 id="rel-h" class="h2" style="margin-top:18px">Often <em>alongside</em> this.</h2></div>
          <a class="link-arrow" href="services.html">All nine services {ARROW}</a>
        </div>
        <div class="svc-related">{rel}</div>
      </div>
    </section>
{TOOLS.get(s['id'], '')}
    <section class="section" id="book" aria-labelledby="cta-h">
      <div class="wrap">
        <div class="cta-band rv" data-photo="jacaranda">
          <div>
            <span class="eyebrow" style="color:rgba(225,238,238,.75)">Next step</span>
            <h2 id="cta-h" class="h2" style="margin:16px 0 18px">Book {'a session' if kids else 'an assessment'} with <em>Asirah</em>.</h2>
            <p>Mon–Fri 09:00–17:00 · Sat 09:00–13:00 · 238 Lochner Road, Raslouw</p>
            <div class="row" style="margin-top:26px"><a class="btn btn-light" href="book.html?type={s['type']}">Choose a time</a><a class="btn btn-glass" data-wa="Hi Asirah, I'd like to book: {plain}." href="contact.html">WhatsApp the practice</a></div>
          </div>
        </div>
        <a class="next-svc" href="{href(nxt)}"><span class="eyebrow plain">Next service</span><b>{nxt['title'].split(':')[0]}</b>{ARROW}</a>
      </div>
    </section>
"""
    js = """
  <script src="assets/js/hairline-host.js" defer></script>
  <script>
  (function () {
    var A = window.AA; if (!A || !A.data) return;
    // session length from the appointment types (CLIENT TO CONFIRM durations)
    document.querySelectorAll("[data-mins]").forEach(function (el) {
      var t = (A.data.appointmentTypes || []).find(function (x) { return x.id === el.getAttribute("data-mins"); });
      if (t && t.mins) el.textContent = "About " + t.mins + " min";
    });
    // sub-nav: highlight the section in view
    var links = [].slice.call(document.querySelectorAll(".svc-subnav a"));
    var secs = links.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
    if (!("IntersectionObserver" in window) || !secs.length) return;
    var set = function (id) { links.forEach(function (a) { var on = a.getAttribute("href") === "#" + id; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); };
    var vis = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis[e.target.id] = e.isIntersecting; });
      var cur = secs.filter(function (s) { return vis[s.id]; }).pop();
      if (cur) set(cur.id);
    }, { rootMargin: "-35% 0px -55% 0px" });
    secs.forEach(function (s) { io.observe(s); });
    set("overview");
  })();
  </script>"""
    title = s["title"].replace("&amp;", "&").split(":")[0]
    desc = html.unescape(s["lead"])[:155]
    out = page(sid, title + " in Centurion", desc, body, s["photo"], extra_js=js)
    return out.replace('<link rel="stylesheet" href="assets/css/pages.css">',
                       '<link rel="stylesheet" href="assets/css/pages.css">\n  <link rel="stylesheet" href="assets/css/pages/service.css">', 1)


# ------------------------------------------------------------------ overview + info pages
def services_page():
    cards = "".join(
        f'<a class="svc rv" href="{s["id"]}.html"{(" data-d=" + chr(34) + str(round((i % 3) * .08, 2)) + chr(34)) if i % 3 else ""}><div class="ph" data-photo="{s["photo"]}"></div>'
        f'<div class="body"><span class="num">0{i+1} / 09</span><h3>{s["title"]}</h3><p>{html.unescape(s["lead"]).split(". ")[0]}.</p><span class="link-arrow go">See the service</span></div></a>'
        for i, s in enumerate(SERVICES))
    body = hero("studio", ['<a href="index.html">Home</a>', '<span aria-current="page">Services</span>'], "Services",
                "Nine services, from <em>birth</em> onwards.", "Every service starts with a proper assessment. Not sure which one fits? Book an initial assessment, or use Ask Physio.", book_btns())
    body += f"""
    <section class="section" aria-labelledby="all-h">
      <div class="wrap">
        <h2 id="all-h" class="sr-only">All services</h2>
        <div class="svc-grid3">{cards}</div>
      </div>
    </section>
"""
    return page("services", "Physiotherapy services in Raslouw, Centurion", "Injuries, women's health, paediatrics, chest physiotherapy, neuro rehab, rehabilitation and home visits with Asirah Ahmed Physiotherapy in Raslouw, Centurion.", body, "studio")


def about_page():
    body = hero("wall", ['<a href="index.html">Home</a>', '<span aria-current="page">About</span>'], "About the practice",
                "Hands-on care, with a special interest in <em>women &amp; children</em>.", "Asirah Ahmed is a physiotherapist in Raslouw, Centurion, with a BSc Physiotherapy (Hons) from the University of the Witwatersrand.", book_btns())
    body += f"""
    <section class="section" aria-labelledby="ab-h">
      <div class="wrap about-split">
        <div class="monoblock rv" aria-hidden="true"><span class="mono-big">AA</span><span class="tape teal">BSc Physiotherapy (Hons), Wits</span></div>
        <div class="rv" data-d=".1">
          <span class="eyebrow">Meet Asirah</span>
          <h2 id="ab-h" class="h2" style="margin:18px 0 24px">“We were made to <em>live</em>. And our bodies were made to <em>move</em>.”</h2>
          <p class="lead">Asirah's approach is hands-on and personal. Every person starts with a conversation and a proper assessment, so treatment is built around what you need, not a template.</p>
          <p>She sees adults, pregnant and postpartum women, babies and children, in the rooms on Lochner Road or at home. Women's and children's health is a special interest, from pelvic health after birth to chest physiotherapy and suctioning for babies.</p>
          <p class="muted" style="font-size:14px">HPCSA registration number: to be confirmed.</p>
        </div>
      </div>
    </section>

    <section class="section alt" aria-labelledby="val-h">
      <div class="wrap">
        <div class="sec-head"><span class="eyebrow">How Asirah works</span><h2 id="val-h" class="h2">What you can <em>expect</em>.</h2></div>
        <div class="grid g3">
          <div class="plinth rv"><span class="ico-badge"><i data-i="heart"></i></span><h3 class="h3">Listening first</h3><p class="muted">Time to explain what's going on before any treatment starts.</p></div>
          <div class="plinth rv" data-d=".08"><span class="ico-badge"><i data-i="plan"></i></span><h3 class="h3">Clear explanations</h3><p class="muted">You'll know what was found, what the plan is and why.</p></div>
          <div class="plinth rv" data-d=".16"><span class="ico-badge"><i data-i="home"></i></span><h3 class="h3">Rooms or home</h3><p class="muted">Sessions in Raslouw or at home across Centurion.</p></div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="rm-h">
      <div class="wrap">
        <div class="sec-head split-head"><div><span class="eyebrow">The rooms</span><h2 id="rm-h" class="h2" style="margin-top:18px">238 Lochner Road, <em>Raslouw</em>.</h2></div><p class="lead">Photographs of the practice's own rooms will appear here. Until then, these show the kind of calm, light space to expect.</p></div>
        <div class="mosaic">
          <div class="ph rv" data-photo="room"></div><div class="ph rv" data-d=".08" data-photo="bright"></div><div class="ph rv" data-d=".16" data-photo="plinth"></div>
        </div>
      </div>
    </section>
"""
    return page("about", "About Asirah Ahmed, physiotherapist", "Asirah Ahmed is a physiotherapist in Raslouw, Centurion (BSc Physiotherapy (Hons), Wits), with a special interest in women's and children's health.", body, "wall")


def first_visit_page():
    body = hero("bright", ['<a href="index.html">Home</a>', '<span aria-current="page">Your first visit</span>'], "Your first visit",
                "What to <em>expect</em>, and what to bring.", "Your first session is an assessment. Here's how it works, so you can arrive relaxed.", book_btns())
    body += """
    <section class="section" aria-labelledby="fv1">
      <div class="wrap">
        <div class="sec-head"><span class="eyebrow">Before you arrive</span><h2 id="fv1" class="h2">What to <em>bring</em>.</h2></div>
        <div class="grid g4">
          <div class="plinth rv"><span class="ico-badge"><i data-i="shoe"></i></span><h3 class="h4">Comfortable clothes</h3><p class="muted">Clothes you can move in, such as shorts or leggings and a T-shirt.</p></div>
          <div class="plinth rv" data-d=".06"><span class="ico-badge"><i data-i="doc"></i></span><h3 class="h4">Reports and scans</h3><p class="muted">Any scans, reports or referral letters you have.</p></div>
          <div class="plinth rv" data-d=".12"><span class="ico-badge"><i data-i="plan"></i></span><h3 class="h4">Your medication list</h3><p class="muted">A list of the medication you take.</p></div>
          <div class="plinth rv" data-d=".18"><span class="ico-badge"><i data-i="shield"></i></span><h3 class="h4">Medical aid details</h3><p class="muted">Bring your card; the practice confirms claims before your visit.</p></div>
        </div>
      </div>
    </section>
    <section class="section alt" aria-labelledby="fv2">
      <div class="wrap">
        <div class="sec-head split-head"><div><span class="eyebrow">On the day</span><h2 id="fv2" class="h2" style="margin-top:18px">How the <em>first session</em> runs.</h2></div><p class="lead">For babies and children, a parent or caregiver stays for the whole session.</p></div>
        <ol class="step-cards">
          <li><div><h3 class="h4">Arrive</h3><p>Come to 238 Lochner Road, Raslouw. Parking details are confirmed when you book.</p></div></li>
          <li><div><h3 class="h4">Talk</h3><p>What's happening, your history and what you'd like to get back to.</p></div></li>
          <li><div><h3 class="h4">Assessment</h3><p>Movement and hands-on examination, explained as it happens, with your consent.</p></div></li>
          <li><div><h3 class="h4">Plan</h3><p>Treatment where it helps, and exercises in My Recovery for home.</p></div></li>
        </ol>
      </div>
    </section>
    <section class="section" aria-labelledby="fv3">
      <div class="wrap faq-split">
        <div><span class="eyebrow">Questions</span><h2 id="fv3" class="h2" style="margin:18px 0 22px">Common <em>questions</em>.</h2><a class="btn" href="book.html">Book an assessment</a></div>
        <div class="acc" data-faq="referral,wear,medical aid,session,cancellation"></div>
      </div>
    </section>
"""
    return page("first-visit", "Your first physiotherapy visit", "What to bring and what happens at your first physiotherapy assessment with Asirah Ahmed in Raslouw, Centurion.", body, "bright")


def faq_page():
    body = hero("lounge", ['<a href="index.html">Home</a>', '<span aria-current="page">FAQ</span>'], "Questions",
                "Answers before you <em>book</em>.", "Can't find your question? Ask Physio answers instantly, or WhatsApp the practice on 079 179 9676.", book_btns())
    body += """
    <section class="section" aria-labelledby="fq">
      <div class="wrap faq-split">
        <div><span class="eyebrow">All questions</span><h2 id="fq" class="h2" style="margin:18px 0 22px">Frequently <em>asked</em>.</h2>
          <p class="disclaimer"><i data-i="shield"></i><span>General information, not a diagnosis. Book an assessment.</span></p></div>
        <div class="acc" data-faq="*"></div>
      </div>
    </section>
"""
    return page("faq", "Physiotherapy FAQ", "Answers about referrals, medical aid, home visits, babies and children, hours and your first visit at Asirah Ahmed Physiotherapy.", body, "lounge")


ARTICLES = [
    ("pregnancy-back-pain", "mats", "Women's health", "Back and pelvic pain in pregnancy: when to see a physio",
     "Back and pelvic pain are common in pregnancy, but common doesn't mean you have to put up with it.",
     ["Your body changes quickly in pregnancy: posture, weight distribution and the hormones that soften ligaments all play a part.",
      "A physiotherapist can assess where the pain comes from and suggest positions, movement and exercises that suit your stage of pregnancy.",
      "See a physio if pain stops you sleeping, walking or working, or if it's getting worse week by week.",
      "Seek urgent care if you have pain with bleeding, fever, or reduced baby movements."]),
    ("baby-chest-physio", "boats", "Paediatrics", "Chest physiotherapy for babies: what happens in a session",
     "Chest physiotherapy helps clear mucus so babies can breathe and feed more comfortably.",
     ["Babies have small airways, so mucus from a cold or chest infection can make breathing and feeding harder.",
      "In a session, Asirah listens to the chest, positions your baby and uses gentle techniques to move secretions. Suctioning is used where needed.",
      "You stay with your baby throughout, and you'll get positions and tips to use at home.",
      "Seek emergency care if your baby is struggling to breathe, turning blue, or very drowsy: 10177 or 112."]),
    ("return-to-exercise-postpartum", "reformer2", "Women's health", "Returning to exercise after birth",
     "There's no single date when you're 'ready'. A graded return, guided by how your body is recovering, works best.",
     ["Recovery after birth depends on your pregnancy, your birth and how you're healing.",
      "A postpartum assessment can look at your abdominal wall, pelvic floor and strength before you return to running or classes.",
      "Leaking, heaviness or pain during exercise are signs to get checked, not to push through.",
      "Babies are welcome at postpartum sessions."]),
]


def articles_page():
    cards = "".join(
        f'<a class="svc rv" href="article-{slug}.html"><div class="ph" data-photo="{ph}"></div><div class="body"><span class="num">{cat}</span><h3>{t}</h3><p>{lede}</p><span class="link-arrow go">Read the article</span></div></a>'
        for slug, ph, cat, t, lede, _ in ARTICLES)
    body = hero("jacaranda", ['<a href="index.html">Home</a>', '<span aria-current="page">Articles</span>'], "Articles",
                "Notes on <em>moving well</em>.", "Short, practical reads from the practice. General information only, never a diagnosis.", book_btns())
    body += f"""
    <section class="section" aria-labelledby="ar">
      <div class="wrap"><h2 id="ar" class="sr-only">Latest articles</h2><div class="svc-grid3">{cards}</div></div>
    </section>
"""
    return page("articles", "Physiotherapy articles", "Practical physiotherapy notes from Asirah Ahmed Physiotherapy on pregnancy, babies, children and recovery.", body, "jacaranda")


def article_page(a):
    slug, ph, cat, t, lede, paras = a
    ps = "".join(f"<p>{p}</p>" for p in paras)
    body = hero(ph, ['<a href="index.html">Home</a>', '<a href="articles.html">Articles</a>', f'<span aria-current="page">{cat}</span>'], cat, t, lede, book_btns())
    body += f"""
    <section class="section" aria-labelledby="art">
      <div class="wrap"><article class="prose" style="margin-inline:auto"><h2 id="art">In short</h2>{ps}
        <p class="disclaimer" style="margin-top:28px"><i data-i="shield"></i><span>{DISC}</span></p>
        <p style="margin-top:28px"><a class="link-arrow" href="articles.html">All articles {ARROW}</a></p></article></div>
    </section>
"""
    return page("article-" + slug, t, lede, body, ph)


def careers_page():
    body = hero("studio", ['<a href="index.html">Home</a>', '<span aria-current="page">Careers</span>'], "Careers",
                "Work with <em>Asirah</em>.", "The practice occasionally looks for locum physiotherapists and front-desk help. Leave your details and the practice will be in touch when a role opens.",
                '<a class="btn btn-light" href="#apply">Send your details</a>')
    body += """
    <section class="section" id="apply" aria-labelledby="ap-h">
      <div class="wrap split top">
        <div><span class="eyebrow">Register interest</span><h2 id="ap-h" class="h2" style="margin:18px 0 20px">No open roles <em>right now</em>.</h2><p class="lead">Send your name, role and HPCSA registration (for clinicians). Please don't send CVs with ID numbers or health details.</p></div>
        <form class="plinth" id="careers-form" novalidate style="display:grid;gap:16px">
          <div class="field"><label for="c-name">Full name</label><input class="input" id="c-name" name="name" autocomplete="name" required></div>
          <div class="field"><label for="c-email">Email</label><input class="input" id="c-email" name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="c-role">Role</label><select class="select input" id="c-role" name="role"><option>Locum physiotherapist</option><option>Front desk / reception</option><option>Student observation</option></select></div>
          <label class="check"><input type="checkbox" name="consent" required><span>I agree that the practice may keep these details for recruitment, as set out in the <a href="popia.html" style="text-decoration:underline">POPIA notice</a>.</span></label>
          <button class="btn" type="submit">Send my details</button>
          <p class="form-note" id="c-out" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>
"""
    js = """
  <script>
    document.getElementById("careers-form").addEventListener("submit", e => {
      e.preventDefault(); const f = e.target, out = document.getElementById("c-out");
      const ok = f.name.value.trim().length > 1 && /^\\S+@\\S+\\.\\S+$/.test(f.email.value);
      f.name.setAttribute("aria-invalid", f.name.value.trim().length > 1 ? "false" : "true");
      f.email.setAttribute("aria-invalid", /^\\S+@\\S+\\.\\S+$/.test(f.email.value) ? "false" : "true");
      if (!ok) { out.textContent = "Please add your name and a valid email."; return; }
      if (!f.consent.checked) { out.textContent = "Please tick the consent box."; return; }
      AA.store.apply({ name: f.name.value.trim(), email: f.email.value.trim(), role: f.role.value, consent: true });
      f.reset(); out.textContent = "Thank you. Your details were saved (demo: stored in this browser only).";
    });
  </script>"""
    return page("careers", "Careers", "Register interest in locum physiotherapy or front-desk roles at Asirah Ahmed Physiotherapy, Raslouw, Centurion.", body, "studio", extra_js=js)


def legal_page(pid, title, h1, intro, sections, photo):
    secs = "".join(f"<h2>{h}</h2>" + "".join(f"<p>{p}</p>" for p in ps) for h, ps in sections)
    body = f"""    <section class="section legal-head" aria-labelledby="h1">
      <div class="wrap" data-enter>
        <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> <span aria-hidden="true">/</span> <span aria-current="page">{title}</span></nav>
        <h1 id="h1" class="h1" style="max-width:14ch">{h1}</h1>
        <p class="lead" style="margin-top:20px">{intro}</p>
        <span class="pill-sample" style="margin-top:22px">Template text: to be reviewed by the practice before launch</span>
      </div>
    </section>
    <section class="section-tight"><div class="wrap"><div class="prose">{secs}</div></div></section>
"""
    return page(pid, title, intro[:155], body, photo, ptype="service")


LEGAL = [
    ("privacy", "Privacy policy", "Your privacy, <em>plainly</em>.", "How Asirah Ahmed Physiotherapy collects, uses and protects your personal information.",
     [("What we collect", ["For bookings: your name, phone number and, if you give it, email address. Health information is collected only at your session, by Asirah, and kept in your clinical record."]),
      ("How we use it", ["To manage appointments, send reminders you agree to, and provide treatment. Never for unrelated marketing without your consent."]),
      ("WhatsApp and email", ["Please never send health details by WhatsApp or email. These channels are used for times and places only."]),
      ("This website", ["This demo stores bookings and settings in your own browser (local storage). No tracking cookies are used."]),
      ("Your rights", ["You can ask to see, correct or delete your personal information. Contact asirahahmedphysiotherapy@gmail.com."])]),
    ("popia", "POPIA notice", "POPIA <em>notice</em>.", "How the practice meets the Protection of Personal Information Act (POPIA).",
     [("Responsible party", ["Asirah Ahmed Physiotherapy, 238 Lochner Road, Raslouw, Centurion, 0157."]),
      ("Purpose", ["Personal information is processed to provide physiotherapy, manage appointments, submit medical aid claims you ask for, and meet legal and HPCSA record-keeping duties."]),
      ("Minimum information", ["Only the information needed for each purpose is requested. Online forms ask for your name and contact number only."]),
      ("Consent", ["Forms on this site ask for explicit consent before your details are saved. You may withdraw consent at any time."]),
      ("Security", ["Clinical records are kept securely and only seen by the treating physiotherapist and staff who need them."]),
      ("Information Officer", ["Asirah Ahmed. Contact asirahahmedphysiotherapy@gmail.com. You may also lodge a complaint with the Information Regulator of South Africa."])]),
    ("terms", "Terms of use", "Terms of <em>use</em>.", "The terms that apply when you use this website and book online.",
     [("General information", ["Content on this site is general information, not a diagnosis or treatment advice. Book an assessment for advice about your own situation."]),
      ("Emergencies", ["This practice does not provide emergency care. In an emergency call 10177 or 112, or go to your nearest emergency unit."]),
      ("Bookings", ["Online bookings are requests until the practice confirms them. The cancellation policy will be shared when you book."]),
      ("Ask Physio", ["The assistant answers from the practice's own information. It cannot diagnose and does not replace a consultation."]),
      ("Demo", ["This is a demonstration website. Sample data shown in My Recovery and the Clinic Workspace is fictional."])]),
]


def my_recovery_page():
    body = hero("bands", ['<a href="index.html">Home</a>', '<span aria-current="page">My Recovery</span>'], "My Recovery · patient space",
                "Your plan, <em>between</em> visits.", "A private space for patients: today's exercises with demonstrations, your progress, session times and messages with the practice. Access is given after your assessment.",
                '<a class="btn btn-light" href="login.html">Sign in</a><a class="btn btn-glass" href="login.html?demo=patient">Try the demo</a>')
    feats = [("plan", "Today's exercises", "Your exercises for the day, with demonstrations, sets and reps, and a tick when you're done.", "band"),
             ("chart", "Progress", "How often you've done your plan and how your pain has changed over time.", "roller"),
             ("calendar", "Sessions", "Upcoming appointments, with reschedule and cancel in one tap.", "bright"),
             ("chat", "Messages", "Short messages with the practice about your plan. No emergencies, please.", "studio")]
    cards = "".join(f'<div class="svc rv"{(" data-d=" + chr(34) + str(round(i * .06, 2)) + chr(34)) if i else ""}><div class="ph" data-photo="{ph}"></div><div class="body"><span class="ico-badge" style="width:44px;height:44px"><i data-i="{ic}"></i></span><h3>{t}</h3><p>{d}</p></div></div>' for i, (ic, t, d, ph) in enumerate(feats))
    body += f"""
    <section class="section" aria-labelledby="mr1">
      <div class="wrap">
        <div class="sec-head split-head"><div><span class="eyebrow">Inside My Recovery</span><h2 id="mr1" class="h2" style="margin-top:18px">Four things, <em>one place</em>.</h2></div>
          <p class="lead">The demo opens with fictional sample data so you can try every part. <span class="pill-sample">Sample data, demo only</span></p></div>
        <div class="grid g4 mr-grid">{cards}</div>
      </div>
    </section>
    <section class="section alt" aria-labelledby="mr2">
      <div class="wrap split">
        <div><span class="eyebrow">Privacy</span><h2 id="mr2" class="h2" style="margin:18px 0 20px">Private by <em>design</em>.</h2>
          <p class="lead">Only you and the practice see your plan. Parents can manage a child's plan. You can ask for your information to be deleted at any time.</p>
          <div class="row" style="margin-top:26px"><a class="btn" href="login.html">Sign in to My Recovery</a><a class="link-arrow" href="popia.html">POPIA notice {ARROW}</a></div></div>
        <div class="ph r43 rv" data-photo="lounge"></div>
      </div>
    </section>
"""
    return page("my-recovery", "My Recovery patient space", "My Recovery is the private patient space of Asirah Ahmed Physiotherapy: exercises with demonstrations, progress, sessions and messages.", body, "bands")


def not_found():
    body = """    <section class="phero" data-photo="jacaranda" aria-labelledby="h1" style="min-height:100svh">
      <div class="wrap" data-enter>
        <span class="eyebrow">Error 404</span>
        <h1 id="h1" class="h1" style="margin-top:20px;max-width:14ch">This page has <em>moved on</em>.</h1>
        <p class="lead">The link may be old. Try the home page, or use Ask Physio.</p>
        <div class="row" style="margin-top:32px"><a class="btn btn-light" href="index.html">Go to the home page</a><button class="btn btn-glass" type="button" data-open-assistant>Ask Physio</button></div>
      </div>
    </section>
"""
    return page("404", "Page not found", "This page could not be found.", body, "jacaranda")


def main():
    out = {}
    for i, s in enumerate(SERVICES):
        out[s["id"] + ".html"] = service_page(s, i)
    out["services.html"] = services_page()
    out["about.html"] = about_page()
    out["first-visit.html"] = first_visit_page()
    out["faq.html"] = faq_page()
    out["articles.html"] = articles_page()
    for a in ARTICLES:
        out["article-" + a[0] + ".html"] = article_page(a)
    out["careers.html"] = careers_page()
    for pid, t, h1, intro, secs in LEGAL:
        out[pid + ".html"] = legal_page(pid, t, h1, intro, secs, "room")
    out["404.html"] = not_found()
    out["my-recovery.html"] = my_recovery_page()
    # home-visits.html has its own page (area checker), built separately; only generate it if missing
    skip = {"home-visits.html"} if os.path.exists(os.path.join(SITE, "home-visits.html")) else set()
    # about.html is hand-built (premium About page); only generate it if missing
    if os.path.exists(os.path.join(SITE, "about.html")):
        skip.add("about.html")
    # my-recovery.html is hand-built too; only generate it if missing
    if os.path.exists(os.path.join(SITE, "my-recovery.html")):
        skip.add("my-recovery.html")
    # services.html is hand-built too; only generate it if missing
    if os.path.exists(os.path.join(SITE, "services.html")):
        skip.add("services.html")
    for name, content in out.items():
        if name in skip:
            continue
        with open(os.path.join(SITE, name), "w") as f:
            f.write(content)
    pages = sorted(set(list(out.keys()) + ["index.html", "book.html", "contact.html", "body-map.html", "my-recovery.html", "login.html"]) - {"404.html"})
    base = "https://demo.pixelcode.co.za/asirahahmed/"
    with open(os.path.join(SITE, "sitemap.xml"), "w") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
                "".join(f"  <url><loc>{base}{p if p != 'index.html' else ''}</loc></url>\n" for p in pages) + "</urlset>\n")
    with open(os.path.join(SITE, "robots.txt"), "w") as f:
        f.write(f"User-agent: *\nDisallow: /asirahahmed/portal.html\nDisallow: /asirahahmed/workspace.html\nSitemap: {base}sitemap.xml\n")
    print("wrote", len(out), "pages")


if __name__ == "__main__":
    main()
