const TRACK = "https://betonwinaff.track360.io/";
const PAGE_URLS = {
  panel: TRACK + "aff/2148/p/9f3c7a1e4b82d605",
  "report-rendimiento": TRACK + "aff/2148/r/c4e81b07a93f26d5x1",
  "report-datos": TRACK + "aff/2148/r/71ab90e3c5d4286fx2",
  "report-cohort": TRACK + "aff/2148/r/e2d64f18b0c793aax3",
  profile: TRACK + "aff/2148/u/5a9c3e71d4b0862fx4",
  "module-pagos": TRACK + "aff/2148/m/b18f4c90e7a2356dx5",
  "module-campanas": TRACK + "aff/2148/m/03de7a51c9b8462fx6",
  "module-herramientas": TRACK + "aff/2148/m/f6a219c84e0b73d5x7",
  "module-subusuarios": TRACK + "aff/2148/m/8c45e1a097d3b62fx8",
  "module-pixeles": TRACK + "aff/2148/m/d0b73e95a1c4682fx9"
};
let dashUrl = PAGE_URLS.panel;
const TAB_ICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="#02252d"/><circle cx="8" cy="8" r="4" fill="#28e870"/></svg>');
const TG_ICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="#2aabee"/><path fill="#fff" d="M3.4 8.1 12.2 4.7c.4-.1.7.2.6.6l-1.4 6.6c-.1.4-.5.6-.8.4L8.2 10.7 6.8 12c-.2.2-.5.1-.6-.2l-.4-1.8-2.2-.8c-.4-.1-.4-.6.0-.9Z"/></svg>');
const PAGES = {
  dash: { title: "BetOnWin", icon: TAB_ICON, url: dashUrl },
  tg: { title: "Telegram", icon: TG_ICON, url: "https://web.telegram.org/a/" },
  blank: { title: "Nueva pestaña", icon: "", url: "" }
};
window.setBrowserPage = function (key) {
  dashUrl = PAGE_URLS[key] || PAGE_URLS.panel;
  windows.forEach((state) => {
    const tab = state.tabs.find((item) => item.id === state.active);
    if (!tab || tab.kind !== "dash") return;
    const input = state.el.querySelector(".omni-input");
    if (input && document.activeElement !== input) input.value = dashUrl;
  });
};
const desktop = document.getElementById("desktop");
const pageStore = document.getElementById("pageStore");
const windows = [];
const windowTemplate = document.querySelector(".browser-window").cloneNode(true);
windowTemplate.querySelector(".browser-page").replaceChildren();
windowTemplate.querySelectorAll(".browser-tab").forEach((node) => node.remove());
windowTemplate.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
let seq = 1;
let zIndex = 3;
let focused = null;

function pageNode(kind) {
  if (kind === "dash") return document.querySelector(".app");
  if (kind === "tg") return document.getElementById("tgPage");
  return document.getElementById("blankPage");
}
function parkPages() {
  ["dash", "tg", "blank"].forEach((kind) => {
    const node = pageNode(kind);
    if (node) pageStore.appendChild(node);
  });
}
function displayUrl(tab) {
  if (tab.kind === "blank") return tab.url || "";
  if (tab.kind === "dash") return dashUrl;
  return PAGES[tab.kind].url;
}
function applyBlank(tab) {
  const home = document.getElementById("blankHome");
  const frame = document.getElementById("blankFrame");
  if (!home || !frame) return;
  if (tab.url) {
    home.hidden = true;
    frame.hidden = false;
    if (frame.getAttribute("src") !== tab.url) frame.src = tab.url;
  } else {
    home.hidden = false;
    frame.hidden = true;
  }
}
function ensureTelegram() {
  const frame = document.getElementById("tgFrame");
  if (frame && !frame.getAttribute("src")) frame.src = "https://web.telegram.org/a/";
}
function renderTabs(state) {
  const bar = state.el.querySelector(".browser-tabs");
  const plus = bar.querySelector(".browser-newtab");
  bar.querySelectorAll(".browser-tab").forEach((node) => node.remove());
  state.tabs.forEach((tab) => {
    const info = PAGES[tab.kind];
    const node = document.createElement("div");
    node.className = "browser-tab" + (tab.id === state.active ? " active" : "");
    node.dataset.id = tab.id;
    if (info.icon) {
      const img = document.createElement("img");
      img.src = info.icon;
      img.alt = "";
      node.appendChild(img);
    }
    const span = document.createElement("span");
    span.textContent = tab.kind === "blank" && tab.url ? tab.url.replace(/^https?:\/\//, "") : info.title;
    const close = document.createElement("b");
    close.textContent = "×";
    close.title = "Cerrar";
    close.addEventListener("click", (event) => {
      event.stopPropagation();
      closeTab(state, tab.id);
    });
    node.appendChild(span);
    node.appendChild(close);
    node.addEventListener("click", () => {
      if (state.mode === "min") setMode(state, "window");
      showTab(state, tab.id);
    });
    bar.insertBefore(node, plus);
  });
}
function tabsMatch(state) {
  const nodes = [...state.el.querySelectorAll(".browser-tab")];
  return nodes.length === state.tabs.length && state.tabs.every((tab, index) => nodes[index].dataset.id === tab.id);
}
function showTab(state, id) {
  const tab = state.tabs.find((item) => item.id === id);
  if (!tab) return;
  state.active = id;
  focused = state;
  const host = state.el.querySelector(".browser-page");
  const node = pageNode(tab.kind);
  if (node.parentElement !== host) host.appendChild(node);
  node.hidden = false;
  [...host.children].forEach((child) => child.classList.toggle("is-on", child === node));
  if (tab.kind === "tg") ensureTelegram();
  if (tab.kind === "blank") applyBlank(tab);
  const input = state.el.querySelector(".omni-input");
  if (document.activeElement !== input) input.value = displayUrl(tab);
  if (tabsMatch(state)) {
    state.el.querySelectorAll(".browser-tab").forEach((item) => item.classList.toggle("active", item.dataset.id === id));
  } else renderTabs(state);
}
function knownPage(value) {
  const clean = (/^https?:\/\//i.test(value) ? value : "https://" + value).replace(/\/$/, "").toLowerCase();
  return Object.keys(PAGE_URLS).find((key) => PAGE_URLS[key].toLowerCase() === clean) || "";
}
function openDashPage(key) {
  dashUrl = PAGE_URLS[key] || PAGE_URLS.panel;
  if (key === "profile") showProfile();
  else if (key.indexOf("report-") === 0) showReport(key.slice(7));
  else if (key.indexOf("module-") === 0) showModule(key.slice(7));
  else showPanel();
}
function resolveAddress(text) {
  const value = text.trim();
  const lower = value.toLowerCase();
  const page = knownPage(value);
  if (page) return { kind: "dash", url: "", page: page };
  if (!value || lower.includes("betonwinaff.track360.io") || lower.includes("betonwin")) return { kind: "dash", url: "", page: "panel" };
  if (lower.includes("telegram")) return { kind: "tg", url: "" };
  const url = /^https?:\/\//i.test(value) ? value : "https://" + value;
  return { kind: "blank", url: url };
}
function navigate(state, text) {
  const tab = state.tabs.find((item) => item.id === state.active);
  if (!tab) return;
  const next = resolveAddress(text);
  tab.kind = next.kind;
  tab.url = next.url || "";
  if (next.kind === "dash") openDashPage(next.page);
  showTab(state, tab.id);
}
function addTab(state) {
  const tab = { id: "t" + (++seq), kind: "blank", url: "" };
  state.tabs.push(tab);
  showTab(state, tab.id);
  const input = state.el.querySelector(".omni-input");
  input.value = "";
  input.focus();
}
function closeTab(state, id) {
  const index = state.tabs.findIndex((item) => item.id === id);
  if (index < 0) return;
  const wasActive = state.tabs[index].id === state.active;
  state.tabs.splice(index, 1);
  if (!state.tabs.length) { closeWindow(state); return; }
  if (wasActive) showTab(state, state.tabs[Math.max(0, index - 1)].id);
  else renderTabs(state);
}
function setMode(state, mode) {
  state.mode = mode;
  state.el.classList.remove("is-max", "is-windowed", "is-min");
  state.el.classList.add(mode === "max" ? "is-max" : mode === "min" ? "is-min" : "is-windowed");
  if (mode === "max") {
    state.el.style.left = "";
    state.el.style.top = "";
    state.el.style.bottom = "";
  }
  if (mode === "window" && !state.el.style.left) {
    state.el.style.left = "48px";
    state.el.style.top = "48px";
  }
  if (mode === "min") {
    state.el.style.top = "auto";
    state.el.style.left = "16px";
    state.el.style.bottom = "16px";
  }
}
function focusWindow(state) {
  focused = state;
  zIndex += 1;
  state.el.style.zIndex = String(zIndex);
  const tab = state.tabs.find((item) => item.id === state.active);
  const node = tab && pageNode(tab.kind);
  if (node && !state.el.contains(node)) showTab(state, state.active);
}
function reload(state) {
  const tab = state.tabs.find((item) => item.id === state.active);
  const box = state.el.querySelector(".omnibox");
  const bar = state.el.querySelector(".browser-progress");
  const button = state.el.querySelector(".js-reload");
  const page = state.el.querySelector(".browser-page");
  box.classList.add("is-active");
  bar.classList.add("is-on");
  page.classList.add("is-refreshing");
  button.classList.add("is-spinning");
  window.setTimeout(() => {
    if (tab && tab.kind === "tg") {
      document.getElementById("tgFrame").src = "https://web.telegram.org/a/";
    } else if (tab && tab.kind === "blank" && tab.url) {
      document.getElementById("blankFrame").src = tab.url;
    } else if (tab && tab.kind === "dash") {
      window.location.reload();
      return;
    }
    page.classList.remove("is-refreshing");
    button.classList.remove("is-spinning");
    box.classList.remove("is-active");
    bar.classList.remove("is-on");
    if (tab) state.el.querySelector(".omni-input").value = displayUrl(tab);
  }, 720);
}
function bind(state) {
  const win = state.el;
  win.addEventListener("mousedown", (event) => {
    if (event.target.closest(".browser-tab")) return;
    if (state.mode === "min" && !event.target.closest("[data-act='close']")) setMode(state, "window");
    focusWindow(state);
  });
  win.querySelector(".browser-newtab").addEventListener("click", () => addTab(state));
  win.querySelector("[data-act='min']").addEventListener("click", () => setMode(state, "min"));
  win.querySelector("[data-act='max']").addEventListener("click", () => {
    setMode(state, state.mode === "max" ? "window" : "max");
    focusWindow(state);
  });
  win.querySelector("[data-act='close']").addEventListener("click", () => closeWindow(state));
  win.querySelector(".js-reload").addEventListener("click", () => reload(state));
  const input = win.querySelector(".omni-input");
  const box = win.querySelector(".omnibox");
  input.addEventListener("focus", () => box.classList.add("is-active"));
  input.addEventListener("blur", () => {
    box.classList.remove("is-active");
    const tab = state.tabs.find((item) => item.id === state.active);
    if (tab) input.value = displayUrl(tab);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    navigate(state, input.value);
    input.blur();
  });
}
function adoptWindow(el, tabs, mode) {
  const state = { el, tabs, active: tabs[0].id, mode };
  windows.push(state);
  setMode(state, mode);
  bind(state);
  showTab(state, state.active);
  return state;
}
function createWindow() {
  desktop.classList.remove("is-empty");
  parkPages();
  const el = windowTemplate.cloneNode(true);
  const offset = 36 + windows.length * 28;
  el.style.left = offset + "px";
  el.style.top = offset + "px";
  desktop.appendChild(el);
  const tab = { id: "t" + (++seq), kind: "blank", url: "" };
  const state = adoptWindow(el, [tab], "window");
  windows.forEach((item) => {
    if (item !== state && item.mode === "max") setMode(item, "window");
  });
  focusWindow(state);
  state.el.querySelector(".omni-input").focus();
}
function closeWindow(state) {
  parkPages();
  state.el.remove();
  const index = windows.indexOf(state);
  if (index >= 0) windows.splice(index, 1);
  if (!windows.length) {
    focused = null;
    desktop.classList.add("is-empty");
    return;
  }
  focusWindow(windows[Math.max(0, index - 1)]);
}
adoptWindow(document.querySelector(".browser-window"), [
  { id: "t" + (++seq), kind: "dash", url: "" },
  { id: "t" + (++seq), kind: "tg", url: "" }
], "max");
document.getElementById("newWindow").addEventListener("click", createWindow);
