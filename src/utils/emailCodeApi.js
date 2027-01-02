import axios from "axios";
import { BASE_URL } from "../constants/constant";

// Sign-up with a code by email (for Facebook / Instagram visitors, where Google is refused).
// The only file that knows which backend sends the codes: moving it off nexon changes only this.
// Both calls answer { httpStatus, status, message, ... } and never throw, so the page can show
// the message.

const post = async (path, body) => {
  try {
    const res = await axios.post(`${BASE_URL}${path}`, body, { timeout: 20000 });
    return { httpStatus: res.status, ...res.data };
  } catch (err) {
    return {
      httpStatus: err.response?.status || 0,
      status: false,
      message:
        err.response?.data?.message ||
        "We couldn't reach Eazotel. Check your connection and try again.",
    };
  }
};

export const sendEmailCode = (email) => post("/user/emailcode/send", { email });

// Same fields as /user/googleauth: status, message, token, onboarding.
export const verifyEmailCode = (email, code) =>
  post("/user/emailcode/verify", { email, code });
