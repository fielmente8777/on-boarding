import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import PropertyDetails from "../components/Onboarding/PropertyDetails";
import PropertySearch from "../components/Onboarding/PropertySearch";
import Amenities from "../components/Onboarding/Amenities";
import Policies from "../components/Onboarding/Policies";
import RoomOverview from "../components/Onboarding/RoomOverview";
import CompitionHotels from "../components/Onboarding/CompitionHotels";
import ImportantContacts from "../components/Onboarding/ImportantContacts";
import Transfers from "../components/Onboarding/Transfers";
import TouristInterest from "../components/Onboarding/TouristInterest";
import RoomFacilities from "../components/Onboarding/RoomFacilities";
import RatePlans from "../components/Onboarding/RatePlans";
import FBOptions from "../components/Onboarding/FBOptions";
import CardAccepted from "../components/Onboarding/CardAccepted";
import { defaultFormData } from "../constats/formData";
import { requiredPropertyFields } from "../constats/formInput";
import { createWebsite, submitOnboarding } from "../utils/onboardingApi";
import { detectCountry, splitPhone } from "../utils/countryMeta";
import {
  buildTracking,
  forgetMetaSignup,
  metaSignupAlreadySent,
  pushEvent,
  trackMetaOnboardingFinished,
  trackMetaSignupComplete,
} from "../utils/analytics";
import { tokenEmail } from "../utils/token";
import { EMAIL_RE } from "../constants/constant";
import OnboardingShell from "../components/Onboarding/OnboardingShell";
import WebsitePreview from "../components/Onboarding/WebsitePreview";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  SparkleIcon,
} from "../components/ui/icons";

const steps = [
  { key: "propertyDetails", label: "Property Details" },
  // { key: "amenities", label: "Amenities" },
  // { key: "policies", label: "Policies" },
  // { key: "rooms", label: "Room Overview" },
  // { key: "competitionHotels", label: "Competition Hotels" },
  // { key: "importantContacts", label: "Important Contacts" },
  // { key: "transfers", label: "Transfers" },
  // { key: "touristInterest", label: "Tourist Interest" },
  // { key: "cardsAccepted", label: "Cards Accepted" },
  // { key: "roomFacilities", label: "Room Facilities" },
  // { key: "ratePlans", label: "Rate Plans" },
  // { key: "fbOptions", label: "F&B Options" },
];

// Set once nexon has created the website, so a retry after a gian failure
// does not create a second website for the same user.
const WEBSITE_CREATED_KEY = "onboarding-website-created";
const PHOTO_KEY = "onboarding-photo";

const validate = (propertyDetails) => {
  const errors = {};
  requiredPropertyFields.forEach(({ key, label }) => {
    if (!String(propertyDetails[key] ?? "").trim()) {
      errors[key] = `${label} is required`;
    }
  });
  if (
    propertyDetails.hotelEmail &&
    !EMAIL_RE.test(propertyDetails.hotelEmail)
  ) {
    errors.hotelEmail = "Enter a valid email address";
  }
  if (
    propertyDetails.hotelPhone &&
    propertyDetails.hotelPhone.replace(/\D/g, "").length < 7
  ) {
    errors.hotelPhone = "Enter a valid phone number";
  }
  return errors;
};

const loadSavedForm = () => {
  const saved = { ...defaultFormData };
  const email = tokenEmail(localStorage.getItem("token") || "");
  steps.forEach(({ key }) => {
    try {
      const local = JSON.parse(localStorage.getItem(`form-${key}`));
      if (local) saved[key] = { ...defaultFormData[key], ...local };
    } catch {
      // ignore corrupt drafts
    }
  });
  // Phone code defaults to the visitor's country (device time zone). Older
  // drafts kept "+91 98765 43210" in hotelPhone, so split those.
  const p = saved.propertyDetails;
  if (!p.hotelPhoneCode) {
    const { code: c, iso3 } = detectCountry();
    const {
      code,
      iso3: iso,
      number,
    } = splitPhone(p.hotelPhone, { code: c, iso3 });
    saved.propertyDetails = {
      ...p,
      hotelPhone: number,
      hotelPhoneCode: code,
      hotelPhoneIso: iso,
    };
  }
  // The sign-in email is usually the hotel's email too; saves typing it.
  if (email && !saved.propertyDetails.hotelEmail) {
    saved.propertyDetails = { ...saved.propertyDetails, hotelEmail: email };
  }
  return saved;
};

const OnboardingForm = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(loadSavedForm);
  const [currentStepIndex] = useState(0);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState("");
  // "find" = look the property up on Google first; a saved draft skips it.
  const [phase, setPhase] = useState(() =>
    formData.propertyDetails.hotelName ? "details" : "find",
  );
  const [pickedTitle, setPickedTitle] = useState("");
  // Fields filled from Google, flagged so the hotel checks them.
  const [autofilled, setAutofilled] = useState(() => new Set());
  // Live preview inputs: what's typed in the search, the result under the
  // pointer, and the Google photo of the picked listing (kept for refresh).
  const [searchQuery, setSearchQuery] = useState("");
  const [hovered, setHovered] = useState(null);
  const [photo, setPhoto] = useState(
    () => localStorage.getItem(PHOTO_KEY) || "",
  );

  const currentStep = steps[currentStepIndex];

  // Autosave drafts so a refresh or expired session doesn't lose the form.
  useEffect(() => {
    steps.forEach(({ key }) => {
      localStorage.setItem(`form-${key}`, JSON.stringify(formData[key]));
    });
  }, [formData]);

  const requiredFilled = requiredPropertyFields.filter((f) =>
    String(formData.propertyDetails[f.key] ?? "").trim(),
  ).length;
  const progress = Math.round(
    (requiredFilled / requiredPropertyFields.length) * 100,
  );

  const handleChange = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
    if (errors[field]) {
      setErrors(({ [field]: _, ...rest }) => rest);
    }
    if (section === "propertyDetails" && autofilled.has(field)) {
      setAutofilled((prev) => {
        const next = new Set(prev);
        next.delete(field);
        return next;
      });
    }
  };

  const showDetails = () => {
    setPhase("details");
    window.scrollTo({ top: 0 });
  };

  // Fills the form from a Google listing; empty values never wipe typed ones.
  const fillPropertyDetails = (match) => {
    const { hotelPhone, ...details } = match.details;
    const current = formData.propertyDetails;
    if (hotelPhone) {
      const phone = splitPhone(
        hotelPhone,
        { code: current.hotelPhoneCode, iso3: current.hotelPhoneIso },
        details.country,
      );
      Object.assign(details, {
        hotelPhone: phone.number,
        hotelPhoneCode: phone.code,
        hotelPhoneIso: phone.iso3,
      });
    }
    const found = Object.fromEntries(
      Object.entries(details).filter(([, v]) => String(v ?? "").trim()),
    );
    setFormData((prev) => ({
      ...prev,
      propertyDetails: { ...prev.propertyDetails, ...found },
    }));
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in found))),
    );
    setAutofilled(new Set(Object.keys(found)));
    setPickedTitle(match.title);
    setPhoto(match.thumbnail || "");
    if (match.thumbnail) localStorage.setItem(PHOTO_KEY, match.thumbnail);
    else localStorage.removeItem(PHOTO_KEY);
    setHovered(null);
    showDetails();
  };

  const enterManually = (name) => {
    if (name) handleChange("propertyDetails", "hotelName", name);
    setAutofilled(new Set());
    setPickedTitle("");
    setPhoto("");
    localStorage.removeItem(PHOTO_KEY);
    setHovered(null);
    showDetails();
  };

  const handleArrayChange = (section, index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev[section]];
      updated[index] = field ? { ...updated[index], [field]: value } : value;
      return { ...prev, [section]: updated };
    });
  };

  const removeItem = (section, index) => {
    setFormData((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index),
    }));
  };

  const addItem = (section) => {
    setFormData((prev) => ({
      ...prev,
      [section]: [...(prev[section] || []), {}],
    }));
  };

  const renderStepSection = () => {
    const listProps = {
      formData,
      handleChange: handleArrayChange,
      addItem,
      removeItem,
    };
    switch (currentStep.key) {
      case "propertyDetails":
        return (
          <PropertyDetails
            formData={formData}
            handleChange={handleChange}
            errors={errors}
            autofilled={autofilled}
          />
        );
      case "amenities":
        return <Amenities formData={formData} handleChange={handleChange} />;
      case "policies":
        return <Policies formData={formData} handleChange={handleChange} />;
      case "rooms":
        return (
          <RoomOverview
            {...listProps}
            formData={{ ...formData, rooms: formData.rooms || [] }}
            setFormData={setFormData}
          />
        );
      case "competitionHotels":
        return <CompitionHotels {...listProps} />;
      case "importantContacts":
        return <ImportantContacts {...listProps} />;
      case "transfers":
        return <Transfers {...listProps} />;
      case "touristInterest":
        return <TouristInterest {...listProps} />;
      case "cardsAccepted":
        return <CardAccepted {...listProps} />;
      case "roomFacilities":
        return <RoomFacilities {...listProps} />;
      case "ratePlans":
        return <RatePlans {...listProps} />;
      case "fbOptions":
        return <FBOptions {...listProps} />;
      default:
        return <p>Unknown section</p>;
    }
  };

  const sessionExpired = () => {
    localStorage.removeItem("token");
    Swal.fire({
      title: "Session expired",
      text: "Please sign in again. Your details have been saved.",
      icon: "info",
      confirmButtonColor: "#152547",
    }).then(() => navigate("/sign-in"));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate(formData.propertyDetails);
    setErrors(validationErrors);
    const firstError = Object.keys(validationErrors)[0];
    if (firstError) {
      const el = document.getElementById(firstError);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return sessionExpired();

    try {
      const account = tokenEmail(token) || token;
      if (localStorage.getItem(WEBSITE_CREATED_KEY) !== account) {
        setSubmitting("Creating your website…");
        await createWebsite(token, formData.propertyDetails);
        localStorage.setItem(WEBSITE_CREATED_KEY, account);
      }

      setSubmitting("Setting up your account…");
      const tracking = buildTracking(account);
      const signupCounted = metaSignupAlreadySent(account);
      const { status, message } = await submitOnboarding(
        token,
        formData,
        tracking,
      );

      if (status === 200 || status === 201) {
        steps.forEach(({ key }) => localStorage.removeItem(`form-${key}`));
        localStorage.removeItem(WEBSITE_CREATED_KEY);
        localStorage.removeItem(PHOTO_KEY);
        // Fires once, only after the account is really created (the Google Ads sign-up conversion).
        // Not tied to /thank-you, which returning customers also see.
        pushEvent("eazotel_signup_complete");
        // Meta already got this sign-up when the account was made (Login). gian's server copy
        // carries that same event id, so Meta merges it; the pixel only notes the finished form.
        if (signupCounted) trackMetaOnboardingFinished();
        else trackMetaSignupComplete(tracking.eventId);
        forgetMetaSignup(account);
        navigate("/thank-you", { replace: true });
      } else if (status === 409) {
        Swal.fire({
          title: "Already onboarded",
          text: message || "You are already onboarded with us!",
          icon: "warning",
          confirmButtonText: "Go to dashboard",
          confirmButtonColor: "#152547",
        }).then((result) => {
          if (result.isConfirmed) {
            window.location.href = "https://dashboard.eazotel.com/login";
          }
        });
      } else if (status === 401 || /jwt|authenticated/i.test(message || "")) {
        sessionExpired();
      } else {
        throw new Error(message || "Something went wrong!");
      }
    } catch (error) {
      Swal.fire({
        title: "Couldn't complete onboarding",
        text: error?.response?.data?.Message || error.message,
        icon: "error",
        confirmButtonText: "Close",
        confirmButtonColor: "#152547",
      });
    } finally {
      setSubmitting("");
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    navigate("/sign-in");
  };

  const email = tokenEmail(localStorage.getItem("token") || "");

  if (phase === "find") {
    // Hovering a Google result previews that listing; otherwise the typed name.
    const previewDetails = hovered
      ? { ...formData.propertyDetails, ...hovered.details }
      : {
          ...formData.propertyDetails,
          hotelName: searchQuery || formData.propertyDetails.hotelName,
        };
    return (
      <OnboardingShell
        current="find"
        email={email}
        onSignOut={handleSignOut}
        preview={
          <WebsitePreview
            details={previewDetails}
            photo={hovered ? hovered.thumbnail : photo}
          />
        }
      >
        <PropertySearch
          email={email}
          initialQuery={formData.propertyDetails.hotelName}
          onPick={fillPropertyDetails}
          onManual={enterManually}
          onQueryChange={setSearchQuery}
          onHover={setHovered}
        />
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      current="details"
      email={email}
      onSignOut={handleSignOut}
      preview={
        <WebsitePreview details={formData.propertyDetails} photo={photo} />
      }
    >
      {submitting && <SetupOverlay message={submitting} />}

      <form onSubmit={handleFormSubmit} noValidate className="min-w-0">
        <button
          type="button"
          onClick={() => setPhase("find")}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-[#152547]"
        >
          <ArrowLeftIcon /> Back to search
        </button>
        <h1 className="text-3xl font-bold tracking-tight text-[#152547] md:text-[2.6rem] md:leading-tight">
          Tell guests about your place
        </h1>
        <p className="mt-2 text-base text-gray-500">
          Everything you type shows up on your website preview. Fields marked{" "}
          <span className="text-[#fc5f07]">*</span> are required.
        </p>

        <div
          className={`mt-6 mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ${
            pickedTitle
              ? "bg-green-50 text-green-800 ring-1 ring-green-200"
              : "bg-[#fc5f07]/5 text-gray-600 ring-1 ring-[#fc5f07]/15"
          }`}
        >
          <p className="flex items-start gap-2">
            {pickedTitle ? (
              <>
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-green-600" />
                <span>
                  Filled in from <strong>{pickedTitle}</strong>. Check the
                  fields marked <em>From Google</em>.
                </span>
              </>
            ) : (
              <>
                <SparkleIcon className="mt-0.5 size-4 shrink-0 text-[#fc5f07]" />
                <span>We can fill this in from Google.</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => setPhase("find")}
            className="shrink-0 font-semibold text-[#152547] underline-offset-4 hover:underline"
          >
            {pickedTitle ? "Wrong property?" : "Search Google"}
          </button>
        </div>

        {renderStepSection()}

        {/* Sticky action bar */}
        <div className="sticky bottom-0 z-20 -mx-5 mt-10 border-t border-gray-100 bg-white px-5 py-4 shadow-[0_-8px_24px_-12px_rgba(21,37,71,0.15)] sm:-mx-8 sm:px-8 md:bottom-4 md:mx-0 md:rounded-2xl md:border md:px-5 md:shadow-xl md:shadow-[#152547]/10">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-gray-500">
                <span className="font-semibold text-[#152547]">
                  {requiredFilled} of {requiredPropertyFields.length}
                </span>{" "}
                required fields
              </p>
              <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-gray-100 sm:w-44">
                <div
                  className="h-full rounded-full bg-[#fc5f07] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!!submitting}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#152547] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#152547]/20 transition hover:bg-[#0f1c38] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#152547]/25 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Publish my website <ArrowRightIcon />
            </button>
          </div>
        </div>
      </form>
    </OnboardingShell>
  );
};

/** Full-screen progress card while nexon and gian set the account up. */
const SETUP_STEPS = ["Creating your website…", "Setting up your account…"];

const SetupOverlay = ({ message }) => {
  const active = Math.max(SETUP_STEPS.indexOf(message), 0);
  // Portal to <body>, so no transformed ancestor can confine the overlay.
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1226]/70 px-4 backdrop-blur-sm"
    >
      <div className="screen-enter w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl">
        <span className="mx-auto block size-12 animate-spin rounded-full border-4 border-[#fc5f07]/20 border-t-[#fc5f07]" />
        <h2 className="mt-5 text-xl font-bold text-[#152547]">
          Setting up your hotel
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          This takes a few seconds. Please keep this page open.
        </p>
        <ul className="mt-6 space-y-3 text-left text-sm">
          {SETUP_STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-3">
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full ${
                  i < active
                    ? "bg-green-500 text-white"
                    : i === active
                      ? "border-2 border-[#fc5f07]"
                      : "border border-gray-300"
                }`}
              >
                {i < active && <CheckIcon className="size-3" />}
              </span>
              <span className={i > active ? "text-gray-400" : "text-gray-700"}>
                {step.replace("…", "")}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
};

export default OnboardingForm;
