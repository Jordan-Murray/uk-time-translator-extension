const EXTENSION_ATTR = "data-uk-time-translator";
const WRAPPER_SELECTOR = `[${EXTENSION_ATTR}]`;
const UK_TIME_ZONE = "Europe/London";
const DATE_LOOKAROUND_WINDOW = 80;
const RANGE_DURATION_DAY_OFFSET_PENALTY = 60;
const STRUCTURED_ELEMENT_MAX_TEXT_LENGTH = 180;
const IGNORED_TAGS = new Set([
  "CODE",
  "INPUT",
  "NOSCRIPT",
  "OPTION",
  "PRE",
  "SCRIPT",
  "SELECT",
  "STYLE",
  "TEXTAREA"
]);

const FAST_TIMEZONE_CHECK = /\b(?:UTC|GMT|BST|PST|PDT|PT|MST|MDT|MT|CST|CDT|CT|EST|EDT|ET|CET|CEST|EET|EEST|JST|KST|AEST|AEDT|ACST|ACDT)\b/i;
const TIME_ZONE_REGEX_FRAGMENT = String.raw`(?:UTC|GMT)(?:\s*[+-]\s*\d{1,2}(?::?\d{2})?)?|[A-Z]{2,5}`;
const RANGE_SEPARATOR_REGEX_FRAGMENT = String.raw`(?:\s*(?:-|\u2013|\u2014)\s*|\s+to\s+)`;
const SINGLE_TIME_REGEX = new RegExp(
  String.raw`\b(?<hour>\d{1,2})(?::(?<minute>\d{2}))?\s*(?<meridiem>a\.?m\.?|p\.?m\.?)?\s*(?<tz>${TIME_ZONE_REGEX_FRAGMENT})\b`,
  "gi"
);
const TIME_RANGE_REGEX = new RegExp(
  String.raw`\b(?<startHour>\d{1,2})(?::(?<startMinute>\d{2}))?\s*(?<startMeridiem>a\.?m\.?|p\.?m\.?)?${RANGE_SEPARATOR_REGEX_FRAGMENT}(?<endHour>\d{1,2})(?::(?<endMinute>\d{2}))?\s*(?<endMeridiem>a\.?m\.?|p\.?m\.?)?\s*(?<tz>${TIME_ZONE_REGEX_FRAGMENT})\b`,
  "gi"
);

const MONTH_NAME_FRAGMENT = String.raw`(?:Jan(?:uary)?\.?|Feb(?:ruary)?\.?|Mar(?:ch)?\.?|Apr(?:il)?\.?|May|Jun(?:e)?\.?|Jul(?:y)?\.?|Aug(?:ust)?\.?|Sep(?:t(?:ember)?)?\.?|Oct(?:ober)?\.?|Nov(?:ember)?\.?|Dec(?:ember)?\.?)`;
const WEEKDAY_FRAGMENT = String.raw`(?:Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:rs(?:day)?)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?)`;
const DATE_CANDIDATE_REGEX = new RegExp(
  String.raw`\b(?:${WEEKDAY_FRAGMENT},?\s+)?(?:${MONTH_NAME_FRAGMENT}\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,2}(?:st|nd|rd|th)?\s+${MONTH_NAME_FRAGMENT}(?:,?\s+\d{4})?|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)\b`,
  "gi"
);
const DATE_ADJACENCY_REGEX = /^[\s,;:()[\]{}\-|\u2013\u2014]*(?:(?:on|at|@)\b[\s,;:()[\]{}\-|\u2013\u2014]*)?$/i;
const ISO_DATE_REGEX = /^(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})$/;
const MONTH_FIRST_DATE_REGEX = new RegExp(
  String.raw`^(?<monthName>${MONTH_NAME_FRAGMENT})\s+(?<day>\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(?<year>\d{4}))?$`,
  "i"
);
const DAY_FIRST_DATE_REGEX = new RegExp(
  String.raw`^(?<day>\d{1,2})(?:st|nd|rd|th)?\s+(?<monthName>${MONTH_NAME_FRAGMENT})(?:,?\s+(?<year>\d{4}))?$`,
  "i"
);
const NUMERIC_DATE_REGEX = /^(?<a>\d{1,2})[/-](?<b>\d{1,2})(?:[/-](?<year>\d{2,4}))?$/;
const WEEKDAY_PREFIX_REGEX = new RegExp(String.raw`^(?:${WEEKDAY_FRAGMENT}),?\s+`, "i");

const MONTH_INDEX_BY_NAME = {
  apr: 4,
  april: 4,
  aug: 8,
  august: 8,
  dec: 12,
  december: 12,
  feb: 2,
  february: 2,
  jan: 1,
  january: 1,
  jul: 7,
  july: 7,
  jun: 6,
  june: 6,
  mar: 3,
  march: 3,
  may: 5,
  nov: 11,
  november: 11,
  oct: 10,
  october: 10,
  sep: 9,
  sept: 9,
  september: 9
};

const TIME_ZONE_DEFINITIONS = {
  ACST: { kind: "fixed", id: "ACST", offsetMinutes: 570 },
  ACDT: { kind: "fixed", id: "ACDT", offsetMinutes: 630 },
  AEST: { kind: "fixed", id: "AEST", offsetMinutes: 600 },
  AEDT: { kind: "fixed", id: "AEDT", offsetMinutes: 660 },
  BST: { kind: "fixed", id: "BST", offsetMinutes: 60 },
  CDT: { kind: "fixed", id: "CDT", offsetMinutes: -300 },
  CEST: { kind: "fixed", id: "CEST", offsetMinutes: 120 },
  CET: { kind: "fixed", id: "CET", offsetMinutes: 60 },
  CST: { kind: "fixed", id: "CST", offsetMinutes: -360 },
  CT: { kind: "iana", id: "CT", timeZone: "America/Chicago" },
  EDT: { kind: "fixed", id: "EDT", offsetMinutes: -240 },
  EEST: { kind: "fixed", id: "EEST", offsetMinutes: 180 },
  EET: { kind: "fixed", id: "EET", offsetMinutes: 120 },
  EST: { kind: "fixed", id: "EST", offsetMinutes: -300 },
  ET: { kind: "iana", id: "ET", timeZone: "America/New_York" },
  GMT: { kind: "fixed", id: "GMT", offsetMinutes: 0 },
  JST: { kind: "fixed", id: "JST", offsetMinutes: 540 },
  KST: { kind: "fixed", id: "KST", offsetMinutes: 540 },
  MDT: { kind: "fixed", id: "MDT", offsetMinutes: -360 },
  MST: { kind: "fixed", id: "MST", offsetMinutes: -420 },
  MT: { kind: "iana", id: "MT", timeZone: "America/Denver" },
  PDT: { kind: "fixed", id: "PDT", offsetMinutes: -420 },
  PST: { kind: "fixed", id: "PST", offsetMinutes: -480 },
  PT: { kind: "iana", id: "PT", timeZone: "America/Los_Angeles" },
  UTC: { kind: "fixed", id: "UTC", offsetMinutes: 0 }
};

const ianaDateTimeFormatterCache = new Map();
const ukDisplayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: UK_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZoneName: "short"
});

let isEnabled = true;
let mutationObserver = null;
let scanQueued = false;

initialize().catch((error) => {
  console.error("UK Time Translator failed to initialize.", error);
});

async function initialize() {
  const stored = await chrome.storage.sync.get({ enabled: true });
  isEnabled = stored.enabled;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    handleMessage(message)
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ ok: false, error: String(error) }));

    return true;
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync" || !changes.enabled) {
      return;
    }

    const nextEnabled = Boolean(changes.enabled.newValue);
    void setEnabled(nextEnabled);
  });

  if (isEnabled) {
    scanDocument();
    startObserving();
  }
}

async function handleMessage(message) {
  switch (message?.type) {
    case "rescan":
      clearTranslations();
      if (isEnabled) {
        scanDocument();
      }
      return { ok: true };
    case "toggle-enabled":
      await setEnabled(Boolean(message.enabled));
      return { ok: true };
    default:
      return { ok: false, error: "Unknown message type." };
  }
}

async function setEnabled(enabled) {
  isEnabled = enabled;

  if (!enabled) {
    stopObserving();
    clearTranslations();
    return;
  }

  scanDocument();
  startObserving();
}

function startObserving() {
  if (mutationObserver || !document.documentElement) {
    return;
  }

  mutationObserver = new MutationObserver(() => {
    queueScan();
  });

  mutationObserver.observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true
  });
}

function stopObserving() {
  mutationObserver?.disconnect();
  mutationObserver = null;
}

function queueScan() {
  if (!isEnabled || scanQueued) {
    return;
  }

  scanQueued = true;

  requestAnimationFrame(() => {
    scanQueued = false;
    scanDocument();
  });
}

function scanDocument() {
  if (!document.body) {
    return;
  }

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue || !FAST_TIMEZONE_CHECK.test(node.nodeValue)) {
          return NodeFilter.FILTER_REJECT;
        }

        const parent = node.parentElement;
        if (!parent || !parent.isConnected) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.closest(WRAPPER_SELECTOR)) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.isContentEditable || IGNORED_TAGS.has(parent.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const candidateNodes = [];
  while (walker.nextNode()) {
    candidateNodes.push(walker.currentNode);
  }

  for (const node of candidateNodes) {
    transformTextNode(node);
  }

  scanStructuredElements();
}

function clearTranslations() {
  document
    .querySelectorAll(`[${EXTENSION_ATTR}="container-annotation"]`)
    .forEach((annotation) => annotation.remove());

  const wrappers = document.querySelectorAll(`[${EXTENSION_ATTR}="match"]`);
  const parentsToNormalize = new Set();

  wrappers.forEach((wrapper) => {
    const originalText = wrapper.getAttribute("data-original-text");
    const parent = wrapper.parentNode;
    if (!parent || originalText == null) {
      return;
    }

    parent.replaceChild(document.createTextNode(originalText), wrapper);
    if (parent.nodeType === Node.ELEMENT_NODE) {
      parentsToNormalize.add(parent);
    }
  });

  parentsToNormalize.forEach((parent) => parent.normalize());
}

function transformTextNode(textNode) {
  const text = textNode.nodeValue;
  if (!text) {
    return false;
  }

  const matches = extractTranslations(text);
  if (matches.length === 0) {
    return false;
  }

  const fragment = document.createDocumentFragment();
  let cursor = 0;

  for (const currentMatch of matches) {
    if (currentMatch.start < cursor) {
      continue;
    }

    fragment.append(text.slice(cursor, currentMatch.start));

    const wrapper = document.createElement("span");
    wrapper.setAttribute(EXTENSION_ATTR, "match");
    wrapper.setAttribute("data-original-text", currentMatch.originalText);
    wrapper.textContent = currentMatch.originalText;

    const annotation = document.createElement("span");
    annotation.className = "uk-time-translator__annotation";
    annotation.textContent = currentMatch.annotationText;
    wrapper.append(annotation);

    fragment.append(wrapper);
    cursor = currentMatch.end;
  }

  fragment.append(text.slice(cursor));
  textNode.replaceWith(fragment);
  return true;
}

function scanStructuredElements() {
  if (!document.body) {
    return;
  }

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode(node) {
        if (!isStructuredElementCandidate(node)) {
          return NodeFilter.FILTER_SKIP;
        }

        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const candidateElements = [];
  while (walker.nextNode()) {
    candidateElements.push(walker.currentNode);
  }

  candidateElements.sort((left, right) => getNodeDepth(right) - getNodeDepth(left));

  for (const element of candidateElements) {
    transformStructuredElement(element);
  }
}

function isStructuredElementCandidate(element) {
  if (!element || element.nodeType !== Node.ELEMENT_NODE || !element.isConnected) {
    return false;
  }

  if (element.childElementCount === 0) {
    return false;
  }

  if (element.matches(WRAPPER_SELECTOR) || element.closest(WRAPPER_SELECTOR)) {
    return false;
  }

  if (element.isContentEditable || IGNORED_TAGS.has(element.tagName)) {
    return false;
  }

  const scannerText = buildStructuredElementSearchText(element);
  if (!scannerText || scannerText.length > STRUCTURED_ELEMENT_MAX_TEXT_LENGTH) {
    return false;
  }

  return FAST_TIMEZONE_CHECK.test(scannerText);
}

function transformStructuredElement(element) {
  if (
    element.querySelector(`[${EXTENSION_ATTR}="match"]`) ||
    element.querySelector(`[${EXTENSION_ATTR}="container-annotation"]`)
  ) {
    return false;
  }

  const scannerText = buildStructuredElementSearchText(element);
  if (!scannerText) {
    return false;
  }

  const matches = extractTranslations(scannerText);
  if (matches.length !== 1) {
    return false;
  }

  const annotation = document.createElement("span");
  annotation.className = "uk-time-translator__annotation uk-time-translator__annotation--container";
  annotation.setAttribute(EXTENSION_ATTR, "container-annotation");
  annotation.textContent = matches[0].annotationText;

  const anchorElement = findStructuredAnnotationAnchor(element);
  anchorElement.append(annotation);

  return true;
}

function findStructuredAnnotationAnchor(element) {
  const leafElements = [];
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !parent.isConnected) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.closest(WRAPPER_SELECTOR)) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.isContentEditable || IGNORED_TAGS.has(parent.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }

        return /\S/.test(node.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    }
  );

  while (walker.nextNode()) {
    leafElements.push(walker.currentNode.parentElement);
  }

  return leafElements.at(-1) ?? element;
}

function buildStructuredElementSearchText(element) {
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !parent.isConnected) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.closest(WRAPPER_SELECTOR)) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.isContentEditable || IGNORED_TAGS.has(parent.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }

        return /\S/.test(node.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    }
  );

  const tokens = [];
  while (walker.nextNode()) {
    const value = normalizeStructuredTextToken(walker.currentNode.nodeValue ?? "");
    if (value) {
      tokens.push(value);
    }
  }

  return tokens.join(" ").trim();
}

function normalizeStructuredTextToken(value) {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function getNodeDepth(node) {
  let depth = 0;
  let currentNode = node.parentNode;

  while (currentNode) {
    depth += 1;
    currentNode = currentNode.parentNode;
  }

  return depth;
}

function extractTranslations(text) {
  const rangeTranslations = collectRangeTranslations(text);
  const singleTranslations = collectSingleTranslations(text, rangeTranslations);
  return [...rangeTranslations, ...singleTranslations].sort((left, right) => left.start - right.start);
}

function collectRangeTranslations(text) {
  const matches = [];
  TIME_RANGE_REGEX.lastIndex = 0;

  let match;
  while ((match = TIME_RANGE_REGEX.exec(text)) !== null) {
    const parsed = buildRangeTranslation(match, text);
    if (parsed) {
      matches.push(parsed);
    }
  }

  return matches;
}

function collectSingleTranslations(text, existingMatches) {
  const matches = [];
  SINGLE_TIME_REGEX.lastIndex = 0;

  let match;
  while ((match = SINGLE_TIME_REGEX.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;

    if (isOverlappingExistingMatch(start, end, existingMatches)) {
      continue;
    }

    const parsed = buildSingleTranslation(match, text);
    if (parsed) {
      matches.push(parsed);
    }
  }

  return matches;
}

function isOverlappingExistingMatch(start, end, existingMatches) {
  return existingMatches.some((existingMatch) => start < existingMatch.end && end > existingMatch.start);
}

function buildSingleTranslation(match, text) {
  const groups = match.groups;
  if (!groups) {
    return null;
  }

  const timeParts = parseTimeParts(groups.hour, groups.minute, groups.meridiem);
  if (!timeParts) {
    return null;
  }

  const zoneInfo = parseZoneInfo(groups.tz);
  if (!zoneInfo) {
    return null;
  }

  const sourceDate = resolveSourceDateParts(text, match.index, match.index + match[0].length, zoneInfo);
  const sourceInstant = convertLocalToUtc(sourceDate, timeParts, zoneInfo);
  if (!(sourceInstant instanceof Date) || Number.isNaN(sourceInstant.getTime())) {
    return null;
  }

  const ukInfo = getUkDateTimeInfo(sourceInstant);
  if (isRedundantTranslation(zoneInfo, sourceDate, timeParts, ukInfo)) {
    return null;
  }

  return {
    start: match.index,
    end: match.index + match[0].length,
    originalText: match[0],
    annotationText: formatSingleAnnotation(sourceDate, ukInfo)
  };
}

function buildRangeTranslation(match, text) {
  const groups = match.groups;
  if (!groups) {
    return null;
  }

  const zoneInfo = parseZoneInfo(groups.tz);
  if (!zoneInfo) {
    return null;
  }

  const rangeTimeParts = resolveRangeTimeParts(groups);
  if (!rangeTimeParts) {
    return null;
  }

  const sourceStartDate = resolveSourceDateParts(text, match.index, match.index + match[0].length, zoneInfo);
  const sourceEndDate = addDaysToDateParts(sourceStartDate, rangeTimeParts.endDayOffset);
  const startInstant = convertLocalToUtc(sourceStartDate, rangeTimeParts.start, zoneInfo);
  const endInstant = convertLocalToUtc(sourceEndDate, rangeTimeParts.end, zoneInfo);

  if (
    !(startInstant instanceof Date) ||
    Number.isNaN(startInstant.getTime()) ||
    !(endInstant instanceof Date) ||
    Number.isNaN(endInstant.getTime())
  ) {
    return null;
  }

  const ukStartInfo = getUkDateTimeInfo(startInstant);
  const ukEndInfo = getUkDateTimeInfo(endInstant);

  if (
    isRedundantTranslation(zoneInfo, sourceStartDate, rangeTimeParts.start, ukStartInfo) &&
    isRedundantTranslation(zoneInfo, sourceEndDate, rangeTimeParts.end, ukEndInfo)
  ) {
    return null;
  }

  return {
    start: match.index,
    end: match.index + match[0].length,
    originalText: match[0],
    annotationText: formatRangeAnnotation(sourceStartDate, sourceEndDate, ukStartInfo, ukEndInfo)
  };
}

function formatSingleAnnotation(sourceDate, ukInfo) {
  const dayShift = buildDayShiftLabel(sourceDate, ukInfo);
  return dayShift ? `UK: ${ukInfo.label}, ${dayShift}` : `UK: ${ukInfo.label}`;
}

function formatRangeAnnotation(sourceStartDate, sourceEndDate, ukStartInfo, ukEndInfo) {
  const startDayShift = buildDayShiftLabel(sourceStartDate, ukStartInfo);
  const endDayShift = buildDayShiftLabel(sourceEndDate, ukEndInfo);

  if (
    ukStartInfo.year === ukEndInfo.year &&
    ukStartInfo.month === ukEndInfo.month &&
    ukStartInfo.day === ukEndInfo.day &&
    ukStartInfo.zoneName === ukEndInfo.zoneName
  ) {
    const sharedClockText = `UK: ${ukStartInfo.clockLabel}-${ukEndInfo.clockLabel} ${ukStartInfo.zoneName}`;
    if (!startDayShift && !endDayShift) {
      return sharedClockText;
    }

    const dayShiftText = [startDayShift, endDayShift].filter(Boolean).join(" / ");
    return `${sharedClockText}, ${dayShiftText}`;
  }

  const startLabel = startDayShift ? `${ukStartInfo.label} (${startDayShift})` : ukStartInfo.label;
  const endLabel = endDayShift ? `${ukEndInfo.label} (${endDayShift})` : ukEndInfo.label;
  return `UK: ${startLabel} to ${endLabel}`;
}

function resolveSourceDateParts(text, start, end, zoneInfo) {
  const beforeSnippet = text.slice(Math.max(0, start - DATE_LOOKAROUND_WINDOW), start);
  const beforeDate = findAdjacentDateCandidate(beforeSnippet, "before", zoneInfo);
  if (beforeDate) {
    return beforeDate;
  }

  const afterSnippet = text.slice(end, Math.min(text.length, end + DATE_LOOKAROUND_WINDOW));
  const afterDate = findAdjacentDateCandidate(afterSnippet, "after", zoneInfo);
  if (afterDate) {
    return afterDate;
  }

  return getCurrentDateParts(zoneInfo);
}

function findAdjacentDateCandidate(windowText, direction, zoneInfo) {
  DATE_CANDIDATE_REGEX.lastIndex = 0;

  let acceptedCandidate = null;
  let match;

  while ((match = DATE_CANDIDATE_REGEX.exec(windowText)) !== null) {
    const gapText =
      direction === "before"
        ? windowText.slice(match.index + match[0].length)
        : windowText.slice(0, match.index);

    if (!isValidDateGap(gapText)) {
      continue;
    }

    const parsedDate = parseDateText(match[0], zoneInfo);
    if (!parsedDate) {
      continue;
    }

    if (direction === "after") {
      return parsedDate;
    }

    acceptedCandidate = parsedDate;
  }

  return acceptedCandidate;
}

function isValidDateGap(gapText) {
  return gapText.length <= 20 && DATE_ADJACENCY_REGEX.test(gapText);
}

function parseDateText(dateText, zoneInfo) {
  const cleaned = stripWeekdayPrefix(dateText)
    .trim()
    .replace(/^[([{]+/, "")
    .replace(/[)\]}]+$/, "");

  const isoMatch = cleaned.match(ISO_DATE_REGEX);
  if (isoMatch?.groups) {
    const parts = {
      year: Number.parseInt(isoMatch.groups.year, 10),
      month: Number.parseInt(isoMatch.groups.month, 10),
      day: Number.parseInt(isoMatch.groups.day, 10)
    };

    return isValidDateParts(parts) ? parts : null;
  }

  const monthFirstMatch = cleaned.match(MONTH_FIRST_DATE_REGEX);
  if (monthFirstMatch?.groups) {
    const month = normalizeMonthNameToken(monthFirstMatch.groups.monthName);
    if (!month) {
      return null;
    }

    const parts = {
      year: resolveDateYear(monthFirstMatch.groups.year, zoneInfo),
      month,
      day: Number.parseInt(monthFirstMatch.groups.day, 10)
    };

    return isValidDateParts(parts) ? parts : null;
  }

  const dayFirstMatch = cleaned.match(DAY_FIRST_DATE_REGEX);
  if (dayFirstMatch?.groups) {
    const month = normalizeMonthNameToken(dayFirstMatch.groups.monthName);
    if (!month) {
      return null;
    }

    const parts = {
      year: resolveDateYear(dayFirstMatch.groups.year, zoneInfo),
      month,
      day: Number.parseInt(dayFirstMatch.groups.day, 10)
    };

    return isValidDateParts(parts) ? parts : null;
  }

  const numericMatch = cleaned.match(NUMERIC_DATE_REGEX);
  if (numericMatch?.groups) {
    const first = Number.parseInt(numericMatch.groups.a, 10);
    const second = Number.parseInt(numericMatch.groups.b, 10);
    let month = null;
    let day = null;

    if (first > 12 && second <= 12) {
      day = first;
      month = second;
    } else if (second > 12 && first <= 12) {
      month = first;
      day = second;
    } else {
      return null;
    }

    const parts = {
      year: resolveDateYear(numericMatch.groups.year, zoneInfo),
      month,
      day
    };

    return isValidDateParts(parts) ? parts : null;
  }

  return null;
}

function stripWeekdayPrefix(text) {
  return text.replace(WEEKDAY_PREFIX_REGEX, "");
}

function resolveDateYear(yearText, zoneInfo) {
  if (!yearText) {
    return getCurrentDateParts(zoneInfo).year;
  }

  const parsedYear = Number.parseInt(yearText, 10);
  if (yearText.length === 2) {
    return 2000 + parsedYear;
  }

  return parsedYear;
}

function normalizeMonthNameToken(monthName) {
  return MONTH_INDEX_BY_NAME[monthName.toLowerCase().replaceAll(".", "")] ?? null;
}

function isValidDateParts(parts) {
  if (!Number.isInteger(parts.year) || !Number.isInteger(parts.month) || !Number.isInteger(parts.day)) {
    return false;
  }

  if (parts.month < 1 || parts.month > 12 || parts.day < 1) {
    return false;
  }

  const candidate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return (
    candidate.getUTCFullYear() === parts.year &&
    candidate.getUTCMonth() + 1 === parts.month &&
    candidate.getUTCDate() === parts.day
  );
}

function addDaysToDateParts(dateParts, dayOffset) {
  if (dayOffset === 0) {
    return dateParts;
  }

  const shifted = new Date(Date.UTC(dateParts.year, dateParts.month - 1, dateParts.day + dayOffset));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate()
  };
}

function resolveRangeTimeParts(groups) {
  const startCandidates = buildRangeTimeCandidates(groups.startHour, groups.startMinute, groups.startMeridiem);
  const endCandidates = buildRangeTimeCandidates(groups.endHour, groups.endMinute, groups.endMeridiem);

  if (!startCandidates || !endCandidates) {
    return null;
  }

  let bestChoice = null;

  for (const startCandidate of startCandidates) {
    for (const endCandidate of endCandidates) {
      let durationMinutes = computeMinutesSinceMidnight(endCandidate) - computeMinutesSinceMidnight(startCandidate);
      let endDayOffset = 0;

      if (durationMinutes <= 0) {
        durationMinutes += 24 * 60;
        endDayOffset = 1;
      }

      const score =
        durationMinutes +
        endDayOffset * RANGE_DURATION_DAY_OFFSET_PENALTY +
        startCandidate.rank * 0.1 +
        endCandidate.rank * 0.01;

      if (!bestChoice || score < bestChoice.score) {
        bestChoice = {
          start: { hour: startCandidate.hour, minute: startCandidate.minute },
          end: { hour: endCandidate.hour, minute: endCandidate.minute },
          endDayOffset,
          score
        };
      }
    }
  }

  if (!bestChoice) {
    return null;
  }

  return {
    start: bestChoice.start,
    end: bestChoice.end,
    endDayOffset: bestChoice.endDayOffset
  };
}

function buildRangeTimeCandidates(hourText, minuteText, meridiemText) {
  const hour = Number.parseInt(hourText, 10);
  const minute = minuteText ? Number.parseInt(minuteText, 10) : 0;

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    return null;
  }

  if (meridiemText) {
    if (hour < 1 || hour > 12) {
      return null;
    }

    return [
      {
        hour: convertMeridiemHourTo24Hour(hour, meridiemText),
        minute,
        rank: 0
      }
    ];
  }

  if (minuteText || hour > 12) {
    if (hour < 0 || hour > 23) {
      return null;
    }

    return [
      {
        hour,
        minute,
        rank: 0
      }
    ];
  }

  if (hour === 12) {
    return [
      { hour: 12, minute, rank: 0 },
      { hour: 0, minute, rank: 1 }
    ];
  }

  if (hour >= 0 && hour < 12) {
    return [
      { hour, minute, rank: 0 },
      { hour: hour + 12, minute, rank: 1 }
    ];
  }

  return null;
}

function computeMinutesSinceMidnight(timeParts) {
  return timeParts.hour * 60 + timeParts.minute;
}

function parseTimeParts(hourText, minuteText, meridiemText) {
  const hour = Number.parseInt(hourText, 10);
  const minute = minuteText ? Number.parseInt(minuteText, 10) : 0;

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    return null;
  }

  if (meridiemText) {
    if (hour < 1 || hour > 12) {
      return null;
    }

    return {
      hour: convertMeridiemHourTo24Hour(hour, meridiemText),
      minute
    };
  }

  if (hour < 0 || hour > 23) {
    return null;
  }

  return { hour, minute };
}

function convertMeridiemHourTo24Hour(hour, meridiemText) {
  const isPm = meridiemText.trim().toLowerCase().startsWith("p");
  let hour24 = hour % 12;
  if (isPm) {
    hour24 += 12;
  }

  return hour24;
}

function parseZoneInfo(zoneToken) {
  const normalized = normalizeZoneToken(zoneToken);
  const offsetMatch = normalized.match(/^(UTC|GMT)([+-])(\d{1,2})(?::?(\d{2}))?$/);
  if (offsetMatch) {
    const sign = offsetMatch[2] === "+" ? 1 : -1;
    const hours = Number.parseInt(offsetMatch[3], 10);
    const minutes = offsetMatch[4] ? Number.parseInt(offsetMatch[4], 10) : 0;

    if (hours > 14 || minutes > 59) {
      return null;
    }

    return {
      kind: "fixed",
      id: normalized,
      offsetMinutes: sign * (hours * 60 + minutes)
    };
  }

  return TIME_ZONE_DEFINITIONS[normalized] ?? null;
}

function normalizeZoneToken(zoneToken) {
  return zoneToken.toUpperCase().replaceAll(".", "").replaceAll(" ", "");
}

function getCurrentDateParts(zoneInfo) {
  const now = new Date();

  if (zoneInfo.kind === "fixed") {
    const shifted = new Date(now.getTime() + zoneInfo.offsetMinutes * 60_000);
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate()
    };
  }

  const parts = getIanaDateTimeParts(now, zoneInfo.timeZone);
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day
  };
}

function convertLocalToUtc(dateParts, timeParts, zoneInfo) {
  if (zoneInfo.kind === "fixed") {
    const utcMillis =
      Date.UTC(
        dateParts.year,
        dateParts.month - 1,
        dateParts.day,
        timeParts.hour,
        timeParts.minute
      ) - zoneInfo.offsetMinutes * 60_000;

    return new Date(utcMillis);
  }

  let utcGuess = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    timeParts.hour,
    timeParts.minute
  );

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const zonedParts = getIanaDateTimeParts(new Date(utcGuess), zoneInfo.timeZone);
    const desiredMillis = Date.UTC(
      dateParts.year,
      dateParts.month - 1,
      dateParts.day,
      timeParts.hour,
      timeParts.minute
    );
    const zonedMillis = Date.UTC(
      zonedParts.year,
      zonedParts.month - 1,
      zonedParts.day,
      zonedParts.hour,
      zonedParts.minute
    );

    const diffMinutes = (desiredMillis - zonedMillis) / 60_000;
    if (diffMinutes === 0) {
      return new Date(utcGuess);
    }

    utcGuess += diffMinutes * 60_000;
  }

  return new Date(utcGuess);
}

function getIanaDateTimeParts(date, timeZone) {
  let formatter = ianaDateTimeFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short"
    });

    ianaDateTimeFormatterCache.set(timeZone, formatter);
  }

  const values = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  return {
    year: Number.parseInt(values.year, 10),
    month: Number.parseInt(values.month, 10),
    day: Number.parseInt(values.day, 10),
    hour: Number.parseInt(values.hour, 10),
    minute: Number.parseInt(values.minute, 10),
    second: Number.parseInt(values.second, 10),
    timeZoneName: values.timeZoneName
  };
}

function getUkDateTimeInfo(date) {
  const localParts = getIanaDateTimeParts(date, UK_TIME_ZONE);
  const displayParts = {};

  for (const part of ukDisplayFormatter.formatToParts(date)) {
    if (part.type !== "literal") {
      displayParts[part.type] = part.value;
    }
  }

  const zoneName = normalizeUkZoneName(displayParts.timeZoneName);
  const clockLabel = `${displayParts.hour}:${displayParts.minute} ${displayParts.dayPeriod.toUpperCase()}`;
  return {
    year: localParts.year,
    month: localParts.month,
    day: localParts.day,
    hour: localParts.hour,
    minute: localParts.minute,
    zoneName,
    clockLabel,
    label: `${clockLabel} ${zoneName}`
  };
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

function isRedundantTranslation(zoneInfo, sourceDate, timeParts, ukInfo) {
  if (zoneInfo.id !== ukInfo.zoneName) {
    return false;
  }

  if (timeParts.hour !== ukInfo.hour || timeParts.minute !== ukInfo.minute) {
    return false;
  }

  return buildDayShiftLabel(sourceDate, ukInfo) === "";
}

function buildDayShiftLabel(sourceDate, ukInfo) {
  const sourceMidnight = Date.UTC(sourceDate.year, sourceDate.month - 1, sourceDate.day);
  const ukMidnight = Date.UTC(ukInfo.year, ukInfo.month - 1, ukInfo.day);
  const dayDifference = Math.round((ukMidnight - sourceMidnight) / 86_400_000);

  if (dayDifference === 0) {
    return "";
  }

  if (dayDifference === 1) {
    return "next day";
  }

  if (dayDifference === -1) {
    return "previous day";
  }

  if (dayDifference > 1) {
    return `${dayDifference} days later`;
  }

  return `${Math.abs(dayDifference)} days earlier`;
}
