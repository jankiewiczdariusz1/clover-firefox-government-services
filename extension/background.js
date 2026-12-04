const NATIVE_HOST = "pl.bastionbiznesu.clover_firefox_government_services";
const ALLOWED_HOST = /(^|\.)(gov\.pl|mf\.gov\.pl)$/i;

let nativePort = null;

function allowedUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" && ALLOWED_HOST.test(url.hostname);
  } catch (_) {
    return false;
  }
}

async function setHostStatus(connected, message = "") {
  await browser.storage.local.set({
    nativeHostConnected: Boolean(connected),
    nativeHostMessage: String(message || ""),
    nativeHostCheckedAt: new Date().toISOString()
  });
}

async function governmentTabs() {
  const tabs = await browser.tabs.query({});
  return tabs
    .filter((tab) => allowedUrl(tab.url))
    .map((tab) => ({ id: tab.id, url: tab.url, title: tab.title, active: tab.active }));
}

async function findTab(command) {
  if (command.tabId !== undefined) {
    const tab = await browser.tabs.get(Number(command.tabId));
    if (!allowedUrl(tab.url)) throw new Error("Karta nie należy do dozwolonej domeny administracji publicznej.");
    return tab;
  }
  const tabs = await governmentTabs();
  if (!tabs.length) throw new Error("Nie znaleziono karty w dozwolonej domenie administracji publicznej.");
  const full = await Promise.all(tabs.map((item) => browser.tabs.get(item.id)));
  full.sort((a, b) => Number(b.lastAccessed || 0) - Number(a.lastAccessed || 0));
  return full[0];
}

async function execute(command) {
  if (!command || typeof command !== "object") throw new Error("Nieprawidłowe polecenie.");
  if (command.action === "tabs") return governmentTabs();
  if (command.action === "open") {
    if (!allowedUrl(command.url)) throw new Error("Dozwolone są wyłącznie adresy HTTPS w domenach gov.pl i mf.gov.pl.");
    const tab = await browser.tabs.create({ url: command.url, active: command.active !== false });
    return { tabId: tab.id, url: tab.url };
  }
  const tab = await findTab(command);
  if (command.action === "tab") return { tabId: tab.id, url: tab.url, title: tab.title };
  if (command.action === "navigate") {
    if (!allowedUrl(command.url)) throw new Error("Dozwolone są wyłącznie adresy HTTPS w domenach gov.pl i mf.gov.pl.");
    const updated = await browser.tabs.update(tab.id, { url: command.url, active: command.active !== false });
    return { tabId: updated.id, url: command.url };
  }
  try {
    return await browser.tabs.sendMessage(tab.id, command);
  } catch (_) {
    await browser.tabs.executeScript(tab.id, { file: "runner.js" });
    return browser.tabs.sendMessage(tab.id, command);
  }
}

function connectNative() {
  if (nativePort) return;
  try {
    nativePort = browser.runtime.connectNative(NATIVE_HOST);
    setHostStatus(true, "Połączono z lokalnym hostem.");
    nativePort.onMessage.addListener((command) => {
      Promise.resolve()
        .then(() => execute(command))
        .then((data) => nativePort && nativePort.postMessage({ id: command.id, result: { ok: true, data } }))
        .catch((error) => nativePort && nativePort.postMessage({
          id: command && command.id,
          result: { ok: false, error: String(error && error.message || error) }
        }));
    });
    nativePort.onDisconnect.addListener(() => {
      const message = browser.runtime.lastError ? browser.runtime.lastError.message : "Rozłączono lokalnego hosta.";
      nativePort = null;
      setHostStatus(false, message);
    });
  } catch (error) {
    nativePort = null;
    setHostStatus(false, String(error && error.message || error));
  }
}

browser.runtime.onStartup.addListener(connectNative);
browser.runtime.onInstalled.addListener(connectNative);
connectNative();
