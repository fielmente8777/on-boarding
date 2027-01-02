import { useEffect, useRef, useState } from "react";
import { sendEmailCode, verifyEmailCode } from "../../utils/emailCodeApi";
import { trackMetaInAppStep } from "../../utils/analytics";
import { EMAIL_RE } from "../../constants/constant";
import { ArrowRightIcon } from "../ui/icons";

const RESEND_AFTER = 60; // seconds, same as the server's limit

// Sign-up without Google: email -> 6-digit code -> the same result as Google sign-in.
// onVerified gets the server's answer ({ status, message, token, onboarding }).
const EmailCodeSignup = ({ onVerified }) => {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  // The address the code was sent to; the code is always checked against this one.
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  const [wait, setWait] = useState(0);
  const codeInput = useRef(null);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  const askForCode = async (e) => {
    e?.preventDefault();
    if (busy) return;
    setError(null);
    setNote(null);
    const target = step === "code" ? sentTo : email.trim();
    if (!EMAIL_RE.test(target)) {
      setError("Please enter a full email address, like you@yourhotel.com.");
      return;
    }
    setBusy(true);
    const res = await sendEmailCode(target);
    setBusy(false);
    if (res.status) {
      trackMetaInAppStep("EmailCodeSent");
      setSentTo(target);
      setStep("code");
      setCode("");
      setWait(RESEND_AFTER);
      setNote(res.message);
    } else {
      setError(res.message);
    }
  };

  const checkCode = async (e) => {
    e?.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    const res = await verifyEmailCode(sentTo, code);
    setBusy(false);
    if (res.status && res.token) {
      onVerified(res);
    } else {
      setError(res.message || "That code didn't work. Please try again.");
    }
  };

  const button =
    "flex w-full items-center justify-center gap-2 rounded-full bg-[#fc5f07] py-3.5 text-base font-semibold text-[#152547] transition disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fc5f07]/30";
  const field =
    "w-full rounded-xl border border-gray-300 px-4 py-3 text-base text-[#152547] outline-none transition focus:border-[#152547] focus:ring-2 focus:ring-[#152547]/15";

  return (
    <div className="w-full max-w-[360px]">
      {step === "email" ? (
        <form onSubmit={askForCode} noValidate>
          <label htmlFor="signup-email" className="text-sm font-medium text-gray-700">
            Your work email
          </label>
          <input
            id="signup-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@yourhotel.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            readOnly={busy}
            className={`mt-1.5 ${field}`}
            required
          />
          <button type="submit" disabled={busy || !email.trim()} className={`mt-3 ${button}`}>
            {busy ? "Sending…" : "Email me a sign-up code"}
            {!busy && <ArrowRightIcon />}
          </button>
        </form>
      ) : (
        <form onSubmit={checkCode} noValidate>
          <label htmlFor="signup-code" className="text-sm font-medium text-gray-700">
            6-digit code sent to <span className="font-semibold">{sentTo}</span>
          </label>
          <input
            id="signup-code"
            ref={codeInput}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className={`mt-1.5 ${field} tracking-[0.4em]`}
          />
          <button type="submit" disabled={busy || code.length !== 6} className={`mt-3 ${button}`}>
            {busy ? "Checking…" : "Verify and continue"}
            {!busy && <ArrowRightIcon />}
          </button>
          <div className="mt-3 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError(null);
                setNote(null);
              }}
              className="text-gray-500 underline underline-offset-2"
            >
              Change email
            </button>
            <button
              type="button"
              onClick={askForCode}
              disabled={busy || wait > 0}
              className="font-semibold text-[#152547] disabled:font-normal disabled:text-gray-400"
            >
              {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {note && !error && <p className="mt-3 text-sm text-gray-600">{note}</p>}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default EmailCodeSignup;
