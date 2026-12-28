// Ads on Facebook and Instagram open in those apps' own browser, where Google refuses
// sign-in (error 403: disallowed_useragent). These helpers move the visitor to Chrome or
// Safari, with the same address, so the ad's fbclid and utm tags stay with them.

const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Line\/|Snapchat|; wv\)/i;

export const isInAppBrowser = (ua = navigator.userAgent) => IN_APP.test(ua);

export const externalBrowserUrl = (
  href = window.location.href,
  ua = navigator.userAgent,
) => {
  const bare = href.replace(/^https?:\/\//, "").replace(/#.*$/, "");
  if (/Android/i.test(ua)) {
    return `intent://${bare}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  }
  if (/iPhone|iPad|iPod/i.test(ua)) return `x-safari-https://${bare}`;
  return href;
};
