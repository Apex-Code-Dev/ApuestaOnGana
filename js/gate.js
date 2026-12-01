const MAX_PROFILES = 4;
let editingId = "";
let formSeries = [];

function saveAccounts(list) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  if (typeof persistAccounts === "function") persistAccounts(list);
}

function freshToken() {
  return Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-4);
}

const TREND = [
  { date: "26/10", signups: 1, ftd: 0, qual: 0, dep: 12400, net: 2150 },
  { date: "02/11", signups: 2, ftd: 1, qual: 1, dep: 48900, net: 9320 },
  { date: "09/11", signups: 24, ftd: 18, qual: 20, dep: 410220, net: 68440 },
  { date: "16/11", signups: 12, ftd: 11, qual: 11, dep: 198540, net: 33210 },
  { date: "23/11", signups: 4, ftd: 4, qual: 5, dep: 119305, net: 18808 },
  { date: "30/11", signups: 15, ftd: 13, qual: 14, dep: 248900, net: 41650 }
];

function parseNum(value) {
  const n = Number(String(value || "").replace(/\./g, "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function fmtNum(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function share(weights, total) {
  const sum = weights.reduce((acc, n) => acc + n, 0) || 1;
  const raw = weights.map((weight) => Math.floor(total * weight / sum));
  let left = Math.round(total) - raw.reduce((acc, n) => acc + n, 0);
  const order = weights.map((weight, index) => [weight, index]).sort((a, b) => b[0] - a[0]);
  let cursor = 0;
  while (left > 0) {
    raw[order[cursor % order.length][1]] += 1;
    left -= 1;
    cursor += 1;
  }
  return raw;
}

function statsFromSeries(series, previous) {
  const sum = (key) => series.reduce((total, row) => total + parseNum(row[key]), 0);
  const clicks = sum("signups");
  const ftd = sum("ftd");
  const deposits = sum("dep");
  const net = sum("net");
  const prevDep = previous ? parseNum(previous.deposits) : 0;
  const firstRatio = prevDep ? parseNum(previous.firstDep) / prevDep : 0.61745;
  const countRatio = previous && parseNum(previous.ftd) ? parseNum(previous.depCount) / parseNum(previous.ftd) : 55 / 47;
  const countryRatio = previous && parseNum(previous.clicks) ? parseNum(previous.signups) / parseNum(previous.clicks) : 52 / 58;
  const firstDep = Math.round(deposits * firstRatio);
  return {
    clicks: fmtNum(clicks),
    ftd: fmtNum(ftd),
    firstDep: fmtNum(firstDep),
    retention: fmtNum(deposits - firstDep),
    deposits: fmtNum(deposits),
    withdrawals: fmtNum(Math.max(deposits - net, 0)),
    net: fmtNum(net),
    depCount: fmtNum(Math.round(ftd * countRatio)),
    signups: fmtNum(Math.round(clicks * countryRatio)),
    balance: document.getElementById("gBal").value.trim() || (previous && previous.balance) || "0.00",
    campaignId: document.getElementById("gCamp").value.trim() || (previous && previous.campaignId) || ""
  };
}

function isoToDate(iso) {
  const parts = String(iso || "").split("-").map(Number);
  if (parts.length < 3 || !parts[0]) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function parseDM(value) {
  const parts = String(value || "").split("/").map(Number);
  if (parts.length < 2 || !parts[0] || !parts[1]) return null;
  return new Date(parts[2] || 2026, parts[1] - 1, parts[0]);
}

function formatDM(date) {
  return String(date.getDate()).padStart(2, "0") + "/" + String(date.getMonth() + 1).padStart(2, "0");
}

function formatISO(date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

function trendValue(date, key) {
  const time = date.getTime();
  const anchors = TREND.map((row) => ({ time: parseDM(row.date).getTime(), value: row[key] }));
  if (time <= anchors[0].time) return anchors[0].value;
  const last = anchors[anchors.length - 1];
  if (time >= last.time) {
    const prev = anchors[anchors.length - 2];
    const slope = (last.value - prev.value) / (last.time - prev.time);
    return Math.max(0, last.value + slope * (time - last.time));
  }
  for (let index = 0; index < anchors.length - 1; index += 1) {
    const left = anchors[index];
    const right = anchors[index + 1];
    if (time >= left.time && time <= right.time) {
      const mix = (time - left.time) / (right.time - left.time);
      return left.value + (right.value - left.value) * mix;
    }
  }
  return last.value;
}

function datesBetween(from, to) {
  const rows = [];
  const cursor = new Date(from);
  while (cursor <= to && rows.length < 93) {
    rows.push(formatDM(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return rows;
}

function isEmptyRow(row) {
  return !parseNum(row.signups) && !parseNum(row.ftd) && !parseNum(row.dep) && !parseNum(row.net);
}

function dayFromTrend(date, stats) {
  const scale = {
    signups: parseNum(stats.clicks) / (TREND.reduce((sum, row) => sum + row.signups, 0) || 1),
    ftd: parseNum(stats.ftd) / (TREND.reduce((sum, row) => sum + row.ftd, 0) || 1),
    qual: parseNum(stats.ftd) / (TREND.reduce((sum, row) => sum + row.ftd, 0) || 1),
    dep: parseNum(stats.deposits) / (TREND.reduce((sum, row) => sum + row.dep, 0) || 1),
    net: parseNum(stats.net) / (TREND.reduce((sum, row) => sum + row.net, 0) || 1)
  };
  const when = parseDM(date);
  const amount = (key) => Math.max(key === "dep" || key === "net" ? 1 : 0, Math.round(trendValue(when, key) / 7 * scale[key]));
  return { date: date, signups: amount("signups"), ftd: amount("ftd"), qual: amount("qual"), dep: amount("dep"), net: amount("net") };
}

function generateRows(rows, stats) {
  const qualTotal = Math.round(parseNum(stats.ftd) * 51 / 47);
  const totals = {
    signups: parseNum(stats.clicks),
    ftd: parseNum(stats.ftd),
    qual: qualTotal,
    dep: parseNum(stats.deposits),
    net: parseNum(stats.net)
  };
  const shared = {};
  Object.keys(totals).forEach((key) => {
    shared[key] = share(rows.map((row) => trendValue(parseDM(row.date), key)), totals[key]);
  });
  return rows.map((row, index) => ({
    date: row.date,
    signups: shared.signups[index],
    ftd: shared.ftd[index],
    qual: shared.qual[index],
    dep: shared.dep[index],
    net: shared.net[index]
  }));
}

function seriesFromStats(stats) {
  const signups = share(TREND.map((row) => row.signups), parseNum(stats.clicks));
  const ftd = share(TREND.map((row) => row.ftd), parseNum(stats.ftd));
  const qual = share(TREND.map((row) => row.qual), parseNum(stats.ftd));
  const dep = share(TREND.map((row) => row.dep), parseNum(stats.deposits));
  const net = share(TREND.map((row) => row.net), parseNum(stats.net));
  return TREND.map((row, index) => ({
    date: row.date,
    signups: signups[index],
    ftd: ftd[index],
    qual: qual[index],
    dep: dep[index],
    net: net[index]
  }));
}

function blankStats() {
  return {
    clicks: "58", ftd: "47", firstDep: "641,078", retention: "397,187",
    deposits: "1,038,265", withdrawals: "864,687", net: "173,578", depCount: "55",
    signups: "52", balance: "0.00", campaignId: "1021456"
  };
}

function jaggerPayments() {
  return [
    ["30/11/2026", "PAY-2148-04", "Transferencia", "CLP 86,400", "Pendiente"],
    ["16/11/2026", "PAY-2148-03", "Transferencia", "CLP 54,200", "Pagado"],
    ["02/11/2026", "PAY-2148-02", "Kick", "CLP 12,800", "Pagado"],
    ["16/10/2026", "PAY-2148-01", "Transferencia", "CLP 4,150", "Pagado"]
  ];
}

function naevePayments() {
  return [
    ["30/11/2026", "PAY-2216-04", "Kick", "CLP 71,900", "Pendiente"],
    ["16/11/2026", "PAY-2216-03", "Transferencia", "CLP 48,600", "Pagado"],
    ["02/11/2026", "PAY-2216-02", "Transferencia", "CLP 9,400", "Pagado"],
    ["19/10/2026", "PAY-2216-01", "Kick", "CLP 3,250", "Pagado"]
  ];
}

function jaggerAccount() {
  return {
    id: "acc-1jagger",
    token: "9f3a7c1e4b82d605",
    pin: "",
    name: "1jagger",
    lastName: "Kick",
    affiliateId: "2148",
    email: "panchitofourtyseven@gmail.com",
    phone: "+56976757674",
    kick: "1jagger",
    mark: "1J",
    stats: blankStats(),
    series: TREND.map((row) => Object.assign({}, row)),
    payments: jaggerPayments(),
    trendVersion: 2
  };
}

function naeveAccount() {
  return {
    id: "acc-1naeve",
    token: "c71e4a90b2d63815",
    pin: "",
    name: "1naeve",
    lastName: "Kick",
    affiliateId: "2216",
    email: "1naeve@kick.com",
    phone: "+56981224761",
    kick: "1naeve",
    mark: "1N",
    stats: {
      clicks: "51", ftd: "40", firstDep: "554,972", retention: "343,828",
      deposits: "898,800", withdrawals: "748,560", net: "150,240", depCount: "46",
      signups: "45", balance: "0.00", campaignId: "1021784"
    },
    series: [
      { date: "26/10", signups: 1, ftd: 0, qual: 0, dep: 10800, net: 1860 },
      { date: "02/11", signups: 1, ftd: 1, qual: 1, dep: 42100, net: 8020 },
      { date: "09/11", signups: 21, ftd: 15, qual: 17, dep: 354800, net: 59220 },
      { date: "16/11", signups: 11, ftd: 10, qual: 10, dep: 172400, net: 28840 },
      { date: "23/11", signups: 4, ftd: 3, qual: 4, dep: 103900, net: 16380 },
      { date: "30/11", signups: 13, ftd: 11, qual: 12, dep: 214800, net: 35920 }
    ],
    payments: naevePayments(),
    trendVersion: 2
  };
}

function ensureAccounts() {
  let list = readAccounts();
  if (!list.length) {
    const account = jaggerAccount();
    list = [account];
    const old = localStorage.getItem("betonwin-panel");
    const key = "betonwin-panel:" + account.id;
    if (old && !localStorage.getItem(key)) localStorage.setItem(key, old);
  }
  if (!list.some((account) => (account.name || "").toLowerCase() === "1naeve")) list.push(naeveAccount());
  list = list.map((account) => {
    const name = (account.name || "").toLowerCase();
    if (account.trendVersion === 2) {
      if (!account.payments) account.payments = name === "1naeve" ? naevePayments() : jaggerPayments();
      if (!account.mark) account.mark = initials(account.name, account.lastName);
      return account;
    }
    if (name === "1jagger" || name === "1naeve") {
      const fresh = name === "1naeve" ? naeveAccount() : jaggerAccount();
      return Object.assign(fresh, {
        id: account.id,
        pin: account.pin || "",
        token: account.token || fresh.token,
        payments: account.payments && account.payments.length ? account.payments : fresh.payments
      });
    }
    account.series = seriesFromStats(account.stats);
    account.trendVersion = 2;
    if (!account.payments) account.payments = jaggerPayments();
    return account;
  });
  saveAccounts(list);
  return list;
}

function initials(name, last) {
  if (/^1[a-zA-Z]/.test(name || "")) return "1" + name[1].toUpperCase();
  return (((name || "")[0] || "") + ((last || "")[0] || "")).toUpperCase() || "1J";
}

function accountMark(account) {
  const custom = String(account && account.mark || "").replace(/\s/g, "").slice(0, 2).toUpperCase();
  if (custom) return custom;
  return initials(account && account.name, account && account.lastName);
}

function applySeries(account) {
  const series = account.series && account.series.length ? account.series : seriesFromStats(account.stats);
  const name = account.name;
  reportCatalog.rendimiento.rows = series.map((row) => [row.date, String(row.signups), String(row.ftd), String(row.qual), fmtNum(row.dep), fmtNum(row.net)]);
  reportCatalog.datos.rows = series.map((row) => [
    row.date, name, String(row.signups), String(row.ftd), fmtNum(row.dep), fmtNum(row.net), "0%", "CLP 0", "Sin trato"
  ]);
  const cohort = series.filter((row) => TREND.some((point) => point.date === row.date));
  reportCatalog.cohort.rows = (cohort.length ? cohort : series.slice(0, 6)).map((row) => [
    row.date, String(row.signups), String(row.ftd), String(Math.max(row.ftd - 1, 0)), String(Math.max(row.qual - 2, 0)), String(Math.max(row.signups - row.ftd, 0))
  ]);
  drawChart(series);
}

function drawChart(series) {
  const rows = series.filter((row) => row.date);
  if (!rows.length) return;
  const maxValue = niceMax(Math.max.apply(null, rows.map((row) => Math.max(row.signups, row.ftd, row.qual, 1))));
  const axis = document.querySelectorAll("#chartAxis text");
  axis.forEach((label, index) => { label.textContent = fmtNum(Math.round(maxValue * (5 - index) / 5)); });
  const point = (index, value) => {
    const x = rows.length === 1 ? 320 : 48 + (552 * index / (rows.length - 1));
    const y = 164 - (Math.max(value, 0) / maxValue) * 136;
    return [Math.round(x), Math.round(Math.max(24, Math.min(164, y)))];
  };
  const line = (key) => smoothPath(rows.map((row, index) => point(index, row[key])));
  const signups = line("signups");
  const ftds = line("ftd");
  const qual = line("qual");
  document.getElementById("lineSignups").setAttribute("d", signups);
  document.getElementById("lineFtds").setAttribute("d", ftds);
  document.getElementById("lineQual").setAttribute("d", qual);
  const close = (path) => {
    const start = point(0, 0);
    const end = point(rows.length - 1, 0);
    return path + " L " + end[0] + " 164 L " + start[0] + " 164 Z";
  };
  document.getElementById("fillSignups").setAttribute("d", close(signups));
  document.getElementById("fillQual").setAttribute("d", close(qual));
  const step = rows.length > 10 ? 7 : 1;
  document.getElementById("chartDots").innerHTML = rows.map((row, index) => {
    if (index % step !== 0 && index !== rows.length - 1) return "";
    const dot = point(index, row.qual);
    return "<circle cx=\"" + dot[0] + "\" cy=\"" + dot[1] + "\" r=\"2.1\" stroke=\"#3dce57\"/>";
  }).join("");
  document.getElementById("chartDates").innerHTML = rows.map((row, index) => {
    if (index % step !== 0 && index !== rows.length - 1) return "";
    const dot = point(index, 0);
    return "<text x=\"" + dot[0] + "\" y=\"186\">" + esc(row.date) + "</text>";
  }).join("");
}

function smoothPath(points) {
  if (!points.length) return "";
  let path = "M" + points[0][0] + " " + points[0][1];
  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index];
    const to = points[index + 1];
    const mid = Math.round((from[0] + to[0]) / 2);
    path += " C " + mid + " " + from[1] + ", " + mid + " " + to[1] + ", " + to[0] + " " + to[1];
  }
  return path;
}

function niceMax(value) {
  const safe = Math.max(value, 1);
  const power = Math.pow(10, Math.floor(Math.log10(safe)));
  return [1, 2, 2.5, 5, 10].map((step) => step * power).find((step) => step >= safe) || power * 10;
}

function paintAccount(account) {
  applySeries(account);
  const series = account.series || [];
  if (series.length) {
    const span = series[0].date + "/2026 - " + series[series.length - 1].date + "/2026";
    const dateLabel = document.getElementById("dateLabel");
    const reportLabel = document.getElementById("reportDateLabel");
    if (dateLabel) dateLabel.textContent = span;
    if (reportLabel) reportLabel.textContent = span;
  }
  const links = accountLinks(account);
  document.getElementById("affPill").textContent = "Affiliate Id: " + account.affiliateId;
  document.querySelector(".pending b").textContent = "CLP" + account.stats.balance;
  document.getElementById("balCur").textContent = "CLP" + account.stats.balance;
  document.querySelectorAll(".balance .period .v").forEach((el) => { el.textContent = "CLP" + account.stats.balance; });
  document.querySelector(".browser-profile").textContent = accountMark(account);
  const map = {
    "BotClicks": account.stats.clicks,
    "FTD calificados": account.stats.ftd,
    "Primeros depósitos": account.stats.firstDep,
    "Depósitos de retención": account.stats.retention,
    "Depósitos": account.stats.deposits,
    "Retiros": account.stats.withdrawals,
    "Depósitos netos": account.stats.net,
    "Recuento de depósitos": account.stats.depCount
  };
  document.querySelectorAll(".kpi").forEach((card) => {
    const title = card.querySelector(".kpi-title").textContent;
    if (map[title] == null) return;
    card.querySelector(".kpi-val strong").textContent = map[title];
    const current = card.querySelector(".kpi-foot b");
    if (current) current.textContent = map[title];
  });
  document.getElementById("countryValue").textContent = account.stats.signups;
  metricValues.Signups = account.stats.signups;
  metricValues.FTDs = account.stats.ftd;
  metricValues.Registros = account.stats.clicks;
  document.getElementById("campId").textContent = account.stats.campaignId;
  document.getElementById("campName").textContent = account.name;
  document.getElementById("trackInput").value = links.click;
  const saved = loadStore();
  modules.pagos.rows = (account.payments || []).map((row) => row.slice());
  modules.campanas.rows = [[account.stats.campaignId, account.name, "No Commission", account.stats.clicks, account.stats.ftd, "Activa"]];
  if (!saved.modules) {
    modules.subusuarios.rows = [[account.name, account.email, "Owner", "Activo"]];
    modules.herramientas.rows = [
      ["Tracking", account.name, links.click, "Copiar"],
      ["Banner", "Kick " + account.kick, "https://betonwinaff.track360.io/b/" + account.affiliateId + "/" + account.token, "Copiar"]
    ];
    modules.pixeles.rows = [
      ["Registro", "https://betonwinaff.track360.io/pb/" + account.affiliateId + "/reg/" + account.token, "Activo"],
      ["FTD", "https://betonwinaff.track360.io/pb/" + account.affiliateId + "/ftd/" + account.token, "Activo"]
    ];
  }
  contacts.forEach((card) => {
    if (card.id === "phone") card.value = account.phone;
    if (card.id === "kick") card.value = account.kick;
  });
  renderContacts();
  writeProfile(Object.assign({}, profileDefaults, saved.profile || {}, {
    firstName: account.name,
    lastName: account.lastName,
    email: account.email
  }));
}

function readForm() {
  return {
    name: document.getElementById("gName").value.trim(),
    lastName: document.getElementById("gLast").value.trim(),
    affiliateId: document.getElementById("gAff").value.trim(),
    email: document.getElementById("gEmail").value.trim(),
    phone: document.getElementById("gPhone").value.trim(),
    kick: document.getElementById("gKick").value.trim(),
    pin: document.getElementById("gPin").value.trim(),
    mark: (document.getElementById("gMark").value || initials(document.getElementById("gName").value, document.getElementById("gLast").value)).replace(/\s/g, "").slice(0, 2).toUpperCase(),
    series: readDays(),
    payments: readPayments()
  };
}

function readDays(keepEmpty) {
  const rows = [...document.querySelectorAll("#gateDays tbody tr")].map((tr) => {
    const value = (key) => tr.querySelector("[data-k=\"" + key + "\"]").value.trim();
    return {
      date: value("date"),
      signups: parseNum(value("signups")),
      ftd: parseNum(value("ftd")),
      qual: parseNum(value("qual")),
      dep: parseNum(value("dep")),
      net: parseNum(value("net"))
    };
  });
  return keepEmpty ? rows : rows.filter((row) => row.date);
}

function renderDays(series) {
  const rows = series && series.length ? series : seriesFromStats(blankStats());
  document.querySelector("#gateDays tbody").innerHTML = rows.map((row) => `
    <tr>
      <td><input data-k="date" value="${esc(row.date || "")}" placeholder="dd/mm" /></td>
      <td><input data-k="signups" value="${esc(row.signups ?? "")}" inputmode="numeric" /></td>
      <td><input data-k="ftd" value="${esc(row.ftd ?? "")}" inputmode="numeric" /></td>
      <td><input data-k="qual" value="${esc(row.qual ?? "")}" inputmode="numeric" /></td>
      <td><input data-k="dep" value="${esc(row.dep ?? "")}" inputmode="numeric" /></td>
      <td><input data-k="net" value="${esc(row.net ?? "")}" inputmode="numeric" /></td>
      <td><button class="gate-ghost" type="button" data-act="drop">Quitar</button></td>
    </tr>
  `).join("");
}

function readPayments() {
  return [...document.querySelectorAll("#gatePays .gate-pay")].map((row) =>
    [...row.querySelectorAll("input")].map((input) => input.value.trim())
  ).filter((row) => row.some(Boolean));
}

function renderPayments(rows) {
  const list = rows && rows.length ? rows : [["", "", "Transferencia", "CLP 0", "Pendiente"]];
  document.getElementById("gatePays").innerHTML = list.map((row) => `
    <div class="gate-pay">
      <input data-k="date" value="${esc(row[0] || "")}" placeholder="Fecha" />
      <input data-k="id" value="${esc(row[1] || "")}" placeholder="ID" />
      <input data-k="method" value="${esc(row[2] || "")}" placeholder="Método" />
      <input data-k="amount" value="${esc(row[3] || "")}" placeholder="Monto" />
      <input data-k="status" value="${esc(row[4] || "")}" placeholder="Estado" />
      <button class="gate-ghost" type="button" data-act="drop">Quitar</button>
    </div>
  `).join("");
}

function fillForm(account) {
  const stats = account ? account.stats : blankStats();
  document.getElementById("gName").value = account ? account.name : "";
  document.getElementById("gLast").value = account ? account.lastName : "";
  document.getElementById("gAff").value = account ? account.affiliateId : "";
  document.getElementById("gEmail").value = account ? account.email : "";
  document.getElementById("gPhone").value = account ? account.phone : "";
  document.getElementById("gKick").value = account ? account.kick : "";
  document.getElementById("gPin").value = account ? account.pin : "";
  document.getElementById("gMark").value = account ? accountMark(account) : "";
  document.getElementById("gCamp").value = stats.campaignId;
  document.getElementById("gBal").value = stats.balance;
  const series = account && account.series && account.series.length ? account.series : seriesFromStats(stats);
  const first = parseDM(series[0] && series[0].date);
  const last = parseDM(series[series.length - 1] && series[series.length - 1].date);
  if (first) document.getElementById("gFrom").value = formatISO(first);
  if (last) document.getElementById("gTo").value = formatISO(last);
  formSeries = series.map((row) => Object.assign({}, row));
  renderDays(formSeries);
  renderPayments(account && account.payments);
}

function showForm(account) {
  editingId = account ? account.id : "";
  document.getElementById("gateTitle").textContent = account ? "Editar perfil" : "Nuevo perfil";
  document.getElementById("gateLead").textContent = "Edita cada día en la tabla o genera la serie sola. El historial de pagos también queda en el perfil.";
  document.getElementById("gateList").hidden = true;
  document.getElementById("gateNew").hidden = true;
  document.getElementById("gateForm").hidden = false;
  fillForm(account);
}

function showList() {
  editingId = "";
  document.getElementById("gateTitle").textContent = "Elige un perfil";
  document.getElementById("gateLead").textContent = "Este paso es anterior al panel. Puedes modificar los datos de cada perfil y cargar su historial de pagos.";
  document.getElementById("gateForm").hidden = true;
  document.getElementById("gateList").hidden = false;
  renderGate();
}

function enterAccount(account) {
  sessionStorage.setItem("betonwin-session", account.id);
  location.reload();
}

function renderGate() {
  const list = ensureAccounts();
  const root = document.getElementById("gateList");
  root.innerHTML = list.map((account) => `
    <article class="gate-user" data-id="${account.id}">
      <div class="who"><i>${esc(accountMark(account))}</i><div><strong>${esc(account.name)}</strong><span>Affiliate Id ${esc(account.affiliateId)}</span></div></div>
      <span>${account.stats.clicks} clics · ${account.stats.ftd} FTD · CLP${account.stats.balance}</span>
      <input class="gate-pin" type="password" inputmode="numeric" maxlength="4" placeholder="PIN" ${account.pin ? "" : "hidden"} />
      <div class="gate-row">
        <button class="gate-go" type="button" data-act="enter">Entrar</button>
        <button class="gate-ghost" type="button" data-act="edit">Editar</button>
        <button class="gate-ghost" type="button" data-act="del">Borrar</button>
      </div>
    </article>
  `).join("");
  document.getElementById("gateNew").hidden = list.length >= MAX_PROFILES;
}

document.getElementById("gateList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-act]");
  if (!button) return;
  const card = button.closest(".gate-user");
  const account = readAccounts().find((item) => item.id === card.dataset.id);
  if (!account) return;
  if (button.dataset.act === "edit") { showForm(account); return; }
  if (button.dataset.act === "del") {
    const list = readAccounts().filter((item) => item.id !== account.id);
    saveAccounts(list);
    if (sessionStorage.getItem("betonwin-session") === account.id) sessionStorage.removeItem("betonwin-session");
    renderGate();
    return;
  }
  const pin = card.querySelector(".gate-pin").value.trim();
  if (account.pin && pin !== account.pin) {
    card.querySelector(".gate-pin").hidden = false;
    card.querySelector(".gate-pin").focus();
    return;
  }
  enterAccount(account);
});

document.getElementById("gateNew").addEventListener("click", () => {
  if (readAccounts().length >= MAX_PROFILES) return;
  showForm(null);
});
document.getElementById("gateCancel").addEventListener("click", showList);
document.getElementById("gatePayAdd").addEventListener("click", () => {
  const rows = readPayments();
  rows.push(["", "", "Transferencia", "CLP 0", "Pendiente"]);
  renderPayments(rows);
});
document.getElementById("gatePays").addEventListener("click", (event) => {
  const button = event.target.closest("[data-act='drop']");
  if (!button) return;
  const rows = readPayments();
  const index = [...document.querySelectorAll("#gatePays .gate-pay")].indexOf(button.closest(".gate-pay"));
  rows.splice(index, 1);
  renderPayments(rows);
});
function rememberRows() {
  readDays().forEach((row) => {
    if (!parseDM(row.date)) return;
    const index = formSeries.findIndex((item) => item.date === row.date);
    if (index >= 0) formSeries[index] = row;
    else formSeries.push(row);
  });
  formSeries.sort((a, b) => parseDM(a.date) - parseDM(b.date));
}

function profileBudget() {
  const previous = editingId ? readAccounts().find((item) => item.id === editingId) : null;
  const summed = statsFromSeries(formSeries, previous ? previous.stats : blankStats());
  if (parseNum(summed.deposits)) return summed;
  return previous && previous.stats ? previous.stats : blankStats();
}

function loadRangeIntoTable() {
  rememberRows();
  const from = isoToDate(document.getElementById("gFrom").value);
  const to = isoToDate(document.getElementById("gTo").value);
  if (!from || !to || from > to) return;
  const existing = new Map(formSeries.map((row) => [row.date, row]));
  const rows = datesBetween(from, to).map((date) => existing.get(date) || { date: date, signups: 0, ftd: 0, qual: 0, dep: 0, net: 0 });
  rows.forEach((row) => { if (!existing.has(row.date)) formSeries.push(row); });
  formSeries.sort((a, b) => parseDM(a.date) - parseDM(b.date));
  renderDays(rows);
}

document.getElementById("gateRange").addEventListener("click", loadRangeIntoTable);
document.getElementById("gateAuto").addEventListener("click", () => {
  rememberRows();
  let rows = readDays().filter((row) => parseDM(row.date));
  if (!rows.length) {
    loadRangeIntoTable();
    rows = readDays();
  }
  const base = profileBudget();
  const missing = rows.filter(isEmptyRow);
  const next = missing.length && missing.length < rows.length
    ? rows.map((row) => isEmptyRow(row) ? dayFromTrend(row.date, base) : row)
    : generateRows(rows, base);
  next.forEach((row) => {
    const index = formSeries.findIndex((item) => item.date === row.date);
    if (index >= 0) formSeries[index] = row;
    else formSeries.push(row);
  });
  renderDays(next);
});
document.getElementById("gateDayAdd").addEventListener("click", () => {
  rememberRows();
  const rows = readDays(true);
  const last = parseDM(rows.length ? rows[rows.length - 1].date : "");
  const extra = last ? new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1) : isoToDate(document.getElementById("gTo").value);
  if (extra) document.getElementById("gTo").value = formatISO(extra);
  const row = { date: extra ? formatDM(extra) : "", signups: 0, ftd: 0, qual: 0, dep: 0, net: 0 };
  rows.push(row);
  if (row.date) formSeries.push(row);
  renderDays(rows);
});
document.getElementById("gateDays").addEventListener("click", (event) => {
  const button = event.target.closest("[data-act='drop']");
  if (!button) return;
  const rows = readDays(true);
  const index = [...document.querySelectorAll("#gateDays tbody tr")].indexOf(button.closest("tr"));
  const removed = rows.splice(index, 1)[0];
  if (removed && removed.date) formSeries = formSeries.filter((row) => row.date !== removed.date);
  renderDays(rows);
});
document.getElementById("gateForm").addEventListener("submit", (event) => {
  event.preventDefault();
  rememberRows();
  const data = readForm();
  data.series = formSeries.filter((row) => parseDM(row.date));
  if (!data.name || !data.affiliateId || !data.email || !data.series.length) return;
  const previous = editingId ? readAccounts().find((item) => item.id === editingId) : null;
  data.stats = statsFromSeries(data.series, previous ? previous.stats : blankStats());
  data.trendVersion = 2;
  const list = ensureAccounts();
  if (editingId) {
    const index = list.findIndex((item) => item.id === editingId);
    if (index >= 0) list[index] = Object.assign({}, list[index], data);
  } else {
    if (list.length >= MAX_PROFILES) return;
    list.push(Object.assign({ id: "acc-" + Date.now(), token: freshToken() }, data));
  }
  saveAccounts(list);
  showList();
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("betonwin-session");
  location.reload();
});

ensureAccounts();
const active = sessionAccount();
if (active) paintAccount(active);
else {
  document.documentElement.classList.add("locked");
  renderGate();
}
