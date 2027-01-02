import { useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import { verify } from "../../utils/verify";
import { emailSignupOn } from "../../constants/constant";
import EmailCodeSignup from "../../components/Onboarding/EmailCodeSignup";
import {
  pushEvent,
  trackMetaAccountCreated,
  trackMetaSignupStarted,
} from "../../utils/analytics";
import { tokenEmail } from "../../utils/token";
import { isInAppBrowser } from "../../utils/inAppBrowser";
import OpenInBrowser from "../../components/Onboarding/OpenInBrowser";
import WebsitePreview from "../../components/Onboarding/WebsitePreview";
import { CheckIcon, ShieldIcon, SparkleIcon } from "../../components/ui/icons";

const highlights = [
  "WhatsApp, Instagram, Facebook and website enquiries together",
  "1,000 free WhatsApp replies to guests every month",
  "Your own website and commission-free booking engine",
];

const trust = ["No card required", "Set up in 5 minutes", "Every app unlocked"];

// Made-up property for the showcase on the right.
const SAMPLE = {
  hotelName: "Sunrise Bay Resort",
  accommodationType: "Resort",
  starCategory: "4",
  city: "Goa",
  country: "India",
  address: "Calangute Beach Road",
  hotelDescription:
    "Sea-facing rooms, a pool by the dunes and breakfast on the deck, five minutes from Calangute beach.",
  hotelPhoneCode: "+91",
  hotelPhone: "98765 43210",
  hotelEmail: "stay@sunrisebay.in",
  currency: "INR",
};

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const inApp = isInAppBrowser();
  // Email sign-up (switch in constants): first choice in the Facebook / Instagram browser,
  // a link under the Google button everywhere else.
  const emailReady = emailSignupOn();
  const [showEmail, setShowEmail] = useState(false);

  // Shared by Google sign-in and the email code: both answer with the same fields.
  const finishLogin = (result, method) => {
    localStorage.setItem("token", result?.token || "");
    // Only people who have not finished onboarding: returning customers are not sign-ups.
    if (result?.onboarding !== true) {
      pushEvent("eazotel_signup_started", { method });
      trackMetaSignupStarted();
      trackMetaAccountCreated(tokenEmail(result?.token || ""));
    }
    // Website created but subscription step not finished yet -> back to form.
    const pending = localStorage.getItem("onboarding-website-created");
    navigate(
      result?.onboarding === true && !pending
        ? "/thank-you"
        : "/onboarding/form",
    );
  };

  const handleSuccess = async (response) => {
    setError(null);
    setLoading(true);
    try {
      const token = response.credential || response.access_token;
      const result = (await verify(token)).data;

      if (result?.status !== true) {
        setError(result?.message || "Login failed. Please try again.");
        return;
      }

      finishLogin(result, "google");
    } catch (err) {
      console.error("Authentication error:", err);
      setError("Failed to authenticate. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFailure = (err) => {
    console.error("Login Failed:", err);
    setError("Google sign-in was cancelled or failed. Please try again.");
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Sign-up side */}
      <main className="flex flex-col px-6 py-7 sm:px-12 xl:px-20">
        <header className="flex items-center justify-between gap-4">
          <img
            src="/brand/logo-on-light.png"
            alt="Eazotel"
            className="h-8 w-auto object-contain"
          />
          <a
            href="https://dashboard.eazotel.com"
            className="whitespace-nowrap text-sm text-gray-500 transition hover:text-[#152547]"
          >
            <span className="hidden min-[400px]:inline">Have an account? </span>
            <span className="font-semibold text-[#152547]">Log in</span>
          </a>
        </header>

        <div className="screen-enter mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#fc5f07]/10 px-3 py-1 text-xs font-semibold text-[#fc5f07]">
            <SparkleIcon className="size-3.5" />
            1 month free trial
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-[#152547] sm:text-5xl">
            Every guest enquiry in one app.
          </h1>
          <p className="mt-4 text-base text-gray-500">
            For hotels, resorts, villas, homestays and apartments. Sign up,
            fill in your property details and start in 5 minutes.
          </p>

          <div className="mt-9 flex min-h-[44px]">
            {loading ? (
              <div className="flex items-center gap-3 text-sm font-medium text-[#152547]">
                <span className="size-5 animate-spin rounded-full border-2 border-[#152547]/20 border-t-[#152547]" />
                Signing you in…
              </div>
            ) : inApp && emailReady ? (
              <div className="w-full max-w-[360px]">
                <EmailCodeSignup onVerified={(r) => finishLogin(r, "email")} />
                <p className="my-4 text-center text-xs uppercase tracking-wide text-gray-400">
                  or
                </p>
                <OpenInBrowser secondary />
              </div>
            ) : inApp ? (
              <OpenInBrowser />
            ) : (
              <div className="w-full max-w-[360px]">
                <GoogleOAuthProvider clientId={process.env.REACT_APP_CLIENT_ID}>
                  <GoogleLogin
                    onSuccess={handleSuccess}
                    onError={handleFailure}
                    size="large"
                    shape="pill"
                    theme="filled_blue"
                    text="signup_with"
                    width={String(Math.min(360, window.innerWidth - 48))}
                    useOneTap
                  />
                </GoogleOAuthProvider>
                {emailReady &&
                  (showEmail ? (
                    <div className="mt-5">
                      <EmailCodeSignup onVerified={(r) => finishLogin(r, "email")} />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowEmail(true)}
                      className="mt-4 text-sm font-medium text-[#152547] underline underline-offset-2"
                    >
                      No Google account? Sign up with email
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* The showcase side repeats this on large screens. */}
          <p className="mt-4 text-sm font-medium text-gray-500 lg:hidden">
            {trust.join("  ·  ")}
          </p>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          <ul className="mt-8 space-y-2.5">
            {highlights.map((h) => (
              <li key={h} className="flex items-center gap-3 text-sm text-gray-600">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                  <CheckIcon className="size-3" />
                </span>
                {h}
              </li>
            ))}
          </ul>

          {/* Tablets in portrait: the showcase sits below instead of beside. */}
          <div className="mt-14 hidden md:block lg:hidden">
            <WebsitePreview details={SAMPLE} />
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-gray-400">
          <ShieldIcon className="size-4 shrink-0 text-gray-400" />
          <span>
            By continuing you agree to Eazotel's{" "}
            <a
              href="https://eazotel.com/privacypolicy"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-gray-600"
            >
              Privacy Policy
            </a>
            . We never post to your Google account.
          </span>
        </p>
      </main>

      {/* Showcase side */}
      <aside className="relative hidden overflow-hidden bg-[#F6F4EF] lg:block">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-60 [background-image:radial-gradient(#d9d4c7_1px,transparent_1px)] [background-size:18px_18px]"
        />
        <div className="relative flex h-full flex-col items-center justify-center px-12 py-16">
          <div className="relative w-full max-w-[500px]">
            <div className="rotate-[-1.5deg]">
              <WebsitePreview details={SAMPLE} />
            </div>

            <div className="screen-enter absolute -right-8 -top-7 flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-xl ring-1 ring-gray-100">
              <span className="flex size-9 items-center justify-center rounded-full bg-green-100 text-green-700">
                <CheckIcon className="size-4" />
              </span>
              <span>
                <span className="block text-xs font-semibold text-gray-800">
                  New direct booking
                </span>
                <span className="block text-[11px] text-gray-500">
                  Suite · 2 nights · ₹12,400
                </span>
              </span>
            </div>

            <div className="screen-enter absolute -left-10 bottom-24 rounded-xl bg-[#152547] px-4 py-3 text-white shadow-xl">
              <span className="block text-2xl font-bold">0%</span>
              <span className="block text-[11px] text-white/70">
                commission on direct bookings
              </span>
            </div>
          </div>

          <p className="mt-12 max-w-sm text-center text-sm text-gray-500">
            {trust.join("  ·  ")}
          </p>
        </div>
      </aside>
    </div>
  );
};

export default Login;
