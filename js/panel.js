const kpis = [
  ["BotClicks", "58", "58", "M2 22 C 18 22, 28 20, 40 16 S 62 10, 78 14 S 108 22, 128 18 S 150 12, 168 16"],
  ["FTD calificados", "47", "47", "M2 20 C 20 20, 30 18, 46 14 S 70 8, 90 12 S 120 20, 150 15 S 160 18, 168 14"],
  ["Primeros depósitos", "641,078", "641,078", "M2 18 C 22 16, 36 18, 52 12 S 80 8, 100 13 S 130 20, 168 12"],
  ["Depósitos de retención", "397,187", "397,187", "M2 16 C 24 18, 40 14, 58 16 S 86 20, 108 12 S 140 10, 168 16"],
  ["Depósitos", "1,038,265", "1,038,265", "M2 20 C 20 22, 40 16, 60 18 S 90 12, 112 14 S 140 20, 168 13"],
  ["Retiros", "864,687", "864,687", "M2 14 C 24 12, 40 18, 62 16 S 92 8, 116 12 S 145 20, 168 15"],
  ["Depósitos netos", "173,578", "173,578", "M2 18 C 26 20, 44 14, 66 16 S 98 20, 120 12 S 148 14, 168 18"],
  ["Recuento de depósitos", "55", "55", "M2 16 C 22 14, 40 18, 58 12 S 90 10, 114 16 S 145 20, 168 14"]
];

const kpiRoot = document.getElementById("kpis");
kpiRoot.innerHTML = kpis.map(([title, value, current, spark]) => `
  <article class="kpi">
    <div class="kpi-top">
      <div class="kpi-title">${title}</div>
      <svg class="grip" width="10" height="14" viewBox="0 0 10 14"><path d="M3 1.5v11M7 1.5v11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
    </div>
    <div class="kpi-val"><strong>${value}</strong><span class="pct">0%</span></div>
    <div class="kpi-sub">${title}</div>
    <svg class="spark" viewBox="0 0 170 28" preserveAspectRatio="none">
      <path d="${spark} L168 28 L2 28 Z" fill="#eef4ff"/>
      <path d="${spark}" fill="none" stroke="#8eb6f5" stroke-width="1.05"/>
    </svg>
    <div class="kpi-foot">
      <div><span>Current month</span><b>${current}</b></div>
      <div><span>Last month</span><b>0</b></div>
    </div>
    <div class="kpi-hover">
      <button class="change-kpi" type="button">Change KPI</button>
      <button class="kpi-del" type="button" aria-label="Quitar KPI">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 3.5h9M5.2 3.5V2.5h3.6v1M3.4 3.5l.5 8h6.2l.5-8" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
    <div class="kpi-menu"></div>
  </article>
`).join("");

const kpiChoices = ["BotClicks", "FTD calificados", "Primeros depósitos", "Depósitos de retención", "Depósitos", "Retiros", "Depósitos netos", "Recuento de depósitos", "Registros", "Comisión"];
kpiRoot.addEventListener("click", (e) => {
  const card = e.target.closest(".kpi");
  if (!card) return;
  if (e.target.closest(".kpi-del")) {
    card.remove();
    return;
  }
  const change = e.target.closest(".change-kpi");
  if (!change) return;
  const menu = card.querySelector(".kpi-menu");
  const current = card.querySelector(".kpi-title").textContent;
  menu.innerHTML = kpiChoices.filter((name) => name !== current).map((name) => `<button type="button" data-kpi="${name}">${name}</button>`).join("");
  card.classList.add("menu-open");
});
kpiRoot.addEventListener("click", (e) => {
  const pick = e.target.closest(".kpi-menu button");
  if (!pick) return;
  const card = pick.closest(".kpi");
  const name = pick.dataset.kpi;
  card.querySelector(".kpi-title").textContent = name;
  card.querySelector(".kpi-sub").textContent = name;
  card.classList.remove("menu-open");
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".kpi")) document.querySelectorAll(".kpi.menu-open").forEach((card) => card.classList.remove("menu-open"));
});

document.getElementById("collapse").addEventListener("click", () => {
  document.getElementById("side").classList.toggle("collapsed");
});

const ACCOUNTS_KEY = "betonwin-accounts";
function readAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []; }
  catch (err) { return []; }
}
function sessionAccount() {
  const id = sessionStorage.getItem("betonwin-session") || "";
  return readAccounts().find((account) => account.id === id) || null;
}
function accountLinks(account) {
  const id = account ? account.affiliateId : "2148";
  const token = account && account.token ? account.token : "9f3a7c1e4b82d605";
  return {
    click: "https://betonwinaff.track360.io/c/" + id + "/" + token + "x1",
    ref: "https://betonwinaff.track360.io/r/" + id + "/" + token + "x2"
  };
}
const STORE_KEY = "betonwin-panel:" + (sessionStorage.getItem("betonwin-session") || "guest");
function loadStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
  catch (err) { return {}; }
}
function saveStore(patch) {
  const next = Object.assign({}, loadStore(), patch);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch (err) {
    if (next.avatarPhoto) {
      next.avatarPhoto = "";
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
      toast("La foto pesa demasiado. El resto quedó guardado.");
    }
  }
  if (typeof persistPanel === "function") persistPanel(sessionStorage.getItem("betonwin-session") || "", loadStore());
  return next;
}
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 1600);
}
const savedStore = loadStore();

function fmt(iso) {
  const [y, m, d] = iso.split("-");
  return d + "/" + m + "/" + y;
}
function closePops() {
  document.querySelectorAll(".pop").forEach((p) => p.classList.remove("show"));
}
function openPop(id) {
  const pop = document.getElementById(id);
  const open = pop.classList.contains("show");
  closePops();
  if (!open) pop.classList.add("show");
}
document.getElementById("dateBtn").addEventListener("click", (e) => { e.stopPropagation(); openPop("datePop"); });
document.getElementById("rangeBtn").addEventListener("click", (e) => { e.stopPropagation(); openPop("rangePop"); });
document.getElementById("filterBtn").addEventListener("click", (e) => { e.stopPropagation(); openPop("filterPop"); });
document.querySelectorAll(".pop").forEach((p) => p.addEventListener("click", (e) => e.stopPropagation()));
document.addEventListener("click", closePops);

function applyRange(from, to) {
  document.getElementById("dateFrom").value = from;
  document.getElementById("dateTo").value = to;
  const label = fmt(from) + " - " + fmt(to);
  document.getElementById("dateLabel").textContent = label;
  const reportDate = document.getElementById("reportDateLabel");
  if (reportDate) reportDate.textContent = label;
  saveStore({ dateFrom: from, dateTo: to });
  closePops();
}
document.getElementById("datePresets").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  applyRange(btn.dataset.from, btn.dataset.to);
});
document.getElementById("applyDates").addEventListener("click", () => {
  applyRange(document.getElementById("dateFrom").value, document.getElementById("dateTo").value);
});
document.getElementById("addPreset").addEventListener("click", () => {
  const from = document.getElementById("dateFrom").value;
  const to = document.getElementById("dateTo").value;
  if (!from || !to) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.from = from;
  btn.dataset.to = to;
  btn.dataset.extra = "1";
  btn.textContent = fmt(from) + " – " + fmt(to);
  document.getElementById("datePresets").appendChild(btn);
  const extras = [...document.querySelectorAll("#datePresets button[data-extra]")].map((b) => ({ from: b.dataset.from, to: b.dataset.to }));
  saveStore({ datePresets: extras });
});
document.getElementById("rangePresets").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  document.getElementById("rangeLabel").textContent = btn.dataset.range;
  saveStore({ rangeGroup: btn.dataset.range });
  closePops();
});
document.getElementById("addRange").addEventListener("click", () => {
  const name = document.getElementById("customRange").value.trim();
  if (!name) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.range = name;
  btn.textContent = name;
  document.getElementById("rangePresets").appendChild(btn);
  document.getElementById("customRange").value = "";
  document.getElementById("rangeLabel").textContent = name;
  const groups = [...document.querySelectorAll("#rangePresets button")].map((b) => b.dataset.range);
  saveStore({ rangeGroup: name, rangeGroups: groups });
});

const filterFields = ["País", "Campaña", "Estado", "Canal"];
let filters = Array.isArray(savedStore.filters) ? savedStore.filters : [];
function filterRow() {
  return `<div class="filter-item"><select class="f-field">${filterFields.map((f) => `<option>${f}</option>`).join("")}</select><input class="f-value" placeholder="Valor" /></div>`;
}
function paintFilters() {
  document.getElementById("filterList").innerHTML = filters.map((f, i) =>
    `<div class="filter-item" data-i="${i}"><select class="f-field">${filterFields.map((name) => `<option ${name === f.field ? "selected" : ""}>${name}</option>`).join("")}</select><input class="f-value" value="${f.value}" /></div>`
  ).join("") || filterRow();
  document.getElementById("filterChips").innerHTML = filters.map((f, i) => f.value
    ? `<span class="chip">${f.field}: ${f.value}<button type="button" data-remove="${i}">×</button></span>`
    : "").join("");
}
paintFilters();
function readFilterRows() {
  return [...document.querySelectorAll("#filterList .filter-item")].map((row) => ({
    field: row.querySelector(".f-field").value,
    value: row.querySelector(".f-value").value.trim()
  }));
}
document.getElementById("addFilter").addEventListener("click", () => {
  filters = readFilterRows();
  filters.push({ field: "País", value: "" });
  paintFilters();
});
document.getElementById("clearFilters").addEventListener("click", () => {
  filters = [];
  paintFilters();
  applyFilterView();
  saveStore({ filters: [] });
});
document.getElementById("filterChips").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove]");
  if (!btn) return;
  filters.splice(Number(btn.dataset.remove), 1);
  paintFilters();
  applyFilterView();
  saveStore({ filters });
});
function applyFilterView() {
  const active = filters.filter((f) => f.value);
  const country = document.querySelector(".country-card");
  const camp = document.querySelector(".camp");
  if (country) {
    const hit = active.filter((f) => f.field === "País");
    country.style.display = hit.length && !hit.some((f) => "chile".includes(f.value.toLowerCase()) || f.value.toLowerCase() === "chile") ? "none" : "";
  }
  if (camp) {
    const hit = active.filter((f) => f.field === "Campaña" || f.field === "Canal");
    const handle = ((sessionAccount() && sessionAccount().kick) || "1jagger").toLowerCase();
    camp.style.display = hit.length && !hit.some((f) => handle.includes(f.value.toLowerCase())) ? "none" : "";
  }
}
document.getElementById("applyFilters").addEventListener("click", () => {
  filters = readFilterRows().filter((f) => f.value);
  paintFilters();
  applyFilterView();
  saveStore({ filters });
  closePops();
  toast(filters.length ? "Filtros guardados" : "Sin filtros activos");
});

document.getElementById("copyBtn").addEventListener("click", async () => {
  const value = document.getElementById("trackInput").value;
  try { await navigator.clipboard.writeText(value); } catch (e) {}
  const toast = document.getElementById("toast");
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1400);
});

document.getElementById("tabLink").addEventListener("click", () => {
  document.getElementById("tabLink").classList.add("on");
  document.getElementById("tabRef").classList.remove("on");
  document.getElementById("trackInput").value = accountLinks(sessionAccount()).click;
});
document.getElementById("tabRef").addEventListener("click", () => {
  document.getElementById("tabRef").classList.add("on");
  document.getElementById("tabLink").classList.remove("on");
  document.getElementById("trackInput").value = accountLinks(sessionAccount()).ref;
});

const dashboard = document.getElementById("dashboard");
const reportView = document.getElementById("reportView");
const profileView = document.getElementById("profileView");
const moduleView = document.getElementById("moduleView");
const main = document.getElementById("main");
const informesSub = document.getElementById("informesSub");
const informesBtn = document.getElementById("informesBtn");

function showPanel() {
  dashboard.classList.remove("hide");
  reportView.classList.remove("show");
  profileView.classList.remove("show");
  moduleView.classList.remove("show");
  main.classList.remove("reports");
  informesSub.classList.remove("open");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".sub-item").forEach((b) => b.classList.remove("active"));
  document.querySelector('[data-view="panel"]').classList.add("active");
  if (window.setBrowserPage) window.setBrowserPage("panel");
}

const reportCatalog = {
  rendimiento: {
    label: "Rendimiento diario",
    cols: "29 out of 30",
    kinds: ["Rendimiento diario", "Rendimiento semanal", "Rendimiento mensual"],
    headers: ["Fecha", "Signups", "FTDs", "Qualified FTDs", "Depósitos", "Depósitos netos"],
    rows: [
      ["26/10", "1", "0", "0", "12,400", "2,150"],
      ["02/11", "2", "1", "1", "48,900", "9,320"],
      ["09/11", "24", "18", "20", "410,220", "68,440"],
      ["16/11", "12", "11", "11", "198,540", "33,210"],
      ["23/11", "4", "4", "5", "119,305", "18,808"],
      ["30/11", "15", "13", "14", "248,900", "41,650"]
    ]
  },
  datos: {
    label: "Comisiones maestras",
    cols: "9 out of 9",
    kinds: ["Comisiones maestras", "Comisiones por campaña", "Comisiones por jugador"],
    headers: ["Fecha", "Campaña", "Registros", "FTDs", "Depósitos", "NGR", "Comisión %", "Comisión", "Estado"],
    rows: [
      ["09/11", "1jagger", "24", "18", "410,220", "68,440", "0%", "CLP 0", "Sin trato"],
      ["16/11", "1jagger", "12", "11", "198,540", "33,210", "0%", "CLP 0", "Sin trato"],
      ["23/11", "1jagger", "4", "5", "119,305", "18,808", "0%", "CLP 0", "Sin trato"],
      ["30/11", "1jagger", "15", "13", "248,900", "41,650", "0%", "CLP 0", "Sin trato"]
    ]
  },
  cohort: {
    label: "Cohort Report",
    cols: "12 out of 12",
    kinds: ["Cohort Report", "Cohort semanal", "Cohort mensual"],
    headers: ["Cohorte", "Registros", "Día 1", "Día 7", "Día 14", "Día 30"],
    rows: [
      ["26/10", "1", "0", "0", "1", "1"],
      ["02/11", "2", "1", "1", "1", "2"],
      ["09/11", "24", "18", "16", "12", "9"]
    ]
  }
};
let currentReport = "rendimiento";
let kindIdx = 0;

function bindSort(table) {
  table.querySelectorAll("th").forEach((th, idx) => {
    th.onclick = () => {
      const tbody = table.querySelector("tbody");
      if (!tbody) return;
      const dir = th.dataset.dir === "asc" ? "desc" : "asc";
      table.querySelectorAll("th").forEach((h) => delete h.dataset.dir);
      th.dataset.dir = dir;
      [...tbody.rows].sort((a, b) => {
        const x = a.cells[idx].innerText.trim();
        const y = b.cells[idx].innerText.trim();
        const nx = parseFloat(x.replace(/[^\d.-]/g, ""));
        const ny = parseFloat(y.replace(/[^\d.-]/g, ""));
        const cmp = x !== "" && y !== "" && !isNaN(nx) && !isNaN(ny) ? nx - ny : x.localeCompare(y, "es");
        return dir === "asc" ? cmp : -cmp;
      }).forEach((row) => tbody.appendChild(row));
    };
  });
}

function paintReport(cfg) {
  const table = document.querySelector("#reportTable table");
  table.innerHTML = "<thead><tr>" + cfg.headers.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" +
    cfg.rows.map((row) => "<tr>" + row.map((cell) => "<td>" + cell + "</td>").join("") + "</tr>").join("") +
    "</tbody>";
  bindSort(table);
}

function showReport(id) {
  const cfg = reportCatalog[id] || reportCatalog.rendimiento;
  currentReport = reportCatalog[id] ? id : "rendimiento";
  kindIdx = 0;
  dashboard.classList.add("hide");
  profileView.classList.remove("show");
  moduleView.classList.remove("show");
  reportView.classList.add("show");
  main.classList.add("reports");
  informesSub.classList.add("open");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
  informesBtn.classList.add("active");
  document.querySelectorAll(".sub-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.id === currentReport);
  });
  document.getElementById("reportKindLabel").textContent = cfg.label;
  document.getElementById("colCount").textContent = cfg.cols;
  paintReport(cfg);
  document.getElementById("reportEmpty").style.display = "flex";
  document.getElementById("reportTable").classList.remove("show");
  if (window.setBrowserPage) window.setBrowserPage("report-" + currentReport);
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.view === "reports") {
      const current = document.querySelector(".sub-item.active");
      showReport(current ? current.dataset.id : "rendimiento");
      return;
    }
    if (btn.dataset.view === "profile") {
      showProfile();
      return;
    }
    if (btn.dataset.module) {
      showModule(btn.dataset.module);
      return;
    }
    if (btn.dataset.view === "panel") {
      showPanel();
      return;
    }
    btn.classList.add("active");
    dashboard.classList.remove("hide");
    reportView.classList.remove("show");
    profileView.classList.remove("show");
    moduleView.classList.remove("show");
    main.classList.remove("reports");
    informesSub.classList.remove("open");
    document.querySelectorAll(".sub-item").forEach((b) => b.classList.remove("active"));
    if (window.setBrowserPage) window.setBrowserPage("panel");
  });
});

document.querySelectorAll(".sub-item").forEach((btn) => {
  btn.addEventListener("click", () => showReport(btn.dataset.id));
});

function showProfile() {
  dashboard.classList.add("hide");
  reportView.classList.remove("show");
  moduleView.classList.remove("show");
  profileView.classList.add("show");
  main.classList.remove("reports");
  informesSub.classList.remove("open");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
  document.querySelector('[data-view="profile"]').classList.add("active");
  document.querySelectorAll(".sub-item").forEach((b) => b.classList.remove("active"));
  if (window.setBrowserPage) window.setBrowserPage("profile");
}

document.getElementById("openProfile").addEventListener("click", showProfile);

function esc(value) {
  return String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
let avatarColor = savedStore.avatarColor || "#02252d";
let avatarPhoto = savedStore.avatarPhoto || "";
const sessionNow = sessionAccount();
let contacts = Array.isArray(savedStore.contacts) ? savedStore.contacts : [
  { id: "phone", kind: "Phone", value: sessionNow ? sessionNow.phone : "+56976757674", tags: "Soporte técnico, AtAnyTime", principal: false },
  { id: "kick", kind: "Kick", value: sessionNow ? sessionNow.kick : "1jagger", tags: "Soporte técnico", principal: true }
];
let documents = Array.isArray(savedStore.documents) ? savedStore.documents : [];

function initialsOf(first, last) {
  if (/^1[a-zA-Z]/.test(first || "")) return "1" + first[1].toUpperCase();
  return (((first || "")[0] || "") + ((last || "")[0] || "")).toUpperCase() || "1J";
}
function paintAvatar(initials) {
  const account = typeof sessionAccount === "function" ? sessionAccount() : null;
  const mark = account && String(account.mark || "").trim();
  initials = mark ? mark.slice(0, 2).toUpperCase() : initials;
  const browserBadge = document.querySelector(".browser-profile");
  if (browserBadge) browserBadge.textContent = initials;
  const profile = document.getElementById("profileAvatar");
  const top = document.getElementById("topAvatar");
  [profile, top].forEach((el) => {
    if (avatarPhoto) {
      el.classList.add("photo");
      el.style.backgroundImage = "url(" + avatarPhoto + ")";
      el.textContent = "";
    } else {
      el.classList.remove("photo");
      el.style.backgroundImage = "";
      el.style.background = el === top ? "#28e870" : avatarColor;
      el.style.color = el === top ? "#02252d" : (String(avatarColor).toLowerCase() === "#28e870" ? "#02252d" : "#28e870");
      el.textContent = initials;
    }
  });
  document.querySelectorAll(".dot-c").forEach((d) => d.classList.toggle("on", d.dataset.color === avatarColor));
}
function renderContacts() {
  const grid = document.getElementById("contactGrid");
  const add = document.getElementById("addContact");
  grid.querySelectorAll(".contact-card:not(.add)").forEach((n) => n.remove());
  contacts.forEach((c) => {
    const card = document.createElement("article");
    card.className = "contact-card";
    card.dataset.id = c.id;
    const tags = String(c.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
    card.innerHTML = `<div class="contact-top"><button class="principal ${c.principal ? "on" : ""}" type="button" data-act="principal"><i></i> Establecer como principal</button><div class="card-menu"><button class="menu-dot" type="button" data-act="menu" aria-label="Opciones">⋮</button><div class="menu"><button type="button" data-act="edit">Editar</button><button type="button" data-act="del">Eliminar</button></div></div></div><div class="contact-main"><div class="contact-ico"><strong style="font-size:11px">${esc(String(c.kind).slice(0, 2).toUpperCase())}</strong></div><div><strong>${esc(c.kind)}</strong><span>${esc(c.value)}</span></div></div><div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>`;
    grid.insertBefore(card, add);
  });
}
document.getElementById("colorDots").addEventListener("click", (e) => {
  const dot = e.target.closest(".dot-c");
  if (!dot) return;
  avatarColor = dot.dataset.color;
  avatarPhoto = "";
  paintAvatar(initialsOf(document.getElementById("firstName").value, document.getElementById("lastName").value));
  saveStore({ avatarColor, avatarPhoto: "" });
  toast("Color de avatar guardado");
});
document.getElementById("uploadBtn").addEventListener("click", () => document.getElementById("filePick").click());
document.getElementById("filePick").addEventListener("change", () => {
  const file = document.getElementById("filePick").files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { toast("La foto supera 2 MB"); return; }
  const reader = new FileReader();
  reader.onload = () => {
    avatarPhoto = reader.result;
    document.getElementById("fileNote").textContent = file.name;
    paintAvatar(initialsOf(document.getElementById("firstName").value, document.getElementById("lastName").value));
    saveStore({ avatarPhoto, avatarColor });
    toast("Foto guardada");
  };
  reader.readAsDataURL(file);
});
document.getElementById("contactGrid").addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]");
  if (!act) return;
  const card = act.closest(".contact-card");
  if (act.dataset.act === "menu") {
    document.querySelectorAll(".card-menu.open").forEach((m) => { if (m !== act.parentElement) m.classList.remove("open"); });
    act.parentElement.classList.toggle("open");
    return;
  }
  if (act.dataset.act === "principal") {
    contacts.forEach((c) => { c.principal = c.id === card.dataset.id; });
    saveStore({ contacts });
    renderContacts();
    toast("Contacto principal guardado");
    return;
  }
  if (act.dataset.act === "del") {
    contacts = contacts.filter((c) => c.id !== card.dataset.id);
    if (contacts.length && !contacts.some((c) => c.principal)) contacts[0].principal = true;
    saveStore({ contacts });
    renderContacts();
    toast("Contacto eliminado");
    return;
  }
  if (act.dataset.act === "edit") {
    const c = contacts.find((x) => x.id === card.dataset.id);
    if (card.querySelector(".contact-editor")) return;
    act.closest(".card-menu").classList.remove("open");
    const box = document.createElement("div");
    box.className = "contact-editor";
    box.innerHTML = `<select data-k="kind">${["Phone", "Kick", "Email", "WhatsApp"].map((k) => `<option ${k === c.kind ? "selected" : ""}>${k}</option>`).join("")}</select><input data-k="value" value="${esc(c.value)}" /><input data-k="tags" value="${esc(c.tags || "")}" placeholder="Etiquetas, separadas por coma" /><button class="btn-save" type="button" data-act="save-edit">Guardar contacto</button>`;
    card.appendChild(box);
    return;
  }
  if (act.dataset.act === "save-edit") {
    const c = contacts.find((x) => x.id === card.dataset.id);
    const box = act.closest(".contact-editor");
    c.kind = box.querySelector('[data-k="kind"]').value;
    c.value = box.querySelector('[data-k="value"]').value.trim();
    c.tags = box.querySelector('[data-k="tags"]').value.trim();
    if (!c.value) { toast("Escribe un valor"); return; }
    saveStore({ contacts });
    renderContacts();
    toast("Contacto guardado");
  }
});
document.getElementById("addContact").addEventListener("click", () => {
  if (document.getElementById("newContact")) return;
  const card = document.createElement("article");
  card.className = "contact-card";
  card.id = "newContact";
  card.innerHTML = `<strong>Nuevo contacto</strong><div class="contact-editor"><select id="newKind"><option>Phone</option><option>Kick</option><option>Email</option><option>WhatsApp</option></select><input id="newValue" placeholder="Número, usuario o correo" /><input id="newTags" placeholder="Etiquetas, separadas por coma" value="Soporte técnico" /><div style="display:flex;gap:8px"><button class="btn-save" type="button" id="confirmContact">Guardar</button><button class="mini-btn" type="button" id="cancelContact">Cancelar</button></div></div>`;
  document.getElementById("contactGrid").insertBefore(card, document.getElementById("addContact"));
  document.getElementById("cancelContact").onclick = () => card.remove();
  document.getElementById("confirmContact").onclick = () => {
    const value = document.getElementById("newValue").value.trim();
    if (!value) { toast("Escribe un valor"); return; }
    contacts.push({ id: "c" + Date.now(), kind: document.getElementById("newKind").value, value, tags: document.getElementById("newTags").value.trim(), principal: contacts.length === 0 });
    saveStore({ contacts });
    renderContacts();
    toast("Contacto guardado");
  };
});

document.querySelectorAll(".profile-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".profile-tab").forEach((t) => t.classList.remove("on"));
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("on"));
    tab.classList.add("on");
    document.getElementById("tab-" + tab.dataset.tab).classList.add("on");
  });
});

const profileDefaults = {
  firstName: sessionNow ? sessionNow.name : "1jagger",
  lastName: sessionNow ? sessionNow.lastName : "Kick",
  assoc: "Affiliate", entity: "Individual",
  email: sessionNow ? sessionNow.email : "panchitofourtyseven@gmail.com",
  birth: "", tz: "Seleccione la zona horaria",
  lang: "Seleccionar idioma", country: "País", region: "", city: "", street: "", zip: ""
};

function readProfile() {
  return {
    firstName: document.getElementById("firstName").value,
    lastName: document.getElementById("lastName").value,
    assoc: document.getElementById("assoc").value,
    entity: document.getElementById("entity").value,
    email: document.getElementById("email").value,
    birth: document.getElementById("birth").value,
    tz: document.getElementById("tz").value,
    lang: document.getElementById("lang").value,
    country: document.getElementById("country").value,
    region: document.getElementById("region").value,
    city: document.getElementById("city").value,
    street: document.getElementById("street").value,
    zip: document.getElementById("zip").value
  };
}

function writeNamed(data) {
  Object.entries(data || {}).forEach(([key, value]) => {
    const el = document.getElementById(key);
    if (el) el.value = value;
  });
}
function readNamed(ids) {
  const data = {};
  ids.forEach((id) => { data[id] = document.getElementById(id).value; });
  return data;
}
function setErr(id, msg) {
  const field = document.getElementById(id).closest(".field");
  field.classList.toggle("bad", Boolean(msg));
  let err = field.querySelector(".err");
  if (!err) {
    err = document.createElement("div");
    err.className = "err";
    field.appendChild(err);
  }
  err.textContent = msg || "";
  return !msg;
}
function writeProfile(data) {
  Object.entries(data).forEach(([key, value]) => {
    const el = document.getElementById(key);
    if (el) el.value = value || "";
  });
  paintAvatar(initialsOf(data.firstName, data.lastName));
  document.getElementById("openProfile").setAttribute("aria-label", "Cuenta " + (data.firstName || "1jagger"));
}
function profileValid() {
  const data = readProfile();
  let ok = true;
  ok = setErr("firstName", data.firstName.trim() ? "" : "El nombre es obligatorio") && ok;
  ok = setErr("lastName", data.lastName.trim() ? "" : "El apellido es obligatorio") && ok;
  ok = setErr("email", /^\S+@\S+\.\S+$/.test(data.email.trim()) ? "" : "Correo no válido") && ok;
  let birthMsg = "";
  if (data.birth) {
    const day = new Date(data.birth + "T00:00:00");
    if (Number.isNaN(day.getTime())) birthMsg = "Fecha no válida";
    else if (day > new Date("2026-11-26T00:00:00")) birthMsg = "La fecha no puede ser futura";
  }
  ok = setErr("birth", birthMsg) && ok;
  return ok;
}
document.getElementById("profileForm").addEventListener("submit", (e) => {
  e.preventDefault();
  document.getElementById("saveProfile").click();
});
document.getElementById("resetProfile").addEventListener("click", () => {
  avatarColor = "#02252d";
  avatarPhoto = "";
  const active = sessionAccount();
  contacts = [
    { id: "phone", kind: "Phone", value: active ? active.phone : "+56976757674", tags: "Soporte técnico, AtAnyTime", principal: false },
    { id: "kick", kind: "Kick", value: active ? active.kick : "1jagger", tags: "Soporte técnico", principal: true }
  ];
  writeProfile(profileDefaults);
  document.getElementById("fileNote").textContent = "No se ha seleccionado ningún archivo, máximo 2 MB";
  renderContacts();
  saveStore({ profile: profileDefaults, avatarColor, avatarPhoto: "", contacts });
  toast("Valores restablecidos");
});
document.getElementById("saveProfile").addEventListener("click", () => {
  if (!profileValid()) { toast("Revisa los campos marcados"); return; }
  const data = readProfile();
  writeProfile(data);
  saveStore({ profile: data, avatarColor, avatarPhoto, contacts });
  const active = sessionAccount();
  if (active) {
    active.name = data.firstName.trim();
    active.lastName = data.lastName.trim();
    active.email = data.email.trim();
    const list = readAccounts();
    const index = list.findIndex((item) => item.id === active.id);
    if (index >= 0) {
      list[index] = active;
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
    }
    document.getElementById("affPill").textContent = "Affiliate Id: " + active.affiliateId;
    document.getElementById("campName").textContent = active.name;
  }
  toast("Perfil guardado");
});
document.getElementById("passBtn").addEventListener("click", () => {
  const form = document.getElementById("passForm");
  form.hidden = !form.hidden;
});
document.getElementById("savePass").addEventListener("click", () => {
  const current = document.getElementById("passCurrent").value;
  const next = document.getElementById("passNew").value;
  const again = document.getElementById("passNew2").value;
  const stored = loadStore().password || "";
  if (stored && current !== stored) { toast("La contraseña actual no coincide"); return; }
  if (next.length < 6) { toast("Usa al menos 6 caracteres"); return; }
  if (next !== again) { toast("Las contraseñas no coinciden"); return; }
  saveStore({ password: next });
  document.getElementById("passForm").reset();
  document.getElementById("passForm").hidden = true;
  toast("Contraseña guardada");
});
document.getElementById("saveMarketing").addEventListener("click", () => {
  const marketing = readNamed(["mSite", "mChannel", "mSource", "mNotes"]);
  if (!marketing.mChannel.trim()) { toast("El usuario Kick es obligatorio"); return; }
  saveStore({ marketing });
  toast("Marketing guardado");
});
document.getElementById("savePayment").addEventListener("click", () => {
  const payment = readNamed(["payMethod", "payHolder", "payBank", "payAccount", "payRut", "payEmail"]);
  if (!payment.payHolder.trim()) { toast("El titular es obligatorio"); return; }
  if (payment.payEmail && !/^\S+@\S+\.\S+$/.test(payment.payEmail.trim())) { toast("Correo de pago no válido"); return; }
  saveStore({ payment });
  toast("Datos de pago guardados");
});
function renderDocs() {
  const list = document.getElementById("docList");
  list.innerHTML = documents.map((d, i) => `<div class="doc-row"><span>${esc(d.name)} · ${esc(d.when)}</span><button class="mini-btn" type="button" data-doc="${i}">Quitar</button></div>`).join("");
  document.getElementById("docHint").textContent = documents.length
    ? "Documentos guardados en este navegador."
    : "Sube un documento. El nombre queda guardado en este navegador.";
}
document.getElementById("docBtn").addEventListener("click", () => document.getElementById("docPick").click());
document.getElementById("docPick").addEventListener("change", () => {
  const file = document.getElementById("docPick").files[0];
  if (!file) return;
  documents.unshift({ name: file.name, when: new Date().toLocaleDateString("es-CL") });
  saveStore({ documents });
  renderDocs();
  document.getElementById("docPick").value = "";
  toast("Documento guardado");
});
document.getElementById("docList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-doc]");
  if (!btn) return;
  documents.splice(Number(btn.dataset.doc), 1);
  saveStore({ documents });
  renderDocs();
  toast("Documento quitado");
});
if (savedStore.profile) writeProfile(savedStore.profile);
else paintAvatar("1J");
writeNamed(savedStore.marketing);
writeNamed(savedStore.payment);
renderContacts();
renderDocs();

const modules = {
  pagos: {
    title: "Historial de pagos",
    headers: ["Fecha", "ID", "Método", "Monto", "Estado"],
    rows: [
      ["02/11/2026", "PAY-2148-03", "Transferencia", "CLP 0", "Pendiente"],
      ["16/10/2026", "PAY-2148-02", "Kick", "CLP 0", "Pagado"],
      ["01/09/2026", "PAY-2148-01", "Transferencia", "CLP 0", "Pagado"]
    ]
  },
  campanas: {
    title: "Gerente de campañas",
    headers: ["ID", "Campaña", "Trato", "Clics", "FTDs", "Estado"],
    rows: [["1021456", "1jagger", "No Commission", "58", "47", "Activa"]]
  },
  herramientas: {
    title: "Herramientas",
    headers: ["Tipo", "Nombre", "Enlace", "Acción"],
    rows: [
      ["Tracking", "1jagger", "https://betonwinaff.track360.io/c/2148/9f3a7c1e4b82d605x1", "Copiar"],
      ["Banner", "Kick 1jagger", "https://betonwinaff.track360.io/c/2148/b/a91c6e04d7f2385bxk", "Copiar"]
    ]
  },
  subusuarios: {
    title: "Acceso de subusuarios",
    headers: ["Usuario", "Correo", "Rol", "Estado"],
    rows: [["1jagger", "panchitofourtyseven@gmail.com", "Owner", "Activo"]]
  },
  pixeles: {
    title: "Píxeles de postback",
    headers: ["Evento", "URL", "Estado"],
    rows: [
      ["Registro", "https://betonwinaff.track360.io/pb/2148/reg/7c2e91a4b6d83f01", "Activo"],
      ["FTD", "https://betonwinaff.track360.io/pb/2148/ftd/b18f4c90e7a2356d", "Activo"]
    ]
  }
};
if (savedStore.modules) {
  Object.keys(modules).forEach((key) => {
    if (savedStore.modules[key] && Array.isArray(savedStore.modules[key].rows)) modules[key].rows = savedStore.modules[key].rows;
  });
}
let currentModule = "pagos";

function renderModule() {
  const cfg = modules[currentModule];
  document.getElementById("modTitle").textContent = cfg.title;
  const q = document.getElementById("modSearch").value.toLowerCase();
  const rows = cfg.rows.map((row, i) => ({ row, i })).filter(({ row }) => row.join(" ").toLowerCase().includes(q));
  const table = document.getElementById("modTable");
  table.innerHTML = "<thead><tr>" + cfg.headers.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" +
    rows.map(({ row, i }) => "<tr data-i=\"" + i + "\">" + row.map((cell, ci) => cfg.headers[ci] === "Acción"
      ? "<td><button class=\"mini-btn copy-row\" type=\"button\">Copiar</button></td>"
      : "<td contenteditable=\"true\">" + esc(cell) + "</td>").join("") + "</tr>").join("") +
    "</tbody>";
  bindSort(table);
}

function showModule(id) {
  currentModule = modules[id] ? id : "pagos";
  dashboard.classList.add("hide");
  reportView.classList.remove("show");
  profileView.classList.remove("show");
  moduleView.classList.add("show");
  main.classList.remove("reports");
  informesSub.classList.remove("open");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.module === currentModule));
  document.querySelectorAll(".sub-item").forEach((b) => b.classList.remove("active"));
  document.getElementById("modSearch").value = "";
  renderModule();
  if (window.setBrowserPage) window.setBrowserPage("module-" + currentModule);
}

document.getElementById("modSearch").addEventListener("input", renderModule);
document.getElementById("modAdd").addEventListener("click", () => {
  const cfg = modules[currentModule];
  cfg.rows.unshift(cfg.headers.map((h, i) => h === "Acción" ? "Copiar" : (i === 0 ? "Nuevo" : "—")));
  saveStore({ modules });
  syncPayments();
  renderModule();
  toast("Fila agregada");
});
document.getElementById("modExport").addEventListener("click", () => downloadTable(document.getElementById("modTable"), currentModule + ".csv"));
document.getElementById("modTable").addEventListener("focusout", (e) => {
  const tr = e.target.closest("tr[data-i]");
  if (!tr) return;
  const cfg = modules[currentModule];
  cfg.rows[Number(tr.dataset.i)] = [...tr.cells].map((cell, ci) => cfg.headers[ci] === "Acción" ? "Copiar" : cell.innerText.trim());
  saveStore({ modules });
  syncPayments();
});

function syncPayments() {
  if (currentModule !== "pagos" || typeof sessionAccount !== "function") return;
  const account = sessionAccount();
  if (!account) return;
  const list = readAccounts();
  const found = list.find((item) => item.id === account.id);
  if (!found) return;
  found.payments = modules.pagos.rows.map((row) => row.slice());
  saveAccounts(list);
}
document.getElementById("modTable").addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy-row");
  if (!btn) return;
  const link = btn.closest("tr").cells[2].innerText;
  try { await navigator.clipboard.writeText(link); } catch (err) {}
  const toast = document.getElementById("toast");
  toast.textContent = "Enlace copiado";
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1400);
});

function downloadTable(table, name) {
  const lines = [...table.rows].map((row) => [...row.cells].map((cell) => '"' + cell.innerText.replace(/"/g, '""') + '"').join(","));
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}

document.querySelector(".legend").addEventListener("click", (e) => {
  const span = e.target.closest("span");
  if (!span) return;
  const map = { Signups: "lineSignups", FTDs: "lineFtds", QualifiedFTDs: "lineQual" };
  const line = document.getElementById(map[span.textContent.trim()]);
  if (!line) return;
  const hidden = line.style.display === "none";
  line.style.display = hidden ? "" : "none";
  span.style.opacity = hidden ? "1" : ".35";
});

const metricValues = { Signups: "52", FTDs: "47", Registros: "58" };
const metricNames = Object.keys(metricValues);
document.getElementById("metricBtn").addEventListener("click", () => {
  const label = document.getElementById("metricLabel");
  const next = metricNames[(metricNames.indexOf(label.textContent) + 1) % metricNames.length];
  label.textContent = next;
  document.getElementById("countryValue").textContent = metricValues[next];
});

document.getElementById("reportKind").addEventListener("click", () => {
  const cfg = reportCatalog[currentReport];
  kindIdx = (kindIdx + 1) % cfg.kinds.length;
  document.getElementById("reportKindLabel").textContent = cfg.kinds[kindIdx];
});

document.getElementById("runReport").addEventListener("click", () => {
  document.getElementById("reportEmpty").style.display = "none";
  document.getElementById("reportTable").classList.add("show");
});

document.getElementById("exportBtn").addEventListener("click", () => {
  const table = document.querySelector("#reportTable table");
  if (!document.getElementById("reportTable").classList.contains("show")) {
    const toast = document.getElementById("toast");
    toast.textContent = "Ejecuta el informe antes de exportar";
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1400);
    return;
  }
  downloadTable(table, "informe-" + currentReport + ".csv");
});

(savedStore.datePresets || []).forEach((p) => {
  if (!p || !p.from || !p.to) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.from = p.from;
  btn.dataset.to = p.to;
  btn.dataset.extra = "1";
  btn.textContent = fmt(p.from) + " – " + fmt(p.to);
  document.getElementById("datePresets").appendChild(btn);
});
(savedStore.rangeGroups || []).forEach((name) => {
  if ([...document.querySelectorAll("#rangePresets button")].some((b) => b.dataset.range === name)) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.range = name;
  btn.textContent = name;
  document.getElementById("rangePresets").appendChild(btn);
});
if (savedStore.dateFrom && savedStore.dateTo) {
  document.getElementById("dateFrom").value = savedStore.dateFrom;
  document.getElementById("dateTo").value = savedStore.dateTo;
  const label = fmt(savedStore.dateFrom) + " - " + fmt(savedStore.dateTo);
  document.getElementById("dateLabel").textContent = label;
  const reportDate = document.getElementById("reportDateLabel");
  if (reportDate) reportDate.textContent = label;
}
if (savedStore.rangeGroup) document.getElementById("rangeLabel").textContent = savedStore.rangeGroup;
applyFilterView();

document.getElementById("listBtn").addEventListener("click", () => {
  document.getElementById("listBtn").classList.add("on");
  document.getElementById("heatBtn").classList.remove("on");
});
document.getElementById("heatBtn").addEventListener("click", () => {
  document.getElementById("heatBtn").classList.add("on");
  document.getElementById("listBtn").classList.remove("on");
});
