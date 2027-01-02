// Bold Overseas — custom sections added to the mirrored Framer template.
//  • Home:      "Your Gateway to World-Class Education" destination explorer + 6-step Success Path
//  • Services:  all five services (stacked cards) + 6-step Success Path
//  • Every page: footer contact block (address, phone, email, social), WhatsApp button,
//                enquiry forms sent to your endpoint / WhatsApp (never to Framer)
// Content comes from content/*.json via window.SITE and window.SITE_DATA (written by scripts/build.mjs).
(() => {
  "use strict";
  const SITE = window.SITE || {};
  const DATA = window.SITE_DATA || {};
  const C = SITE.contact || {};
  const page = () => location.pathname.replace(/\/+$/, "") || "/";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ------------------------------------------------------------ analytics bridge (single loader lives in /custom/analytics.js)
  const ANALYTICS = (window.BO_ANALYTICS = window.BO_ANALYTICS || { enabled: false, consentRequired: true, consentGranted: false });
  function trackEvent(eventName, params = {}, opts = {}) {
    if (typeof ANALYTICS.track === "function") return ANALYTICS.track(eventName, params, opts);
    return false;
  }

  /** el("div", {class: "x", onclick}, child, "text", [children]) */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v; // only used with our own static markup
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    if (tag === "a" && n.getAttribute("target") === "_blank" && !n.hasAttribute("rel")) n.setAttribute("rel", "noopener noreferrer");
    for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  }
  const heading = (title, highlight) => el("h2", { class: "bo-h2" }, title, " ", el("span", { class: "bo-mark" }, highlight));

  // ------------------------------------------------------------ destination explorer (interactive world map)
  // world-map.svg uses a Miller projection (84.1°N to 57.4°S): latitude/longitude -> % of the map
  const MAP = { top: 84.125, bottom: -57.375, west: -179.75, span: 360.5 };
  const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * Math.PI / 180));
  function toMap([lat, lng]) {
    const t = miller(MAP.top), b = miller(MAP.bottom);
    return { x: ((lng - MAP.west) / MAP.span) * 100, y: ((t - miller(lat)) / (t - b)) * 100 };
  }
  const posOf = (d) => (d.latLng ? toMap(d.latLng) : d.coordinates || { x: 50, y: 50 });
  function worldMap(list, onPick) {
    const ex = SITE.explorer || {};
    const home = { name: (ex.home && ex.home.name) || "Hyderabad", ...toMap((ex.home && ex.home.latLng) || [17.4, 78.5]) };
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "bo-map__arcs");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const arc = document.createElementNS(NS, "path");
    arc.setAttribute("class", "bo-map__arc");
    arc.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(arc);
    const pins = list.map((d) => el("button", {
      type: "button", class: "bo-pin", "data-slug": d.slug,
      style: `left:${posOf(d).x}%;top:${posOf(d).y}%`,
      "aria-label": `Show ${d.name}`,
      onclick: () => onPick(d),
    }, el("span", { class: "bo-pin__dot" }), el("span", { class: "bo-pin__label" }, el("img", { src: d.flag, alt: "", width: 18, height: 12 }), d.name)));
    const canvas = el("div", { class: "bo-map__canvas" },
      el("img", { class: "bo-map__land", src: "/images/world-map.svg?v=2", alt: "", loading: "lazy", decoding: "async" }),
      svg,
      el("span", { class: "bo-pin bo-pin--home", style: `left:${home.x}%;top:${home.y}%` },
        el("span", { class: "bo-pin__dot" }), el("span", { class: "bo-pin__label" }, "You are here · ", home.name)),
      pins);
    const scroller = el("div", { class: "bo-map__scroll", tabindex: "-1" }, canvas);
    const legend = el("p", { class: "bo-map__legend" }, el("span", { class: "bo-map__key" }), ex.mapHint || "Tap a pin to explore a destination");
    const wrap = el("div", { class: "bo-map bo-reveal" }, scroller, legend);
    wrap.update = (d) => {
      for (const p of pins) p.classList.toggle("is-active", p.dataset.slug === d.slug);
      const { x: x2, y: y2 } = posOf(d), x1 = home.x, y1 = home.y;
      const lift = Math.max(6, Math.hypot(x2 - x1, (y2 - y1) * 2) * 0.35);
      arc.setAttribute("d", `M${x1},${y1} Q${(x1 + x2) / 2},${Math.min(y1, y2) - lift} ${x2},${y2}`);
      arc.classList.remove("is-drawn"); void arc.getBoundingClientRect(); arc.classList.add("is-drawn");
      // on phones the map is wider than the screen: bring the chosen country into view
      if (scroller.scrollWidth > scroller.clientWidth + 4) {
        const target = (x2 / 100) * scroller.scrollWidth - scroller.clientWidth / 2;
        scroller.scrollTo({ left: Math.max(0, target), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    };
    return wrap;
  }

  function explorer(opts = {}) {
    const list = DATA.destinations || [];
    if (!list.length) return null;
    const ex = SITE.explorer || {};
    const wanted = new URLSearchParams(location.search).get("country");
    let current = list.find((d) => d.name === wanted) || list[0];
    const chips = el("div", { class: "bo-chips", role: "tablist", "aria-label": "Study destinations" });
    const panel = el("div", { class: "bo-dest", role: "tabpanel", "aria-live": "polite" });
    const map = worldMap(list, (d) => { current = d; render(true); });

    function render(fromUser) {
      const d = current;
      const block = (title, body, wide) => el("div", { class: "bo-dest__block" + (wide ? " bo-dest__block--wide" : "") }, el("h4", {}, title), body);
      const tags = (arr) => el("ul", { class: "bo-tags" }, (arr || []).map((t) => el("li", {}, t)));
      panel.replaceChildren(
        el("div", { class: "bo-dest__media" },
          el("img", { class: "bo-dest__photo", src: (d.image || "").replace(/\.jpg$/i, ".webp"), alt: d.name, loading: "lazy", decoding: "async" }),
          el("div", { class: "bo-dest__title" },
            el("img", { src: d.flag, alt: "", width: 44, height: 30 }),
            el("h3", {}, d.name),
            el("p", {}, ex.kicker || "Study destination"),
            el("ul", { class: "bo-dest__adv", "aria-label": `Student advantages in ${d.name}` }, (d.advantages || []).map((a) => el("li", {}, a))))),
        el("div", { class: "bo-dest__body bo-fade" },
          block("Overview", el("p", {}, d.overview), true),
          block("Popular courses", tags(d.courses)),
          block("Scholarships", tags(d.scholarships)),
          block("Work rights", el("p", {}, d.workRights)),
          block("Intakes", tags(d.intakes)),
          block("Career opportunities", tags(d.careerOpportunities), true),
          el("div", { class: "bo-dest__block bo-dest__block--wide bo-dest__visa" }, el("h4", {}, "Bold Overseas visa support"), el("p", {}, d.visaSupport)),
          el("div", { class: "bo-dest__cta" },
            el("a", { class: "bo-btn", href: `/destinations/${d.slug}` }, `Full ${d.name} guide`),
            el("a", { class: "bo-btn bo-btn--dark", href: `/book-consultation?country=${encodeURIComponent(d.name)}` }, ex.cta || "Connect with our experts"),
            C.whatsapp ? el("a", { class: "bo-btn bo-btn--dark", href: `${C.whatsapp}?text=${encodeURIComponent(`Hi Bold Overseas, I'd like to know more about studying in ${d.name}.`)}`, target: "_blank", rel: "noopener" }, "WhatsApp us") : null)));
      for (const c of chips.children) {
        const on = c.dataset.slug === d.slug;
        c.setAttribute("aria-selected", String(on));
        // keep the chosen country's button in view in the swipeable row (without moving the page)
        if (on && chips.scrollWidth > chips.clientWidth + 4) chips.scrollTo({ left: c.offsetLeft - (chips.clientWidth - c.offsetWidth) / 2, behavior: fromUser ? "smooth" : "auto" });
      }
      map.update(d);
    }
    list.forEach((d) => {
      chips.append(el("button", {
        class: "bo-chip", type: "button", role: "tab", "data-slug": d.slug, "aria-selected": String(d === current),
        onclick: () => { current = d; render(true); },
        onkeydown: (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          const btns = [...chips.children], at = btns.indexOf(e.currentTarget);
          const next = btns[(at + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length];
          next.focus(); next.click();
        },
      }, el("img", { src: d.flag, alt: "", width: 28, height: 20 }), d.name));
    });
    // draw once the section is on screen, so the arc animation is seen
    setTimeout(() => render(false), 0);
    return el("section", { id: "destinations", class: "bo-section bo-explorer", "data-bo": "explorer" },
      el("div", { class: "bo-wrap" },
        opts.noHead ? null : el("div", { class: "bo-explorer__head bo-reveal" },
          el("div", {},
            el("p", { class: "bo-label" }, ex.label || "Interactive destination explorer"),
            heading(ex.title || "Your gateway to", ex.highlight || "world-class education.")),
          el("p", { class: "bo-explorer__note" }, ex.intro || "Click on any country to explore programs, scholarships, and career opportunities. Your journey from India to the world starts here.")),
        map, chips, panel));
  }

  // ------------------------------------------------------------ pages from the original site
  const P = DATA.pages || {};
  const HERO_BG = "/_ext/framerusercontent.com/images/MOB2bpL83p5PqAYoGYoe2HDtJY.jpg";
  function pageHero({ label, title, highlight, intro }) {
    return el("section", { class: "bo-section bo-hero", "data-bo": "hero", style: `--bo-hero:url("${HERO_BG}")` },
      el("div", { class: "bo-wrap bo-center" },
        el("p", { class: "bo-label bo-label--glass" }, label),
        el("h1", { class: "bo-h1" }, title, " ", el("span", { class: "bo-mark" }, highlight)),
        intro ? el("p", { class: "bo-lead bo-lead--light" }, intro) : null));
  }

  function compareSection() {
    const p = P.destinations || {};
    const list = (DATA.destinations || []).filter((d) => d.compare);
    if (!list.length) return null;
    const row = (k, v) => el("div", { class: "bo-cmp__row" }, el("dt", {}, k), el("dd", {}, v));
    return el("section", { class: "bo-section bo-compare", "data-bo": "compare" },
      el("div", { class: "bo-wrap" },
        el("div", { class: "bo-center bo-reveal" },
          el("p", { class: "bo-label" }, p.compareLabel || "Compare top destinations"),
          heading(p.compareTitle || "Find your", p.compareHighlight || "perfect fit."),
          el("p", { class: "bo-lead" }, p.compareIntro)),
        el("ul", { class: "bo-cmp" }, list.map((d) => el("li", { class: "bo-cmp__card bo-reveal" },
          el("div", { class: "bo-cmp__media" }, el("img", { src: (d.image || "").replace(/\.jpg$/i, ".webp"), alt: d.name, loading: "lazy", decoding: "async" }),
            el("div", { class: "bo-cmp__name" }, el("img", { src: d.flag, alt: "", width: 30, height: 20 }), el("h3", {}, d.name))),
          el("dl", { class: "bo-cmp__rows" },
            row("Avg. tuition", d.compare.tuition), row("Visa type", d.compare.visaType),
            row("Work rights", d.compare.workRights), row("Main intakes", d.compare.intakes)),
          el("a", { class: "bo-btn bo-btn--block", href: `/book-consultation?country=${encodeURIComponent(d.name)}` }, "Get guidance"))))));
  }

  function resourcesSections() {
    const R = DATA.resources || {};
    const out = [];
    const dialog = el("dialog", { class: "bo-dialog", "aria-label": "Guide" });
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    const openGuide = (g) => {
      dialog.replaceChildren(el("article", { class: "bo-dialog__body" },
        el("button", { type: "button", class: "bo-dialog__close", "aria-label": "Close", onclick: () => dialog.close() }, "×"),
        el("p", { class: "bo-label" }, `${g.category} · ${g.readTime}`),
        el("h2", { class: "bo-dialog__title" }, g.title),
        el("p", { class: "bo-lead" }, g.excerpt),
        (g.content || []).map((s) => [el("h3", {}, s.heading), el("p", {}, s.body)]),
        el("div", { class: "bo-dialog__cta" }, el("a", { class: "bo-btn", href: "/book-consultation" }, "Book a free consultation"))));
      dialog.showModal();
      trackEvent("resource_interaction", { action: "open_featured_guide", category: String(g.category || "") });
    };
    if (R.featured && R.featured.length) out.push(el("section", { class: "bo-section bo-featured", "data-bo": "featured" },
      el("div", { class: "bo-wrap" },
        el("div", { class: "bo-reveal" }, el("p", { class: "bo-label" }, "Featured articles"), heading("Guides worth", "reading first."),
          el("p", { class: "bo-lead" }, "Click any article to read the full guide.")),
        el("ul", { class: "bo-guides" }, R.featured.map((g, i) => el("li", { class: "bo-reveal" },
          el("button", { type: "button", class: "bo-guide", onclick: () => openGuide(g) },
            el("span", { class: "bo-guide__num" }, String(i + 1).padStart(2, "0")),
            el("span", { class: "bo-guide__meta" }, `${g.category} · ${g.readTime}`),
            el("span", { class: "bo-guide__title" }, g.title),
            el("span", { class: "bo-guide__text" }, g.excerpt),
            el("span", { class: "bo-guide__more" }, "Read full article →"))))),
        dialog)));
    if (R.library && R.library.length) {
      const search = el("input", { type: "search", class: "bo-input", placeholder: "Search guides, visas, scholarships…", "aria-label": "Search resources" });
      const tabs = el("div", { class: "bo-chips bo-chips--tight", role: "tablist", "aria-label": "Resource categories" });
      const grid = el("div", { class: "bo-lib" });
      let cat = "all";
      const draw = () => {
        const q = search.value.trim().toLowerCase();
        const groups = R.library.filter((c) => cat === "all" || c.id === cat).map((c) => {
          const items = c.resources.filter((r) => !q || [r.title, r.description, ...(r.tags || [])].join(" ").toLowerCase().includes(q));
          return items.length ? el("div", { class: "bo-lib__group" }, el("h3", {}, c.title), el("ul", {}, items.map((r) =>
            el("li", { class: "bo-lib__item" },
              el("p", { class: "bo-lib__time" }, r.readTime),
              el("p", { class: "bo-lib__title" }, r.title),
              el("p", { class: "bo-lib__text" }, r.description),
              el("ul", { class: "bo-tags" }, (r.tags || []).map((t) => el("li", {}, t))))))) : null;
        }).filter(Boolean);
        grid.replaceChildren(...(groups.length ? groups : [el("p", { class: "bo-lib__empty" }, "No guides match that search. ", el("a", { href: "/book-consultation" }, "Ask our experts instead."))]));
      };
      const tab = (id, label) => el("button", { type: "button", class: "bo-chip", role: "tab", "aria-selected": String(id === cat),
        onclick: (e) => { cat = id; for (const b of tabs.children) b.setAttribute("aria-selected", String(b === e.currentTarget)); draw(); } }, label);
      tabs.append(tab("all", "All resources"), ...R.library.map((c) => tab(c.id, c.title)));
      search.addEventListener("input", draw);
      draw();
      out.push(el("section", { class: "bo-section bo-library", "data-bo": "library" },
        el("div", { class: "bo-wrap" },
          el("div", { class: "bo-library__head bo-reveal" }, el("div", {}, el("p", { class: "bo-label" }, "All resources"), heading("The study abroad", "library.")), search),
          tabs, grid)));
    }
    return out;
  }

  function bookSections() {
    const b = P.book || {};
    const wanted = new URLSearchParams(location.search).get("country");
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const field = (label, input) => el("label", { class: "bo-field" }, el("span", {}, label, " ", el("b", { "aria-hidden": "true" }, "*")), input);
    return [el("section", { class: "bo-section bo-book", "data-bo": "book" },
      el("div", { class: "bo-wrap bo-book__grid" },
        el("div", { class: "bo-book__info bo-reveal" },
          el("p", { class: "bo-label" }, b.cardTitle || "Personal consultation"),
          el("h2", { class: "bo-book__title" }, b.cardTitle || "Personal consultation"),
          el("p", { class: "bo-lead" }, b.cardText),
          el("ul", { class: "bo-book__stats" },
            el("li", {}, el("b", {}, "1:1"), "Personal counselling"),
            el("li", {}, el("b", {}, "Full"), "Visa doc support"),
            el("li", {}, el("b", {}, "12"), "Destination guides")),
          el("div", { class: "bo-book__actions" },
            el("a", { class: "bo-btn bo-btn--dark", href: C.phoneHref }, "Call us"),
            C.whatsapp ? el("a", { class: "bo-btn bo-btn--wa", href: C.whatsapp, target: "_blank", rel: "noopener" }, "WhatsApp us") : null)),
        el("div", { class: "bo-book__form bo-reveal" },
          el("h3", {}, b.formTitle || "Schedule your consultation"),
          bookingWidget(),
          (SITE.calendly && SITE.calendly.url) ? el("p", { class: "bo-bk__alt" }, "Prefer Calendly? ", el("a", { href: SITE.calendly.url.split("?")[0], target: "_blank", rel: "noopener" }, "Open Calendly →")) : null)))];
  }

  // ------------------------------------------------------------ booking form (our own UI; books on Calendly through /api/booking.php)
  const BOOK_API = "/api/booking.php";
  const TZ = (() => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"; return z === "Asia/Calcutta" ? "Asia/Kolkata" : z; } catch { return "Asia/Kolkata"; } })();
  const fmt = (d, o) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...o }).format(d);
  const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const tzName = (() => { try { return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, timeZoneName: "short" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName").value; } catch { return TZ; } })();
  let slotsReq = null;
  const loadSlots = (fresh) => {
    if (!slotsReq || fresh) slotsReq = fetch(BOOK_API, { headers: { accept: "application/json" } }).then((r) => (r.ok ? r.json() : { configured: false })).catch(() => ({ configured: false }));
    return slotsReq;
  };
  // no Calendly key on the server yet: offer the usual office hours and send the request by WhatsApp / form endpoint
  function officeHours() {
    const hours = ((P.book && P.book.times) || ["10:00 AM", "11:00 AM", "12:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"])
      .map((t) => /(\d+):(\d+)\s*(AM|PM)/i.exec(t)).filter(Boolean).map((m) => [(+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0), +m[2]]);
    const out = [];
    for (let i = 1, n = 0; n < 12 && i < 30; i++) {
      const day = new Date(Date.now() + 5.5 * 3600e3 + i * 86400e3); // calendar day in India
      if (day.getUTCDay() === 0) continue; // closed on Sundays
      n++;
      for (const [h, m] of hours) out.push(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m) - 5.5 * 3600e3).toISOString());
    }
    return out;
  }

  function bookingWidget({ compact = false, onDone } = {}) {
    const wanted = new URLSearchParams(location.search).get("country");
    const st = { configured: false, byDay: new Map(), day: null, slot: null };
    const days = el("div", { class: "bo-bk__days", role: "group", "aria-label": "Choose a day" });
    const times = el("div", { class: "bo-bk__times", role: "group", "aria-label": "Choose a time" });
    const status = el("p", { class: "bo-bk__status", role: "status" }, "Loading available times…");
    const picked = el("p", { class: "bo-bk__picked", "aria-live": "polite" });
    const submit = el("button", { class: "bo-btn bo-btn--block", type: "submit", disabled: true }, "Confirm booking");
    const field = (label, input, req) => el("label", { class: "bo-field" }, el("span", {}, label, req ? [" ", el("b", { "aria-hidden": "true" }, "*")] : null), input);
    const step = (n, title, body, extra) => el("div", { class: "bo-bk__step" }, el("p", { class: "bo-bk__label" }, el("span", {}, n), title, extra || null), body);
    const form = el("form", { class: "bo-bk" + (compact ? " bo-bk--compact" : ""), method: "post", "data-bo-booking": "" },
      step("1", "Pick a day", days),
      step("2", "Pick a time", times, el("small", {}, " (" + tzName + ")")),
      step("3", "Your details", el("div", { class: "bo-bk__details" },
        el("div", { class: "bo-field-row" },
          field("Full name", el("input", { class: "bo-input", name: "name", required: true, autocomplete: "name", placeholder: "Your full name" }), true),
          field("Email", el("input", { class: "bo-input", type: "email", name: "email", required: true, autocomplete: "email", placeholder: "you@example.com" }), true)),
        el("div", { class: "bo-field-row" },
          field("Mobile", el("input", { class: "bo-input", type: "tel", name: "phone", required: true, autocomplete: "tel", inputmode: "tel", pattern: "[0-9+ ()-]{7,}", placeholder: "+91 98765 43210" }), true),
          field("Destination", el("select", { class: "bo-input", name: "destination" },
            el("option", { value: "" }, "Select a country"),
            (DATA.destinations || []).map((d) => el("option", { value: d.name, selected: d.name === wanted }, d.name)),
            el("option", { value: "Not sure yet" }, "Not sure yet")))),
        compact ? null : field("Anything we should know?", el("textarea", { class: "bo-input", name: "message", rows: 3, placeholder: "Course, intake, budget or questions (optional)" })),
        el("label", { class: "bo-bk__hp", "aria-hidden": "true" }, "Website", el("input", { name: "website", tabindex: "-1", autocomplete: "off" })))),
      picked, submit, status);

    const whenText = () => {
      if (!st.slot) return "";
      const d = new Date(st.slot);
      return fmt(d, { weekday: "long", day: "numeric", month: "long" }) + " at " + fmt(d, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase() + " (" + tzName + ")";
    };
    function update() {
      submit.disabled = !st.slot;
      submit.textContent = st.configured ? "Confirm booking" : "Request consultation";
      picked.textContent = st.slot
        ? (st.configured ? "Your consultation: " : "Preferred time (pending confirmation): ") + whenText() + " · 30 min"
        : "";
    }
    function renderDays() {
      days.replaceChildren(...[...st.byDay.keys()].map((k) => {
        const d = new Date(st.byDay.get(k)[0]);
        return el("button", { type: "button", class: "bo-bk__day" + (k === st.day ? " is-on" : ""), "aria-pressed": String(k === st.day), "aria-label": fmt(d, { weekday: "long", day: "numeric", month: "long" }),
          onclick: () => { st.day = k; st.slot = null; renderDays(); renderTimes(); } },
          el("small", {}, fmt(d, { weekday: "short" })), el("b", {}, fmt(d, { day: "numeric" })), el("small", {}, fmt(d, { month: "short" })));
      }));
    }
    function renderTimes() {
      const list = st.byDay.get(st.day) || [];
      times.replaceChildren(...list.map((s) => el("button", { type: "button", class: "bo-bk__time" + (s === st.slot ? " is-on" : ""), "aria-pressed": String(s === st.slot),
        onclick: () => { st.slot = s; renderTimes(); } }, fmt(new Date(s), { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase())));
      update();
    }
    async function load(fresh) {
      status.textContent = "Loading available times…";
      const data = await loadSlots(fresh);
      st.configured = !!data.configured;
      const soon = Date.now() + 30 * 60e3;
      st.byDay = new Map();
      for (const s of (st.configured ? data.slots || [] : officeHours())) {
        if (new Date(s).getTime() < soon) continue;
        const k = dayKey(new Date(s));
        if (!st.byDay.has(k)) { if (st.byDay.size >= 14) break; st.byDay.set(k, []); }
        st.byDay.get(k).push(s);
      }
      if (!st.byDay.has(st.day)) st.day = st.byDay.keys().next().value || null;
      st.slot = null;
      status.textContent = !st.byDay.size
        ? "No open times right now. Please call " + C.phone + " or WhatsApp us."
        : st.configured
          ? ""
          : "Online calendar booking is not active yet. Submitting sends a consultation request — not a confirmed slot. Our team will confirm your time by phone, email, or WhatsApp.";
      renderDays(); renderTimes();
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!st.slot) { status.textContent = "Please pick a day and time first."; return; }
      if (!form.reportValidity()) return;
      const f = Object.fromEntries(new FormData(form));
      const when = whenText();
      if (!st.configured) { // no Calendly key yet: send the request instead
        sendEnquiry({ "Consultation request (pending confirmation)": when, Name: f.name, Email: f.email, Mobile: f.phone, Destination: f.destination || "-", ...(f.message ? { Message: f.message } : {}), Page: location.pathname }, form, { leadSource: "booking_request_fallback", destination: f.destination, submitBtn: submit, idleText: "Request consultation" });
        return;
      }
      if (form.dataset.boSubmitting === "1") return;
      form.dataset.boSubmitting = "1";
      submit.disabled = true; submit.textContent = "Booking…"; status.textContent = "";
      try {
        const r = await fetch(BOOK_API, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ start_time: st.slot, name: f.name, email: f.email, phone: f.phone, destination: f.destination || "", message: f.message || "", timezone: TZ, website: f.website || "" }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          const bk = j.booking || {};
          const dlIcs = () => {
            if (!bk.ics_text) return;
            const blob = new Blob([bk.ics_text], { type: "text/calendar;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = el("a", { href: url, download: `bold-overseas-${bk.id || "consultation"}.ics` });
            document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          };
          const waConfirm = C.whatsapp ? `${C.whatsapp}?text=${encodeURIComponent(`Hi Bold Overseas! I just booked a free consultation (${bk.id || ""}) for ${when}. Name: ${f.name}`)}` : "";
          form.replaceChildren(el("div", { class: "bo-bk__done", role: "status", "data-clarity-mask": "true" },
            el("span", { class: "bo-bk__tick", "aria-hidden": "true" }, "✓"),
            el("h3", {}, "You're booked!"),
            el("p", { class: "bo-bk__when" }, bk.display_when || when),
            bk.id ? el("p", { class: "bo-small" }, `Ref: ${bk.id} · Free 30-min consultation`) : null,
            el("p", { class: "bo-small" }, `Our team has been notified immediately and will confirm on ${f.phone} / ${f.email}.`),
            el("div", { class: "bo-bk__done-acts" },
              bk.gcal_url ? el("a", { class: "bo-btn bo-btn--dark", href: bk.gcal_url, target: "_blank", rel: "noopener" }, "Add to Google Calendar") : null,
              bk.ics_text ? el("button", { class: "bo-btn bo-btn--outline", type: "button", onclick: dlIcs }, "Download .ics") : null,
              waConfirm ? el("a", { class: "bo-btn bo-btn--wa", href: waConfirm, target: "_blank", rel: "noopener" }, "WhatsApp us") : null)));
          try { sessionStorage.setItem("bo-cal-seen", "1"); } catch { /* ignore */ }
          if (!f.website) {
            const safeDest = typeof ANALYTICS.sanitizeDestination === "function" ? ANALYTICS.sanitizeDestination(f.destination) : "unspecified";
            trackEvent("consultation_booking_success", { destination: safeDest, booking_mode: j.mode || "self_hosted" }, { onceKey: `booking:${st.slot}` });
          }
          if (onDone) onDone();
          return;
        }
        if (r.status === 409) { await load(true); status.textContent = "Sorry, that time was just taken. Please pick another one."; }
        else status.textContent = "We couldn't book that online just now. Please call " + C.phone + " or WhatsApp us.";
      } catch {
        status.textContent = "We couldn't reach the booking service. Please call " + C.phone + " or WhatsApp us.";
      } finally {
        delete form.dataset.boSubmitting;
      }
      submit.textContent = st.configured ? "Confirm booking" : "Request consultation";
      update();
    });
    load();
    return form;
  }

  function calendlyEmbed(rawUrl, compact = false) {
    const clean = (rawUrl || "https://calendly.com/boldoverseas9/30min").split("?")[0];
    const host = encodeURIComponent(location.hostname || "www.boldoverseas.com");
    const src = `${clean}?embed_domain=${host}&embed_type=Inline&hide_gdpr_banner=1&primary_color=0b3b7a`;
    return el("div", { class: "bo-cal__embed" },
      el("iframe", {
        class: "bo-cal__frame" + (compact ? " bo-cal__frame--compact" : ""),
        src,
        style: "display:block;width:100%;min-width:100%;border:0;",
        title: "Book a free 30-minute consultation with Bold Overseas",
        loading: "eager",
        referrerpolicy: "strict-origin-when-cross-origin",
        allow: "clipboard-write",
      }),
      el("p", { class: "bo-small", style: "text-align:center;margin:10px 0 0" },
        "Calendar not loading? ",
        el("a", { href: clean, target: "_blank", rel: "noopener", style: "color:var(--bo-navy);font-weight:700" }, "Open Calendly directly →")));
  }

  function calendlySection() {
    const c = P.contact || {};
    const calUrl = SITE.calendly && SITE.calendly.url;
    return el("section", { id: "schedule", class: "bo-section bo-cal", "data-bo": "schedule" },
      el("div", { class: "bo-wrap bo-cal__grid" },
        el("div", { class: "bo-reveal" },
          el("p", { class: "bo-label" }, c.scheduleLabel || "Book a consultation"),
          heading(c.scheduleTitle || "Connect with", c.scheduleHighlight || "our experts."),
          el("p", { class: "bo-lead" }, c.scheduleText),
          el("ul", { class: "bo-cal__points" }, (c.schedulePoints || ["Free 30-minute one-on-one Google Meet call", "Country, course and university shortlist", "Visa and funding questions answered"]).map((t) => el("li", {}, t)))),
        el("div", { class: "bo-cal__card bo-reveal" },
          el("div", { class: "bo-bk-card" },
            el("h3", {}, "Schedule your consultation"),
            bookingWidget(),
            calUrl ? el("p", { class: "bo-bk__alt" }, "Prefer Calendly? ", el("a", { href: calUrl.split("?")[0], target: "_blank", rel: "noopener" }, "Open Calendly →")) : null))));
  }
  function calendlyPopup() {
    const cfg = SITE.calendly || {};
    const delay = Number(cfg.popupDelaySeconds ?? 7);
    if (!delay) return;
    setTimeout(() => {
      try { if (sessionStorage.getItem("bo-cal-seen")) return; } catch { /* storage blocked: show once per page load */ }
      if (["/contact", "/book-consultation"].includes(page()) || $(".bo-calpop") || $("dialog[open]")) return;
      const dlg = el("dialog", { class: "bo-calpop", "aria-labelledby": "bo-calpop-title" },
        el("div", { class: "bo-calpop__head" },
          el("h2", { id: "bo-calpop-title" }, cfg.popupTitle || "Book a Consultation"),
          el("p", {}, cfg.popupText || "Connect with our experts to plan your global future."),
          el("button", { class: "bo-calpop__close", type: "button", "aria-label": "Close", onclick: () => dlg.close() }, "×")),
        el("div", { class: "bo-calpop__body" }, bookingWidget({ compact: true })),
        el("p", { class: "bo-calpop__foot" }, "Prefer to talk now? ",
          el("a", { href: C.phoneHref }, C.phone),
          C.whatsapp ? [" · ", el("a", { href: C.whatsapp, target: "_blank", rel: "noopener" }, "WhatsApp us")] : null));
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener("close", () => setTimeout(() => dlg.remove(), 50));
      document.body.append(dlg);
      try { sessionStorage.setItem("bo-cal-seen", "1"); } catch { /* ignore */ }
      dlg.showModal();
    }, delay * 1000);
  }

  // ------------------------------------------------------------ contact page (like boldoverseas.com/contact, in this site's style)
  const IC = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  };
  function contactSections() {
    const c = P.contact || {};
    const field = (label, input, req) => el("label", { class: "bo-field" }, el("span", {}, label, req ? [" ", el("b", { "aria-hidden": "true" }, "*")] : null), input);
    const form = el("form", { class: "bo-cform", method: "post", "data-bo-form": "contact" },
      el("div", { class: "bo-field-row" },
        field("Full name", el("input", { class: "bo-input", name: "Name", autocomplete: "name", required: true, placeholder: "Your full name" }), true),
        field("Email address", el("input", { class: "bo-input", type: "email", name: "Email", autocomplete: "email", required: true, placeholder: "you@example.com" }), true)),
      el("div", { class: "bo-field-row" },
        field("Phone number", el("input", { class: "bo-input", type: "tel", name: "Phone", autocomplete: "tel", required: true, placeholder: "+91 98765 43210" }), true),
        field("Preferred destination", el("select", { class: "bo-input", name: "Destination" },
          el("option", { value: "" }, "Select a country"),
          (DATA.destinations || []).map((d) => el("option", { value: d.name }, d.name)),
          el("option", { value: "Other" }, "Other")))),
      field("Your message", el("textarea", { class: "bo-input", name: "Message", rows: 5, placeholder: "Your course, intake and any questions" })),
      el("button", { class: "bo-btn bo-btn--block", type: "submit" }, "Send message"));
    const item = (icon, label, body) => el("div", { class: "bo-cinfo__item" }, el("span", { class: "bo-cinfo__icon", html: icon }), el("div", {}, el("h4", {}, label), body));
    const info = el("div", { class: "bo-cinfo bo-reveal" },
      el("h3", {}, c.officeTitle || "Office details"),
      item(IC.pin, "Address", el("a", { href: C.mapUrl, target: "_blank", rel: "noopener" }, (C.addressLines || []).map((l, i) => [i ? el("br") : null, l]))),
      item(IC.phone, "Phone", el("a", { href: C.phoneHref }, C.phone)),
      item(IC.mail, "Email", el("a", { href: "mailto:" + C.email }, C.email)),
      el("div", { class: "bo-cinfo__actions" },
        C.whatsapp ? el("a", { class: "bo-btn bo-btn--wa", href: C.whatsapp, target: "_blank", rel: "noopener" }, el("span", { class: "bo-ico", html: ICONS.whatsapp }), "WhatsApp") : null,
        el("a", { class: "bo-btn bo-btn--light", href: C.phoneHref }, el("span", { class: "bo-ico bo-ico--line", html: IC.phone }), "Call now")));
    const map = C.mapEmbed ? el("div", { class: "bo-cmap bo-reveal" },
      el("iframe", { src: C.mapEmbed, title: "Bold Overseas office location", loading: "lazy", referrerpolicy: "strict-origin-when-cross-origin", allowfullscreen: true })) : null;
    return [
      el("section", { class: "bo-section bo-contact", "data-bo": "contact" },
        el("div", { class: "bo-wrap bo-contact__grid" },
          el("div", { class: "bo-cform-card bo-reveal" }, el("h3", {}, c.formTitle || "Send us a message"), c.formText ? el("p", { class: "bo-cform-card__text" }, c.formText) : null, form),
          el("div", { class: "bo-contact__side" }, info, map))),
      calendlySection()];
  }

  // ------------------------------------------------------------ founder / CEO (Home after About, and /about)
  // Like the template's story section: the photo stage stays pinned while the big quote scrolls over it
  // and lights up word by word as it passes the reading line; the photo slides in and drifts slowly.
  function ceoSection() {
    const c = P.ceo;
    if (!c || !c.quote) return null;
    const words = ("“" + c.quote + "”").split(/\s+/).map((w) => el("span", { class: "bo-ceo__w" }, w + " "));
    const quote = el("blockquote", { class: "bo-ceo__quote" }, words);
    const img = el("img", { src: c.photo, alt: c.name + ", " + c.role, width: 802, height: 1200, decoding: "async" });
    const photo = el("figure", { class: "bo-ceo__photo" }, img);
    const sec = el("section", { class: "bo-section bo-ceo", "data-bo": "ceo" },
      el("div", { class: "bo-ceo__stage" }, photo),
      el("div", { class: "bo-ceo__content" },
        el("div", { class: "bo-ceo__wrap" },
          el("div", { class: "bo-ceo__text" },
            el("ul", { class: "bo-ceo__tags" }, (c.tags || []).map((t) => el("li", {}, t))),
            el("div", { class: "bo-ceo__body" },
              quote,
              el("p", { class: "bo-ceo__who" }, el("b", {}, c.name), " — ", c.role),
              c.cta ? el("a", { class: "bo-btn bo-btn--light", href: c.cta.href }, c.cta.text) : null)))));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    function update() {
      raf = 0;
      if (!sec.isConnected) return;
      const r = sec.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom < -vh || r.top > vh * 2) return;
      const enter = Math.min(1, Math.max(0, (vh - r.top) / vh)); // 0 -> 1 while the section scrolls in
      const through = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh))); // 0 -> 1 while pinned
      if (reduce.matches) { img.style.transform = ""; photo.style.opacity = "1"; }
      else {
        const e = 1 - Math.pow(1 - enter, 3);
        img.style.transform = "translate3d(" + ((1 - e) * 90).toFixed(1) + "px," + (through * -3).toFixed(2) + "%,0) scale(" + (1.1 - e * 0.1 + through * 0.03).toFixed(4) + ")";
        photo.style.opacity = (0.1 + e * 0.9).toFixed(3);
      }
      const line = vh * 0.64;
      for (const w of words) w.classList.toggle("is-lit", reduce.matches || w.getBoundingClientRect().top < line);
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    setTimeout(update, 60);
    return sec;
  }

  // extra pages are served from the template's 404 frame (header + footer), with these sections
  const EXTRA = {
    // same sections as the original boldoverseas.com/destinations: hero, explorer, compare
    "/destinations": () => [pageHero({ label: "Destinations", ...(P.destinations || {}) }), explorer({ noHead: false }), compareSection()],
    "/resources": () => [pageHero({ label: "Resources", title: (DATA.resources || {}).title, highlight: (DATA.resources || {}).highlight, intro: (DATA.resources || {}).intro }), ...resourcesSections()],
    "/book-consultation": () => [pageHero({ label: (P.book || {}).label || "Book a consultation", title: (P.book || {}).title, highlight: (P.book || {}).highlight, intro: (P.book || {}).intro }), ...bookSections()],
  };
  const TITLES = { "/destinations": (P.destinations || {}).metaTitle, "/resources": (P.resources || {}).metaTitle, "/book-consultation": (P.book || {}).metaTitle };

  // extra menu links (Stories, Destinations, Resources), cloned from the template's own links so they look identical
  function addNavLinks() {
    const items = (P.nav || []).slice();
    if (!items.some((i) => i.href === "/stories")) {
      items.unshift({ after: "Destinations", text: "Stories", href: "/stories" });
    }
    // First remove stale clones once Framer hydrates native links (prevents duplicate Destinations/Stories on /stories)
    for (const cloneBox of $$("[data-bo-nav]")) {
      const label = (cloneBox.dataset.boNav || "").toLowerCase();
      const navRoot = cloneBox.closest("nav") || cloneBox.parentElement;
      if (!navRoot) continue;
      const hasNative = [...navRoot.querySelectorAll("a:not([data-bo-nav-clone])")].some(
        (el) => el.textContent.trim().toLowerCase() === label
      );
      if (hasNative) cloneBox.remove();
    }
    // Also remove duplicate clones with identical label inside the same navRoot
    for (const navRoot of $$("nav, [data-framer-name*='Menu']")) {
      const seen = new Set();
      for (const cloneBox of navRoot.querySelectorAll("[data-bo-nav]")) {
        const key = (cloneBox.dataset.boNav || "").toLowerCase();
        if (seen.has(key)) cloneBox.remove();
        else seen.add(key);
      }
    }
    for (const item of items) {
      for (const a of $$("nav a, a[data-framer-name*='Menu'], [data-framer-name*='Menu'] a")) {
        if (a.textContent.trim() !== item.after) continue;
        if (a.hasAttribute("data-bo-nav-clone")) continue; // never clone off another clone
        const navRoot = a.closest("nav") || a.parentElement?.parentElement;
        if (navRoot && navRoot.querySelector(`[data-bo-nav="${item.text}"]`)) continue;
        if (navRoot) {
          const alreadyThere = [...navRoot.querySelectorAll("a:not([data-bo-nav-clone])")].some((el) => {
            if (el.textContent.trim().toLowerCase() === item.text.toLowerCase()) return true;
            try {
              const href = el.getAttribute("href") || "";
              return href && new URL(href, location.href).pathname.replace(/\/+$/, "") === item.href;
            } catch { return false; }
          });
          if (alreadyThere) continue;
        }
        const box = a.parentElement;
        if (!box || box.nextElementSibling?.dataset?.boNav === item.text) continue;
        const clone = box.cloneNode(true);
        clone.dataset.boNav = item.text;
        clone.removeAttribute("id");
        const link = clone.matches("a") ? clone : clone.querySelector("a");
        if (!link) continue;
        link.setAttribute("href", item.href);
        link.setAttribute("data-bo-nav-clone", "");
        const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) if (walker.currentNode.nodeValue.trim() === item.after) walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace(item.after, item.text);
        box.after(clone);
      }
    }
  }

  // ------------------------------------------------------------ success path (roadmap): zig-zag timeline with a flight path
  const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
  function roadmap() {
    const r = DATA.roadmap;
    if (!r || !r.steps) return null;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "bo-path__svg");
    svg.setAttribute("aria-hidden", "true");
    const track = document.createElementNS(NS, "path"); track.setAttribute("class", "bo-path__track");
    const line = document.createElementNS(NS, "path"); line.setAttribute("class", "bo-path__line");
    svg.append(track, line);
    const plane = el("span", { class: "bo-path__plane", "aria-hidden": "true", html: PLANE });
    const steps = r.steps.map((s, i) => el("li", { class: `bo-path__step ${i % 2 ? "is-right" : "is-left"}` },
      el("div", { class: "bo-path__node", "aria-hidden": "true" },
        el("span", { class: "bo-path__icon" }, s.icon), el("span", { class: "bo-path__num" }, s.number)),
      el("article", { class: "bo-path__card" },
        el("div", { class: "bo-path__top" },
          el("span", { class: "bo-path__badge" }, el("i"), `Step ${s.number}`),
          el("span", { class: "bo-path__route" }, s.route)),
        el("h3", {}, s.title),
        el("p", {}, s.text),
        el("ul", {}, (s.points || []).map((p) => el("li", {}, p))),
        s.quote ? el("blockquote", {}, `“${s.quote}”`) : null)));
    const list = el("ol", { class: "bo-path__list" }, steps);
    const path = el("div", { class: "bo-path" }, svg, plane, list);
    const section = el("section", { id: "success-path", class: "bo-section bo-roadmap", "data-bo": "roadmap" },
      el("div", { class: "bo-watermark", "aria-hidden": "true" }, r.watermark || "Roadmap"),
      el("div", { class: "bo-wrap" },
        el("div", { class: "bo-center bo-reveal" },
          el("p", { class: "bo-label" }, r.label),
          heading(r.title, r.highlight),
          el("p", { class: "bo-lead" }, r.intro),
          r.tagline ? el("p", { class: "bo-roadmap__tagline" }, r.tagline) : null),
        path,
        r.cta ? el("div", { class: "bo-roadmap__cta" }, el("a", { class: "bo-btn", href: r.cta.href }, r.cta.text)) : null));

    // geometry: a winding line through every step's node; drawn and flown along as you scroll
    let len = 0, nodeAt = [], lastW = 0, lastH = 0, roTimer = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function layout() {
      if (!section.isConnected) return;
      const box = path.getBoundingClientRect();
      if (!box.width || !box.height) return;
      if (len && Math.abs(box.width - lastW) < 2 && Math.abs(box.height - lastH) < 2) { update(); return; }
      lastW = box.width; lastH = box.height;
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      svg.setAttribute("width", box.width); svg.setAttribute("height", box.height);
      const pts = steps.map((li) => {
        const n = li.querySelector(".bo-path__node").getBoundingClientRect();
        return { x: n.left - box.left + n.width / 2, y: n.top - box.top + n.height / 2 };
      });
      const sway = Math.min(70, box.width * 0.06);
      let d = `M${pts[0].x},${Math.max(0, pts[0].y - 140)} L${pts[0].x},${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dir = i % 2 ? 1 : -1, my = (a.y + b.y) / 2;
        d += ` C${a.x + sway * dir},${a.y + (my - a.y) * 0.6} ${b.x - sway * dir},${b.y - (b.y - my) * 0.6} ${b.x},${b.y}`;
      }
      const last = pts[pts.length - 1];
      d += ` L${last.x},${last.y + 120}`;
      track.setAttribute("d", d); line.setAttribute("d", d);
      len = line.getTotalLength();
      line.style.strokeDasharray = `${len}`;
      // Binary search along monotonic-y curve (16 calls/step instead of thousands of linear getPointAtLength scans)
      let prev = 0;
      nodeAt = pts.map((p) => {
        let lo = prev, hi = len;
        for (let k = 0; k < 18; k++) {
          const mid = (lo + hi) * 0.5;
          if (line.getPointAtLength(mid).y < p.y) lo = mid; else hi = mid;
        }
        prev = (lo + hi) * 0.5;
        return prev;
      });
      update();
    }
    function update() {
      if (!len) return;
      const box = path.getBoundingClientRect();
      const focus = innerHeight * 0.6;
      const prog = reduce.matches ? 1 : Math.min(1, Math.max(0, (focus - box.top) / box.height));
      const at = len * prog;
      line.style.strokeDashoffset = `${len - at}`;
      const p = line.getPointAtLength(Math.max(0.1, at)), q = line.getPointAtLength(Math.min(len, at + 6));
      const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90;
      plane.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${ang}deg)`;
      plane.classList.toggle("is-hidden", prog <= 0.002 || prog >= 0.998);
      steps.forEach((li, i) => li.classList.toggle("is-reached", at >= nodeAt[i] - 4));
    }
    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!section.isConnected) return cleanup(); update(); }); };
    const onResize = () => { clearTimeout(roTimer); roTimer = setTimeout(() => requestAnimationFrame(layout), 120); };
    const ro = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;
    function cleanup() { clearTimeout(roTimer); removeEventListener("scroll", onScroll); ro ? ro.disconnect() : removeEventListener("resize", onResize); }
    addEventListener("scroll", onScroll, { passive: true });
    ro ? ro.observe(path) : addEventListener("resize", onResize);
    requestAnimationFrame(layout);
    // cards slide in from their side as they enter
    const cio = "IntersectionObserver" in window ? new IntersectionObserver((ents) => { for (const e of ents) if (e.isIntersecting) { e.target.classList.add("is-in"); cio.unobserve(e.target); } }, { rootMargin: "0px 0px -12% 0px" }) : null;
    for (const li of steps) cio ? cio.observe(li) : li.classList.add("is-in");
    return section;
  }

  // ------------------------------------------------------------ services (five)
  function services() {
    const SVC_GUIDE = {"01":"/services/university-admissions","02":"/services/test-preparation","03":"/services/education-loans","04":"/services/study-abroad-counselling","05":"/services/university-admissions"};
    const s = DATA.services;
    if (!s || !s.items) return null;
    const tplImgs = ["Service A", "Service B", "Service C"].map((n) => $(`[data-framer-name="${n}"] img`)?.currentSrc || $(`[data-framer-name="${n}"] img`)?.src).filter(Boolean);
    const fallback = [...tplImgs, "/images/destinations/united-kingdom-image.jpg", "/images/destinations/germany-image.jpg", "/images/destinations/canada-image.jpg"];
    return el("section", { id: "services-list", class: "bo-section bo-services", "data-bo": "services" },
      el("div", { class: "bo-wrap" },
        el("div", { class: "bo-reveal" },
          el("p", { class: "bo-label" }, s.label),
          heading(s.title, s.highlight),
          el("p", { class: "bo-lead" }, s.intro)),
        el("ol", { class: "bo-svc-list" }, s.items.map((it, i) =>
          el("li", { class: "bo-svc", id: `service-${it.number}`, style: `top:${96 + i * 14}px` },
            el("div", { class: "bo-svc__body" },
              el("p", { class: "bo-svc__kicker" }, el("b", {}, it.number), it.subtitle),
              el("h3", {}, it.name),
              el("p", { class: "bo-svc__desc" }, it.description),
              it.programs && it.programs.length ? el("div", { class: "bo-svc__programs" }, el("ul", { class: "bo-tags", "aria-label": "Programs" }, it.programs.map((p) => el("li", {}, p)))) : null,
              el("ul", { class: "bo-svc__features" }, (it.features || []).map((f) => el("li", {}, f))),
              el("p", { class: "bo-svc__best" }, el("b", {}, "Best for"), it.bestFor),
              it.details && it.details.length ? el("details", {},
                el("summary", {}, "View detailed breakdown"),
                el("dl", {}, it.details.map((d) => [el("dt", {}, d.title), el("dd", {}, d.text)]))) : null,
              el("div", { class: "bo-svc__actions" }, SVC_GUIDE[it.number] ? el("a", { class: "bo-btn", href: SVC_GUIDE[it.number], style: "margin-right:10px" }, "View full guide") : null, el("a", { class: "bo-btn bo-btn--dark", href: (s.cta && s.cta.href) || "/contact" }, (s.cta && s.cta.text) || "Connect with our experts"))),
            el("div", { class: "bo-svc__media" },
              el("img", { src: it.image || fallback[i % fallback.length], alt: "", loading: "lazy" }),
              el("span", { class: "bo-svc__num", "aria-hidden": "true" }, it.number)))))));
  }

  // ------------------------------------------------------------ footer contact block
  const ICONS = {
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8h3.3z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21.9 8c-.1-1.5-.4-2.8-1.5-3.9S17.9 2.7 16.4 2.6C14.9 2.5 9.1 2.5 7.6 2.6 6.1 2.7 4.8 3 3.7 4.1S2.2 6.5 2.1 8c-.1 1.5-.1 6.4 0 8 .1 1.5.4 2.8 1.5 3.9s2.4 1.4 3.9 1.5c1.5.1 7.3.1 8.8 0 1.5-.1 2.8-.4 3.9-1.5s1.4-2.4 1.5-3.9c.1-1.6.1-6.5.2-8zm-2.2 9.9a3 3 0 0 1-1.7 1.7c-1.2.5-4 .4-5.3.4s-4.1.1-5.3-.4a3 3 0 0 1-1.7-1.7c-.5-1.2-.4-4-.4-5.3s-.1-4.1.4-5.3A3 3 0 0 1 7.4 5.6c1.2-.5 4-.4 5.3-.4s4.1-.1 5.3.4a3 3 0 0 1 1.7 1.7c.5 1.2.4 4 .4 5.3s.1 4.1-.4 5.3z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.3A11.8 11.8 0 0 0 1.8 17.7L.1 24l6.4-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.5-8.4z"/></svg>',
  };
  function siteFooter() {
    const links = [["Home", "/"], ["About us", "/about"], ["Destinations", "/destinations"], ["Stories", "/stories"], ["Blog", "/insights"], ["Resources", "/resources"], ["Contact", "/contact"], ["Book a consultation", "/book-consultation"]];
    const svcLinks = [
      ["University Admissions", "/services/university-admissions"],
      ["Education Loans", "/services/education-loans"],
      ["Student Visa Assistance", "/services/student-visa-assistance"],
      ["Test Preparation", "/services/test-preparation"],
      ["Study Abroad Counselling", "/services/study-abroad-counselling"],
    ];
    const dests = (DATA.destinations || []).slice(0, 6);
    const totalDests = (DATA.destinations || []).length;
    return el("div", { class: "bo-foot", "data-bo": "footer" },
      el("div", { class: "bo-foot__grid" },
        el("div", { class: "bo-foot__brand" },
          el("a", { class: "bo-foot__logo", href: "/", "aria-label": "Bold Overseas home" }, el("img", { src: "/images/brand/bold-logo.png", alt: "Bold Overseas", width: 141, height: 59 })),
          el("p", {}, SITE.tagline),
          el("div", { class: "bo-social" },
            C.facebook ? el("a", { href: C.facebook, target: "_blank", rel: "noopener", "aria-label": "Facebook", html: ICONS.facebook }) : null,
            C.instagram ? el("a", { href: C.instagram, target: "_blank", rel: "noopener", "aria-label": "Instagram", html: ICONS.instagram }) : null,
            C.whatsapp ? el("a", { href: C.whatsapp, target: "_blank", rel: "noopener", "aria-label": "WhatsApp", html: ICONS.whatsapp }) : null)),
        el("div", { class: "bo-foot__col" }, el("h4", {}, "Quick links"),
          el("ul", {}, links.map(([t, h]) => el("li", {}, el("a", { href: h }, t))))),
        el("div", { class: "bo-foot__col" }, el("h4", {}, "Services"),
          el("ul", {}, svcLinks.map(([t, h]) => el("li", {}, el("a", { href: h }, t))),
            el("li", {}, el("a", { class: "bo-foot__all", href: "/services" }, "All services →")))),
        el("div", { class: "bo-foot__col" }, el("h4", {}, "Study destinations"),
          el("ul", {}, dests.map((d) => el("li", {}, el("a", { href: `/destinations/${d.slug}` }, d.flag ? el("img", { src: d.flag, alt: "", width: 20, height: 14, loading: "lazy" }) : null, d.name))),
            totalDests > 6 ? el("li", {}, el("a", { class: "bo-foot__all", href: "/destinations" }, `View all ${totalDests} destinations →`)) : null)),
        el("div", { class: "bo-foot__col bo-foot__contact" }, el("h4", {}, "Contact us"),
          el("a", { href: C.mapUrl || "#", target: "_blank", rel: "noopener" }, (C.addressLines || []).map((l, i) => [i ? el("br") : null, l])),
          el("a", { href: C.phoneHref || "tel:" + (C.phone || "").replace(/\s/g, "") }, C.phone),
          el("a", { href: "mailto:" + C.email }, C.email))),
      el("div", { class: "bo-foot__bottom" },
        el("p", {}, "© " + new Date().getFullYear() + " " + (SITE.company || "Bold Overseas") + ". All rights reserved."),
        el("p", { class: "bo-foot__legal" }, el("a", { href: "/legal/privacy-policy" }, "Privacy Policy & Terms"), el("button", { type: "button", class: "bo-foot__pref", "data-bo-cookie-prefs": "" }, "Cookie Preferences"), el("a", { href: "/book-consultation" }, "Book a consultation"))));
  }
  const HIDE_LINKS = new Set(["Client Story", "Article", "404", "Terms of Use", "Cookie Policy"]);

  // ------------------------------------------------------------ forms -> endpoint or WhatsApp (never Framer)
  function toast(msg) {
    $(".bo-toast")?.remove();
    const t = el("div", { class: "bo-toast", role: "status" }, msg);
    document.body.append(t);
    setTimeout(() => t.remove(), 5000);
  }
  document.addEventListener("submit", async (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || !form.closest("#main") || form.hasAttribute("data-bo-booking")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!form.reportValidity()) return;
    const fields = {};
    for (const [k, v] of new FormData(form)) {
      const input = form.elements.namedItem(k);
      if (input && input.getAttribute && input.getAttribute("autocomplete") === "one-time-code") continue; // honeypot
      if (typeof v !== "string" || !v.trim()) continue;
      if (v === "on") { // ticked checkbox: its name is the option label
        const key = /update|newsletter/i.test(k) ? "Wants updates" : "Interested in";
        fields[key] = key === "Wants updates" ? "Yes" : fields[key] ? `${fields[key]}, ${k}` : k;
        continue;
      }
      fields[k] = fields[k] ? `${fields[k]}, ${v}` : v;
    }
    const country = new URLSearchParams(location.search).get("country");
    if (country && !fields.Destination) fields["Preferred destination"] = country;
    fields["Page"] = location.pathname;
    sendEnquiry(fields, form, {
      leadSource: form.dataset.boForm === "contact" ? "contact_form" : "enquiry_form",
      destination: fields.Destination || fields["Preferred destination"] || "",
    });
  }, true);
  const waLink = (fields) => `${C.whatsapp}?text=${encodeURIComponent(["Hello Bold Overseas, I'd like to enquire:", ...Object.entries(fields).map(([k, v]) => `${k}: ${v}`)].join("\n"))}`;
  async function sendEnquiry(fields, form, meta = {}) {
    if (form && form.dataset.boSubmitting === "1") return;
    if (form) form.dataset.boSubmitting = "1";
    const btn = meta.submitBtn || (form && form.querySelector('button[type="submit"], input[type="submit"]'));
    const prevText = meta.idleText || (btn && btn.tagName === "BUTTON" ? btn.textContent : "");
    if (btn) { btn.disabled = true; if (btn.tagName === "BUTTON") btn.textContent = "Sending…"; }
    const cfg = SITE.form || {};
    const rawEndpoint = cfg.endpoint || "";
    const endpoint = (!rawEndpoint || /formsubmit\.co/i.test(rawEndpoint)) ? "/api/contact.php" : rawEndpoint;
    if (endpoint) {
      try {
        const body = { ...fields, _subject: cfg.subject || "New website enquiry" };
        const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error(r.status);
        const res = await r.json().catch(() => ({}));
        if (res.ok === false || res.success === false || res.success === "false") throw new Error(res.message || res.error || "failed");
        form.reset();
        const leadSource = meta.leadSource || String(form.dataset.boForm || "enquiry_form");
        const safeDest = typeof ANALYTICS.sanitizeDestination === "function" ? ANALYTICS.sanitizeDestination(meta.destination) : "unspecified";
        trackEvent("generate_lead", { lead_source: leadSource, destination: safeDest }, { cooldownMs: 3000, cooldownKey: `generate_lead|${leadSource}|${location.pathname}` });
        toast(leadSource === "booking_request_fallback"
          ? "Request received (pending confirmation). Our team will confirm your preferred time by phone, email, or WhatsApp."
          : "Thank you! Our experts will get back to you shortly.");
        return;
      } catch {
        // e-mail service down or not activated: don't lose the enquiry, offer WhatsApp with it filled in
        // (a link the visitor clicks: a pop-up opened after a network call would be blocked)
        if (cfg.whatsappFallback !== false && C.whatsapp) {
          $(".bo-toast")?.remove();
          const t = el("div", { class: "bo-toast", role: "alert", "data-clarity-mask": "true" },
            "Sorry, our message service is busy. ",
            el("a", { href: waLink(fields), target: "_blank", rel: "noopener", style: "color:inherit;font-weight:700;text-decoration:underline" }, "Send it on WhatsApp"),
            ` or call ${C.phone}.`);
          t.querySelector("a").addEventListener("click", () => { form.reset(); setTimeout(() => t.remove(), 300); });
          document.body.append(t);
          setTimeout(() => t.remove(), 20000);
        } else {
          toast(`Sorry, that didn't go through. Please email ${C.email} or call ${C.phone}.`);
        }
        return;
      } finally {
        if (form) delete form.dataset.boSubmitting;
        if (btn) { btn.disabled = false; if (btn.tagName === "BUTTON" && prevText) btn.textContent = prevText; }
      }
    }
    if (form) delete form.dataset.boSubmitting;
    if (btn) { btn.disabled = false; if (btn.tagName === "BUTTON" && prevText) btn.textContent = prevText; }
    if (cfg.whatsappFallback !== false && C.whatsapp) {
      window.open(waLink(fields), "_blank", "noopener");
      toast("Opening WhatsApp so you can send your enquiry.");
    } else if (C.email) {
      location.href = `mailto:${C.email}?subject=${encodeURIComponent("Website enquiry")}&body=${encodeURIComponent(Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n"))}`;
    }
  }

  // ------------------------------------------------------------ mount (re-runs after hydration and client-side navigation)
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px -10% 0px" }) : null;
  function watchReveals(root) {
    for (const n of $$(".bo-reveal:not(.is-in)", root)) io ? io.observe(n) : n.classList.add("is-in");
  }
  function insertBefore(anchor, node) { if (anchor && node) { anchor.before(node); watchReveals(node); } }

  function hydrated() {
    const main = document.getElementById("main");
    const first = main && main.firstElementChild;
    return !!first && Object.keys(first).some((k) => k.startsWith("__react"));
  }

  function ensure() {
    if (!hydrated()) return;
    const p = page();
    document.body.classList.toggle("bo-page-services", p === "/services");
    document.body.classList.toggle("bo-page-home", p === "/");
    const how = $('[data-framer-name="How It Works"]');

    if (p === "/") {
      if (how && !$('[data-bo="explorer"]')) insertBefore(how, explorer());
      if (how && !$('[data-bo="roadmap"]')) insertBefore(how, roadmap());
    }
    if (p === "/services") {
      const a = $('[data-framer-name="Service A"]');
      if (a && !$('[data-bo="services"]')) insertBefore(a, services());
      if (how && !$('[data-bo="roadmap"]')) insertBefore(how, roadmap());
    }
    if (EXTRA[p]) {
      document.body.classList.add("bo-page-extra");
      const top = $('[data-framer-name="Top"]');
      if (top && !$('[data-bo-page]')) {
        const wrap = el("div", { "data-bo-page": p }, EXTRA[p]());
        insertBefore(top, wrap);
      }
      if (TITLES[p] && document.title !== TITLES[p]) document.title = TITLES[p];
      if ($('[data-bo-page]')) {
        document.body.classList.remove("bo-has-ssr");
        $$('[data-bo-ssr]').forEach((n) => n.remove());
      }
    } else document.body.classList.remove("bo-page-extra");
    document.body.classList.toggle("bo-page-contact", p === "/contact");
    if (p === "/contact") {
      const faq = $('[data-framer-name="FAQ"]');
      if (faq && !$('[data-bo="contact"]')) for (const s of contactSections()) insertBefore(faq, s);
    }
    if (p === "/about" && !$('[data-bo="ceo"]')) {
      const clara = $('[data-framer-name="Meet Clara"]');
      if (clara) insertBefore(clara, ceoSection());
    }
    addNavLinks();

    const footer = $('footer[data-framer-name="Footer"]');
    const BLOG_HUB = {
      "/insights/complete-guide-to-studying-in-the-usa-2026": {
        note: "Always verify current F-1 visa, SEVIS I-901, and OPT rules on travel.state.gov and studyinthestates.dhs.gov.",
        links: [["USA Study Guide", "/destinations/united-states"], ["Student Visa Assistance", "/services/student-visa-assistance"], ["Education Loans", "/services/education-loans"], ["Book a Consultation", "/book-consultation"]],
      },
      "/insights/uk-student-visa-application-guide-2026": {
        note: "GOV.UK Graduate Route update (reviewed 2 Jan 2027): 2 years if applying on or before 31 December 2026; 18 months if applying on or after 1 January 2027 (PhDs remain 3 years).",
        links: [["UK Study Guide", "/destinations/united-kingdom"], ["Student Visa Assistance", "/services/student-visa-assistance"], ["IELTS & Test Prep", "/services/test-preparation"], ["Book a Consultation", "/book-consultation"]],
      },
      "/insights/canada-post-graduation-work-permit-guide": {
        note: "IRCC PGWP note (reviewed 2 Jan 2027): apply online within 180 days; degree graduates need CLB 7 (or NCLC 7), college/non-degree graduates need CLB 5 (or NCLC 5) plus eligible CIP field where applicable. Confirm on canada.ca.",
        links: [["Canada Study Guide", "/destinations/canada"], ["Student Visa Assistance", "/services/student-visa-assistance"], ["IELTS & Test Prep", "/services/test-preparation"], ["Book a Consultation", "/book-consultation"]],
      },
      "/insights/tuition-free-universities-in-germany": {
        note: "Indian applicants generally require an APS Certificate (aps-india.de) and a Blocked Account of €11,904/year (€992/month). Verify current checklists on diplo.de.",
        links: [["Germany Study Guide", "/destinations/germany"], ["University Admissions", "/services/university-admissions"], ["Student Visa Assistance", "/services/student-visa-assistance"], ["Book a Consultation", "/book-consultation"]],
      },
      "/insights/ielts-preparation-tips-band-8": {
        note: "Confirm accepted exam versions (e.g., IELTS Academic vs. UKVI) and minimum scores on ielts.org and your target university's admissions page.",
        links: [["Test Preparation Services", "/services/test-preparation"], ["Study Abroad Resources", "/resources"], ["Compare 12 Destinations", "/destinations"], ["Book a Consultation", "/book-consultation"]],
      },
      "/insights/top-scholarships-for-indian-students-2026": {
        note: "Scholarships rarely cover 100% of expenses—pair official awards with realistic living-cost planning and education loan timelines.",
        links: [["Education Loans Guide", "/services/education-loans"], ["Compare 12 Destinations", "/destinations"], ["Study Abroad Counselling", "/services/study-abroad-counselling"], ["Book a Consultation", "/book-consultation"]],
      },
    };
    const GUIDES_2027 = [
      ["UK Graduate Route 2027", "/insights/uk-graduate-route-18-months-2027-guide", "GOV.UK Graduate Route 18-month rule effective 1 Jan 2027: who qualifies, 3-year PhD rule, £1,570/£1,203 Student visa funds & official links."],
      ["APS India Checklist", "/insights/germany-aps-certificate-india-checklist", "APS India certificate checklist: ₹18,000 non-refundable fee, 12 required documents, copies-only rule, dMAT update & €11,904 blocked account."],
      ["MBBS NMC Checklist", "/insights/mbbs-abroad-nmc-fmgl-rules-checklist", "Check NMC FMGL Regulations 2021 before MBBS abroad: 54-month course, 12-month same-institution internship, English medium, licensure & NExT/FMGE."],
      ["Education Loans Guide", "/insights/education-loan-for-studying-abroad-india", "Plan overseas education loans from Hyderabad: collateral vs. non-collateral pathways, co-applicant docs, sanction timing & official fraud safety."],
      ["MS in USA Cost Checklist", "/insights/ms-in-usa-cost-checklist-indian-students", "Calculate real MS in USA costs from India: Form I-20 breakdown, $350 SEVIS I-901, $185 MRV fee, living costs, insurance & funding timeline."],
      ["2027 Intakes", "/insights/study-abroad-intakes-2027-fall-spring-deadlines", "Compare Fall, Spring & Summer 2027 study abroad intakes across USA, UK, Canada, Australia, Germany, Ireland, France & MBBS destinations."],
    ];
    const existingBlogHub = $('[data-bo="blog-hub"]');
    const wantsBlogHub = p === "/insights" || Boolean(BLOG_HUB[p]);
    if (existingBlogHub && !wantsBlogHub) {
      existingBlogHub.remove();
    } else if (footer && existingBlogHub && !footer.previousElementSibling?.matches('[data-bo="blog-hub"]')) {
      footer.before(existingBlogHub);
    } else if (footer && p === "/insights" && !existingBlogHub) {
      footer.before(el("section", { class: "bo-section bo-article-ext", "data-bo": "blog-hub", "aria-labelledby": "bo-new2027-h" },
        el("div", { class: "bo-wrap" },
          el("p", { class: "bo-label" }, "Updated 2 January 2027"),
          el("h2", { id: "bo-new2027-h", class: "bo-h2" }, "2027 Essential ", el("span", { class: "bo-mark" }, "Guides.")),
          el("p", { class: "bo-lead" }, "Official-source checklists covering breaking 2027 visa rules, APS India verification, NMC FMGL rules, education loans, USA costs, and intake deadlines."),
          el("div", { class: "bo-article-ext__grid" },
            GUIDES_2027.map(([title, href, desc]) =>
              el("a", { class: "bo-article-ext__card", href, style: "text-decoration:none;display:block" },
                el("h3", { style: "margin-bottom:8px" }, title),
                el("p", {}, desc)))))));
    } else if (footer && BLOG_HUB[p] && !existingBlogHub) {
      const cfg = BLOG_HUB[p];
      footer.before(el("section", { class: "bo-section", "data-bo": "blog-hub", style: "padding:48px 0;background:var(--bo-soft)" },
        el("div", { class: "bo-wrap" },
          el("p", { class: "bo-label" }, "Official guidance & next steps"),
          el("p", { class: "bo-lead", style: "margin-top:0;max-width:72ch" }, cfg.note),
          el("div", { style: "display:flex;flex-wrap:wrap;gap:10px;margin-top:20px" },
            cfg.links.map(([t, h]) => el("a", { class: "bo-btn bo-btn--dark", href: h, style: "padding:12px 20px;font-size:13px" }, t))))));
    }
    if (footer && !$('[data-bo="footer"]', footer)) footer.append(siteFooter());
    for (const a of $$('footer a')) {
      if (!HIDE_LINKS.has(a.textContent.trim()) || a.dataset.boDone) continue;
      a.dataset.boDone = "1";
      // hide the whole grid/flex cell (skipping Framer's display:contents wrappers)...
      let cell = a;
      while (cell.parentElement && cell.parentElement !== footer) {
        const pd = getComputedStyle(cell.parentElement).display;
        if (pd === "grid" || pd === "inline-grid" || ((pd === "flex" || pd === "inline-flex") && cell.parentElement.children.length > 1)) break;
        cell = cell.parentElement;
      }
      cell.classList.add("bo-hidden");
      // ...and let the fixed-height lists above it shrink to their remaining links
      for (let p = cell.parentElement; p && p !== footer; p = p.parentElement) p.classList.add("bo-autoh");
      const grid = cell.parentElement;
      if (grid && [...grid.children].filter((k) => !k.classList.contains("bo-hidden")).length === 1) grid.classList.add("bo-single");
    }
    if (C.whatsapp && !$(".bo-wa")) {
      document.body.append(el("a", { class: "bo-wa", href: C.whatsapp, target: "_blank", rel: "noopener noreferrer", "aria-label": "Chat with us on WhatsApp", html: ICONS.whatsapp }));
    }
    // Accessibility & SEO polish: label hidden-text logo links, give href-less Menu triggers button role, fix hero heading order
    for (const a of $$('a:has(> [data-framer-name="Logo"])')) {
      if (!a.getAttribute("aria-label")) a.setAttribute("aria-label", "Bold Overseas — Home");
    }
    for (const a of $$('nav[data-framer-name] a:not([href])')) {
      if (a.getAttribute("role") !== "button") {
        a.setAttribute("role", "button");
        a.setAttribute("tabindex", "0");
        if (!a.getAttribute("aria-label")) a.setAttribute("aria-label", "Open navigation menu");
      }
    }
    // Keep /stories* at noindex, follow even if Framer hydration rewrites <meta name="robots">
    if (/^\/stories(?:\/|$)/.test(location.pathname.replace(/\/+$/, "") || "/")) {
      let rm = document.querySelector('meta[name="robots"]');
      if (!rm) { rm = document.createElement("meta"); rm.name = "robots"; document.head.appendChild(rm); }
      if (rm.content !== "noindex, follow") rm.content = "noindex, follow";
    }
    const heroQ = $(".framer-1qkk6kn h4");
    if (heroQ && heroQ.getAttribute("aria-level") !== "2") {
      heroQ.setAttribute("role", "heading");
      heroQ.setAttribute("aria-level", "2");
    }
  }

  // Big highlighted phrases (e.g. "Meet Sugnanam Manichandrika"): shrink only if a word is wider than its box
  function fitHighlights() {
    for (const h of $$('[data-framer-name="Highlight Word — Component"] > :is(h1, h2, h3, h4)')) {
      const span = h.querySelector(":scope > span");
      const row = h.parentElement && h.parentElement.parentElement; // the layout row the phrase sits in
      if (!span || !row || !row.clientWidth) continue;
      const room = Math.min(row.clientWidth, document.documentElement.clientWidth - 32);
      // Framer sets the size inline; remember it, and restore it before measuring
      if (h.dataset.boFs === undefined || (h.style.getPropertyPriority("font-size") !== "important" && h.style.fontSize !== h.dataset.boFs)) h.dataset.boFs = h.style.fontSize;
      h.style.setProperty("font-size", h.dataset.boFs);
      if (span.scrollWidth <= room + 1) continue; // fits (or wraps between words): keep the template size
      let size = parseFloat(getComputedStyle(h).fontSize);
      for (let i = 0; i < 12 && span.scrollWidth > room + 1; i++) {
        size = Math.max(16, size * Math.min(0.97, room / span.scrollWidth));
        h.style.setProperty("font-size", `${size}px`, "important");
      }
    }
  }

  let queued = false, lastFitW = 0, lastFitCount = 0;
  // next frame, or after 120 ms if the tab is in the background (frames are paused there)
  const schedule = () => {
    if (queued) return;
    queued = true;
    let done = false;
    const run = () => {
      if (done) return;
      done = true; queued = false;
      ensure();
      const vw = document.documentElement.clientWidth;
      const hs = $$('[data-framer-name="Highlight Word — Component"] > :is(h1, h2, h3, h4)');
      if (vw !== lastFitW || hs.length !== lastFitCount) {
        lastFitW = vw; lastFitCount = hs.length;
        fitHighlights();
      }
    };
    requestAnimationFrame(run);
    setTimeout(run, 120);
  };
  const isOwnMutation = (recs) => recs.every((r) => {
    const t = r.target && r.target.nodeType === 1 ? r.target : r.target && r.target.parentElement;
    return !!t && !!t.closest('[data-bo], .bo-cc, .bo-cc-dlg, .bo-wa, .bo-toast');
  });
  window.addEventListener("resize", schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { lastFitW = 0; schedule(); });
  new MutationObserver((recs) => { if (!isOwnMutation(recs)) schedule(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("load", schedule);
  window.addEventListener("popstate", schedule);
  schedule();
  calendlyPopup();

  // WebMCP: register read-only public tools for in-browser AI agents when supported.
  function registerWebMcpTools() {
    if (typeof navigator === "undefined" || !navigator.modelContext || typeof navigator.modelContext.registerTool !== "function") return;
    const BASE = "https://www.boldoverseas.com";
    const jsonResult = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] });
    const tools = [
      {
        name: "list_study_destinations",
        description: "List the 12 study abroad destinations covered by Bold Overseas with canonical guide URLs.",
        inputSchema: { type: "object", properties: {} },
        execute: async () => jsonResult((DATA.destinations || []).map((d) => ({ name: d.name, slug: d.slug, url: `${BASE}/destinations/${d.slug}`, overview: d.overview || "" }))),
      },
      {
        name: "list_services",
        description: "List Bold Overseas' 5 core overseas education services with canonical URLs.",
        inputSchema: { type: "object", properties: {} },
        execute: async () => jsonResult([
          { name: "Study Abroad Counselling", url: `${BASE}/services/study-abroad-counselling` },
          { name: "University Admissions", url: `${BASE}/services/university-admissions` },
          { name: "Education Loans", url: `${BASE}/services/education-loans` },
          { name: "Student Visa Assistance", url: `${BASE}/services/student-visa-assistance` },
          { name: "Test Preparation", url: `${BASE}/services/test-preparation` },
        ]),
      },
      {
        name: "search_study_guides",
        description: "Search Bold Overseas' 12 published 2027 study abroad, visa, scholarship, loan, and test-prep guides.",
        inputSchema: { type: "object", properties: { query: { type: "string", description: "Optional keyword such as UK, Germany, APS, MBBS, USA, Canada, IELTS, loan, scholarship, or intake." } } },
        execute: async (args) => {
          const all = [
            { title: "UK Graduate Route 2027", url: `${BASE}/insights/uk-graduate-route-18-months-2027-guide`, summary: "18-month Graduate Route rule effective 1 Jan 2027, 3-year PhD rule, £1,570/£1,203 maintenance funds." },
            { title: "APS India Checklist", url: `${BASE}/insights/germany-aps-certificate-india-checklist`, summary: "APS India certificate checklist: ₹18,000 fee, 12 required documents, copies-only rule, €11,904 blocked account." },
            { title: "MBBS NMC Checklist", url: `${BASE}/insights/mbbs-abroad-nmc-fmgl-rules-checklist`, summary: "NMC FMGL 2021 rules: 54-month course, 12-month same-institution internship, English medium, licensure, FMGE/NExT." },
            { title: "Education Loans Guide", url: `${BASE}/insights/education-loan-for-studying-abroad-india`, summary: "Collateral vs. non-collateral loans, co-applicant docs, sanction timing, and official fraud safety." },
            { title: "MS in USA Cost Checklist", url: `${BASE}/insights/ms-in-usa-cost-checklist-indian-students`, summary: "Form I-20 breakdown, $350 SEVIS I-901, $185 MRV fee, living costs, and insurance." },
            { title: "2027 Intakes", url: `${BASE}/insights/study-abroad-intakes-2027-fall-spring-deadlines`, summary: "Fall, Spring, and Summer 2027 intakes across all 12 study destinations." },
            { title: "UK Student Visa Guide (2027 Update)", url: `${BASE}/insights/uk-student-visa-application-guide-2026`, summary: "GOV.UK Student visa funds, 28-day rule, CAS, and Graduate Route." },
            { title: "Studying in the USA Guide (2027)", url: `${BASE}/insights/complete-guide-to-studying-in-the-usa-2026`, summary: "F-1 visa, Form I-20, intakes, and OPT basics." },
            { title: "Canada PGWP Guide", url: `${BASE}/insights/canada-post-graduation-work-permit-guide`, summary: "IRCC PGWP 180-day window and CLB 7/5 language rules." },
            { title: "Tuition-Free Universities in Germany", url: `${BASE}/insights/tuition-free-universities-in-germany`, summary: "Public universities, APS India, and €11,904 blocked account." },
            { title: "IELTS Preparation Tips for Band 8+", url: `${BASE}/insights/ielts-preparation-tips-band-8`, summary: "Band 8+ preparation guide across all four modules." },
            { title: "Top Scholarships for Indian Students (2027)", url: `${BASE}/insights/top-scholarships-for-indian-students-2026`, summary: "Chevening, Fulbright-Nehru, DAAD, Erasmus Mundus, Commonwealth." },
          ];
          const q = String((args && args.query) || "").trim().toLowerCase();
          return jsonResult(q ? all.filter((g) => (g.title + " " + g.summary + " " + g.url).toLowerCase().includes(q)) : all);
        },
      },
      {
        name: "get_contact_and_consultation_info",
        description: "Return Bold Overseas' verified Hyderabad office address, phone, WhatsApp, email, and consultation booking URL.",
        inputSchema: { type: "object", properties: {} },
        execute: async () => jsonResult({
          name: "Bold Overseas",
          address: (C.addressLines || []).join(", "),
          phone: C.phone || "+91 91000 57755",
          whatsapp: C.whatsapp || "https://wa.me/919100057755",
          email: C.email || "sheshiprem@boldoverseas.com",
          bookingUrl: `${BASE}/book-consultation`,
          contactUrl: `${BASE}/contact`,
        }),
      },
    ];
    for (const tool of tools) {
      try {
        navigator.modelContext.registerTool(tool);
      } catch {
        // Ignore duplicate registration or browser draft API differences
      }
    }
  }
  registerWebMcpTools();
})();
