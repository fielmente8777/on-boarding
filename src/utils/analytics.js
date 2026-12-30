// Sends sign-up steps to Google Tag Manager (container loaded in public/index.html).
// Never put names, emails, phone numbers or tokens in these events.
export const pushEvent = (event, details = {}) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...details });
};

// ---- Meta (Facebook / Instagram ads) ----
// The pixel is loaded in public/index.html. gian sends the same sign-up from the server
// (Conversions API) with the same event id, so Meta counts the pair once.

const ATTRIBUTION_KEY = "eazotel-ad-source";
const AD_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
];
const FBCLID_DAYS = 7;

// Keeps the ad that brought the visitor, so it is still known after Google sign-in.
// A later ad click replaces it; a visit without ad parameters does not.
export const rememberAdSource = () => {
  try {
    const query = new URLSearchParams(window.location.search);
    const found = {};
    AD_PARAMS.forEach((key) => {
      const value = query.get(key);
      if (value) found[key] = value.slice(0, 500);
    });
    if (Object.keys(found).length) {
      localStorage.setItem(
        ATTRIBUTION_KEY,
        JSON.stringify({ ...found, at: Date.now() }),
      );
    }
  } catch {
    // storage blocked: the sign-up still works, only the ad source is lost
  }
};

const readAdSource = () => {
  try {
    return JSON.parse(localStorage.getItem(ATTRIBUTION_KEY)) || {};
  } catch {
    return {};
  }
};

const readCookie = (name) => {
  const row = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return row ? row.slice(name.length + 1) : "";
};

const newEventId = () =>
  window.crypto?.randomUUID?.() ||
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Sent to gian with the onboarding form.
export const buildTracking = () => {
  const { at, fbclid, ...utm } = readAdSource();
  const freshClick = fbclid && Date.now() - at < FBCLID_DAYS * 86400000;
  return {
    eventId: newEventId(),
    sourceUrl: window.location.origin + window.location.pathname,
    fbp: readCookie("_fbp"),
    // Meta's own cookie, or built from the click id in Meta's documented format
    fbc: readCookie("_fbc") || (freshClick ? `fb.1.${at}.${fbclid}` : ""),
    ...utm,
  };
};

const fbq = (...args) => {
  if (typeof window.fbq === "function") window.fbq(...args);
};

export const trackMetaSignupStarted = () =>
  fbq("trackCustom", "OnboardingStarted");

// Facebook / Instagram browser, with { os, app }:
// "InAppBrowserShown" -> "InAppBrowserTapped" -> "InAppBrowserLeft" (Chrome or Safari opened)
// or "InAppBrowserStuck" (nothing opened, help shown) -> "InAppBrowserLinkCopied".
export const trackMetaInAppStep = (step, details = {}) => {
  fbq("trackCustom", step, details);
};

export const trackMetaSignupComplete = (eventId) =>
  fbq(
    "track",
    "CompleteRegistration",
    { content_name: "Eazotel onboarding", status: true },
    { eventID: eventId },
  );
