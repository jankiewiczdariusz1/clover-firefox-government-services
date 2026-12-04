async function refresh() {
  const state = await browser.storage.local.get(["nativeHostConnected", "nativeHostMessage"]);
  const status = document.getElementById("status");
  status.textContent = state.nativeHostConnected ? "Lokalny host: połączony" : `Lokalny host: niedostępny${state.nativeHostMessage ? ` — ${state.nativeHostMessage}` : ""}`;
  status.classList.toggle("ok", Boolean(state.nativeHostConnected));
}

refresh();
