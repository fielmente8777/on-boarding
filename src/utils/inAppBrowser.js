// Ads on Facebook and Instagram open in those apps' own browser, where Google refuses
// sign-in (error 403: disallowed_useragent). These helpers move the visitor to Chrome or
// Safari, with the same address, so the ad's fbclid and utm tags stay with them.

const IN_APP = /FBAN|FBAV|FB_IAB|IABMV|Instagram|LinkedInApp|Line\/|Snapchat|; wv\)/i;

export const isInAppBrowser = (ua = navigator.userAgent) => IN_APP.test(ua);

export const inAppBrowserInfo = (ua = navigator.userAgent) => ({
  os: /Android/i.test(ua)
    ? "android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "ios"
      : "other",
  app: /Instagram/i.test(ua)
    ? "instagram"
    : /FBAN|FBAV|FB_IAB|IABMV/i.test(ua)
      ? "facebook"
      : "other",
});

// Addresses to try, in this order. None of them is guaranteed: the apps can block any of
// them without an error, so the page also explains how to leave by hand.
export const externalBrowserUrls = (
  href = window.location.href,
  ua = navigator.userAgent,
) => {
  const page = href.replace(/#.*$/, "");
  const bare = page.replace(/^https?:\/\//, "");
  const { os, app } = inAppBrowserInfo(ua);

  if (os === "android") {
    const view =
      "scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE";
    return [
      `intent://${bare}#Intent;${view};package=com.android.chrome;end`,
      `intent://${bare}#Intent;${view};end`, // no Chrome: the phone's default browser
    ];
  }
  if (os === "ios") {
    const safari = `x-safari-https://${bare}`;
    return app === "instagram"
      ? [`instagram://extbrowser/?url=${encodeURIComponent(page)}`, safari]
      : [safari];
  }
  return [page];
};
