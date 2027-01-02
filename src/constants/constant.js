export const BASE_URL = "https://nexon.eazotel.com";
// export const BASE_URL = "http://127.0.0.1:5000";

export const GIAN_URL = "https://gian-1eve.onrender.com/api/v1";
// export const GIAN_URL = "http://localhost:8000/api/v1";

// Sign-up with an emailed code (for Facebook / Instagram visitors, where Google is refused).
// Off until a backend sends the codes: set REACT_APP_EMAIL_SIGNUP=on in Vercel to show it.
// Read on each call so tests can switch it.
export const emailSignupOn = () => process.env.REACT_APP_EMAIL_SIGNUP === "on";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
