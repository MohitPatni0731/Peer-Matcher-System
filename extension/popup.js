const toggleBtn = document.getElementById("toggleBtn");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const queueCount = document.getElementById("queueCount");
const syncBtn = document.getElementById("syncBtn");
const clearBtn = document.getElementById("clearBtn");
const tokenInput = document.getElementById("tokenInput");
const saveTokenBtn = document.getElementById("saveTokenBtn");
const tokenStatus = document.getElementById("tokenStatus");

async function loadState() {
  const data = await chrome.storage.local.get([
    "loggingEnabled",
    "eventQueue",
    "jwtToken",
  ]);

  const enabled = data.loggingEnabled !== false;
  updateStatusUI(enabled);

  const queue = data.eventQueue || [];
  queueCount.textContent = queue.length;

  if (data.jwtToken) {
    tokenInput.value = data.jwtToken;
    tokenStatus.textContent = "Token saved";
  }
}

function updateStatusUI(enabled) {
  if (enabled) {
    statusDot.className = "dot green";
    statusText.textContent = "Logging enabled";
    toggleBtn.textContent = "Disable Logging";
  } else {
    statusDot.className = "dot red";
    statusText.textContent = "Logging disabled";
    toggleBtn.textContent = "Enable Logging";
  }
}

toggleBtn.addEventListener("click", async () => {
  const data = await chrome.storage.local.get(["loggingEnabled"]);
  const newState = data.loggingEnabled === false;
  await chrome.storage.local.set({ loggingEnabled: newState });
  updateStatusUI(newState);
});

syncBtn.addEventListener("click", async () => {
  syncBtn.textContent = "Syncing...";
  syncBtn.disabled = true;

  chrome.runtime.sendMessage({ action: "syncNow" }, async () => {
    const data = await chrome.storage.local.get(["eventQueue"]);
    queueCount.textContent = (data.eventQueue || []).length;
    syncBtn.textContent = "Sync Now";
    syncBtn.disabled = false;
  });
});

clearBtn.addEventListener("click", async () => {
  await chrome.storage.local.set({ eventQueue: [] });
  queueCount.textContent = "0";
});

saveTokenBtn.addEventListener("click", async () => {
  const token = tokenInput.value.trim();
  if (!token) {
    tokenStatus.textContent = "Please enter a token";
    return;
  }
  await chrome.storage.local.set({ jwtToken: token });
  tokenStatus.textContent = "Token saved!";
});

loadState();
