// Bold Overseas — Single-path, consent-controlled analytics, Clarity & cookie consent UI.
// Primary container: GTM-TZFXZX43 (already hosts the GA4 tag on Initialization - All Pages).
// Proposed GA4 destination (configured inside GTM, NOT double-loaded here): G-GZPQP1QME6 (Stream ID: 16641766096).
// Microsoft Clarity project: 1003z5onech (loaded once here unless loadClarityViaGtm is switched to true).
// Historical GA4 IDs flagged for account-level review (do NOT delete or redirect): G-2P373BHFS7, G-S0NZ7W7R22.
//
// PRIVACY & RELEASE GUARDRAIL:
// Production tracking stays DISABLED (enabled: false) until client privacy policy update,
// legal sign-off, historical GA4 review, manual GTM/Clarity setup, and deployment approval.
(() => {
  "use strict";

  const DESTINATIONS = {
    "united-states": "United States",
    "united-kingdom": "United Kingdom",
    "canada": "Canada",
    "australia": "Australia",
    "ireland": "Ireland",
    "france": "France",
    "cyprus": "Cyprus",
    "germany": "Germany",
    "slovakia": "Slovakia",
    "russia": "Russia",
    "georgia": "Georgia",
    "kyrgyzstan": "Kyrgyzstan",
  };

  const SERVICES = {
    "university-admissions": "University Admissions",
    "education-loans": "Education Loans",
    "student-visa-assistance": "Student Visa Assistance",
    "test-preparation": "Test Preparation",
    "study-abroad-counselling": "Study Abroad Counselling",
  };

  const DEST_NAMES = new Set(Object.values(DESTINATIONS).map((v) => v.toLowerCase()));
  DEST_NAMES.add("not sure yet");
  DEST_NAMES.add("other");
  DEST_NAMES.add("unspecified");

  const DEFAULTS = {
    enabled: false,
    primaryContainer: "gtm",
    gtmId: "GTM-TZFXZX43",
    ga4MeasurementId: "G-GZPQP1QME6",
    ga4StreamId: "16641766096",
    clarityId: "1003z5onech",
    loadDirectGtag: false, // Never double-load gtag.js alongside GTM-TZFXZX43
    loadClarityViaGtm: false, // Single loading path: load Clarity here, not inside GTM
    consentRequired: true,
    consentGranted: false, // Backward-compatible summary (true when analytics or clarity is granted)
    consentStorageKey: "bo-analytics-consent",
    showBanner: true,
    historicalReviewIds: ["G-2P373BHFS7", "G-S0NZ7W7R22"],
    debug: false,
  };

  const ANALYTICS = (window.BO_ANALYTICS = Object.assign(DEFAULTS, window.BO_ANALYTICS || {}));
  if (typeof ANALYTICS.loadDirectGtag !== "boolean") ANALYTICS.loadDirectGtag = false;
  if (typeof ANALYTICS.loadClarityViaGtm !== "boolean") ANALYTICS.loadClarityViaGtm = false;
  if (typeof ANALYTICS.showBanner !== "boolean") ANALYTICS.showBanner = true;

  // Granular consent state (necessary is always true; optional categories default to false)
  let prefs = {
    v: 1,
    decided: false,
    necessary: true,
    analytics: false,
    clarity: false,
    ts: null,
  };

  const PII_KEY_RE = /(?:^(?:name|full_?name|first_?name|last_?name|student_?name|user_?name|applicant_?name|mail|tel|msg|notes|pan|dob|birth|website|query|text|value|user_?data|client_?id|ip)$|email|e_?mail|phone|mobile|whatsapp_?number|message|address|passport|aadhaar|password|token)/i;
  const EMAIL_RE = /@/;
  const PHONE_RE = /\+?\d[\d\s().-]{6,}\d/;

  let gtmLoaded = false;
  let gtagLoaded = false;
  let clarityLoaded = false;
  let consentInitialized = false;
  let bannerEl = null;
  let dialogEl = null;
  const firedOnceKeys = new Set();
  const clickCooldowns = new WeakMap();
  const eventCooldowns = new Map();

  function logDebug() {
    if (ANALYTICS.debug && window.console && console.info) {
      console.info("[BO_ANALYTICS]", ...arguments);
    }
  }

  function normPath(rawPath) {
    try {
      const p = String(rawPath || location.pathname).split(/[?#]/)[0];
      return p.replace(/\/+$/, "") || "/";
    } catch {
      return "/";
    }
  }

  function syncLegacyFlag() {
    ANALYTICS.consentGranted = Boolean(prefs.analytics || prefs.clarity);
  }

  function readStoredPrefs() {
    try {
      const raw = localStorage.getItem(ANALYTICS.consentStorageKey);
      if (!raw) return null;
      if (raw === "granted") {
        return { v: 1, decided: true, necessary: true, analytics: true, clarity: true, ts: null };
      }
      if (raw === "denied") {
        return { v: 1, decided: true, necessary: true, analytics: false, clarity: false, ts: null };
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && typeof parsed.analytics === "boolean" && typeof parsed.clarity === "boolean") {
        return {
          v: 1,
          decided: Boolean(parsed.decided !== false),
          necessary: true,
          analytics: Boolean(parsed.analytics),
          clarity: Boolean(parsed.clarity),
          ts: typeof parsed.ts === "string" ? parsed.ts : null,
        };
      }
    } catch {
      // Storage unavailable or corrupted
    }
    return null;
  }

  function writeStoredPrefs(next) {
    try {
      localStorage.setItem(ANALYTICS.consentStorageKey, JSON.stringify(next));
    } catch {
      // Storage unavailable
    }
  }

  function canTrackAnalytics() {
    if (!ANALYTICS.enabled) return false;
    if (ANALYTICS.consentRequired && !prefs.analytics) return false;
    return true;
  }

  function canTrackClarity() {
    if (!ANALYTICS.enabled) return false;
    if (ANALYTICS.consentRequired && !prefs.clarity) return false;
    return true;
  }

  function canTrack() {
    return canTrackAnalytics() || canTrackClarity();
  }

  function ensureDataLayerShim() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
  }

  function ensureConsentDefault() {
    if (consentInitialized || !ANALYTICS.enabled) return;
    ensureDataLayerShim();
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "granted",
      security_storage: "granted",
      wait_for_update: 500,
    });
    consentInitialized = true;
  }

  function updateConsentSignals() {
    if (!ANALYTICS.enabled) return;
    ensureConsentDefault();
    const allowAnalytics = !ANALYTICS.consentRequired || prefs.analytics;
    const allowClarity = !ANALYTICS.consentRequired || prefs.clarity;
    window.gtag("consent", "update", {
      analytics_storage: allowAnalytics ? "granted" : "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    if (typeof window.clarity === "function") {
      window.clarity("consentv2", {
        ad_Storage: "denied",
        analytics_Storage: allowClarity ? "granted" : "denied",
      });
    }
  }

  function hasExistingScript(pattern) {
    const scripts = document.querySelectorAll("script[src]");
    for (let i = 0; i < scripts.length; i++) {
      if (pattern.test(scripts[i].getAttribute("src") || "")) return true;
    }
    return false;
  }

  function loadAnalytics() {
    if (!canTrack()) return false;
    ensureConsentDefault();
    updateConsentSignals();

    const gtmId = String(ANALYTICS.gtmId || "").trim();
    const gaId = String(ANALYTICS.ga4MeasurementId || "").trim();
    const clId = String(ANALYTICS.clarityId || "").trim();

    // 1. Primary path: GTM container (already contains GA4 tag on Initialization - All Pages)
    if (canTrackAnalytics()) {
      if (ANALYTICS.primaryContainer === "gtm" && /^GTM-[A-Z0-9]+$/i.test(gtmId)) {
        if (!gtmLoaded && !hasExistingScript(/googletagmanager\.com\/gtm\.js/i)) {
          gtmLoaded = true;
          window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
          const s = document.createElement("script");
          s.async = true;
          s.dataset.boTracker = "gtm";
          s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
          document.head.appendChild(s);
          logDebug("Injected GTM", gtmId);
        } else {
          gtmLoaded = true;
        }
      } else if (ANALYTICS.loadDirectGtag && /^G-[A-Z0-9]+$/i.test(gaId)) {
        // Guarded fallback — disabled by default so GA4 is never double-loaded alongside GTM
        if (!gtagLoaded && !hasExistingScript(/googletagmanager\.com\/gtag\/js/i)) {
          gtagLoaded = true;
          window.gtag("js", new Date());
          window.gtag("config", gaId, { anonymize_ip: true });
          const s = document.createElement("script");
          s.async = true;
          s.dataset.boTracker = "gtag";
          s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
          document.head.appendChild(s);
          logDebug("Injected direct GA4", gaId);
        } else {
          gtagLoaded = true;
        }
      }
    }

    // 2. Single loading path for Microsoft Clarity (direct unless loadClarityViaGtm is true)
    if (canTrackClarity() && !ANALYTICS.loadClarityViaGtm && /^[a-z0-9]{6,20}$/i.test(clId)) {
      if (!clarityLoaded && !hasExistingScript(/clarity\.ms\/tag\//i)) {
        clarityLoaded = true;
        window.clarity = window.clarity || function () {
          (window.clarity.q = window.clarity.q || []).push(arguments);
        };
        window.clarity("consentv2", {
          ad_Storage: "denied",
          analytics_Storage: "granted",
        });
        const s = document.createElement("script");
        s.async = true;
        s.dataset.boTracker = "clarity";
        s.src = `https://www.clarity.ms/tag/${encodeURIComponent(clId)}`;
        document.head.appendChild(s);
        logDebug("Injected Clarity", clId);
      } else {
        clarityLoaded = true;
      }
    }

    return true;
  }

  function sanitizeDestination(raw) {
    const v = String(raw || "").trim();
    if (!v) return "unspecified";
    const lower = v.toLowerCase();
    if (DEST_NAMES.has(lower)) return v;
    if (Object.prototype.hasOwnProperty.call(DESTINATIONS, lower)) return DESTINATIONS[lower];
    return "unspecified";
  }

  function scrubParams(params) {
    const out = {};
    if (!params || typeof params !== "object") return out;
    for (const [k, v] of Object.entries(params)) {
      if (PII_KEY_RE.test(k)) continue;
      if (v == null || v === "") continue;
      if (typeof v === "boolean" || typeof v === "number") {
        if (typeof v === "number" && !Number.isFinite(v)) continue;
        out[k] = v;
        continue;
      }
      if (typeof v === "string") {
        const cleaned = k === "page_path" ? normPath(v) : v.split(/[?#]/)[0].trim().slice(0, 80);
        if (!cleaned) continue;
        if (EMAIL_RE.test(cleaned) || PHONE_RE.test(cleaned)) continue;
        out[k] = cleaned;
      }
    }
    return out;
  }

  function trackEvent(eventName, params = {}, opts = {}) {
    if (!eventName || typeof eventName !== "string") return false;
    if (!canTrackAnalytics()) {
      logDebug("Blocked event (disabled or analytics consent not granted):", eventName);
      return false;
    }
    loadAnalytics();

    const safeParams = scrubParams(Object.assign({ page_path: location.pathname }, params));
    if (opts.onceKey) {
      if (firedOnceKeys.has(opts.onceKey)) {
        logDebug("Deduplicated onceKey:", eventName, opts.onceKey);
        return false;
      }
      firedOnceKeys.add(opts.onceKey);
    }
    const cooldownMs = Number(opts.cooldownMs || 0);
    if (cooldownMs > 0) {
      const sig = opts.cooldownKey || `${eventName}|${safeParams.page_path || ""}|${safeParams.cta_target || ""}|${safeParams.lead_source || ""}`;
      const last = eventCooldowns.get(sig) || 0;
      const now = Date.now();
      if (now - last < cooldownMs) {
        logDebug("Deduplicated cooldown:", eventName, sig);
        return false;
      }
      eventCooldowns.set(sig, now);
    }

    // Push once to dataLayer ONLY (GTM routes to GA4; prevents duplicate gtag('event') hits)
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: eventName }, safeParams));
    logDebug("Pushed event:", eventName, safeParams);
    return true;
  }

  function detectLocation(el) {
    if (!el || !el.closest) return "inline";
    if (el.closest(".bo-wa")) return "floating_whatsapp";
    if (el.closest("header, nav, .bo-ssr-nav")) return "nav";
    if (el.closest("footer, .bo-foot")) return "footer";
    if (el.closest(".bo-hero")) return "hero";
    if (el.closest(".bo-cta-band")) return "cta_band";
    if (el.closest(".bo-calpop")) return "booking_popup";
    if (el.closest(".bo-dest")) return "destination_explorer";
    if (el.closest(".bo-svc")) return "service_card";
    if (el.closest("[data-bo='blog-hub']")) return "blog_hub";
    if (el.closest(".bo-hub-card, .bo-cmp__card, .bo-book__info, .bo-cinfo")) return "card";
    return "inline";
  }

  function isElementCoolingDown(el, eventName) {
    const now = Date.now();
    let map = clickCooldowns.get(el);
    if (!map) {
      map = {};
      clickCooldowns.set(el, map);
    }
    if (map[eventName] && now - map[eventName] < 600) return true;
    map[eventName] = now;
    return false;
  }

  function safeCtaLabel(a) {
    const raw = (a.textContent || a.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
    if (!raw || EMAIL_RE.test(raw) || PHONE_RE.test(raw)) return "cta";
    return raw.slice(0, 60);
  }

  function parseCountryFromHref(href) {
    try {
      const u = new URL(href, location.origin);
      const c = u.searchParams.get("country");
      return c ? sanitizeDestination(c) : "";
    } catch {
      return "";
    }
  }

  function onDocumentClick(e) {
    const target = e.target && e.target.closest ? e.target : null;
    if (!target) return;

    // Footer / inline Cookie Preferences trigger
    if (target.closest("[data-bo-cookie-prefs]")) {
      e.preventDefault();
      openConsentPreferences();
      return;
    }

    const a = target.closest("a[href]");
    if (!a) return;
    const href = (a.getAttribute("href") || "").trim();
    if (!href) return;
    const ctaLocation = detectLocation(a);

    if (/^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(href)) {
      if (isElementCoolingDown(a, "whatsapp_click")) return;
      trackEvent("whatsapp_click", { cta_location: ctaLocation });
      return;
    }
    if (/^tel:/i.test(href)) {
      if (isElementCoolingDown(a, "phone_click")) return;
      trackEvent("phone_click", { cta_location: ctaLocation });
      return;
    }
    if (/^mailto:/i.test(href)) {
      if (isElementCoolingDown(a, "email_click")) return;
      trackEvent("email_click", { cta_location: ctaLocation });
      return;
    }

    let path = "";
    try {
      const u = new URL(href, location.origin);
      if (u.origin !== location.origin) return;
      path = normPath(u.pathname);
    } catch {
      return;
    }

    if (path === "/book-consultation") {
      if (isElementCoolingDown(a, "consultation_cta_click")) return;
      const country = parseCountryFromHref(href);
      const payload = {
        cta_target: "book_consultation",
        cta_location: ctaLocation,
        cta_label: safeCtaLabel(a),
      };
      if (country && country !== "unspecified") payload.destination = country;
      trackEvent("consultation_cta_click", payload);
      return;
    }

    if (path === "/contact") {
      const txt = (a.textContent || "").replace(/\s+/g, " ").trim();
      const isCtaStyle = a.matches(".bo-btn, .bo-ssr-cta") || !!a.closest(".bo-cta-band, .bo-hero, .bo-dest__cta, .bo-svc__actions");
      const isCtaText = /\b(?:let'?s talk|book|schedule|connect|guidance|consult|enquire|get started|talk to)\b/i.test(txt);
      if (!isCtaStyle && !isCtaText) return;
      if (isElementCoolingDown(a, "consultation_cta_click")) return;
      trackEvent("consultation_cta_click", {
        cta_target: "contact",
        cta_location: ctaLocation,
        cta_label: safeCtaLabel(a),
      });
    }
  }

  function trackRouteView() {
    const p = normPath(location.pathname);
    let m = /^\/destinations\/([^/]+)$/.exec(p);
    if (m && Object.prototype.hasOwnProperty.call(DESTINATIONS, m[1])) {
      trackEvent(
        "destination_view",
        { page_path: p, destination_slug: m[1], destination_name: DESTINATIONS[m[1]] },
        { onceKey: `dest:${m[1]}` }
      );
      return;
    }
    m = /^\/services\/([^/]+)$/.exec(p);
    if (m && Object.prototype.hasOwnProperty.call(SERVICES, m[1])) {
      trackEvent(
        "service_view",
        { page_path: p, service_slug: m[1], service_name: SERVICES[m[1]] },
        { onceKey: `svc:${m[1]}` }
      );
    }
  }

  // Mask all user-entry forms, inputs, booking confirmations, toasts, and consent UI for Clarity
  const MASK_SELECTOR = "form, input, textarea, select, [data-bo-booking], [data-bo-form], .bo-bk__picked, .bo-bk__done, .bo-toast, .bo-cc, .bo-cc-dlg, [data-bo-pii]";
  function maskPII(root) {
    const scope = root && root.querySelectorAll ? root : document;
    if (scope.matches && scope.matches(MASK_SELECTOR) && scope.getAttribute("data-clarity-mask") !== "true") {
      scope.setAttribute("data-clarity-mask", "true");
    }
    const nodes = scope.querySelectorAll(MASK_SELECTOR);
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute("data-clarity-mask") !== "true") {
        nodes[i].setAttribute("data-clarity-mask", "true");
      }
    }
  }

  // ------------------------------------------------------------ Consent Banner & Preferences Modal UI
  function makeEl(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : String(v));
    }
    for (const k of kids.flat(Infinity)) {
      if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
    return n;
  }

  function hideBanner() {
    if (bannerEl) {
      bannerEl.remove();
      bannerEl = null;
    }
  }

  function closeDialog() {
    if (dialogEl && dialogEl.open) dialogEl.close();
  }

  function ensureBanner() {
    if (!ANALYTICS.showBanner || prefs.decided || bannerEl || !document.body) return;
    bannerEl = makeEl(
      "aside",
      {
        class: "bo-cc",
        role: "region",
        "aria-label": "Cookie and privacy preferences",
        "data-clarity-mask": "true",
      },
      makeEl(
        "div",
        { class: "bo-cc__inner" },
        makeEl("p", { class: "bo-cc__eyebrow" }, "Privacy & Cookies"),
        makeEl(
          "p",
          { class: "bo-cc__text" },
          "We use essential storage to keep this site working. With your permission, we also use optional analytics (Google Analytics via GTM) and session insights (Microsoft Clarity, with sensitive form fields masked). ",
          makeEl("a", { class: "bo-cc__link", href: "/legal/privacy-policy" }, "Privacy & Cookie Policy")
        ),
        makeEl(
          "div",
          { class: "bo-cc__actions" },
          makeEl(
            "button",
            {
              type: "button",
              class: "bo-cc__btn bo-cc__btn--primary",
              "data-bo-cc": "accept",
              onclick: () => setPreferences({ analytics: true, clarity: true }),
            },
            "Accept all"
          ),
          makeEl(
            "button",
            {
              type: "button",
              class: "bo-cc__btn bo-cc__btn--secondary",
              "data-bo-cc": "reject",
              onclick: () => setPreferences({ analytics: false, clarity: false }),
            },
            "Reject all"
          ),
          makeEl(
            "button",
            {
              type: "button",
              class: "bo-cc__manage",
              "data-bo-cc": "manage",
              onclick: () => openConsentPreferences(),
            },
            "Manage preferences"
          )
        )
      )
    );
    document.body.appendChild(bannerEl);
  }

  function buildDialog() {
    if (dialogEl) return dialogEl;
    const analyticsToggle = makeEl("input", {
      type: "checkbox",
      class: "bo-cc-switch__input",
      id: "bo-cc-analytics",
    });
    const clarityToggle = makeEl("input", {
      type: "checkbox",
      class: "bo-cc-switch__input",
      id: "bo-cc-clarity",
    });

    const toggleRow = (title, desc, control) =>
      makeEl(
        "div",
        { class: "bo-cc-row" },
        makeEl(
          "div",
          { class: "bo-cc-row__info" },
          makeEl("p", { class: "bo-cc-row__title" }, title),
          makeEl("p", { class: "bo-cc-row__desc" }, desc)
        ),
        control
      );

    dialogEl = makeEl(
      "dialog",
      {
        class: "bo-cc-dlg",
        "aria-labelledby": "bo-cc-dlg-title",
        "data-clarity-mask": "true",
      },
      makeEl(
        "div",
        { class: "bo-cc-dlg__head" },
        makeEl("h2", { id: "bo-cc-dlg-title" }, "Cookie Preferences"),
        makeEl("p", {}, "Choose which optional cookies and measurement tools you allow on boldoverseas.com. You can update or withdraw your choice anytime from the footer."),
        makeEl(
          "button",
          {
            type: "button",
            class: "bo-cc-dlg__close",
            "aria-label": "Close cookie preferences",
            onclick: () => closeDialog(),
          },
          "×"
        )
      ),
      makeEl(
        "div",
        { class: "bo-cc-dlg__body" },
        toggleRow(
          "Strictly necessary",
          "Always active. Required for site navigation, booking safety, and remembering your privacy preferences (bo-analytics-consent, bo-cal-seen).",
          makeEl("span", { class: "bo-cc-badge" }, "Always on")
        ),
        toggleRow(
          "Analytics (Google Analytics via GTM)",
          "Helps us measure which destination guides and services are useful and whether enquiry or booking submissions succeed. No names, emails, phone numbers, or form text are sent.",
          makeEl("label", { class: "bo-cc-switch", for: "bo-cc-analytics" }, analyticsToggle, makeEl("span", { class: "bo-cc-switch__track", "aria-hidden": "true" }))
        ),
        toggleRow(
          "Session insights (Microsoft Clarity)",
          "Helps us identify usability issues and broken layouts across devices. Form inputs, booking confirmations, and toast messages are masked.",
          makeEl("label", { class: "bo-cc-switch", for: "bo-cc-clarity" }, clarityToggle, makeEl("span", { class: "bo-cc-switch__track", "aria-hidden": "true" }))
        ),
        makeEl(
          "p",
          { class: "bo-cc-dlg__note" },
          "Read our ",
          makeEl("a", { href: "/legal/privacy-policy" }, "Privacy Policy & Terms"),
          " for details on how enquiries, bookings, and browser storage are handled."
        )
      ),
      makeEl(
        "div",
        { class: "bo-cc-dlg__foot" },
        makeEl(
          "button",
          {
            type: "button",
            class: "bo-cc__btn bo-cc__btn--secondary",
            "data-bo-cc-dlg": "reject",
            onclick: () => setPreferences({ analytics: false, clarity: false }),
          },
          "Reject all"
        ),
        makeEl(
          "button",
          {
            type: "button",
            class: "bo-cc__btn bo-cc__btn--secondary",
            "data-bo-cc-dlg": "save",
            onclick: () => setPreferences({ analytics: analyticsToggle.checked, clarity: clarityToggle.checked }),
          },
          "Save preferences"
        ),
        makeEl(
          "button",
          {
            type: "button",
            class: "bo-cc__btn bo-cc__btn--primary",
            "data-bo-cc-dlg": "accept",
            onclick: () => setPreferences({ analytics: true, clarity: true }),
          },
          "Accept all"
        )
      )
    );

    dialogEl.addEventListener("click", (e) => {
      if (e.target === dialogEl) closeDialog();
    });
    document.body.appendChild(dialogEl);
    return dialogEl;
  }

  function openConsentPreferences() {
    if (!document.body) return;
    const dlg = buildDialog();
    const a = dlg.querySelector("#bo-cc-analytics");
    const c = dlg.querySelector("#bo-cc-clarity");
    if (a) a.checked = Boolean(prefs.analytics);
    if (c) c.checked = Boolean(prefs.clarity);
    if (!dlg.open) dlg.showModal();
  }

  function setPreferences(next = {}, opts = {}) {
    prefs = {
      v: 1,
      decided: true,
      necessary: true,
      analytics: Boolean(next.analytics),
      clarity: Boolean(next.clarity),
      ts: new Date().toISOString(),
    };
    syncLegacyFlag();
    if (opts.persist !== false) writeStoredPrefs(prefs);
    hideBanner();
    closeDialog();

    if (ANALYTICS.enabled) {
      updateConsentSignals();
      if (canTrack()) loadAnalytics();
      if (canTrackAnalytics()) trackRouteView();
    } else {
      logDebug("Preferences saved while tracking is staged disabled:", prefs);
    }

    try {
      window.dispatchEvent(new CustomEvent("bo:consent-change", { detail: getPreferences() }));
    } catch {
      // ignore older browsers
    }
    return getState();
  }

  function setConsent(granted, opts = {}) {
    const allow = Boolean(granted);
    return setPreferences({ analytics: allow, clarity: allow }, opts);
  }

  function resetConsent() {
    prefs = { v: 1, decided: false, necessary: true, analytics: false, clarity: false, ts: null };
    syncLegacyFlag();
    try {
      localStorage.removeItem(ANALYTICS.consentStorageKey);
    } catch {
      // ignore
    }
    if (ANALYTICS.enabled) updateConsentSignals();
    closeDialog();
    ensureBanner();
    return getState();
  }

  function getPreferences() {
    return Object.assign({}, prefs);
  }

  function getConsent() {
    if (!ANALYTICS.consentRequired) return true;
    return Boolean(prefs.analytics || prefs.clarity);
  }

  function getState() {
    return {
      enabled: Boolean(ANALYTICS.enabled),
      consentRequired: Boolean(ANALYTICS.consentRequired),
      consentGranted: Boolean(ANALYTICS.consentGranted),
      preferences: getPreferences(),
      canTrack: canTrack(),
      canTrackAnalytics: canTrackAnalytics(),
      canTrackClarity: canTrackClarity(),
      primaryContainer: ANALYTICS.primaryContainer,
      gtmId: ANALYTICS.gtmId,
      ga4MeasurementId: ANALYTICS.ga4MeasurementId,
      ga4StreamId: ANALYTICS.ga4StreamId,
      clarityId: ANALYTICS.clarityId,
      gtmLoaded,
      gtagLoaded,
      clarityLoaded,
      loadDirectGtag: Boolean(ANALYTICS.loadDirectGtag),
      loadClarityViaGtm: Boolean(ANALYTICS.loadClarityViaGtm),
      firedOnceCount: firedOnceKeys.size,
      historicalReviewIds: ANALYTICS.historicalReviewIds.slice(),
    };
  }

  // Public API
  ANALYTICS.load = loadAnalytics;
  ANALYTICS.track = trackEvent;
  ANALYTICS.setConsent = setConsent;
  ANALYTICS.getConsent = getConsent;
  ANALYTICS.setPreferences = setPreferences;
  ANALYTICS.getPreferences = getPreferences;
  ANALYTICS.openConsentPreferences = openConsentPreferences;
  ANALYTICS.resetConsent = resetConsent;
  ANALYTICS.getState = getState;
  ANALYTICS.maskPII = maskPII;
  ANALYTICS.sanitizeDestination = sanitizeDestination;
  ANALYTICS.trackRouteView = trackRouteView;

  // Boot: restore saved consent preferences; only initialize trackers when enabled === true
  const stored = readStoredPrefs();
  if (stored) {
    prefs = stored;
    syncLegacyFlag();
  } else if (ANALYTICS.consentGranted === true) {
    prefs = { v: 1, decided: true, necessary: true, analytics: true, clarity: true, ts: null };
  }

  if (ANALYTICS.enabled) {
    ensureConsentDefault();
    if (canTrack()) loadAnalytics();
    if (canTrackAnalytics()) trackRouteView();
  }

  // Attach delegated listeners & privacy masking
  document.addEventListener("click", onDocumentClick, true);
  window.addEventListener("popstate", () => setTimeout(trackRouteView, 0));

  for (const method of ["pushState", "replaceState"]) {
    const orig = history[method];
    if (typeof orig === "function") {
      history[method] = function () {
        const res = orig.apply(this, arguments);
        setTimeout(trackRouteView, 0);
        return res;
      };
    }
  }

  let maskTimer = 0;
  function scheduleMask() {
    if (maskTimer) return;
    maskTimer = window.setTimeout(() => {
      maskTimer = 0;
      maskPII(document);
    }, 250);
  }

  function onReady() {
    maskPII(document);
    ensureBanner();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady, { once: true });
  } else {
    onReady();
  }

  if ("MutationObserver" in window && document.documentElement) {
    new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1) maskPII(added[j]);
        }
      }
      scheduleMask();
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
})();
