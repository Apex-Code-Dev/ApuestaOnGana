function requestJson(method, path, body) {
  try {
    const req = new XMLHttpRequest();
    req.open(method, path, false);
    if (body !== undefined) req.setRequestHeader("Content-Type", "application/json");
    req.send(body === undefined ? null : JSON.stringify(body));
    if (req.status < 200 || req.status >= 300 || !req.responseText) return null;
    return JSON.parse(req.responseText);
  } catch (err) {
    return null;
  }
}

function storedState() {
  const live = requestJson("GET", "/api/state");
  if (live && Array.isArray(live.accounts)) return live;
  const accounts = requestJson("GET", "data/accounts.json");
  const panels = requestJson("GET", "data/panels.json");
  if (!Array.isArray(accounts)) return null;
  return { accounts: accounts, panels: panels && !Array.isArray(panels) ? panels : {}, writable: false };
}

function applyState(state) {
  const drop = [];
  for (let i = 0; i < localStorage.length; i += 1) drop.push(localStorage.key(i));
  drop.forEach((key) => {
    if (key === "betonwin-accounts" || key === "betonwin-panel" || key.indexOf("betonwin-panel:") === 0) localStorage.removeItem(key);
  });
  localStorage.setItem("betonwin-accounts", JSON.stringify(state.accounts));
  Object.keys(state.panels || {}).forEach((id) => {
    localStorage.setItem("betonwin-panel:" + id, JSON.stringify(state.panels[id]));
  });
}

const fileState = storedState();
if (fileState) applyState(fileState);

function persistAccounts(list) {
  requestJson("PUT", "/api/accounts", list);
}

function persistPanel(id, data) {
  if (!id) return;
  requestJson("PUT", "/api/panels/" + encodeURIComponent(id), data);
}
