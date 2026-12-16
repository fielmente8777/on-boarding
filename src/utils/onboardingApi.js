import axios from "axios";
import { EAZOTEL_API_URL } from "../constants/constant";

// The form keeps the country code apart from the number; the backend wants one string.
const fullPhone = (p) =>
  [p.hotelPhoneCode, p.hotelPhone].filter(Boolean).join(" ");

// "Welcome to Sunrise Resort, a resort in Goa, India."
const defaultDescription = (p) => {
  const place = [p.city, p.country].filter(Boolean).join(", ");
  const type = (p.accommodationType || "Hotel").toLowerCase();
  return `Welcome to ${p.hotelName}${place ? `, a ${type} in ${place}` : ""}.`;
};

const text = (value) => (typeof value === "string" ? value.trim() : value) || undefined;

// The backend's error text: gian-new answers { error: { message } }.
const errorText = (data) => data?.error?.message || data?.message;

// Sets up the account in one call on the new backend (gian-new POST /api/v1/accounts):
// profile, first location, website, booking engine and the free trial. It replaced
// nexon /eazotel/createwebsite + gian /api/v1/onboarding. Safe to repeat: a retry
// finishes what is missing and never makes a second website or trial.
// Resolves to { status, created, message } instead of throwing on 4xx/5xx.
export const setUpAccount = async (token, p) => {
  const address = [p.address, p.locality].map(text).filter(Boolean).join(", ");
  const body = {
    hotelName: text(p.hotelName),
    hotelEmail: text(p.hotelEmail),
    hotelPhone: fullPhone(p),
    category: text(p.accommodationType) || "hotel",
    city: text(p.city),
    state: text(p.state),
    country: text(p.country),
    pinCode: text(p.pinCode),
    currency: text(p.currency) || "INR",
    // kept in the onboarding record; the description also goes on the profile
    description: text(p.hotelDescription) || defaultDescription(p),
    starRating: text(p.starCategory),
    website: text(p.hotelWebsite),
    address: address || undefined,
  };
  const res = await axios.post(`${EAZOTEL_API_URL}/api/v1/accounts`, body, {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true,
  });
  return {
    status: res.status,
    created: Boolean(res.data?.data?.created),
    message: errorText(res.data),
  };
};
