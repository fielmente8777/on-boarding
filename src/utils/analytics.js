// Sends sign-up steps to Google Tag Manager (container loaded in public/index.html).
// Never put names, emails, phone numbers or tokens in these events.
export const pushEvent = (event, details = {}) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...details });
};
