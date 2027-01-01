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

// ---- One Meta sign-up per account ----
// Meta counts the sign-up ("CompleteRegistration") as soon as the account is made, instead of
// only after the property form: far more people make an account than finish the form, and
// Meta needs those signals to find more sign-ups. The event id is kept so the finished form,
// which gian also reports from the server, reuses it and Meta merges the two (within 48 hours).
const SIGNUP_EVENT_KEY = "eazotel-meta-signups";
const SIGNUP_KEEP_DAYS = 30;

// { [account]: { eventId, at } }, one entry per account made in this browser, so signing into
// a second account never makes the first one count again.
const readSignupEvents = () => {
  try {
    const all = JSON.parse(localStorage.getItem(SIGNUP_EVENT_KEY)) || {};
    const cutoff = Date.now() - SIGNUP_KEEP_DAYS * 86400000;
    return Object.fromEntries(
      Object.entries(all).filter(([, v]) => v?.eventId && v.at > cutoff),
    );
  } catch {
    return {};
  }
};

const writeSignupEvents = (all) => {
  try {
    localStorage.setItem(SIGNUP_EVENT_KEY, JSON.stringify(all));
  } catch {
    // storage blocked: nothing can be kept
  }
};

const savedSignupEvent = (account) =>
  (account && readSignupEvents()[account]) || null;

export const metaSignupAlreadySent = (account) =>
  Boolean(savedSignupEvent(account));

export const forgetMetaSignup = (account) => {
  const all = readSignupEvents();
  delete all[account];
  writeSignupEvents(all);
};

// Sent to gian with the onboarding form.
export const buildTracking = (account) => {
  const { at, fbclid, ...utm } = readAdSource();
  const freshClick = fbclid && Date.now() - at < FBCLID_DAYS * 86400000;
  return {
    eventId: savedSignupEvent(account)?.eventId || newEventId(),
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

// A new account was made (Google sign-in, or email code). Sent once per account in this browser.
export const trackMetaAccountCreated = (account) => {
  if (!account || metaSignupAlreadySent(account)) return;
  const eventId = newEventId();
  // If storage is blocked it still counts; the finished form may then be counted once more.
  writeSignupEvents({
    ...readSignupEvents(),
    [account]: { eventId, at: Date.now() },
  });
  fbq(
    "track",
    "CompleteRegistration",
    { content_name: "Eazotel account created", status: true },
    { eventID: eventId },
  );
};

// The property form was finished after the sign-up had already been counted.
export const trackMetaOnboardingFinished = () =>
  fbq("trackCustom", "OnboardingFinished");
