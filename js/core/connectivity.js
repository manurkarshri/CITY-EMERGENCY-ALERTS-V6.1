export function setupConnectivity({ reloadData, refreshView }) {
  const banner = document.getElementById("offlineNotice");
  const setStatus = online => {
    document.body.classList.toggle("is-offline", !online);
    if (banner) {
      banner.hidden = online;
      banner.textContent = online ? "Connection restored. Refreshing live intelligence…" : "You are offline. Showing the last safely cached intelligence.";
    }
  };

  const refreshWhenOnline = async () => {
    setStatus(true);
    try {
      await reloadData();
      refreshView();
    } catch (error) {
      console.warn("Could not refresh after reconnecting", error);
    }
  };

  window.addEventListener("offline", () => setStatus(false));
  window.addEventListener("online", refreshWhenOnline);
  setStatus(navigator.onLine);
  void probeOrigin().then(setStatus);
}

async function probeOrigin() {
  if (!navigator.onLine) return false;
  try {
    // This path is deliberately absent from the app-shell cache. A network 404
    // still proves the origin is reachable; an offline service worker response
    // rejects, avoiding false-online results from navigator.onLine.
    await fetch(`./connectivity-check?time=${Date.now()}`, { cache: "no-store" });
    return true;
  } catch {
    return false;
  }
}
