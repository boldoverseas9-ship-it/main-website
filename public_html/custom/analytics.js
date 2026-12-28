// Bold Overseas — Single-path, consent-controlled analytics, Clarity & cookie consent UI.
// Primary container: GTM-TZFXZX43 (already hosts the GA4 tag on Initialization - All Pages).
// Proposed GA4 destination (configured inside GTM, NOT double-loaded here): G-GZPQP1QME6 (Stream ID: 16641766096).
// Microsoft Clarity project: 1003z5onech (HARD-DISABLED via clarityEnabled: false until under-18 targeting review).
// Historical GA4 IDs flagged for account-level review (do NOT delete or redirect): G-2P373BHFS7, G-S0NZ7W7R22.
//
// PRIVACY & RELEASE GUARDRAILS:
// 1. Production stays HARD-DISABLED (productionEnabled: false on www.boldoverseas.com / boldoverseas.com)
//    until legal policy approval, GTM/GA4 staging QA, and explicit deployment authorization.
// 2. Staging-only validation is enabled (stagingEnabled: true) strictly on allowlisted staging/local hosts:
//    localhost, 127.0.0.1, staging.boldoverseas.com, preview.boldoverseas.com, *.hostingersite.com.
// 3. Microsoft Clarity stays HARD-DISABLED everywhere (clarityEnabled: false) pending under-18 review.
// 4. Rejecting or withdrawing consent sets Google's ga-disable-* kill-switch, Consent Mode denied,
//    Clarity consentv2 denied + stop(), purges first-party tracking cookies, and reloads the tab if a
//    tracker script was already loaded so zero background tracker code remains active.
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

  const PROD_HOSTS = new Set(["www.boldoverseas.com", "boldoverseas.com"]);
  const DEFAULT_STAGING_HOSTS = ["localhost", "127.0.0.1", "staging.boldoverseas.com", "preview.boldoverseas.com"];
  const HOSTINGER_STAGING_RE = /^[a-z0-9-]+\.hostingersite\.com$/i;

  const DEFAULTS = {
    enabled: false, // Computed at boot from host + productionEnabled/stagingEnabled (stays false on prod)
    productionEnabled: false, // HARD OFF on www.boldoverseas.com & boldoverseas.com until authorized
    stagingEnabled: true, // Active ONLY on allowlisted staging/local hosts for GTM/GA4 validation
    stagingHosts: DEFAULT_STAGING_HOSTS.slice(),
    clarityEnabled: false, // Hard lock: keep false everywhere pending under-18 targeting confirmation
    primaryContainer: "gtm",
    gtmId: "GTM-TZFXZX43",
    ga4MeasurementId: "G-GZPQP1QME6",
    ga4StreamId: "16641766096",
    clarityId: "1003z5onech",
    loadDirectGtag: false, // Never double-load gtag.js alongside GTM-TZFXZX43
    loadClarityViaGtm: false, // Single loading path: load Clarity here only when clarityEnabled === true
    consentRequired: true,
    consentGranted: false,
    consentStorageKey: "bo-analytics-consent",
    showBanner: true,
    reloadOnWithdraw: true,
    historicalReviewIds: ["G-2P373BHFS7", "G-S0NZ7W7R22"],
    debug: false,
  };

  const ANALYTICS = (window.BO_ANALYTICS = Object.assign(DEFAULTS, window.BO_ANALYTICS || {}));
  if (typeof ANALYTICS.loadDirectGtag !== "boolean") ANALYTICS.loadDirectGtag = false;
  if (typeof ANALYTICS.loadClarityViaGtm !== "boolean") ANALYTICS.loadClarityViaGtm = false;
  if (typeof ANALYTICS.showBanner !== "boolean") ANALYTICS.showBanner = true;
  if (typeof ANALYTICS.clarityEnabled !== "boolean") ANALYTICS.clarityEnabled = false;
  if (typeof ANALYTICS.productionEnabled !== "boolean") ANALYTICS.productionEnabled = false;
  if (typeof ANALYTICS.stagingEnabled !== "boolean") ANALYTICS.stagingEnabled = true;
  if (typeof ANALYTICS.reloadOnWithdraw !== "boolean") ANALYTICS.reloadOnWithdraw = true;

  function detectEnvironment(overrideHost) {
    const host = String(overrideHost || location.hostname || "").toLowerCase();
    if (PROD_HOSTS.has(host)) return "production";
    if (DEFAULT_STAGING_HOSTS.includes(host) || HOSTINGER_STAGING_RE.test(host)) return "staging";
    if (Array.isArray(ANALYTICS.stagingHosts) && ANALYTICS.stagingHosts.some((h) => String(h).toLowerCase() === host)) {
      return "staging";
    }
    return "unknown";
  }

  function isEnabledForHost(overrideHost) {
    const env = detectEnvironment(overrideHost);
    if (env === "production") return Boolean(ANALYTICS.productionEnabled);
    if (env === "staging") return Boolean(ANALYTICS.stagingEnabled);
    return false;
  }

  // Resolve effective enabled flag strictly from host environment (fail closed on prod & unknown hosts)
  ANALYTICS.enabled = isEnabledForHost();

  let prefs = {
    v: 1,
    decided: false,
    necessary: true,
    analytics: false,
    clarity: false,
    ts: null,
  };

  const PII_KEY_RE = /(?:^(?:name|full_?name|first_?name|last_?name|student_?name|user_?name|applicant_?name|mail|tel|msg|notes|pan|dob|birth|website|query|text|value|user_?data|client_?id|ip|replyto|_replyto|subject|whatsapp)$|email|e_?mail|phone|mobile|whatsapp_?number|message|address|passport|aadhaar|password|token)/i;
  const ALLOWED_QUERY_KEYS = new Set(["country", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]);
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

  // Strip any PII query parameters from the live URL before analytics/GTM read window.location
  function scrubUrlPII() {
    try {
      if (!location.search) return false;
      const params = new URLSearchParams(location.search);
      let changed = false;
      for (const [k, v] of [...params.entries()]) {
        if (PII_KEY_RE.test(k) || EMAIL_RE.test(v) || PHONE_RE.test(v) || !ALLOWED_QUERY_KEYS.has(k.toLowerCase())) {
          params.delete(k);
          changed = true;
        } else if (k.toLowerCase() === "country" && sanitizeDestination(v) === "unspecified") {
          params.delete(k);
          changed = true;
        }
      }
      if (changed && typeof history.replaceState === "function") {
        const qs = params.toString();
        const nextUrl = location.pathname + (qs ? `?${qs}` : "") + location.hash;
        history.replaceState(history.state, "", nextUrl);
        logDebug("Scrubbed unsafe query params from URL");
      }
      return changed;
    } catch {
      return false;
    }
  }

  function getSanitizedPageContext() {
    const cleanPath = normPath(location.pathname);
    let safeQs = "";
    try {
      const params = new URLSearchParams(location.search);
      const out = new URLSearchParams();
      for (const [k, v] of params.entries()) {
        const kl = k.toLowerCase();
        if (!ALLOWED_QUERY_KEYS.has(kl)) continue;
        if (EMAIL_RE.test(v) || PHONE_RE.test(v)) continue;
        if (kl === "country") {
          const d = sanitizeDestination(v);
          if (d !== "unspecified") out.set("country", d);
        } else {
          out.set(kl, String(v).trim().slice(0, 60));
        }
      }
      safeQs = out.toString();
    } catch {
      safeQs = "";
    }
    let cleanReferrer = "";
    try {
      if (document.referrer) {
        const ru = new URL(document.referrer);
        if (ru.protocol === "http:" || ru.protocol === "https:") {
          cleanReferrer = ru.origin === location.origin ? ru.origin + normPath(ru.pathname) : ru.origin + "/";
        }
      }
    } catch {
      cleanReferrer = "";
    }
    return {
      bo_page_path: cleanPath,
      bo_page_location: location.origin + cleanPath + (safeQs ? `?${safeQs}` : ""),
      bo_page_referrer: cleanReferrer,
    };
  }

  function gaDisableFlagName() {
    const gaId = String(ANALYTICS.ga4MeasurementId || "").trim();
    return /^G-[A-Z0-9]+$/i.test(gaId) ? `ga-disable-${gaId}` : null;
  }

  function setGaDisable(disabled) {
    const flag = gaDisableFlagName();
    if (flag) window[flag] = Boolean(disabled);
    for (const hid of ANALYTICS.historicalReviewIds || []) {
      if (/^G-[A-Z0-9]+$/i.test(hid)) window[`ga-disable-${hid}`] = true;
    }
  }

  function expireCookie(name) {
    const hosts = new Set(["", location.hostname]);
    const parts = location.hostname.split(".");
    if (parts.length >= 2) {
      hosts.add("." + parts.slice(-2).join("."));
      hosts.add(parts.slice(-2).join("."));
    }
    for (const dom of hosts) {
      const domainAttr = dom ? `; domain=${dom}` : "";
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/${domainAttr}`;
    }
  }

  function clearTrackingCookies(opts = {}) {
    const clearGa = opts.analytics !== false;
    const clearCl = opts.clarity !== false;
    try {
      const pairs = document.cookie ? document.cookie.split(";") : [];
      for (const pair of pairs) {
        const name = pair.split("=")[0].trim();
        if (!name) continue;
        if (clearGa && /^(_ga(?:_.*)?|_gid|_gat(?:_.*)?|_gac_.*)$/.test(name)) expireCookie(name);
        if (clearCl && /^(_clck|_clsk|CLID|ANONCHK|MR|MUID|SM)$/.test(name)) expireCookie(name);
      }
    } catch {
      // ignore cookie access errors
    }
  }

  function syncLegacyFlag() {
    ANALYTICS.consentGranted = Boolean(prefs.analytics || (ANALYTICS.clarityEnabled && prefs.clarity));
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
    if (!ANALYTICS.enabled || !ANALYTICS.clarityEnabled) return false;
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
    const allowAnalytics = canTrackAnalytics();
    const allowClarity = canTrackClarity();

    // Official Google hard kill-switch (blocks collect pings when analytics is denied/withdrawn)
    setGaDisable(!allowAnalytics);
    if (!allowAnalytics) clearTrackingCookies({ analytics: true, clarity: false });
    if (!allowClarity) clearTrackingCookies({ analytics: false, clarity: true });

    if (ANALYTICS.enabled) {
      ensureConsentDefault();
      window.gtag("consent", "update", {
        analytics_storage: allowAnalytics ? "granted" : "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }
    if (typeof window.clarity === "function") {
      window.clarity("consentv2", {
        ad_Storage: "denied",
        analytics_Storage: allowClarity ? "granted" : "denied",
      });
      if (!allowClarity) {
        try {
          window.clarity("stop");
        } catch {
          // ignore
        }
      }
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
    if (!canTrack()) {
      setGaDisable(true);
      return false;
    }
    scrubUrlPII();
    ensureConsentDefault();
    updateConsentSignals();

    const gtmId = String(ANALYTICS.gtmId || "").trim();
    const gaId = String(ANALYTICS.ga4MeasurementId || "").trim();
    const clId = String(ANALYTICS.clarityId || "").trim();

    if (canTrackAnalytics()) {
      window.dataLayer = window.dataLayer || [];
      if (ANALYTICS.primaryContainer === "gtm" && /^GTM-[A-Z0-9]+$/i.test(gtmId)) {
        if (!gtmLoaded && !hasExistingScript(/googletagmanager\.com\/gtm\.js/i)) {
          gtmLoaded = true;
          // Push sanitized URL & referrer context ONCE immediately before GTM initializes GA4
          window.dataLayer.push(getSanitizedPageContext());
          window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
          const s = document.createElement("script");
          s.async = true;
          s.dataset.boTracker = "gtm";
          s.referrerPolicy = "strict-origin-when-cross-origin";
          s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
          document.head.appendChild(s);
          logDebug("Injected GTM", gtmId);
        } else {
          gtmLoaded = true;
        }
      } else if (ANALYTICS.loadDirectGtag && /^G-[A-Z0-9]+$/i.test(gaId)) {
        if (!gtagLoaded && !hasExistingScript(/googletagmanager\.com\/gtag\/js/i)) {
          gtagLoaded = true;
          window.gtag("js", new Date());
          window.gtag("config", gaId, { anonymize_ip: true });
          const s = document.createElement("script");
          s.async = true;
          s.dataset.boTracker = "gtag";
          s.referrerPolicy = "strict-origin-when-cross-origin";
          s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
          document.head.appendChild(s);
          logDebug("Injected direct GA4", gaId);
        } else {
          gtagLoaded = true;
        }
      }
    }

    // Microsoft Clarity remains hard-disabled unless clarityEnabled === true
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
        s.referrerPolicy = "strict-origin-when-cross-origin";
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
    const bannerCopy = ANALYTICS.clarityEnabled
      ? "We use essential storage to keep this site working. With your permission, we also use optional analytics (Google Analytics via GTM) and session insights (Microsoft Clarity, with sensitive form fields masked). "
      : "We use essential storage to keep this site working. With your permission, we also use optional analytics (Google Analytics via GTM) to understand how visitors use our guides. ";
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
          bannerCopy,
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
              onclick: () => setPreferences({ analytics: true, clarity: ANALYTICS.clarityEnabled }),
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
    if (dialogEl) dialogEl.remove();
    const analyticsToggle = makeEl("input", {
      type: "checkbox",
      class: "bo-cc-switch__input",
      id: "bo-cc-analytics",
    });
    const clarityToggle = ANALYTICS.clarityEnabled
      ? makeEl("input", {
          type: "checkbox",
          class: "bo-cc-switch__input",
          id: "bo-cc-clarity",
        })
      : null;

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
        makeEl("p", {}, "Choose which optional measurement tools you allow on boldoverseas.com. You can update or withdraw your choice anytime from the footer."),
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
          "Always active. Required for site navigation, booking safety, and remembering your privacy preferences.",
          makeEl("span", { class: "bo-cc-badge" }, "Always on")
        ),
        toggleRow(
          "Analytics (Google Analytics via GTM)",
          "Helps us understand which destination guides and services are useful and whether enquiry or booking submissions succeed. No names, emails, phone numbers, or form text are sent.",
          makeEl("label", { class: "bo-cc-switch", for: "bo-cc-analytics" }, analyticsToggle, makeEl("span", { class: "bo-cc-switch__track", "aria-hidden": "true" }))
        ),
        clarityToggle
          ? toggleRow(
              "Session insights (Microsoft Clarity)",
              "Helps us identify usability issues and broken layouts across devices. Form inputs, booking confirmations, and toast messages are masked.",
              makeEl("label", { class: "bo-cc-switch", for: "bo-cc-clarity" }, clarityToggle, makeEl("span", { class: "bo-cc-switch__track", "aria-hidden": "true" }))
            )
          : null,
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
            onclick: () => setPreferences({ analytics: analyticsToggle.checked, clarity: clarityToggle ? clarityToggle.checked : false }),
          },
          "Save preferences"
        ),
        makeEl(
          "button",
          {
            type: "button",
            class: "bo-cc__btn bo-cc__btn--primary",
            "data-bo-cc-dlg": "accept",
            onclick: () => setPreferences({ analytics: true, clarity: ANALYTICS.clarityEnabled }),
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
    if (c) c.checked = Boolean(ANALYTICS.clarityEnabled && prefs.clarity);
    if (!dlg.open) dlg.showModal();
  }

  function setPreferences(next = {}, opts = {}) {
    const wasAnalyticsLoaded = gtmLoaded || gtagLoaded;
    const wasClarityLoaded = clarityLoaded;
    const allowAnalytics = Boolean(next.analytics);
    const allowClarity = Boolean(ANALYTICS.clarityEnabled && next.clarity);

    prefs = {
      v: 1,
      decided: true,
      necessary: true,
      analytics: allowAnalytics,
      clarity: allowClarity,
      ts: new Date().toISOString(),
    };
    syncLegacyFlag();
    if (opts.persist !== false) writeStoredPrefs(prefs);
    hideBanner();
    closeDialog();

    // Immediately cut off tracking signals, set ga-disable-*, stop Clarity, and delete tracking cookies
    updateConsentSignals();

    const withdrewLoadedScript = (wasAnalyticsLoaded && !allowAnalytics) || (wasClarityLoaded && !allowClarity);
    if (ANALYTICS.enabled) {
      if (canTrack()) loadAnalytics();
      if (canTrackAnalytics()) trackRouteView();
    } else {
      logDebug("Preferences saved while tracking is staged disabled:", prefs);
    }

    try {
      window.dispatchEvent(new CustomEvent("bo:consent-change", { detail: getPreferences() }));
    } catch {
      // ignore
    }

    // Hard runtime unload on withdrawal: reload tab so already-loaded third-party JS cannot stay resident
    const shouldReload = opts.reloadOnWithdraw !== undefined ? opts.reloadOnWithdraw : ANALYTICS.reloadOnWithdraw;
    if (withdrewLoadedScript && shouldReload) {
      try {
        location.reload();
      } catch {
        // ignore
      }
    }

    return getState();
  }

  function setConsent(granted, opts = {}) {
    const allow = Boolean(granted);
    return setPreferences({ analytics: allow, clarity: allow && ANALYTICS.clarityEnabled }, opts);
  }

  function resetConsent() {
    const hadLoaded = gtmLoaded || gtagLoaded || clarityLoaded;
    prefs = { v: 1, decided: false, necessary: true, analytics: false, clarity: false, ts: null };
    syncLegacyFlag();
    try {
      localStorage.removeItem(ANALYTICS.consentStorageKey);
    } catch {
      // ignore
    }
    updateConsentSignals();
    closeDialog();
    if (hadLoaded && ANALYTICS.reloadOnWithdraw) {
      try {
        location.reload();
      } catch {
        // ignore
      }
    }
    ensureBanner();
    return getState();
  }

  function getPreferences() {
    return Object.assign({}, prefs);
  }

  function getConsent() {
    if (!ANALYTICS.consentRequired) return true;
    return Boolean(prefs.analytics || (ANALYTICS.clarityEnabled && prefs.clarity));
  }

  function getState() {
    const flag = gaDisableFlagName();
    return {
      environment: detectEnvironment(),
      enabled: Boolean(ANALYTICS.enabled),
      productionEnabled: Boolean(ANALYTICS.productionEnabled),
      stagingEnabled: Boolean(ANALYTICS.stagingEnabled),
      clarityEnabled: Boolean(ANALYTICS.clarityEnabled),
      consentRequired: Boolean(ANALYTICS.consentRequired),
      consentGranted: Boolean(ANALYTICS.consentGranted),
      preferences: getPreferences(),
      canTrack: canTrack(),
      canTrackAnalytics: canTrackAnalytics(),
      canTrackClarity: canTrackClarity(),
      gaDisabled: flag ? Boolean(window[flag]) : true,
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
  ANALYTICS.scrubUrlPII = scrubUrlPII;
  ANALYTICS.getSanitizedPageContext = getSanitizedPageContext;
  ANALYTICS.clearTrackingCookies = clearTrackingCookies;
  ANALYTICS.detectEnvironment = detectEnvironment;
  ANALYTICS.isEnabledForHost = isEnabledForHost;

  let lastRoutePath = normPath(location.pathname);
  function onRouteChange() {
    scrubUrlPII();
    const cur = normPath(location.pathname);
    if (cur !== lastRoutePath) {
      lastRoutePath = cur;
      if (canTrackAnalytics()) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(getSanitizedPageContext());
      }
    }
    trackRouteView();
  }

  // Always start with historical GA4 IDs + default unconsented GA4 kill-switch active
  setGaDisable(!canTrackAnalytics());
  scrubUrlPII();

  const stored = readStoredPrefs();
  if (stored) {
    prefs = stored;
    syncLegacyFlag();
  } else if (ANALYTICS.consentGranted === true) {
    prefs = { v: 1, decided: true, necessary: true, analytics: true, clarity: Boolean(ANALYTICS.clarityEnabled), ts: null };
  }
  setGaDisable(!canTrackAnalytics());

  if (ANALYTICS.enabled) {
    ensureConsentDefault();
    if (canTrack()) loadAnalytics();
    if (canTrackAnalytics()) trackRouteView();
  }

  document.addEventListener("click", onDocumentClick, true);
  window.addEventListener("popstate", () => setTimeout(onRouteChange, 0));

  for (const method of ["pushState", "replaceState"]) {
    const orig = history[method];
    if (typeof orig === "function") {
      history[method] = function () {
        const res = orig.apply(this, arguments);
        setTimeout(onRouteChange, 0);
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
