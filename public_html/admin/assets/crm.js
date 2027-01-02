// Bold Overseas Premium CRM — Zero-dependency ES Module (strict CSP safe, XSS-proof DOM builder)
const bootEl = document.getElementById("bo-boot");
if (bootEl) {
  const BOOT = JSON.parse(bootEl.textContent || "{}");

  const SVG_ICONS = {
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="14" rx="1.5"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    insights: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.3A11.8 11.8 0 0 0 1.8 17.7L.1 24l6.4-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.5-8.4z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  };

  const state = {
    view: "board", // board | today | list | insights | settings
    leads: Array.isArray(BOOT.leads) ? BOOT.leads : [],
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
    span.innerHTML = SVG_ICONS[name] || "";
    return span.firstChild || document.createTextNode("");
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

  // ---------- Toast ----------
  const toastStack = el("div", { class: "toast-stack", "aria-live": "polite" });
  document.body.append(toastStack);
  function toast(msg, isErr = false) {
    const t = el("div", { class: "toast" + (isErr ? " toast--err" : "") }, msg);
    toastStack.append(t);
    setTimeout(() => t.remove(), isErr ? 4200 : 2400);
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
  function initials(name) {
    const parts = String(name || "?").trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
  }
  function timeAgo(iso) {
    const ts = Date.parse(iso);
    if (!ts) return iso || "";
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return "Just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    if (diff < 604800) return Math.floor(diff / 86400) + "d ago";
    return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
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
  function waTemplates(lead) {
    const n = (lead.name || "").trim();
    const hi = n ? `Hi ${n}` : "Hi";
    const dest = (lead.destination || "").trim();
    const about = dest ? `studying in ${dest}` : "studying abroad";
    return [
      { label: "Intro", text: `${hi}! This is Bold Overseas, Hyderabad. Thanks for reaching out about ${about}. When is a good time for a quick free 15-min counselling call?` },
      { label: "Follow-up", text: `${hi}, just checking in on your ${about} plan. Let us know if you'd like help shortlisting universities, checking tuition/loans, or booking a consultation: https://calendly.com/boldoverseas9/30min` },
      { label: "Docs Checklist", text: `${hi}, to get started with your ${about} shortlist & application, please share (whenever ready): 1) 10th/12th/Degree marksheets, 2) Passport front/back, 3) IELTS/TOEFL score (if taken), 4) Preferred intake & budget.` },
      { label: "Booking Confirm", text: `${hi}! Looking forward to speaking with you about ${about}. You can also confirm or reschedule your free 30-min Google Meet slot anytime here: https://calendly.com/boldoverseas9/30min` },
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
  function replaceLead(updated) {
    const i = state.leads.findIndex((l) => l.id === updated.id);
    if (i >= 0) state.leads[i] = updated;
    else state.leads.unshift(updated);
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
    const p = new URLSearchParams({ action: "export_csv", status: "all", destination: state.dest, q: state.q });
    return "/admin/api.php?" + p.toString();
  }

  // ---------- Mutations ----------
  async function moveLeadStage(id, targetStage) {
    const lead = getLead(id);
    if (!lead || lead.status === targetStage) return;
    const prev = lead.status;
    lead.status = targetStage;
    render();
    const res = await apiPost({ action: "update_lead", id, patch: { status: targetStage } });
    if (res.ok) {
      replaceLead(res.data.lead);
      toast(`Moved to ${state.statuses[targetStage]}`);
    } else {
      lead.status = prev;
      toast("Could not move lead.", true);
    }
    render();
  }

  async function patchLead(id, patch, msg = "Saved") {
    const res = await apiPost({ action: "update_lead", id, patch });
    if (res.ok) {
      replaceLead(res.data.lead);
      if (msg) toast(msg);
      render();
      return res.data.lead;
    }
    toast(res.data.error || "Update failed.", true);
    return null;
  }

  async function logActivity(id, type, text, silent = false) {
    const res = await apiPost({ action: "add_activity", id, type, text });
    if (res.ok) {
      replaceLead(res.data.lead);
      if (!silent) toast(type === "note" ? "Note added" : "Activity logged");
      render();
    } else if (!silent) {
      toast("Could not save activity.", true);
    }
  }

  // ---------- App Root ----------
  const root = document.getElementById("bo-crm-app");
  const drawerBackdrop = el("div", { class: "drawer-backdrop", onclick: () => { state.selectedId = null; renderDrawer(); } });
  const drawer = el("aside", { class: "drawer", "aria-label": "Lead details" });
  const mobScrim = el("div", { class: "mob-scrim", onclick: () => { state.mobileNavOpen = false; render(); } });
  document.body.append(drawerBackdrop, drawer, mobScrim);

  // ---------- Add Lead Dialog ----------
  const addDlg = el("dialog", { class: "dlg", id: "bo-add-dlg" });
  document.body.append(addDlg);
  function openAddModal(prefill = {}) {
    let forceSave = false;
    const dupBox = el("div", { class: "alert alert--warn hidden" });
    const nameIn = el("input", { class: "input", name: "name", required: true, value: prefill.name || "", placeholder: "Full name" });
    const phoneIn = el("input", { class: "input", name: "phone", value: prefill.phone || "", placeholder: "+91 98765 43210" });
    const emailIn = el("input", { class: "input", name: "email", type: "email", value: prefill.email || "", placeholder: "student@example.com" });
    const destIn = el("input", { class: "input", name: "destination", placeholder: "United Kingdom, USA, Germany…" });
    const courseIn = el("input", { class: "input", name: "course", placeholder: "MSc Data Science, MBBS…" });
    const intakeIn = el("input", { class: "input", name: "intake", placeholder: "Fall 2027" });
    const budgetIn = el("input", { class: "input", name: "budget", placeholder: "₹25L / Loan needed" });
    const scoreIn = el("input", { class: "input", name: "test_score", placeholder: "IELTS 7.0 / Pending" });
    const sourceSel = el("select", { class: "input", name: "source" },
      ["walk_in", "phone_call", "whatsapp", "instagram", "referral", "manual"].map((s) =>
        el("option", { value: s }, s.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()))));
    const prioSel = el("select", { class: "input", name: "priority" },
      Object.entries(state.priorities).map(([k, v]) => el("option", { value: k, selected: k === "warm" }, v)));
    const ownerSel = el("select", { class: "input", name: "owner" },
      el("option", { value: "" }, "Unassigned"),
      state.team.map((m) => el("option", { value: m }, m)));
    const fuIn = el("input", { class: "input", name: "follow_up", type: "date" });
    const msgIn = el("textarea", { class: "input", name: "message", placeholder: "Goals, background, questions…" });
    const submitBtn = el("button", { class: "btn btn--primary btn--block", type: "submit" }, "Add Lead to Pipeline");

    const form = el("form", {
      class: "dlg__body",
      onsubmit: async (e) => {
        e.preventDefault();
        submitBtn.disabled = true;
        const payload = {
          action: "create_lead",
          name: nameIn.value.trim(),
          phone: phoneIn.value.trim(),
          email: emailIn.value.trim(),
          destination: destIn.value.trim(),
          course: courseIn.value.trim(),
          intake: intakeIn.value.trim(),
          budget: budgetIn.value.trim(),
          test_score: scoreIn.value.trim(),
          source: sourceSel.value,
          priority: prioSel.value,
          owner: ownerSel.value,
          follow_up: fuIn.value,
          message: msgIn.value.trim(),
          force: forceSave,
        };
        const res = await apiPost(payload);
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
        } else {
          toast(res.data.error || "Could not create lead.", true);
        }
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
        el("div", { class: "field" }, el("label", {}, "IELTS / Test Score"), scoreIn),
        el("div", { class: "field" }, el("label", {}, "Source"), sourceSel),
        el("div", { class: "field" }, el("label", {}, "Priority"), prioSel),
        el("div", { class: "field" }, el("label", {}, "Assign To"), ownerSel),
        el("div", { class: "field" }, el("label", {}, "Follow-up Date"), fuIn),
        el("div", { class: "field span2" }, el("label", {}, "Notes / Message"), msgIn)),
      submitBtn);

    addDlg.textContent = "";
    addDlg.append(
      el("div", { class: "dlg__head" },
        el("h2", {}, "New Student Lead"),
        el("button", { class: "btn btn--icon btn--ghost", type: "button", "aria-label": "Close", onclick: () => addDlg.close() }, icon("close"))),
      form);
    addDlg.showModal();
    nameIn.focus();
  }

  // ---------- Sidebar ----------
  function buildSidebar() {
    const overdueCount = state.leads.filter(isOverdue).length;
    const newCount = state.leads.filter((l) => l.status === "new").length;
    const navBtn = (id, label, ic, badge, isCoral = false) =>
      el("button", {
        class: "nav__item" + (state.view === id ? " is-active" : ""),
        type: "button",
        onclick: () => { state.view = id; state.mobileNavOpen = false; render(); },
      },
        el("span", { class: "nav__item-l" }, icon(ic), label),
        badge ? el("span", { class: "nav__badge" + (isCoral ? " nav__badge--coral" : "") }, String(badge)) : null);

    return el("aside", { class: "sidebar" + (state.mobileNavOpen ? " is-open" : "") },
      el("div", { class: "sidebar__brand" },
        el("span", { class: "sidebar__logo-box" }, el("img", { src: "/images/brand/bold-logo.png", alt: "Bold Overseas" })),
        el("span", { class: "sidebar__tag" }, "CRM")),
      el("nav", { class: "nav", "aria-label": "CRM navigation" },
        navBtn("board", "Pipeline Board", "board", newCount > 0 ? newCount : null, true),
        navBtn("today", "Today Queue", "today", overdueCount > 0 ? overdueCount : null, true),
        navBtn("list", "All Leads", "list", state.leads.length || null),
        navBtn("insights", "Insights", "insights"),
        navBtn("settings", "Settings", "settings")),
      el("div", { class: "sidebar__foot" },
        el("div", { class: "sys-mini" },
          el("div", {}, el("span", { class: "sys-dot" }), `DB: ${state.driver.toUpperCase()}`),
          el("div", {}, el("span", { class: "sys-dot" + (state.telegramActive ? "" : " sys-dot--amber") }), `Telegram: ${state.telegramActive ? "Active" : "Off"}`)),
        el("div", { class: "sidebar__actions" },
          el("a", { class: "sidebar__link", href: "/", target: "_blank", rel: "noopener" }, icon("ext"), "Live Website"),
          el("button", { class: "sidebar__link", type: "button", onclick: () => document.getElementById("bo-logout-form").submit() }, icon("logout"), "Sign Out"))));
  }

  // ---------- Views ----------
  function buildBoardView(list) {
    const board = el("div", { class: "board" });
    for (const stage of STAGE_KEYS) {
      const colLeads = list.filter((l) => l.status === stage);
      const cardsWrap = el("div", { class: "col__cards" });
      if (!colLeads.length) {
        cardsWrap.append(el("div", { class: "col__empty" }, "Drop lead here"));
      } else {
        for (const lead of colLeads) {
          const dp = docProgress(lead);
          const overdue = isOverdue(lead);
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
            el("div", { class: "kcard__top" },
              el("h3", { class: "kcard__name" }, lead.name || "Website Enquiry"),
              el("span", { class: "prio-dot prio-" + lead.priority, title: "Priority: " + lead.priority })),
            (lead.course || lead.phone || lead.email) ? el("div", { class: "kcard__sub" }, lead.course || lead.phone || lead.email) : null,
            el("div", { class: "kcard__chips" },
              lead.destination ? el("span", { class: "chip" }, lead.destination) : null,
              lead.intake ? el("span", { class: "chip chip--muted" }, lead.intake) : null,
              overdue ? el("span", { class: "chip chip--due" }, lead.follow_up === state.today ? "Due today" : "Overdue") : null,
              !overdue && lead.follow_up ? el("span", { class: "chip chip--muted" }, lead.follow_up) : null),
            el("div", { class: "docbar", title: `${dp.done} of ${dp.total} documents ready` },
              el("progress", { class: "bo-prog" + (dp.done === dp.total ? " bo-prog--green" : ""), max: "100", value: String(dp.pct), "aria-label": `${dp.done} of ${dp.total} documents ready` }),
              el("span", {}, `${dp.done}/${dp.total}`)),
            el("div", { class: "kcard__foot" },
              el("div", { class: "kcard__owner" },
                lead.owner ? el("span", { class: "avatar", title: "Owner: " + lead.owner }, initials(lead.owner)) : null,
                el("span", {}, timeAgo(lead.created_at))),
              el("div", { class: "kcard__acts", onclick: (e) => e.stopPropagation() },
                lead.phone ? el("a", { class: "mini-act", href: telHref(lead.phone), title: "Call", onclick: () => logActivity(lead.id, "call", "Initiated phone call", true) }, icon("phone")) : null,
                lead.phone ? el("a", { class: "mini-act mini-act--wa", href: waUrl(lead.phone, waTemplates(lead)[0].text), target: "_blank", rel: "noopener", title: "WhatsApp", onclick: () => logActivity(lead.id, "whatsapp", "Opened WhatsApp intro message", true) }, icon("wa")) : null)));
          cardsWrap.append(card);
        }
      }
      const col = el("section", {
        class: "col",
        dataset: { stage },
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
          el("span", { class: "col__count" }, String(colLeads.length))),
        cardsWrap);
      board.append(col);
    }
    return el("div", { class: "view view--board" }, board);
  }

  function queuePanel(title, items, emptyText, tagFn) {
    return el("section", { class: "panel" },
      el("div", { class: "panel__head" },
        el("h2", {}, title),
        el("span", { class: "chip" }, String(items.length))),
      items.length
        ? el("div", { class: "qlist" }, items.map((l) =>
            el("div", { class: "qrow", onclick: () => { state.selectedId = l.id; renderDrawer(); } },
              el("div", { class: "qrow__l" },
                el("div", { class: "qrow__name" }, l.name || "Website Enquiry"),
                el("div", { class: "qrow__meta" }, [l.destination, l.phone || l.email, state.statuses[l.status]].filter(Boolean).join(" · "))),
              el("div", { class: "qrow__r", onclick: (e) => e.stopPropagation() },
                tagFn ? tagFn(l) : null,
                l.phone ? el("a", { class: "mini-act", href: telHref(l.phone), title: "Call", onclick: () => logActivity(l.id, "call", "Initiated phone call", true) }, icon("phone")) : null,
                l.phone ? el("a", { class: "mini-act mini-act--wa", href: waUrl(l.phone, waTemplates(l)[1].text), target: "_blank", rel: "noopener", title: "WhatsApp", onclick: () => logActivity(l.id, "whatsapp", "Sent follow-up on WhatsApp", true) }, icon("wa")) : null))))
        : el("div", { class: "empty-sm" }, emptyText));
  }

  function buildTodayView(list) {
    const overdue = list.filter((l) => l.follow_up && l.follow_up < state.today && !["approved", "closed"].includes(l.status));
    const dueToday = list.filter(isDueToday);
    const newUn = list.filter((l) => l.status === "new");
    const hot = list.filter((l) => l.priority === "hot" && !["approved", "closed"].includes(l.status));
    const active = list.filter((l) => ["contacted", "booked", "applied"].includes(l.status)).length;
    const approved = list.filter((l) => l.status === "approved").length;
    return el("div", { class: "view" },
      el("div", { class: "kpi-row" },
        el("div", { class: "kpi" + (overdue.length ? " kpi--coral" : "") }, el("div", { class: "kpi__label" }, "Overdue"), el("div", { class: "kpi__val" }, String(overdue.length)), el("div", { class: "kpi__sub" }, "Needs action now")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Due Today"), el("div", { class: "kpi__val" }, String(dueToday.length)), el("div", { class: "kpi__sub" }, state.today)),
        el("div", { class: "kpi kpi--coral" }, el("div", { class: "kpi__label" }, "New Uncontacted"), el("div", { class: "kpi__val" }, String(newUn.length)), el("div", { class: "kpi__sub" }, "Reply fast for best conversion")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Active / Approved"), el("div", { class: "kpi__val" }, `${active} / ${approved}`), el("div", { class: "kpi__sub" }, `${list.length} total leads`))),
      el("div", { class: "today-grid" },
        queuePanel("Overdue Follow-ups", overdue, "All caught up — zero overdue follow-ups.", (l) => el("span", { class: "chip chip--due" }, l.follow_up)),
        queuePanel("Due Today", dueToday, "No follow-ups scheduled for today.", () => el("span", { class: "chip chip--warm" }, "Today")),
        queuePanel("New Uncontacted Leads", newUn, "No new leads waiting for first contact.", (l) => el("span", { class: "chip chip--hot" }, timeAgo(l.created_at))),
        queuePanel("Hot Priority Students", hot, "No hot leads tagged yet.", (l) => el("span", { class: "chip chip--hot" }, state.statuses[l.status]))));
  }

  function buildListView(list) {
    const dir = state.sortDir === "asc" ? 1 : -1;
    const sorted = [...list].sort((a, b) => {
      const av = String(a[state.sortKey] || "");
      const bv = String(b[state.sortKey] || "");
      return av.localeCompare(bv) * dir;
    });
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
          el("thead", {}, el("tr", {},
            th("name", "Student"),
            th("destination", "Country"),
            th("status", "Stage"),
            th("priority", "Priority"),
            el("th", {}, "Docs"),
            th("follow_up", "Follow-up"),
            th("owner", "Owner"),
            th("created_at", "Added"))),
          el("tbody", {}, sorted.length ? sorted.map((l) => {
            const dp = docProgress(l);
            return el("tr", { onclick: () => { state.selectedId = l.id; renderDrawer(); } },
              el("td", {},
                el("div", { class: "ltable__name" }, l.name || "Website Enquiry"),
                el("div", { class: "ltable__sub" }, [l.phone, l.email].filter(Boolean).join(" · ") || l.id)),
              el("td", {}, l.destination || "—"),
              el("td", { onclick: (e) => e.stopPropagation() },
                el("select", {
                  class: "input input--sm",
                  onchange: (e) => moveLeadStage(l.id, e.target.value),
                }, STAGE_KEYS.map((s) => el("option", { value: s, selected: l.status === s }, state.statuses[s])))),
              el("td", {}, el("span", { class: "chip " + (l.priority === "hot" ? "chip--hot" : l.priority === "warm" ? "chip--warm" : "chip--muted") }, state.priorities[l.priority])),
              el("td", {}, `${dp.done}/${dp.total}`),
              el("td", {}, l.follow_up ? el("span", { class: isOverdue(l) ? "chip chip--due" : "" }, l.follow_up) : "—"),
              el("td", {}, l.owner || "—"),
              el("td", { class: "ltable__sub" }, timeAgo(l.created_at)));
          }) : el("tr", {}, el("td", { colspan: 8, class: "empty-sm" }, "No matching leads."))))));
  }

  function buildBarsPanel(title, entries, total, fillClass = "") {
    const mod = fillClass === "bar-fill--green" ? " bo-prog--green" : fillClass === "bar-fill--coral" ? " bo-prog--coral" : "";
    return el("section", { class: "panel" },
      el("div", { class: "panel__head" }, el("h2", {}, title)),
      entries.length
        ? el("div", { class: "bars" }, entries.map(([label, count]) => {
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return el("div", { class: "bar-row" },
              el("div", { class: "bar-row__top" }, el("span", {}, label), el("span", {}, `${count} (${pct}%)`)),
              el("progress", { class: "bo-prog bo-prog--lg" + mod, max: "100", value: String(pct), "aria-label": `${label}: ${pct}%` }));
          }))
        : el("div", { class: "empty-sm" }, "Not enough data yet."));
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
      for (const l of list) {
        const k = fn(l) || "Unspecified";
        m.set(k, (m.get(k) || 0) + 1);
      }
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    };
    const waiting24h = list.filter((l) => l.status === "new" && (Date.now() - Date.parse(l.created_at)) > 86400000).length;
    const docsAvg = total ? Math.round(list.reduce((s, l) => s + docProgress(l).pct, 0) / total) : 0;

    return el("div", { class: "view" },
      el("div", { class: "kpi-row" },
        el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Total Pipeline"), el("div", { class: "kpi__val" }, String(total)), el("div", { class: "kpi__sub" }, "Filtered view")),
        el("div", { class: "kpi" + (waiting24h ? " kpi--coral" : "") }, el("div", { class: "kpi__label" }, "Uncontacted > 24h"), el("div", { class: "kpi__val" }, String(waiting24h)), el("div", { class: "kpi__sub" }, "SLA target: < 2 hours")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Avg Doc Readiness"), el("div", { class: "kpi__val" }, `${docsAvg}%`), el("div", { class: "kpi__sub" }, "Across 7 checklist items")),
        el("div", { class: "kpi" }, el("div", { class: "kpi__label" }, "Conversion Rate"), el("div", { class: "kpi__val" }, total ? `${Math.round((countStage(["approved"]) / total) * 100)}%` : "0%"), el("div", { class: "kpi__sub" }, "Leads → Visa Approved"))),
      el("div", { class: "insights-grid" },
        buildBarsPanel("Conversion Funnel", funnel, Math.max(total, 1), "bar-fill--green"),
        buildBarsPanel("Leads by Country", groupBy((l) => (l.destination || "").trim()), Math.max(total, 1), ""),
        buildBarsPanel("Leads by Source", groupBy((l) => (l.source || "contact_form").replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())), Math.max(total, 1), "bar-fill--coral"),
        buildBarsPanel("Leads by Counsellor", groupBy((l) => (l.owner || "").trim() || "Unassigned"), Math.max(total, 1), "")));
  }

  function buildSettingsView() {
    const teamIn = el("textarea", { class: "input", value: state.team.join("\n"), placeholder: "One counsellor name per line" });
    teamIn.value = state.team.join("\n");
    const curPw = el("input", { class: "input", type: "password", autocomplete: "current-password", required: true });
    const newPw = el("input", { class: "input", type: "password", autocomplete: "new-password", minlength: 10, required: true });

    return el("div", { class: "view" },
      el("div", { class: "settings-grid" },
        el("section", { class: "card-box" },
          el("h2", {}, "Team Counsellors"),
          el("p", {}, "Add names (one per line) to assign leads and track ownership across the pipeline."),
          el("div", { class: "field" }, teamIn),
          el("button", {
            class: "btn btn--primary",
            type: "button",
            onclick: async () => {
              const names = teamIn.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
              const res = await apiPost({ action: "update_team", team: names });
              if (res.ok) { state.team = res.data.team; teamIn.value = state.team.join("\n"); toast("Team updated"); render(); }
              else toast(res.data.error || "Could not update team.", true);
            },
          }, "Save Team List")),
        el("section", { class: "card-box" },
          el("h2", {}, "Change Admin Password"),
          el("p", {}, "Stored securely as bcrypt hash outside public_html."),
          el("form", {
            onsubmit: async (e) => {
              e.preventDefault();
              const res = await apiPost({ action: "change_password", current_password: curPw.value, new_password: newPw.value });
              if (res.ok) { curPw.value = ""; newPw.value = ""; toast("Password updated"); }
              else toast(res.data.error || "Password change failed.", true);
            },
          },
            el("div", { class: "field" }, el("label", {}, "Current Password"), curPw),
            el("div", { class: "field" }, el("label", {}, "New Password (min 10 chars)"), newPw),
            el("button", { class: "btn btn--primary", type: "submit" }, "Update Password"))),
        el("section", { class: "card-box" },
          el("h2", {}, "System & Alerts Status"),
          el("p", {}, "Secrets stay strictly in ../bo_private/crm-config.php."),
          el("div", { class: "status-list" },
            el("div", { class: "status-row" }, el("span", {}, "Database Driver"), el("strong", {}, state.driver.toUpperCase() + " (outside public_html)")),
            el("div", { class: "status-row" }, el("span", {}, "Enquiry Emails"), el("strong", {}, state.notifyEmails.join(", ") || "—")),
            el("div", { class: "status-row" }, el("span", {}, "Telegram Instant Ping"), el("strong", {}, state.telegramActive ? "Active" : "Not configured")),
            el("div", { class: "status-row" }, el("span", {}, "Keyboard Shortcuts"), el("span", {}, "1-4 Views · / Search · N New · Esc Close"))))));
  }

  // ---------- Slide-Over Drawer ----------
  function renderDrawer() {
    const lead = state.selectedId ? getLead(state.selectedId) : null;
    if (!lead) {
      drawer.classList.remove("is-open");
      drawerBackdrop.classList.remove("is-open");
      return;
    }
    const dp = docProgress(lead);
    const tpls = waTemplates(lead);
    const activeTpl = el("textarea", { class: "input", rows: 3 });
    activeTpl.value = tpls[0].text;

    const stageSel = el("select", { class: "input input--sm", onchange: (e) => moveLeadStage(lead.id, e.target.value) },
      STAGE_KEYS.map((s) => el("option", { value: s, selected: lead.status === s }, state.statuses[s])));
    const prioSel = el("select", { class: "input input--sm", onchange: (e) => patchLead(lead.id, { priority: e.target.value }, "Priority updated") },
      Object.entries(state.priorities).map(([k, v]) => el("option", { value: k, selected: lead.priority === k }, v)));
    const ownerSel = el("select", { class: "input input--sm", onchange: (e) => patchLead(lead.id, { owner: e.target.value }, "Owner updated") },
      el("option", { value: "" }, "Unassigned"),
      state.team.map((m) => el("option", { value: m, selected: lead.owner === m }, m)));
    const fuIn = el("input", {
      class: "input input--sm" + (isOverdue(lead) ? " input--overdue" : ""),
      type: "date",
      value: lead.follow_up || "",
      onchange: (e) => patchLead(lead.id, { follow_up: e.target.value }, "Follow-up updated"),
    });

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

    const noteIn = el("textarea", { class: "input", placeholder: "Log a call outcome, fee quote, parent feedback, or next step…" });
    const noteType = el("select", { class: "input input--sm note-type-sel" },
      [["note", "Note"], ["call", "Call Log"], ["whatsapp", "WhatsApp"], ["email", "Email"]].map(([k, v]) => el("option", { value: k }, v)));

    const rawEntries = Object.entries(lead.fields || {}).filter(([k]) => !["Page"].includes(k));

    drawer.textContent = "";
    drawer.append(
      el("div", { class: "drawer__head" },
        el("div", {},
          el("h2", { class: "drawer__name" }, lead.name || "Website Enquiry"),
          el("div", { class: "drawer__id" }, `${lead.id} · ${lead.source.replace("_", " ")} · ${fmtDateTime(lead.created_at)}`)),
        el("button", { class: "btn btn--icon btn--ghost", type: "button", "aria-label": "Close drawer", onclick: () => { state.selectedId = null; renderDrawer(); } }, icon("close"))),
      el("div", { class: "drawer__body" },
        el("div", { class: "quick-bar" },
          el("div", { class: "field", style: "margin:0" }, el("label", {}, "Stage"), stageSel),
          el("div", { class: "field", style: "margin:0" }, el("label", {}, "Priority"), prioSel),
          el("div", { class: "field", style: "margin:0" }, el("label", {}, "Assigned To"), ownerSel),
          el("div", { class: "field", style: "margin:0" }, el("label", {}, "Follow-up Date"), fuIn)),

        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Quick Outreach"),
          el("div", { class: "outreach-row" },
            lead.phone ? el("a", { class: "btn btn--sm btn--primary", href: telHref(lead.phone), onclick: () => logActivity(lead.id, "call", "Initiated phone call", true) }, icon("phone"), "Call") : null,
            lead.email ? el("a", { class: "btn btn--sm", href: `mailto:${lead.email}`, onclick: () => logActivity(lead.id, "email", "Opened email client", true) }, icon("mail"), "Email") : null,
            lead.page ? el("span", { class: "chip chip--muted" }, "From: " + lead.page) : null),
          lead.phone ? el("div", { class: "tpl-box" },
            el("div", { class: "tpl-row" }, tpls.map((t) =>
              el("button", { class: "btn btn--sm", type: "button", onclick: () => { activeTpl.value = t.text; } }, t.label))),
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
          el("div", { class: "docbar" }, el("progress", { class: "bo-prog" + (dp.done === dp.total ? " bo-prog--green" : ""), max: "100", value: String(dp.pct), "aria-label": `${dp.pct}% documents ready` })),
          el("div", { class: "docs-grid" }, DOC_KEYS.map((dk) => {
            const done = !!lead.docs[dk];
            return el("label", { class: "doc-item" + (done ? " is-done" : "") },
              el("input", {
                type: "checkbox",
                checked: done,
                onchange: (e) => patchLead(lead.id, { docs: { [dk]: e.target.checked } }, `${state.docs[dk]} updated`),
              }),
              state.docs[dk]);
          }))),

        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Add Note / Log Activity"),
          el("form", {
            class: "note-form",
            onsubmit: async (e) => {
              e.preventDefault();
              if (!noteIn.value.trim()) return;
              await logActivity(lead.id, noteType.value, noteIn.value.trim());
            },
          },
            noteIn,
            el("div", { class: "note-form__foot" }, noteType, el("button", { class: "btn btn--primary btn--sm", type: "submit" }, "Add to Timeline")))),

        el("div", { class: "dsec" },
          el("h3", { class: "dsec__title" }, "Activity Timeline", el("span", {}, `${(lead.activity || []).length} events`)),
          (lead.activity || []).length
            ? el("div", { class: "timeline" }, lead.activity.map((a) =>
                el("div", { class: "titem titem--" + a.type },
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
            el("div", { class: "field" }, el("label", {}, "IELTS / Test Score"), pScore),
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
            if (res.ok) {
              state.leads = state.leads.filter((l) => l.id !== lead.id);
              state.selectedId = null;
              toast("Lead deleted");
              render();
            } else toast("Delete failed.", true);
          },
        }, "Delete Lead")));

    drawer.classList.add("is-open");
    drawerBackdrop.classList.add("is-open");
  }

  // ---------- Main Render ----------
  let searchInputRef = null;
  function render() {
    const activeEl = document.activeElement;
    const keepSearchFocus = activeEl && activeEl === searchInputRef;
    const selStart = keepSearchFocus ? activeEl.selectionStart : null;

    const list = filteredLeads();
    const titles = { board: "Pipeline Board", today: "Today Queue", list: "All Leads", insights: "Founder Insights", settings: "Workspace Settings" };
    const searchIn = el("input", {
      type: "search",
      value: state.q,
      placeholder: "Search students, phone, country…",
      oninput: (e) => { state.q = e.target.value; render(); },
    });
    searchInputRef = searchIn;

    const showFilters = ["board", "today", "list", "insights"].includes(state.view);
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
      el("span", { class: "filters-meta" }, `${list.length} of ${state.leads.length} leads`)) : null;

    let bodyView;
    if (state.view === "board") bodyView = buildBoardView(list);
    else if (state.view === "today") bodyView = buildTodayView(list);
    else if (state.view === "list") bodyView = buildListView(list);
    else if (state.view === "insights") bodyView = buildInsightsView(list);
    else bodyView = buildSettingsView();

    root.textContent = "";
    root.append(
      buildSidebar(),
      el("div", { class: "main" },
        el("header", { class: "topbar" },
          el("div", { class: "topbar__l" },
            el("button", { class: "btn btn--icon menu-btn", type: "button", "aria-label": "Open menu", onclick: () => { state.mobileNavOpen = !state.mobileNavOpen; render(); } }, icon("menu")),
            el("h1", { class: "page-title" }, titles[state.view])),
          showFilters ? el("div", { class: "search-box" }, icon("search"), searchIn, el("span", { class: "search-kbd" }, "/")) : null,
          el("div", { class: "topbar__r" },
            el("a", { class: "btn btn--sm hide-mob", href: exportCsvUrl() }, icon("download"), "CSV"),
            el("button", { class: "btn btn--coral btn--sm", type: "button", onclick: () => openAddModal() }, icon("plus"), "New Lead"))),
        filtersBar,
        bodyView));

    mobScrim.classList.toggle("is-open", state.mobileNavOpen);
    renderDrawer();

    if (keepSearchFocus && searchInputRef) {
      searchInputRef.focus();
      if (selStart !== null) { try { searchInputRef.setSelectionRange(selStart, selStart); } catch { /* ignore */ } }
    }
  }

  // ---------- Keyboard Shortcuts ----------
  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select";
    if (e.key === "Escape") {
      if (addDlg.open) addDlg.close();
      else if (state.selectedId) { state.selectedId = null; renderDrawer(); }
      else if (state.mobileNavOpen) { state.mobileNavOpen = false; render(); }
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "/") { e.preventDefault(); searchInputRef?.focus(); }
    else if (e.key.toLowerCase() === "n") { e.preventDefault(); openAddModal(); }
    else if (e.key === "1") { state.view = "board"; render(); }
    else if (e.key === "2") { state.view = "today"; render(); }
    else if (e.key === "3") { state.view = "list"; render(); }
    else if (e.key === "4") { state.view = "insights"; render(); }
  });

  render();
}
