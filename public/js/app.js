const form = document.querySelector("#shorten-form");
const urlInput = document.querySelector("#url-input");
const submitButton = document.querySelector("#submit-button");
const message = document.querySelector("#message");
const result = document.querySelector("#result");
const shortUrlLink = document.querySelector("#short-url");
const openButton = document.querySelector("#open-button");
const copyButton = document.querySelector("#copy-button");
const analyticsButton = document.querySelector("#analytics-button");
const analyticsPanel = document.querySelector("#analytics-panel");
const analyticsStatus = document.querySelector("#analytics-status");
const clickCount = document.querySelector("#click-count");
const visitList = document.querySelector("#visit-list");
const recentPanel = document.querySelector("#recent-panel");
const recentList = document.querySelector("#recent-list");
const clearRecentButton = document.querySelector("#clear-recent-button");

const RECENT_LINKS_KEY = "sniplink-recent-links";
const MAX_RECENT_LINKS = 5;

let currentShortId = "";
let currentShortUrl = "";

function setMessage(text, type = "") {
  message.textContent = text;
  message.className = `message ${type}`.trim();
  message.setAttribute("role", type === "error" ? "alert" : "status");
}

function setAnalyticsStatus(text, type = "") {
  analyticsStatus.textContent = text;
  analyticsStatus.className = `analytics-status ${type}`.trim();
}

function resetAnalytics() {
  analyticsPanel.hidden = true;
  clickCount.textContent = "0";
  visitList.replaceChildren();
  setAnalyticsStatus("");
}

function getValidUrl(value) {
  try {
    const parsedUrl = new URL(value);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return null;
    }
    return parsedUrl.href;
  } catch {
    return null;
  }
}

function getRecentLinks() {
  try {
    const storedLinks = JSON.parse(localStorage.getItem(RECENT_LINKS_KEY) || "[]");
    if (!Array.isArray(storedLinks)) {
      return [];
    }
    return storedLinks.filter(
      (link) => link && link.shortId && link.shortUrl && link.originalUrl,
    );
  } catch {
    return [];
  }
}

function saveRecentLinks(links) {
  try {
    localStorage.setItem(RECENT_LINKS_KEY, JSON.stringify(links));
    return true;
  } catch {
    return false;
  }
}

function renderRecentLinks() {
  const links = getRecentLinks();
  recentList.replaceChildren();
  recentPanel.hidden = links.length === 0;

  for (const link of links) {
    const item = document.createElement("li");
    item.className = "recent-item";

    const topRow = document.createElement("div");
    topRow.className = "recent-item-top";

    const shortLink = document.createElement("a");
    shortLink.className = "recent-link";
    shortLink.href = link.shortUrl;
    shortLink.target = "_blank";
    shortLink.rel = "noopener noreferrer";
    shortLink.textContent = link.shortUrl;

    const createdDate = new Date(link.createdAt);
    const dateLabel = document.createElement("time");
    dateLabel.className = "recent-date";
    if (!Number.isNaN(createdDate.getTime())) {
      dateLabel.dateTime = createdDate.toISOString();
      dateLabel.textContent = createdDate.toLocaleDateString();
    }

    const originalUrl = document.createElement("p");
    originalUrl.className = "recent-original";
    originalUrl.title = link.originalUrl;
    originalUrl.textContent = link.originalUrl;

    topRow.append(shortLink, dateLabel);
    item.append(topRow, originalUrl);
    recentList.append(item);
  }
}

function addRecentLink(link) {
  const withoutDuplicate = getRecentLinks().filter(
    (savedLink) => savedLink.shortId !== link.shortId,
  );
  const saved = saveRecentLinks(
    [link, ...withoutDuplicate].slice(0, MAX_RECENT_LINKS),
  );
  renderRecentLinks();
  return saved;
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return {};
  }

  try {
    return await response.json();
  } catch {
    return {};
  }
}

function renderVisits(visits) {
  visitList.replaceChildren();

  for (const visit of visits) {
    const item = document.createElement("li");
    const date = new Date(visit.timestamp);
    item.textContent = Number.isNaN(date.getTime())
      ? "Unknown time"
      : date.toLocaleString();
    visitList.append(item);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const longUrl = getValidUrl(urlInput.value.trim());
  result.hidden = true;
  resetAnalytics();
  currentShortId = "";
  currentShortUrl = "";

  if (!longUrl) {
    urlInput.setAttribute("aria-invalid", "true");
    setMessage("Enter a valid URL beginning with http:// or https://.", "error");
    urlInput.focus();
    return;
  }

  urlInput.removeAttribute("aria-invalid");
  form.setAttribute("aria-busy", "true");
  submitButton.disabled = true;
  submitButton.textContent = "Shortening...";
  setMessage("Creating your short link...");

  try {
    const response = await fetch("/url", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: longUrl }),
    });
    const data = await readResponse(response);

    if (!response.ok) {
      throw new Error(data.error || "Unable to shorten this URL.");
    }
    if (!data.shortid) {
      throw new Error("The server returned an incomplete response.");
    }

    currentShortId = data.shortid;
    currentShortUrl = `${window.location.origin}/${data.shortid}`;
    shortUrlLink.href = currentShortUrl;
    shortUrlLink.textContent = currentShortUrl;
    openButton.href = currentShortUrl;
    result.hidden = false;
    const savedToHistory = addRecentLink({
      shortId: currentShortId,
      shortUrl: currentShortUrl,
      originalUrl: longUrl,
      createdAt: new Date().toISOString(),
    });
    setMessage(
      savedToHistory
        ? "Your short link is ready."
        : "Your link is ready, but browser history could not be saved.",
      savedToHistory ? "success" : "error",
    );
    result.focus();
  } catch (error) {
    setMessage(error.message || "Could not reach the server. Try again.", "error");
  } finally {
    form.removeAttribute("aria-busy");
    submitButton.disabled = false;
    submitButton.textContent = "Shorten URL";
  }
});

urlInput.addEventListener("input", () => {
  urlInput.removeAttribute("aria-invalid");
  if (message.classList.contains("error")) {
    setMessage("");
  }
});

copyButton.addEventListener("click", async () => {
  if (!currentShortUrl) {
    return;
  }

  try {
    await navigator.clipboard.writeText(currentShortUrl);
    copyButton.textContent = "Copied!";
    setMessage("Short link copied to your clipboard.", "success");
    window.setTimeout(() => {
      copyButton.textContent = "Copy link";
    }, 1600);
  } catch {
    setMessage("Clipboard access failed. Select and copy the link manually.", "error");
  }
});

analyticsButton.addEventListener("click", async () => {
  if (!currentShortId) {
    return;
  }

  analyticsPanel.hidden = false;
  analyticsPanel.setAttribute("aria-busy", "true");
  analyticsButton.disabled = true;
  analyticsButton.textContent = "Loading...";
  clickCount.textContent = "—";
  visitList.replaceChildren();
  setAnalyticsStatus("Loading visit history...");

  try {
    const response = await fetch(`/url/analytics/${encodeURIComponent(currentShortId)}`);
    const data = await readResponse(response);

    if (!response.ok) {
      throw new Error(data.error || "Unable to load analytics.");
    }

    const visits = Array.isArray(data.analytics) ? data.analytics : [];
    clickCount.textContent = String(data.totalClicks ?? visits.length);
    renderVisits(visits);
    setAnalyticsStatus(
      visits.length === 0
        ? "No visits have been recorded yet."
        : `${visits.length} recorded ${visits.length === 1 ? "visit" : "visits"}.`,
    );
  } catch (error) {
    clickCount.textContent = "—";
    setAnalyticsStatus(error.message || "Could not load analytics.", "error");
  } finally {
    analyticsPanel.removeAttribute("aria-busy");
    analyticsButton.disabled = false;
    analyticsButton.textContent = "Refresh analytics";
    analyticsPanel.focus();
  }
});

clearRecentButton.addEventListener("click", () => {
  try {
    localStorage.removeItem(RECENT_LINKS_KEY);
  } catch {
    setMessage("Browser history could not be cleared.", "error");
    return;
  }

  renderRecentLinks();
  setMessage("Recent link history cleared.", "success");
  urlInput.focus();
});

renderRecentLinks();
