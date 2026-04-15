const statusMessage = document.querySelector("#status-message");
const enabledToggle = document.querySelector("#enabled-toggle");
const rescanButton = document.querySelector("#rescan-button");
const ukNow = document.querySelector("#uk-now");

const UK_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZoneName: "short"
});

initialize().catch((error) => {
  statusMessage.textContent = `Popup failed to load: ${error instanceof Error ? error.message : String(error)}`;
});

async function initialize() {
  const { enabled } = await chrome.storage.sync.get({ enabled: true });
  enabledToggle.checked = enabled;
  updateUkClock();

  enabledToggle.addEventListener("change", async () => {
    const nextEnabled = enabledToggle.checked;
    await chrome.storage.sync.set({ enabled: nextEnabled });
    await sendMessageToActiveTab({ type: "toggle-enabled", enabled: nextEnabled });
    statusMessage.textContent = nextEnabled
      ? "Auto-translation is enabled for this tab."
      : "Auto-translation is disabled until you switch it back on.";
  });

  rescanButton.addEventListener("click", async () => {
    const delivered = await sendMessageToActiveTab({ type: "rescan" });
    statusMessage.textContent = delivered
      ? "The current tab has been rescanned."
      : "This page could not be scanned. Chrome pages and the Web Store block extensions.";
  });

  window.setInterval(updateUkClock, 60_000);
}

function updateUkClock() {
  const values = {};
  for (const part of UK_TIME_FORMATTER.formatToParts(new Date())) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  const zone = normalizeUkZoneName(values.timeZoneName);
  ukNow.textContent = `${values.hour}:${values.minute} ${values.dayPeriod.toUpperCase()} ${zone}`;
}

function normalizeUkZoneName(rawZoneName) {
  const normalized = rawZoneName.toUpperCase().replaceAll(" ", "");

  if (/^(GMT|UTC)\+0?1(?::?00)?$/.test(normalized)) {
    return "BST";
  }

  if (/^(GMT|UTC)(?:\+0(?::?00)?)?$/.test(normalized)) {
    return "GMT";
  }

  return normalized;
}

async function sendMessageToActiveTab(message) {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (!activeTab?.id) {
    return false;
  }

  try {
    await chrome.tabs.sendMessage(activeTab.id, message);
    return true;
  } catch {
    return false;
  }
}
