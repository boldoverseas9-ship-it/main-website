// Bold Overseas Flagship CRM — Zero-dependency ES Module (strict CSP safe, zero inline styles, XSS-proof)
const bootEl = document.getElementById("bo-boot");
if (bootEl) {
  const BOOT = JSON.parse(bootEl.textContent || "{}");

  // Layered duotone vector icons (SF Symbols / Linear / Raycast depth)
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 20.5v-6h5v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="5" height="16" rx="1.8" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.7"/><rect x="9.5" y="4" width="5" height="11" rx="1.8" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.7"/><rect x="16" y="4" width="5" height="14" rx="1.8" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="8.5" cy="14" r="1.2" fill="currentColor"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/><circle cx="15.5" cy="14" r="1.2" fill="currentColor"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.7"/><path d="M8 9.5h9M8 12.5h9M8 15.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="5.8" cy="9.5" r=".7" fill="currentColor"/><circle cx="5.8" cy="12.5" r=".7" fill="currentColor"/><circle cx="5.8" cy="15.5" r=".7" fill="currentColor"/></svg>',
    insights: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 17l5-5 4 3.5L20 7v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-2z" fill="currentColor" fill-opacity=".22"/><path d="M4 17l5-5 4 3.5L20 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="7" r="2" fill="currentColor"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="2.8" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none"><circle cx="9.5" cy="8.5" r="3.5" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 19c0-3 2.7-5 6-5s6 2 6 5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="16.8" cy="9.5" r="2.4" stroke="currentColor" stroke-width="1.7"/><path d="M17.2 14.3c2 .3 3.4 1.8 3.4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.2V12l3.3 2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l2.2 6.2L20.5 12l-6.3 2.8L12 21l-2.2-6.2L3.5 12l6.3-2.8L12 3z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12.2l2.4 2.4 4.8-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none"><path d="M13 2.5L4.8 13.2h6.4L10.8 21.5l8.4-10.7h-6.4L13 2.5z" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.8" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="2"/><path d="M20.5 20.5l-4.2-4.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none"><path d="M21 16.4v2.8a1.9 1.9 0 0 1-2.1 1.9 18.6 18.6 0 0 1-8.1-2.9 18.2 18.2 0 0 1-5.6-5.6A18.6 18.6 0 0 1 2.3 4.5 1.9 1.9 0 0 1 4.2 2.4H7a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.6 2.6a1.9 1.9 0 0 1-.4 2L7.9 9.8a15 15 0 0 0 5.6 5.6l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.7.5 2.6.6a1.9 1.9 0 0 1 1.7 2z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.2" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 7l8.5 6 8.5-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.3A11.8 11.8 0 0 0 1.8 17.7L.1 24l6.4-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.5-8.4z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M7.5 10.5L12 15l4.5-4.5M12 15V3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M16 17l5-5-5-5M21 12H9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M15 3h6v6M10 14L21 3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none"><path d="M21 3L10 14M21 3l-6.5 18-4.5-7L3 9.5 21 3z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.7"/><path d="M5 15H4a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 4 2.5h9.5A1.5 1.5 0 0 1 15 4v1" stroke="currentColor" stroke-width="1.7"/></svg>',
  };

  const ISO_MAP = [
    [/united kingdom|\buk\b|england|britain|london/i, "GB", "iso-gb"],
    [/united states|\busa\b|\bus\b|america/i, "US", "iso-us"],
    [/germany|berlin|munich/i, "DE", "iso-de"],
    [/canada|toronto/i, "CA", "iso-ca"],
    [/australia|sydney|melbourne/i, "AU", "iso-au"],
    [/ireland|dublin/i, "IE", "iso-ie"],
    [/france|paris/i, "FR", "iso-fr"],
    [/cyprus/i, "CY", "iso-eu"],
    [/slovakia/i, "SK", "iso-eu"],
    [/russia/i, "RU", "iso-eu"],
    [/georgia/i, "GE", "iso-eu"],
    [/kyrgyzstan/i, "KG", "iso-eu"],
  ];

  const readPref = (k, fallback) => { try { return localStorage.getItem(k) || fallback; } catch { return fallback; } };
  const savePref = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
  const savedView = readPref("bo_crm_view", "overview");

  const state = {
    view: ["overview", "board", "bookings", "list", "insights", "settings"].includes(savedView) ? savedView : "overview",
    boardDensity: readPref("bo_crm_density", "compact") === "comfortable" ? "comfortable" : "compact",
    leads: Array.isArray(BOOT.leads) ? BOOT.leads : [],
    bookings: Array.isArray(BOOT.bookings) ? BOOT.bookings : [],
    bookingStatuses: BOOT.bookingStatuses || { confirmed: "Confirmed", completed: "Completed", no_show: "No Show", cancelled: "Cancelled" },
    bookingConfig: BOOT.bookingConfig || { days_ahead: 14, slot_minutes: 30, start_hour: 10, end_hour: 19, weekdays: [1, 2, 3, 4, 5, 6], blocked_dates: [], meeting_label: "Google Meet / Phone Call", meeting_link: "" },
    recentActivity: Array.isArray(BOOT.recentActivity) ? BOOT.recentActivity : [],
    statuses: BOOT.statuses || {},
    priorities: BOOT.priorities || { hot: "Hot", warm: "Warm", normal: "Normal" },
    docs: BOOT.docs || {},
    team: Array.isArray(BOOT.team) && BOOT.team.length ? BOOT.team : ["Founder"],
    today: BOOT.today || new Date().toISOString().slice(0, 10),
    driver: BOOT.driver || "json",
    telegramActive: !!BOOT.telegramActive,
    notifyEmails: Array.isArray(BOOT.notifyEmails) ? BOOT.notifyEmails : [],
    q: "",
    dest: "all",
    priority: "all",
    owner: "all",
    sortKey: "created_at",
    sortDir: "desc",
    selectedId: null,
    mobileNavOpen: false,
    dragId: null,
  };

  const STAGE_KEYS = Object.keys(state.statuses);
  const DOC_KEYS = Object.keys(state.docs);

  function icon(name) {
    const span = document.createElement("span");
    span.className = "bo-icon";
    span.innerHTML = ICONS[name] || "";
    return span;
  }
  function iconTile(name, tone = "navy", small = false) {
    return el("span", { class: `itile itile--${tone}` + (small ? " itile--sm" : "") }, icon(name));
  }
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "dataset") Object.assign(node.dataset, v);
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) node.setAttribute(k, "");
      else node.setAttribute(k, String(v));
    }
    const add = (c) => {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else if (c instanceof Node) node.append(c);
      else node.append(document.createTextNode(String(c)));
    };
    children.forEach(add);
    return node;
  }
  function svgEl(tag, attrs = {}, ...children) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    children.forEach((c) => c && n.append(c));
    return n;
  }

  // ---------- Toast ----------
  const toastStack = el("div", { class: "toast-stack", "aria-live": "polite" });
  document.body.append(toastStack);
  function toast(msg, isErr = false, undoFn = null) {
    const t = el("div", { class: "toast" + (isErr ? " toast--err" : "") }, msg);
    if (typeof undoFn === "function") {
      t.append(el("button", { class: "toast__undo", type: "button", onclick: () => { t.remove(); undoFn(); } }, "Undo"));
    }
    toastStack.append(t);
    setTimeout(() => t.remove(), undoFn ? 5200 : isErr ? 4200 : 2400);
  }

  // ---------- API ----------
  async function apiPost(payload) {
    const r = await fetch("/admin/api.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": BOOT.csrf },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => ({ ok: false, error: "Network error" }));
    if (r.status === 401) {
      toast("Session expired — please sign in again.", true);
      setTimeout(() => location.reload(), 900);
    }
    return { status: r.status, ok: r.ok && data.ok !== false, data };
  }

  // ---------- Helpers ----------
  function hashIdx(str, mod = 5) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h) % mod;
  }
  function initials(name) {
    const parts = String(name || "?").trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
  }
  function avatar(name, xs = false) {
    const s = String(name || "?");
    return el("span", { class: `avatar av-${hashIdx(s)}` + (xs ? " avatar--xs" : ""), title: s }, initials(s));
  }
  function countryBadge(dest) {
    const d = String(dest || "").trim();
    if (!d) return null;
    const hit = ISO_MAP.find(([re]) => re.test(d));
    const code = hit ? hit[1] : d.slice(0, 2).toUpperCase();
    const cls = hit ? hit[2] : "";
    return el("span", { class: "iso-badge" }, el("span", { class: "iso-dot " + cls }, code), d);
  }
  function timeAgo(iso) {
    const ts = Date.parse(iso);
    if (!ts) return iso || "";
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return "Just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    if (diff < 604800) return Math.floor(diff / 86400) + "d ago";
    return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }
  function fmtDateTime(iso) {
    const ts = Date.parse(iso);
    if (!ts) return iso || "";
    return new Date(ts).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function docProgress(lead) {
    const docs = lead.docs || {};
    const done = DOC_KEYS.filter((k) => !!docs[k]).length;
    return { done, total: DOC_KEYS.length, pct: DOC_KEYS.length ? Math.round((done / DOC_KEYS.length) * 100) : 0 };
  }
  function isOverdue(lead) {
    return !!lead.follow_up && lead.follow_up <= state.today && !["approved", "closed"].includes(lead.status);
  }
  function isDueToday(lead) {
    return !!lead.follow_up && lead.follow_up === state.today && !["approved", "closed"].includes(lead.status);
  }
  function fmtShortDate(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || "";
    if (ymd === state.today) return "Today";
    const [y, m, d] = ymd.split("-").map(Number);
    const [ty, tm, td] = state.today.split("-").map(Number);
    const diff = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
    if (diff === 1) return "Tomorrow";
    if (diff === -1) return "Yesterday";
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  }
  function isBookingIntake(intake) {
    return /\d{1,2}\s+[A-Za-z]{3}\s+\d{4}.*IST/i.test(String(intake || ""));
  }
  function setView(v) {
    state.view = v;
    savePref("bo_crm_view", v);
    state.mobileNavOpen = false;
    render();
  }
  function greeting() {
    const h = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }));
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }
  function waTemplates(lead) {
    const n = (lead.name || "").trim();
    const hi = n ? `Hi ${n}` : "Hi";
    const dest = (lead.destination || "").trim();
    const about = dest ? `studying in ${dest}` : "studying abroad";
    return [
      { label: "Intro", text: `${hi}! This is Bold Overseas, Hyderabad. Thanks for reaching out about ${about}. When is a good time for a quick free 15-min counselling call?` },
      { label: "Follow-up", text: `${hi}, checking in on your ${about} plan. Book a free 30-min slot directly here anytime: https://www.boldoverseas.com/book-consultation` },
      { label: "Docs Checklist", text: `${hi}, to shortlist universities & guide your ${about} file, please share whenever ready: 1) Marksheets, 2) Passport front/back, 3) IELTS/TOEFL score (if taken), 4) Preferred intake & budget.` },
      { label: "Call Reminder", text: `${hi}! Friendly reminder for your Bold Overseas consultation on ${about}. Looking forward to helping you plan your journey!` },
    ];
  }
  function waUrl(phone, text) {
    let d = String(phone || "").replace(/\D+/g, "");
    if (!d) return "";
    if (d.length === 10) d = "91" + d;
    return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
  }
  function telHref(phone) {
    const c = String(phone || "").replace(/[^+\d]/g, "");
    return c ? "tel:" + c : "";
  }
  function bookingGcal(b) {
    const ts = Date.parse(b.start_utc || "");
    if (!ts) return "";
    const end = ts + Math.max(15, Number(b.duration_min || 30)) * 60000;
    const fmt = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const q = new URLSearchParams({
      action: "TEMPLATE",
      text: `Bold Overseas Consultation — ${b.name || "Student"}`,
      dates: `${fmt(ts)}/${fmt(end)}`,
      details: `Phone: ${b.phone || "-"}\nEmail: ${b.email || "-"}\nCountry: ${b.destination || "-"}\n${b.message || ""}`,
      location: state.bookingConfig.meeting_link || state.bookingConfig.meeting_label || "Online / Phone",
    });
    return "https://calendar.google.com/calendar/render?" + q.toString();
  }
  function replaceLead(updated) {
    const i = state.leads.findIndex((l) => l.id === updated.id);
    if (i >= 0) state.leads[i] = updated;
    else state.leads.unshift(updated);
    if (Array.isArray(updated.activity) && updated.activity[0]) {
      state.recentActivity.unshift({ ...updated.activity[0], lead_id: updated.id, name: updated.name || updated.id });
      state.recentActivity = state.recentActivity.slice(0, 20);
    }
  }
  function getLead(id) {
    return state.leads.find((l) => l.id === id) || null;
  }
  function uniqueDestinations() {
    const m = new Map();
    for (const l of state.leads) {
      const d = (l.destination || "").trim();
      if (d) m.set(d.toLowerCase(), d);
    }
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }
  function filteredLeads() {
    const q = state.q.trim().toLowerCase();
    return state.leads.filter((l) => {
      if (state.dest !== "all" && (l.destination || "").trim().toLowerCase() !== state.dest) return false;
      if (state.priority !== "all" && l.priority !== state.priority) return false;
      if (state.owner !== "all") {
        if (state.owner === "__unassigned__" ? (l.owner || "").trim() !== "" : l.owner !== state.owner) return false;
      }
      if (q) {
        const hay = [l.id, l.name, l.phone, l.email, l.destination, l.course, l.intake, l.owner, l.message, l.notes].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }
  function exportCsvUrl() {
    return "/admin/api.php?" + new URLSearchParams({ action: "export_csv", status: "all", destination: state.dest, q: state.q }).toString();
  }

  // ---------- Mutations ----------
  async function moveLeadStage(id, targetStage, isUndo = false) {
    const lead = getLead(id);
    if (!lead || lead.status === targetStage) return;
    const prev = lead.status;
    lead.status = targetStage;
    render();
    const res = await apiPost({ action: "update_lead", id, patch: { status: targetStage } });
    if (res.ok) {
      replaceLead(res.data.lead);
      toast(isUndo ? `Restored to ${state.statuses[targetStage]}` : `Moved to ${state.statuses[targetStage]}`, false, isUndo ? null : () => moveLeadStage(id, prev, true));
    } else {
      lead.status = prev;
      toast("Could not move lead.", true);
    }
    render();
  }
  async function patchLead(id, patch, msg = "Saved") {
    const res = await apiPost({ action: "update_lead", id, patch });
    if (res.ok) { replaceLead(res.data.lead); if (msg) toast(msg); render(); return res.data.lead; }
    toast(res.data.error || "Update failed.", true);
    return null;
  }
  async function logActivity(id, type, text, silent = false) {
    const res = await apiPost({ action: "add_activity", id, type, text });
    if (res.ok) { replaceLead(res.data.lead); if (!silent) toast(type === "note" ? "Note added" : "Activity logged"); render(); }
    else if (!silent) toast("Could not save activity.", true);
  }

  // ---------- Overlays ----------
  const root = document.getElementById("bo-crm-app");
  const drawerBackdrop = el("div", { class: "drawer-backdrop", onclick: () => { state.selectedId = null; renderDrawer(); } });
  const drawer = el("aside", { class: "drawer", "aria-label": "Lead details" });
  const mobScrim = el("div", { class: "mob-scrim", onclick: () => { state.mobileNavOpen = false; render(); } });
  const addDlg = el("dialog", { class: "dlg" });
  const cmdDlg = el("dialog", { class: "cmd-dlg" });
  document.body.append(drawerBackdrop, drawer, mobScrim, addDlg, cmdDlg);

  // ---------- Command Palette (Ctrl+K / /) ----------
  function openCmd() {
    const input = el("input", { class: "cmd-input", type: "search", placeholder: "Jump to student, view, or action…" });
    const list = el("div", { class: "cmd-list" });
    const renderCmd = () => {
      const q = input.value.trim().toLowerCase();
      const actions = [
        ["New Student Lead", "Action · N", () => openAddModal()],
        ["Executive Overview", "View · 1", () => setView("overview")],
        ["Pipeline Board (Kanban)", "View · 2", () => setView("board")],
        ["Consultations & Bookings", "View · 3", () => setView("bookings")],
        ["All Leads Table", "View · 4", () => setView("list")],
        ["Founder Insights", "View · 5", () => setView("insights")],
        ["Workspace Settings", "View · 6", () => setView("settings")],
        ["Export Leads CSV", "Download", () => { location.href = exportCsvUrl(); }],
      ].filter(([t]) => !q || t.toLowerCase().includes(q));
      const matchedLeads = state.leads.filter((l) => !q || [l.name, l.phone, l.email, l.destination, l.id].join(" ").toLowerCase().includes(q)).slice(0, 8);
      list.textContent = "";
      for (const [label, meta, fn] of actions) {
        list.append(el("button", { class: "cmd-item", type: "button", onclick: () => { cmdDlg.close(); fn(); } }, label, el("span", { class: "cmd-item__meta" }, meta)));
      }
      for (const l of matchedLeads) {
        list.append(el("button", { class: "cmd-item", type: "button", onclick: () => { cmdDlg.close(); state.selectedId = l.id; renderDrawer(); } },
          el("span", {}, l.name || l.id),
          el("span", { class: "cmd-item__meta" }, [l.destination, state.statuses[l.status]].filter(Boolean).join(" · "))));
      }
    };
    input.addEventListener("input", renderCmd);
    cmdDlg.textContent = "";
    cmdDlg.append(input, list);
    cmdDlg.onclick = (e) => { if (e.target === cmdDlg) cmdDlg.close(); };
    renderCmd();
    cmdDlg.showModal();
    input.focus();
  }

  // ---------- Add Lead Modal ----------
  function openAddModal(defaultStage = "new") {
    let forceSave = false;
    const dupBox = el("div", { class: "alert alert--warn hidden" });
    const nameIn = el("input", { class: "input", required: true, placeholder: "Student full name" });
    const phoneIn = el("input", { class: "input", placeholder: "+91 98765 43210" });
    const emailIn = el("input", { class: "input", type: "email", placeholder: "student@example.com" });
    const destIn = el("input", { class: "input", placeholder: "United Kingdom, USA, Germany…" });
    const courseIn = el("input", { class: "input", placeholder: "MSc Data Science, MBBS…" });
    const intakeIn = el("input", { class: "input", placeholder: "Fall 2027" });
    const budgetIn = el("input", { class: "input", placeholder: "₹30L / Loan needed" });
    const scoreIn = el("input", { class: "input", placeholder: "IELTS 7.0 / Pending" });
    const sourceSel = el("select", { class: "input" }, ["walk_in", "phone_call", "whatsapp", "instagram", "referral", "manual"].map((s) => el("option", { value: s }, s.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()))));
    const stageSel = el("select", { class: "input" }, STAGE_KEYS.map((s) => el("option", { value: s, selected: s === defaultStage }, state.statuses[s])));
    const prioSel = el("select", { class: "input" }, Object.entries(state.priorities).map(([k, v]) => el("option", { value: k, selected: k === "warm" }, v)));
    const ownerSel = el("select", { class: "input" }, el("option", { value: "" }, "Unassigned"), state.team.map((m) => el("option", { value: m }, m)));
    const fuIn = el("input", { class: "input", type: "date" });
    const msgIn = el("textarea", { class: "input", placeholder: "Goals, background, questions…" });
    const submitBtn = el("button", { class: "btn btn--primary btn--block", type: "submit" }, "Add Lead to Pipeline");

    const form = el("form", {
      class: "dlg__body",
      onsubmit: async (e) => {
        e.preventDefault();
        submitBtn.disabled = true;
        const res = await apiPost({
          action: "create_lead", name: nameIn.value.trim(), phone: phoneIn.value.trim(), email: emailIn.value.trim(),
          destination: destIn.value.trim(), course: courseIn.value.trim(), intake: intakeIn.value.trim(),
          budget: budgetIn.value.trim(), test_score: scoreIn.value.trim(), source: sourceSel.value,
          status: stageSel.value, priority: prioSel.value, owner: ownerSel.value, follow_up: fuIn.value,
          message: msgIn.value.trim(), force: forceSave,
        });
        submitBtn.disabled = false;
        if (res.status === 409 && res.data.duplicates) {
          dupBox.textContent = "";
          dupBox.append(el("strong", {}, "Possible duplicate student found:"));
          const ul = el("ul", { class: "dup-list" });
          for (const d of res.data.duplicates) {
            ul.append(el("li", {}, `${d.name || d.id} (${state.statuses[d.status] || d.status}) — `,
              el("a", { href: "#", onclick: (ev) => { ev.preventDefault(); addDlg.close(); state.selectedId = d.id; renderDrawer(); } }, "Open existing")));
          }
          dupBox.append(ul);
          dupBox.classList.remove("hidden");
          forceSave = true;
          submitBtn.textContent = "Save Anyway as New Lead";
          return;
        }
        if (res.ok) {
          replaceLead(res.data.lead);
          addDlg.close();
          toast(`Added ${res.data.lead.name || res.data.lead.id}`);
          state.selectedId = res.data.lead.id;
          render();
        } else toast(res.data.error || "Could not create lead.", true);
      },
    },
      dupBox,
      el("div", { class: "profile-grid" },
        el("div", { class: "field" }, el("label", {}, "Student Name *"), nameIn),
        el("div", { class: "field" }, el("label", {}, "Phone / WhatsApp"), phoneIn),
        el("div", { class: "field" }, el("label", {}, "Email"), emailIn),
        el("div", { class: "field" }, el("label", {}, "Destination"), destIn),
        el("div", { class: "field" }, el("label", {}, "Course / Degree"), courseIn),
        el("div", { class: "field" }, el("label", {}, "Intake"), intakeIn),
        el("div", { class: "field" }, el("label", {}, "Budget / Loan"), budgetIn),
        el("div", { class: "field" }, el("label", {}, "IELTS / Score"), scoreIn),
        el("div", { class: "field" }, el("label", {}, "Stage"), stageSel),
        el("div", { class: "field" }, el("label", {}, "Priority"), prioSel),
        el("div", { class: "field" }, el("label", {}, "Source"), sourceSel),
        el("div", { class: "field" }, el("label", {}, "Assign To"), ownerSel),
        el("div", { class: "field span2" }, el("label", {}, "Follow-up Date"), fuIn),
        el("div", { class: "field span2" }, el("label", {}, "Notes / Message"), msgIn)),
      submitBtn);

    addDlg.textContent = "";
    addDlg.append(
      el("div", { class: "dlg__head" }, el("h2", {}, "New Student Lead"), el("button", { class: "btn btn--icon btn--ghost", type: "button", "aria-label": "Close", onclick: () => addDlg.close() }, icon("close"))),
      form);
    addDlg.showModal();
    nameIn.focus();
  }

  // ---------- Sidebar ----------
  function buildSidebar() {
    const overdue = state.leads.filter(isOverdue).length;
    const newCount = state.leads.filter((l) => l.status === "new").length;
    const upcomingBk = state.bookings.filter((b) => b.status === "confirmed" && b.local_date >= state.today).length;
    const navBtn = (id, label, ic, badge, isCoral = false) =>
      el("button", {
        class: "nav__item" + (state.view === id ? " is-active" : ""),
        type: "button",
        onclick: () => setView(id),
      },
        el("span", { class: "nav__item-l" }, el("span", { class: "nav__ico" }, icon(ic)), label),
        badge ? el("span", { class: "nav__badge" + (isCoral ? " nav__badge--coral" : "") }, String(badge)) : null);

    return el("aside", { class: "sidebar" + (state.mobileNavOpen ? " is-open" : "") },
      el("div", { class: "sidebar__brand" },
        el("span", { class: "sidebar__logo-box" }, el("img", { class: "sidebar__logo", src: "/images/brand/bold-logo.png", alt: "Bold Overseas" })),
        el("div", { class: "sidebar__meta" },
          el("span", { class: "sidebar__suite" }, "Suite"),
          el("span", { class: "sidebar__env" }, "CRM"))),
      el("nav", { class: "nav-group", "aria-label": "Workspace" },
        el("div", { class: "nav-label" }, "Workspace"),
        navBtn("overview", "Overview", "home", overdue > 0 ? overdue : null, true),
        navBtn("board", "Pipeline", "board", newCount > 0 ? newCount : null, true),
        navBtn("bookings", "Bookings", "calendar", upcomingBk > 0 ? upcomingBk : null),
        navBtn("list", "All Leads", "list", state.leads.length || null)),
      el("nav", { class: "nav-group", "aria-label": "Growth" },
        el("div", { class: "nav-label" }, "Growth"),
        navBtn("insights", "Insights", "insights"),
        navBtn("settings", "Settings", "settings")),
      el("div", { class: "sidebar__foot" },
        el("div", { class: "sys-card" },
          el("div", { class: "sys-line" }, el("span", {}, el("span", { class: "sys-dot" }), "Storage"), el("strong", {}, state.driver.toUpperCase())),
          el("div", { class: "sys-line" }, el("span", {}, el("span", { class: "sys-dot" }), "Scheduler"), el("strong", {}, "Unlimited")),
          el("div", { class: "sys-line" }, el("span", {}, el("span", { class: "sys-dot" + (state.telegramActive ? "" : " sys-dot--amber") }), "Telegram"), el("strong", {}, state.telegramActive ? "Live" : "Setup"))),
        el("div", { class: "sidebar__actions" },
          el("a", { class: "sidebar__link", href: "/book-consultation", target: "_blank", rel: "noopener" }, icon("ext"), "Booking Page"),
          el("a", { class: "sidebar__link", href: "/", target: "_blank", rel: "noopener" }, icon("ext"), "Live Website"),
          el("button", { class: "sidebar__link", type: "button", onclick: () => document.getElementById("bo-logout-form").submit() }, icon("logout"), "Sign Out"))));
  }

  // ---------- Overview View ----------
  function buildOverviewView(list) {
    const overdue = list.filter((l) => l.follow_up && l.follow_up < state.today && !["approved", "closed"].includes(l.status));
    const dueToday = list.filter(isDueToday);
    const dueIds = new Set([...overdue, ...dueToday].map((l) => l.id));
    const newUn = list.filter((l) => l.status === "new");
    const newUnUnique = newUn.filter((l) => !dueIds.has(l.id));
    const approved = list.filter((l) => l.status === "approved").length;
    const upcomingBk = state.bookings.filter((b) => b.status === "confirmed" && b.local_date >= state.today).slice(0, 5);
    const dateLabel = new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" });

    const qList = (title, tone, ic, items, emptyMsg, tagFn) =>
      el("section", { class: "panel" },
        el("div", { class: "panel__head" },
          el("div", { class: "panel__head-l" }, iconTile(ic, tone, true), el("h2", {}, title)),
          el("span", { class: "chip" }, String(items.length))),
        items.length
          ? el("div", { class: "qlist" }, items.slice(0, 6).map((l) =>
              el("div", { class: "qrow", onclick: () => { state.selectedId = l.id; renderDrawer(); } },
                el("div", { class: "qrow__l" },
                  avatar(l.name || "?"),
                  el("div", { class: "qrow__info" },
                    el("div", { class: "qrow__name" }, l.name || "Website Enquiry"),
                    el("div", { class: "qrow__meta" }, [l.destination, l.phone || l.email, state.statuses[l.status]].filter(Boolean).join(" · ")))),
                el("div", { class: "qrow__r", onclick: (e) => e.stopPropagation() },
                  tagFn(l),
                  l.phone ? el("a", { class: "mini-act", href: telHref(l.phone), title: "Call", onclick: () => logActivity(l.id, "call", "Initiated phone call", true) }, icon("phone")) : null,
                  l.phone ? el("a", { class: "mini-act mini-act--wa", href: waUrl(l.phone, waTemplates(l)[0].text), target: "_blank", rel: "noopener", title: "WhatsApp", onclick: () => logActivity(l.id, "whatsapp", "Opened WhatsApp message", true) }, icon("wa")) : null))))
          : el("div", { class: "empty-sm" }, emptyMsg));

    return el("div", { class: "view" },
      el("section", { class: "hero-brief" },
        el("div", {},
          el("p", { class: "hero-brief__eyebrow" }, dateLabel + " · IST"),
          el("h2", { class: "hero-brief__title" }, `${greeting()}, Bold Overseas`),
          el("p", { class: "hero-brief__sub" }, `${overdue.length + dueToday.length} follow-up${overdue.length + dueToday.length === 1 ? "" : "s"} due · ${newUn.length} new uncontacted · ${upcomingBk.length} upcoming consultation${upcomingBk.length === 1 ? "" : "s"}`)),
        el("div", { class: "hero-brief__actions" },
          el("button", { class: "btn", type: "button", onclick: () => { state.view = "board"; render(); } }, icon("board"), "Open Pipeline"),
          el("button", { class: "btn btn--coral", type: "button", onclick: () => openAddModal() }, icon("plus"), "New Lead"))),

      el("div", { class: "kpi-row" },
        el("div", { class: "kpi" },
          el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Total Pipeline"), iconTile("users", "navy")),
          el("div", { class: "kpi__val" }, String(list.length)),
          el("div", { class: "kpi__sub" }, `${newUn.length} awaiting first contact`)),
        el("div", { class: "kpi" },
          el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Action Needed"), iconTile("clock", overdue.length ? "coral" : "amber")),
          el("div", { class: "kpi__val" }, String(overdue.length + dueToday.length)),
          el("div", { class: "kpi__sub" }, `${overdue.length} overdue · ${dueToday.length} today`)),
        el("div", { class: "kpi" },
          el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Consultations"), iconTile("calendar", "violet")),
          el("div", { class: "kpi__val" }, String(upcomingBk.length)),
          el("div", { class: "kpi__sub" }, "Unlimited built-in scheduler")),
        el("div", { class: "kpi" },
          el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Visa Approved"), iconTile("check", "emerald")),
          el("div", { class: "kpi__val" }, String(approved)),
          el("div", { class: "kpi__sub" }, list.length ? `${Math.round((approved / list.length) * 100)}% of pipeline` : "Ready for first wins"))),

      el("div", { class: "ov-grid" },
        el("div", { class: "stack" },
          qList("Overdue & Due Today", "coral", "bolt", [...overdue, ...dueToday], "All caught up — zero pending follow-ups.", (l) => el("span", { class: "chip chip--hot" }, fmtShortDate(l.follow_up))),
          qList("New Leads (Unscheduled)", "sky", "spark", newUnUnique, newUn.length ? "Every new lead already has a follow-up in the queue above." : "Zero new leads waiting — great response speed.", (l) => el("span", { class: "chip chip--sky" }, timeAgo(l.created_at))),
          el("section", { class: "panel" },
            el("div", { class: "panel__head" },
              el("div", { class: "panel__head-l" }, iconTile("calendar", "violet", true), el("h2", {}, "Upcoming Consultations")),
              el("button", { class: "btn btn--sm btn--ghost", type: "button", onclick: () => setView("bookings") }, "Manage all")),
            upcomingBk.length
              ? el("div", { class: "qlist" }, upcomingBk.map((b) =>
                  el("div", { class: "qrow", onclick: () => { if (b.lead_id) { state.selectedId = b.lead_id; renderDrawer(); } } },
                    el("div", { class: "qrow__l" },
                      avatar(b.name || "?"),
                      el("div", { class: "qrow__info" },
                        el("div", { class: "qrow__name" }, b.name),
                        el("div", { class: "qrow__meta" }, `${fmtShortDate(b.local_date)} · ${b.local_time} IST` + (b.destination ? ` · ${b.destination}` : "")))),
                    el("div", { class: "qrow__r" }, el("span", { class: "chip chip--violet" }, "Confirmed")))))
              : el("div", { class: "empty-sm" }, "No consultations scheduled yet — students booking on your website appear here automatically."))),
        el("section", { class: "panel" },
          el("div", { class: "panel__head" },
            el("div", { class: "panel__head-l" }, iconTile("bolt", "amber", true), el("h2", {}, "Live Activity Feed")),
            el("span", { class: "chip chip--ok" }, "Real-time")),
          state.recentActivity.length
            ? el("div", { class: "feed-pad" }, el("div", { class: "timeline" }, state.recentActivity.slice(0, 14).map((a) =>
                el("div", { class: "titem titem--" + (a.type || "note") },
                  el("div", { class: "titem__text" }, el("strong", {}, (a.name || a.lead_id || "Lead") + ": "), a.text),
                  el("div", { class: "titem__meta" }, `${a.actor || "System"} · ${timeAgo(a.created_at)}`)))))
            : el("div", { class: "empty-sm" }, "Activity appears here as leads arrive, move stages, or get contacted."))));
  }

  // ---------- Spacious / Compact Kanban Board ----------
  function buildBoardView(list) {
    const board = el("div", { class: "board" + (state.boardDensity === "compact" ? " board--compact" : "") });
    for (const stage of STAGE_KEYS) {
      const colLeads = list.filter((l) => l.status === stage);
      const cardsWrap = el("div", { class: "col__cards" });
      if (!colLeads.length) {
        cardsWrap.append(el("div", { class: "col__empty" }, "Drop a student here"));
      } else {
        for (const lead of colLeads) {
          const dp = docProgress(lead);
          const overdue = isOverdue(lead);
          const isBookedChip = isBookingIntake(lead.intake);
          const showFuChip = !!lead.follow_up && !isBookedChip;
          const card = el("article", {
            class: "kcard",
            draggable: "true",
            onclick: () => { state.selectedId = lead.id; renderDrawer(); },
            ondragstart: (e) => {
              state.dragId = lead.id;
              card.classList.add("is-dragging");
              try { e.dataTransfer.setData("text/plain", lead.id); e.dataTransfer.effectAllowed = "move"; } catch { /* ignore */ }
            },
            ondragend: () => { state.dragId = null; card.classList.remove("is-dragging"); document.querySelectorAll(".col.is-over").forEach((c) => c.classList.remove("is-over")); },
          },
            el("div", { class: "kcard__head" },
              el("div", { class: "kcard__who" },
                avatar(lead.name || lead.id),
                el("div", { class: "qrow__info" },
                  el("h3", { class: "kcard__name" }, lead.name || "Website Enquiry"),
                  el("div", { class: "kcard__course" }, lead.course || lead.phone || lead.email || lead.id))),
              el("span", { class: "prio-dot prio-" + lead.priority, title: "Priority: " + lead.priority })),
            el("div", { class: "kcard__chips" },
              countryBadge(lead.destination),
              lead.intake ? el("span", { class: "chip" + (isBookedChip ? " chip--violet" : "") }, lead.intake.replace(", ", " · ").replace(/\b20(\d\d)\b/g, "'$1")) : null,
              showFuChip && overdue ? el("span", { class: "chip chip--hot" }, fmtShortDate(lead.follow_up) === "Today" ? "Due today" : "Overdue · " + fmtShortDate(lead.follow_up)) : null,
              showFuChip && !overdue ? el("span", { class: "chip chip--violet" }, fmtShortDate(lead.follow_up)) : null),
            el("div", { class: "docbar", title: `${dp.done} of ${dp.total} docs ready` },
              el("progress", { class: "bo-prog" + (dp.done === dp.total ? " bo-prog--green" : ""), max: "100", value: String(dp.pct), "aria-label": `${dp.done}/${dp.total} docs ready` }),
              el("span", {}, `${dp.done}/${dp.total}`)),
            el("div", { class: "kcard__foot" },
              el("div", { class: "kcard__owner" },
                lead.owner ? avatar(lead.owner, true) : null,
                el("span", {}, lead.owner || timeAgo(lead.created_at))),
              el("div", { class: "kcard__acts", onclick: (e) => e.stopPropagation() },
                el("select", { class: "input input--sm kcard__move-mob", "aria-label": "Move stage", onchange: (e) => moveLeadStage(lead.id, e.target.value) },
                  STAGE_KEYS.map((s) => el("option", { value: s, selected: lead.status === s }, state.statuses[s]))),
                lead.phone ? el("a", { class: "mini-act", href: telHref(lead.phone), title: "Call", onclick: () => logActivity(lead.id, "call", "Initiated phone call", true) }, icon("phone")) : null,
                lead.phone ? el("a", { class: "mini-act mini-act--wa", href: waUrl(lead.phone, waTemplates(lead)[0].text), target: "_blank", rel: "noopener", title: "WhatsApp", onclick: () => logActivity(lead.id, "whatsapp", "Opened WhatsApp intro message", true) }, icon("wa")) : null)));
          cardsWrap.append(card);
        }
      }
      const col = el("section", {
        class: "col",
        ondragover: (e) => { e.preventDefault(); col.classList.add("is-over"); },
        ondragleave: (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove("is-over"); },
        ondrop: (e) => {
          e.preventDefault();
          col.classList.remove("is-over");
          const lid = state.dragId || e.dataTransfer?.getData("text/plain");
          if (lid) moveLeadStage(lid, stage);
        },
      },
        el("div", { class: "col__head" },
          el("span", { class: "col__title" }, el("span", { class: "col__dot dot-" + stage }), state.statuses[stage]),
          el("div", { class: "col__head-r" },
            el("span", { class: "col__count" }, String(colLeads.length)),
            el("button", { class: "col__add", type: "button", title: `Add lead to ${state.statuses[stage]}`, onclick: () => openAddModal(stage) }, icon("plus")))),
        cardsWrap);
      board.append(col);
    }
    return el("div", { class: "view view--board" }, board);
  }

  // ---------- Bookings & Availability View ----------
  function buildBookingsView() {
    const bc = state.bookingConfig;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const wdays = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [7, "Sun"]];
    const selectedDays = new Set((bc.weekdays || [1, 2, 3, 4, 5, 6]).map(Number));

    const startH = el("input", { class: "input input--sm", type: "number", min: "6", max: "20", value: String(bc.start_hour ?? 10) });
    const endH = el("input", { class: "input input--sm", type: "number", min: "7", max: "22", value: String(bc.end_hour ?? 19) });
    const slotMin = el("select", { class: "input input--sm" }, [15, 30, 45, 60].map((m) => el("option", { value: String(m), selected: Number(bc.slot_minutes || 30) === m }, `${m} minutes`)));
    const daysAhead = el("input", { class: "input input--sm", type: "number", min: "3", max: "30", value: String(bc.days_ahead ?? 14) });
    const meetLabel = el("input", { class: "input input--sm", value: bc.meeting_label || "Google Meet / Phone Call" });
    const meetLink = el("input", { class: "input input--sm", type: "url", placeholder: "https://meet.google.com/...", value: bc.meeting_link || "" });
    const blockedIn = el("textarea", { class: "input input--sm", placeholder: "One YYYY-MM-DD per line (holidays)" });
    blockedIn.value = (bc.blocked_dates || []).join("\n");

    const dayPills = wdays.map(([num, lbl]) => {
      const pill = el("label", { class: "wd-pill" + (selectedDays.has(num) ? " is-on" : "") },
        el("input", {
          type: "checkbox",
          checked: selectedDays.has(num),
          onchange: (e) => {
            if (e.target.checked) selectedDays.add(num);
            else selectedDays.delete(num);
            pill.classList.toggle("is-on", e.target.checked);
          },
        }),
        lbl);
      return pill;
    });

    const saveCfgBtn = el("button", {
      class: "btn btn--primary btn--block",
      type: "button",
      onclick: async () => {
        const res = await apiPost({
          action: "update_booking_config",
          booking: {
            weekdays: [...selectedDays].sort(),
            start_hour: Number(startH.value),
            end_hour: Number(endH.value),
            slot_minutes: Number(slotMin.value),
            days_ahead: Number(daysAhead.value),
            meeting_label: meetLabel.value.trim(),
            meeting_link: meetLink.value.trim(),
            blocked_dates: blockedIn.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
          },
        });
        if (res.ok) { state.bookingConfig = res.data.bookingConfig; toast("Availability saved — live on website"); render(); }
        else toast(res.data.error || "Could not save availability.", true);
      },
    }, "Save Availability");

    return el("div", { class: "view" },
      el("div", { class: "bk-grid" },
        el("section", { class: "panel" },
          el("div", { class: "panel__head" },
            el("div", { class: "panel__head-l" }, iconTile("calendar", "violet", true), el("h2", {}, "Consultation Bookings")),
            el("span", { class: "chip chip--ok" }, "Unlimited · Self-hosted")),
          state.bookings.length
            ? el("div", { class: "qlist" }, state.bookings.map((b) => {
                const [, mm, dd] = String(b.local_date || "2027-01-01").split("-");
                const mLbl = months[Math.max(0, Number(mm) - 1)] || "";
                const stChipCls = b.status === "confirmed" ? "chip--violet" : b.status === "completed" ? "chip--ok" : "chip--hot";
                return el("div", { class: "bk-card" },
                  el("div", { class: "bk-date" }, el("div", { class: "bk-date__m" }, mLbl), el("div", { class: "bk-date__d" }, String(Number(dd) || ""))),
                  el("div", {},
                    el("div", { class: "bk-info__t" }, `${b.name || "Student"} · ${b.local_time} IST`),
                    el("div", { class: "bk-info__m" }, [b.destination, b.phone, b.email].filter(Boolean).join(" · ")),
                    b.message ? el("div", { class: "bk-info__m" }, b.message) : null),
                  el("div", { class: "bk-actions" },
                    el("span", { class: "chip " + stChipCls }, state.bookingStatuses[b.status] || b.status),
                    el("a", { class: "mini-act", href: bookingGcal(b), target: "_blank", rel: "noopener", title: "Add to Google Calendar" }, icon("calendar")),
                    b.phone ? el("a", { class: "mini-act mini-act--wa", href: waUrl(b.phone, `Hi ${b.name || ""}! Confirming your Bold Overseas consultation on ${b.local_date} at ${b.local_time} IST.`), target: "_blank", rel: "noopener", title: "WhatsApp reminder" }, icon("wa")) : null,
                    el("select", {
                      class: "input input--sm note-type-sel",
                      onchange: async (e) => {
                        const res = await apiPost({ action: "update_booking_status", id: b.id, status: e.target.value });
                        if (res.ok) { b.status = e.target.value; toast("Booking updated"); render(); }
                        else toast("Update failed.", true);
                      },
                    }, Object.entries(state.bookingStatuses).map(([k, v]) => el("option", { value: k, selected: b.status === k }, v)))));
              }))
            : el("div", { class: "empty-sm" }, "No consultations yet. Students booking on /book-consultation appear here automatically and ping Telegram + Email.")),
        el("section", { class: "card-box" },
          el("h2", {}, "Scheduler Availability"),
          el("p", {}, "Live slots on boldoverseas.com/book-consultation update instantly — zero Calendly credits needed."),
          el("div", { class: "field" }, el("label", {}, "Working Days"), el("div", { class: "weekdays" }, dayPills)),
          el("div", { class: "profile-grid" },
            el("div", { class: "field" }, el("label", {}, "Start Hour (IST)"), startH),
            el("div", { class: "field" }, el("label", {}, "End Hour (IST)"), endH),
            el("div", { class: "field" }, el("label", {}, "Slot Length"), slotMin),
            el("div", { class: "field" }, el("label", {}, "Days Open Ahead"), daysAhead),
            el("div", { class: "field span2" }, el("label", {}, "Meeting Label"), meetLabel),
            el("div", { class: "field span2" }, el("label", {}, "Google Meet / Zoom Link (optional)"), meetLink),
            el("div", { class: "field span2" }, el("label", {}, "Blocked Dates / Holidays"), blockedIn)),
          saveCfgBtn)));
  }

  // ---------- Airy All Leads Table ----------
  function buildListView(list) {
    const dir = state.sortDir === "asc" ? 1 : -1;
    const sorted = [...list].sort((a, b) => String(a[state.sortKey] || "").localeCompare(String(b[state.sortKey] || "")) * dir);
    const th = (key, label) => el("th", {
      onclick: () => {
        if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        else { state.sortKey = key; state.sortDir = key === "created_at" ? "desc" : "asc"; }
        render();
      },
    }, label + (state.sortKey === key ? (state.sortDir === "asc" ? " ↑" : " ↓") : ""));

    return el("div", { class: "view" },
      el("div", { class: "table-wrap" },
        el("table", { class: "ltable" },
          el("thead", {}, el("tr", {}, th("name", "Student"), th("destination", "Country"), th("status", "Stage"), th("priority", "Priority"), el("th", {}, "Docs"), th("follow_up", "Follow-up"), th("owner", "Owner"), th("created_at", "Added"))),
          el("tbody", {}, sorted.length ? sorted.map((l) => {
            const dp = docProgress(l);
            return el("tr", { onclick: () => { state.selectedId = l.id; renderDrawer(); } },
              el("td", {}, el("div", { class: "ltable__who" }, avatar(l.name || l.id), el("div", {}, el("div", { class: "ltable__name" }, l.name || "Website Enquiry"), el("div", { class: "ltable__sub" }, [l.phone, l.email].filter(Boolean).join(" · ") || l.id)))),
              el("td", {}, countryBadge(l.destination) || "—"),
              el("td", { onclick: (e) => e.stopPropagation() }, el("select", { class: "input input--sm", onchange: (e) => moveLeadStage(l.id, e.target.value) }, STAGE_KEYS.map((s) => el("option", { value: s, selected: l.status === s }, state.statuses[s])))),
              el("td", {}, el("span", { class: "chip " + (l.priority === "hot" ? "chip--hot" : l.priority === "warm" ? "chip--warm" : "") }, state.priorities[l.priority])),
              el("td", {}, el("div", { class: "docbar" }, el("progress", { class: "bo-prog" + (dp.done === dp.total ? " bo-prog--green" : ""), max: "100", value: String(dp.pct) }), `${dp.done}/${dp.total}`)),
              el("td", {}, l.follow_up ? el("span", { class: isOverdue(l) ? "chip chip--hot" : "chip" }, fmtShortDate(l.follow_up)) : "—"),
              el("td", {}, l.owner ? el("div", { class: "kcard__owner" }, avatar(l.owner, true), l.owner) : "—"),
              el("td", { class: "ltable__sub" }, timeAgo(l.created_at)));
          }) : el("tr", {}, el("td", { colspan: 8, class: "empty-sm" }, "No matching leads."))))));
  }

  // ---------- Insights View with Smooth SVG 14-Day Intake Area Chart ----------
  function buildIntakeChart(list) {
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      days.push(d.toISOString().slice(0, 10));
    }
    const counts = days.map((d) => list.filter((l) => String(l.created_at || "").slice(0, 10) === d).length);
    const activeDays = counts.filter((c) => c > 0).length;
    const maxRaw = Math.max(...counts, 0);
    const maxV = Math.max(4, Math.ceil(maxRaw / 2) * 2);
    const midV = maxV / 2;
    const W = 720, H = 196, PL = 34, PR = 14, PY = 24;
    const pts = counts.map((v, i) => ({
      x: PL + (i * (W - PL - PR)) / (days.length - 1),
      y: H - PY - (v / maxV) * (H - PY * 2),
      v, d: days[i],
    }));
    let lineD = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const cx = (pts[i - 1].x + pts[i].x) / 2;
      lineD += ` C${cx},${pts[i - 1].y} ${cx},${pts[i].y} ${pts[i].x},${pts[i].y}`;
    }
    const areaD = `${lineD} L${pts[pts.length - 1].x},${H - PY} L${pts[0].x},${H - PY} Z`;
    const grad = svgEl("linearGradient", { id: "boAreaGrad", x1: "0", y1: "0", x2: "0", y2: "1" },
      svgEl("stop", { offset: "0%", "stop-color": "#1252a6", "stop-opacity": "0.28" }),
      svgEl("stop", { offset: "100%", "stop-color": "#1252a6", "stop-opacity": "0.0" }));
    const yTick = (y, label, dash = false) => [
      svgEl("line", { x1: PL, y1: y, x2: W - PR, y2: y, stroke: dash ? "rgba(11,31,61,0.07)" : "rgba(11,31,61,0.12)", ...(dash ? { "stroke-dasharray": "4 4" } : {}) }),
      Object.assign(svgEl("text", { x: PL - 8, y: y + 4, "text-anchor": "end", fill: "#8a99ad", "font-size": "11", "font-weight": "600" }), { textContent: String(label) }),
    ];
    const peakLabels = pts.filter((p) => p.v > 0).map((p) =>
      Object.assign(svgEl("text", { x: p.x, y: p.y - 10, "text-anchor": "middle", fill: "#0b3b7a", "font-size": "11", "font-weight": "800" }), { textContent: String(p.v) }));
    const svg = svgEl("svg", { class: "chart-svg", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "14-day lead intake chart" },
      svgEl("defs", {}, grad),
      ...yTick(H - PY, 0, false),
      ...yTick(H / 2, midV, true),
      ...yTick(PY, maxV, true),
      svgEl("path", { d: areaD, fill: "url(#boAreaGrad)" }),
      svgEl("path", { d: lineD, fill: "none", stroke: "#0b3b7a", "stroke-width": "2.6", "stroke-linecap": "round" }),
      ...pts.map((p) => svgEl("circle", { cx: p.x, cy: p.y, r: p.v > 0 ? "4.5" : "2.5", fill: p.v > 0 ? "#ff595c" : "#fff", stroke: "#0b3b7a", "stroke-width": "1.6" }, svgEl("title", {}, `${p.d}: ${p.v} leads`))),
      ...peakLabels);

    return el("section", { class: "panel span-full" },
      el("div", { class: "panel__head" },
        el("div", { class: "panel__head-l" }, iconTile("insights", "navy", true), el("h2", {}, "14-Day Lead Intake Trend")),
        el("span", { class: "chip" }, `${counts.reduce((a, b) => a + b, 0)} in last 14d`)),
      el("div", { class: "chart-box" }, svg,
        el("div", { class: "chart-legend" }, el("span", {}, fmtShortDate(days[0])), el("span", {}, fmtShortDate(days[7])), el("span", {}, fmtShortDate(days[13]))),
        activeDays <= 1 ? el("p", { class: "chart-hint" }, "Multi-day trend curves fill in automatically as leads arrive over coming days.") : null));
  }

  function buildBarsPanel(title, tone, ic, entries, total, mod = "") {
    return el("section", { class: "panel" },
      el("div", { class: "panel__head" }, el("div", { class: "panel__head-l" }, iconTile(ic, tone, true), el("h2", {}, title))),
      entries.length
        ? el("div", { class: "bars" }, entries.map(([label, count]) => {
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return el("div", { class: "bar-row" },
              el("div", { class: "bar-row__top" }, el("span", {}, label), el("span", {}, `${count} (${pct}%)`)),
              el("progress", { class: "bo-prog bo-prog--lg" + mod, max: "100", value: String(pct) }));
          }))
        : el("div", { class: "empty-sm" }, "Add leads to see real breakdowns."));
  }

  function buildInsightsView(list) {
    const total = list.length;
    const countStage = (keys) => list.filter((l) => keys.includes(l.status)).length;
    const funnel = [
      ["Total Leads", total],
      ["Contacted & Beyond", countStage(["contacted", "booked", "applied", "approved"])],
      ["Consultation Booked+", countStage(["booked", "applied", "approved"])],
      ["Applied & Beyond", countStage(["applied", "approved"])],
      ["Visa Approved", countStage(["approved"])],
    ];
    const groupBy = (fn) => {
      const m = new Map();
      for (const l of list) { const k = fn(l) || "Unspecified"; m.set(k, (m.get(k) || 0) + 1); }
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    };
    const waiting24h = list.filter((l) => l.status === "new" && (Date.now() - Date.parse(l.created_at)) > 86400000).length;
    const docsAvg = total ? Math.round(list.reduce((s, l) => s + docProgress(l).pct, 0) / total) : 0;

    return el("div", { class: "view" },
      el("div", { class: "kpi-row" },
        el("div", { class: "kpi" }, el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Total Pipeline"), iconTile("users", "navy")), el("div", { class: "kpi__val" }, String(total)), el("div", { class: "kpi__sub" }, "Filtered leads")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Uncontacted > 24h"), iconTile("clock", waiting24h ? "coral" : "emerald")), el("div", { class: "kpi__val" }, String(waiting24h)), el("div", { class: "kpi__sub" }, "Target SLA: under 2 hrs")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Avg Doc Readiness"), iconTile("check", "sky")), el("div", { class: "kpi__val" }, `${docsAvg}%`), el("div", { class: "kpi__sub" }, "Across 7 checklist docs")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__top" }, el("span", { class: "kpi__label" }, "Approval Rate"), iconTile("spark", "emerald")), el("div", { class: "kpi__val" }, total ? `${Math.round((countStage(["approved"]) / total) * 100)}%` : "0%"), el("div", { class: "kpi__sub" }, "Leads → Visa Approved"))),
      el("div", { class: "insights-grid" },
        buildIntakeChart(list),
        buildBarsPanel("Conversion Funnel", "emerald", "check", funnel, Math.max(total, 1), " bo-prog--green"),
        buildBarsPanel("Leads by Country", "navy", "spark", groupBy((l) => (l.destination || "").trim()), Math.max(total, 1)),
        buildBarsPanel("Leads by Source", "coral", "bolt", groupBy((l) => (l.source || "contact_form").replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())), Math.max(total, 1), " bo-prog--coral"),
        buildBarsPanel("Leads by Counsellor", "violet", "users", groupBy((l) => (l.owner || "").trim() || "Unassigned"), Math.max(total, 1))));
  }

  // ---------- Settings View ----------
  function buildSettingsView() {
    const teamIn = el("textarea", { class: "input", placeholder: "One counsellor name per line" });
    teamIn.value = state.team.join("\n");
    const curPw = el("input", { class: "input", type: "password", autocomplete: "current-password", required: true });
    const newPw = el("input", { class: "input", type: "password", autocomplete: "new-password", minlength: 10, required: true });
    const copyUrl = (label, url) => el("button", {
      class: "btn btn--sm",
      type: "button",
      onclick: async () => { try { await navigator.clipboard.writeText(url); toast(`Copied ${label}`); } catch { toast(url); } },
    }, icon("copy"), label);

    return el("div", { class: "view" },
      el("div", { class: "settings-grid" },
        el("section", { class: "card-box" },
          el("h2", {}, "Team Counsellors"),
          el("p", {}, "Add names (one per line) for ownership filters, avatars, and lead assignment."),
          el("div", { class: "field" }, teamIn),
          el("button", {
            class: "btn btn--primary",
            type: "button",
            onclick: async () => {
              const names = teamIn.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
              const res = await apiPost({ action: "update_team", team: names });
              if (res.ok) { state.team = res.data.team; teamIn.value = state.team.join("\n"); toast("Team saved"); render(); }
              else toast(res.data.error || "Update failed.", true);
            },
          }, "Save Team List")),
        el("section", { class: "card-box" },
          el("h2", {}, "Change Workspace Password"),
          el("p", {}, "Stored as bcrypt hash strictly outside public_html."),
          el("form", {
            onsubmit: async (e) => {
              e.preventDefault();
              const res = await apiPost({ action: "change_password", current_password: curPw.value, new_password: newPw.value });
              if (res.ok) { curPw.value = ""; newPw.value = ""; toast("Password updated"); }
              else toast(res.data.error || "Password update failed.", true);
            },
          },
            el("div", { class: "field" }, el("label", {}, "Current Password"), curPw),
            el("div", { class: "field" }, el("label", {}, "New Password (min 10 chars)"), newPw),
            el("button", { class: "btn btn--primary", type: "submit" }, "Update Password"))),
        el("section", { class: "card-box span-full" },
          el("h2", {}, "Alerts, Delivery & Quick Links"),
          el("p", {}, "Secrets remain locked inside ../bo_private/crm-config.php and are never sent to the browser."),
          el("div", { class: "status-list" },
            el("div", { class: "status-row" }, el("span", {}, "Database Engine"), el("strong", {}, `${state.driver.toUpperCase()} WAL · outside public_html`)),
            el("div", { class: "status-row" }, el("span", {}, "Enquiry Email Targets"), el("strong", {}, state.notifyEmails.join(" · ") || "—")),
            el("div", { class: "status-row" }, el("span", {}, "Telegram Phone Alerts"),
              el("div", { class: "btn-row" },
                el("span", { class: "chip " + (state.telegramActive ? "chip--ok" : "chip--warm") }, state.telegramActive ? "Connected" : "Not configured"),
                el("button", {
                  class: "btn btn--sm",
                  type: "button",
                  onclick: async () => {
                    const res = await apiPost({ action: "test_telegram" });
                    if (res.ok) toast("Test alert sent to Telegram!");
                    else toast(res.data.error || "Telegram not configured.", true);
                  },
                }, icon("send"), "Send Test Alert"))),
            el("div", { class: "status-row" }, el("span", {}, "Shareable Links"),
              el("div", { class: "btn-row" },
                copyUrl("Booking Page", "https://www.boldoverseas.com/book-consultation"),
                copyUrl("Contact Page", "https://www.boldoverseas.com/contact"))),
            el("div", { class: "status-row" }, el("span", {}, "Keyboard Shortcuts"), el("span", {}, "Ctrl+K / / Search · N New Lead · 1-6 Views · Esc Close"))))));
  }

  // ---------- Slide-Over Lead Drawer ----------
  function renderDrawer() {
    const lead = state.selectedId ? getLead(state.selectedId) : null;
    if (!lead) { drawer.classList.remove("is-open"); drawerBackdrop.classList.remove("is-open"); return; }
    const dp = docProgress(lead);
    const tpls = waTemplates(lead);
    const activeTpl = el("textarea", { class: "input", rows: 3 });
    activeTpl.value = tpls[0].text;

    const stageSel = el("select", { class: "input input--sm", onchange: (e) => moveLeadStage(lead.id, e.target.value) }, STAGE_KEYS.map((s) => el("option", { value: s, selected: lead.status === s }, state.statuses[s])));
    const prioSel = el("select", { class: "input input--sm", onchange: (e) => patchLead(lead.id, { priority: e.target.value }, "Priority updated") }, Object.entries(state.priorities).map(([k, v]) => el("option", { value: k, selected: lead.priority === k }, v)));
    const ownerSel = el("select", { class: "input input--sm", onchange: (e) => patchLead(lead.id, { owner: e.target.value }, "Owner updated") }, el("option", { value: "" }, "Unassigned"), state.team.map((m) => el("option", { value: m, selected: lead.owner === m }, m)));
    const fuIn = el("input", { class: "input input--sm" + (isOverdue(lead) ? " input--overdue" : ""), type: "date", value: lead.follow_up || "", onchange: (e) => patchLead(lead.id, { follow_up: e.target.value }, "Follow-up updated") });

    const pName = el("input", { class: "input input--sm", value: lead.name });
    const pPhone = el("input", { class: "input input--sm", value: lead.phone });
    const pEmail = el("input", { class: "input input--sm", value: lead.email });
    const pDest = el("input", { class: "input input--sm", value: lead.destination });
    const pCourse = el("input", { class: "input input--sm", value: lead.course });
    const pIntake = el("input", { class: "input input--sm", value: lead.intake });
    const pBudget = el("input", { class: "input input--sm", value: lead.budget });
    const pScore = el("input", { class: "input input--sm", value: lead.test_score });
    const pMsg = el("textarea", { class: "input input--sm" }); pMsg.value = lead.message || "";
    const pNotes = el("textarea", { class: "input input--sm", placeholder: "Persistent quick summary…" }); pNotes.value = lead.notes || "";

    const noteIn = el("textarea", { class: "input", placeholder: "Log call outcome, fee quote, parent feedback, or next step…" });
    const noteType = el("select", { class: "input input--sm note-type-sel" }, [["note", "Note"], ["call", "Call Log"], ["whatsapp", "WhatsApp"], ["email", "Email"]].map(([k, v]) => el("option", { value: k }, v)));
    const rawEntries = Object.entries(lead.fields || {}).filter(([k]) => k !== "Page");

    drawer.textContent = "";
    drawer.append(
      el("div", { class: "drawer__head" },
        el("div", { class: "drawer__head-l" },
          avatar(lead.name || lead.id),
          el("div", {},
            el("h2", { class: "drawer__name" }, lead.name || "Website Enquiry"),
            el("div", { class: "drawer__id" }, `${lead.id} · ${lead.source.replace("_", " ")} · ${fmtDateTime(lead.created_at)}`))),
        el("button", { class: "btn btn--icon btn--ghost", type: "button", "aria-label": "Close drawer", onclick: () => { state.selectedId = null; renderDrawer(); } }, icon("close"))),
      el("div", { class: "drawer__body" },
        el("div", { class: "quick-bar" },
          el("div", { class: "field" }, el("label", {}, "Stage"), stageSel),
          el("div", { class: "field" }, el("label", {}, "Priority"), prioSel),
          el("div", { class: "field" }, el("label", {}, "Assigned To"), ownerSel),
          el("div", { class: "field" }, el("label", {}, "Follow-up Date"), fuIn)),
        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Quick Outreach"),
          el("div", { class: "outreach-row" },
            lead.phone ? el("a", { class: "btn btn--sm btn--primary", href: telHref(lead.phone), onclick: () => logActivity(lead.id, "call", "Initiated phone call", true) }, icon("phone"), "Call") : null,
            lead.email ? el("a", { class: "btn btn--sm", href: `mailto:${lead.email}`, onclick: () => logActivity(lead.id, "email", "Opened email client", true) }, icon("mail"), "Email") : null,
            lead.page ? el("span", { class: "chip" }, lead.page) : null),
          lead.phone ? el("div", { class: "tpl-box" },
            el("div", { class: "tpl-row" }, tpls.map((t) => el("button", { class: "btn btn--sm", type: "button", onclick: () => { activeTpl.value = t.text; } }, t.label))),
            activeTpl,
            el("a", {
              class: "btn btn--wa btn--sm",
              href: waUrl(lead.phone, activeTpl.value),
              target: "_blank",
              rel: "noopener",
              onclick: (e) => {
                e.currentTarget.href = waUrl(lead.phone, activeTpl.value);
                logActivity(lead.id, "whatsapp", "WhatsApp sent: " + activeTpl.value.slice(0, 140), true);
              },
            }, icon("wa"), "Send on WhatsApp & Log")) : null),
        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Document Readiness", el("span", {}, `${dp.done}/${dp.total} (${dp.pct}%)`)),
          el("div", { class: "docbar" }, el("progress", { class: "bo-prog" + (dp.done === dp.total ? " bo-prog--green" : ""), max: "100", value: String(dp.pct) })),
          el("div", { class: "docs-grid" }, DOC_KEYS.map((dk) => {
            const done = !!lead.docs[dk];
            return el("label", { class: "doc-item" + (done ? " is-done" : "") },
              el("input", { type: "checkbox", checked: done, onchange: (e) => patchLead(lead.id, { docs: { [dk]: e.target.checked } }, `${state.docs[dk]} updated`) }),
              state.docs[dk]);
          }))),
        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Log Activity / Note"),
          el("form", {
            class: "note-form",
            onsubmit: async (e) => {
              e.preventDefault();
              if (!noteIn.value.trim()) return;
              await logActivity(lead.id, noteType.value, noteIn.value.trim());
            },
          }, noteIn, el("div", { class: "note-form__foot" }, noteType, el("button", { class: "btn btn--primary btn--sm", type: "submit" }, "Add to Timeline")))),
        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Activity Timeline", el("span", {}, `${(lead.activity || []).length} events`)),
          (lead.activity || []).length
            ? el("div", { class: "timeline" }, lead.activity.map((a) =>
                el("div", { class: "titem titem--" + (a.type || "note") },
                  el("div", { class: "titem__text" }, a.text),
                  el("div", { class: "titem__meta" }, `${a.actor || "System"} · ${fmtDateTime(a.created_at)}`))))
            : el("div", { class: "empty-sm" }, "No activity yet.")),
        el("form", {
          class: "dsec",
          onsubmit: async (e) => {
            e.preventDefault();
            await patchLead(lead.id, {
              name: pName.value, phone: pPhone.value, email: pEmail.value,
              destination: pDest.value, course: pCourse.value, intake: pIntake.value,
              budget: pBudget.value, test_score: pScore.value, message: pMsg.value, notes: pNotes.value,
            }, "Profile saved");
          },
        },
          el("h3", { class: "dsec__title" }, "Student Profile"),
          el("div", { class: "profile-grid" },
            el("div", { class: "field" }, el("label", {}, "Name"), pName),
            el("div", { class: "field" }, el("label", {}, "Phone"), pPhone),
            el("div", { class: "field" }, el("label", {}, "Email"), pEmail),
            el("div", { class: "field" }, el("label", {}, "Destination"), pDest),
            el("div", { class: "field" }, el("label", {}, "Course"), pCourse),
            el("div", { class: "field" }, el("label", {}, "Intake"), pIntake),
            el("div", { class: "field" }, el("label", {}, "Budget / Loan"), pBudget),
            el("div", { class: "field" }, el("label", {}, "IELTS / Score"), pScore),
            el("div", { class: "field span2" }, el("label", {}, "Enquiry Message"), pMsg),
            el("div", { class: "field span2" }, el("label", {}, "Summary Notes"), pNotes)),
          el("button", { class: "btn btn--primary btn--sm", type: "submit" }, "Save Profile")),
        rawEntries.length ? el("details", {},
          el("summary", { class: "dsec__title raw-summary" }, "Original Form Fields"),
          el("dl", { class: "raw-fields" }, rawEntries.map(([k, v]) => [el("dt", {}, k), el("dd", {}, String(v))]))) : null),
      el("div", { class: "drawer__foot" },
        el("span", { class: "drawer__updated" }, `Updated ${timeAgo(lead.updated_at)}`),
        el("button", {
          class: "btn btn--danger btn--sm",
          type: "button",
          onclick: async () => {
            if (!confirm(`Permanently delete ${lead.name || lead.id}?`)) return;
            const res = await apiPost({ action: "delete_lead", id: lead.id });
            if (res.ok) { state.leads = state.leads.filter((l) => l.id !== lead.id); state.selectedId = null; toast("Lead deleted"); render(); }
            else toast("Delete failed.", true);
          },
        }, "Delete Lead")));

    drawer.classList.add("is-open");
    drawerBackdrop.classList.add("is-open");
  }

  // ---------- Main Render ----------
  function render() {
    const list = filteredLeads();
    const titles = {
      overview: "Overview",
      board: "Pipeline Board",
      bookings: "Bookings & Availability",
      list: "All Leads",
      insights: "Founder Insights",
      settings: "Settings & Alerts",
    };
    const showFilters = ["overview", "board", "list", "insights"].includes(state.view);
    const filtersBar = showFilters ? el("div", { class: "filters-bar" },
      el("select", { class: "input input--sm", onchange: (e) => { state.dest = e.target.value; render(); } },
        el("option", { value: "all" }, "All countries"),
        uniqueDestinations().map(([k, v]) => el("option", { value: k, selected: state.dest === k }, v))),
      el("select", { class: "input input--sm", onchange: (e) => { state.priority = e.target.value; render(); } },
        el("option", { value: "all" }, "All priorities"),
        Object.entries(state.priorities).map(([k, v]) => el("option", { value: k, selected: state.priority === k }, v))),
      el("select", { class: "input input--sm", onchange: (e) => { state.owner = e.target.value; render(); } },
        el("option", { value: "all" }, "All counsellors"),
        el("option", { value: "__unassigned__", selected: state.owner === "__unassigned__" }, "Unassigned"),
        state.team.map((m) => el("option", { value: m, selected: state.owner === m }, m))),
      (state.q || state.dest !== "all" || state.priority !== "all" || state.owner !== "all")
        ? el("button", { class: "btn btn--sm btn--ghost", type: "button", onclick: () => { state.q = ""; state.dest = "all"; state.priority = "all"; state.owner = "all"; render(); } }, "Clear filters")
        : null,
      el("div", { class: "filters-meta" },
        state.view === "board" ? el("div", { class: "seg", role: "group", "aria-label": "Board density" },
          el("button", { class: "seg__btn" + (state.boardDensity === "compact" ? " is-active" : ""), type: "button", onclick: () => { state.boardDensity = "compact"; savePref("bo_crm_density", "compact"); render(); } }, "All 6 Fit"),
          el("button", { class: "seg__btn" + (state.boardDensity === "comfortable" ? " is-active" : ""), type: "button", onclick: () => { state.boardDensity = "comfortable"; savePref("bo_crm_density", "comfortable"); render(); } }, "Spacious")) : null,
        `${list.length} of ${state.leads.length} leads`)) : null;

    const views = {
      overview: () => buildOverviewView(list),
      board: () => buildBoardView(list),
      bookings: () => buildBookingsView(),
      list: () => buildListView(list),
      insights: () => buildInsightsView(list),
      settings: () => buildSettingsView(),
    };

    root.textContent = "";
    root.append(
      buildSidebar(),
      el("div", { class: "main" },
        el("header", { class: "topbar" },
          el("div", { class: "topbar__l" },
            el("button", { class: "btn btn--icon menu-btn", type: "button", "aria-label": "Open menu", onclick: () => { state.mobileNavOpen = !state.mobileNavOpen; render(); } }, icon("menu")),
            el("h1", { class: "page-title" }, titles[state.view])),
          el("button", { class: "cmd-trigger", type: "button", onclick: openCmd }, icon("search"), "Search students, actions…", el("span", { class: "cmd-trigger__kbd" }, "Ctrl K")),
          el("div", { class: "topbar__r" },
            el("a", { class: "btn btn--sm hide-mob", href: exportCsvUrl() }, icon("download"), "CSV"),
            el("button", { class: "btn btn--coral btn--sm", type: "button", onclick: () => openAddModal() }, icon("plus"), "New Lead"))),
        filtersBar,
        views[state.view]()));

    mobScrim.classList.toggle("is-open", state.mobileNavOpen);
    renderDrawer();
  }

  // ---------- Keyboard Shortcuts ----------
  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select";
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmd(); return; }
    if (e.key === "Escape") {
      if (cmdDlg.open) cmdDlg.close();
      else if (addDlg.open) addDlg.close();
      else if (state.selectedId) { state.selectedId = null; renderDrawer(); }
      else if (state.mobileNavOpen) { state.mobileNavOpen = false; render(); }
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    const map = { "1": "overview", "2": "board", "3": "bookings", "4": "list", "5": "insights", "6": "settings" };
    if (e.key === "/") { e.preventDefault(); openCmd(); }
    else if (e.key.toLowerCase() === "n") { e.preventDefault(); openAddModal(); }
    else if (map[e.key]) { setView(map[e.key]); }
  });

  render();
}
