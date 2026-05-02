const API_BASE = "http://localhost:8000";
const SYNC_INTERVAL_MINUTES = 5;

const BLOCKED_DOMAINS = new Set([
  "chase.com", "bankofamerica.com", "wellsfargo.com", "citibank.com",
  "capitalone.com", "paypal.com", "venmo.com", "mint.com", "schwab.com",
  "fidelity.com", "myhealth.va.gov", "mychart.com", "pornhub.com",
  "xvideos.com", "xnxx.com", "xhamster.com", "redtube.com",
  "draftkings.com", "fanduel.com", "bet365.com",
]);

let currentDomain = null;
let currentStart = null;
let sessionId = crypto.randomUUID();

function extractDomain(url) {
  try {
    const hostname = new URL(url).hostname;
    const parts = hostname.split(".");
    if (parts.length > 2) {
      return parts.slice(-2).join(".");
    }
    return hostname;
  } catch {
    return null;
  }
}

function getTimeSegment() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function shouldIgnoreUrl(url) {
  if (!url) return true;
  return (
    url.startsWith("chrome://") ||
    url.startsWith("chrome-extension://") ||
    url.startsWith("about:") ||
    url.startsWith("edge://") ||
    url.startsWith("devtools://")
  );
}

async function recordDwell() {
  if (!currentDomain || !currentStart) return;

  const dwellMs = Date.now() - currentStart;
  if (dwellMs < 1000) return;

  const settings = await chrome.storage.local.get(["loggingEnabled"]);
  if (settings.loggingEnabled === false) return;

  if (BLOCKED_DOMAINS.has(currentDomain)) return;

  const event = {
    domain: currentDomain,
    dwell_ms: dwellMs,
    time_segment: getTimeSegment(),
    session_id: sessionId,
  };

  const data = await chrome.storage.local.get(["eventQueue"]);
  const queue = data.eventQueue || [];
  queue.push(event);
  await chrome.storage.local.set({ eventQueue: queue });
}

async function handleTabChange(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);

    if (tab.incognito) return;
    if (shouldIgnoreUrl(tab.url)) return;

    await recordDwell();

    const domain = extractDomain(tab.url);
    currentDomain = domain;
    currentStart = Date.now();
  } catch {
    currentDomain = null;
    currentStart = null;
  }
}

async function syncEvents() {
  const data = await chrome.storage.local.get(["eventQueue", "jwtToken"]);
  const queue = data.eventQueue || [];
  const token = data.jwtToken;

  if (queue.length === 0 || !token) return;

  const batchId = crypto.randomUUID();

  try {
    const res = await fetch(`${API_BASE}/events/batch`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ batch_id: batchId, events: queue }),
    });

    if (res.ok) {
      await chrome.storage.local.set({ eventQueue: [] });
      console.log(`[PeerMatcher] Synced ${queue.length} events`);
    } else {
      console.warn(`[PeerMatcher] Sync failed: ${res.status}`);
    }
  } catch (err) {
    console.warn("[PeerMatcher] Sync error:", err.message);
  }
}

chrome.tabs.onActivated.addListener((activeInfo) => {
  handleTabChange(activeInfo.tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.active) {
    handleTabChange(tabId);
  }
});

chrome.alarms.create("syncEvents", { periodInMinutes: SYNC_INTERVAL_MINUTES });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "syncEvents") {
    syncEvents();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "syncNow") {
    syncEvents().then(() => sendResponse({ status: "done" }));
    return true;
  }
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ loggingEnabled: true, eventQueue: [] });
});
