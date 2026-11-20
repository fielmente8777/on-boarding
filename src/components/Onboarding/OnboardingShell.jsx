import { useState } from "react";
import { CheckIcon } from "../ui/icons";

// The whole journey. Sign-in is already done by the time the shell shows.
export const JOURNEY = [
  { key: "account", label: "Account" },
  { key: "find", label: "Find property" },
  { key: "details", label: "Details" },
  { key: "live", label: "Go live" },
];

const SUPPORT_EMAIL = "support@eazotel.com";

const Stepper = ({ currentIndex }) => (
  <ol className="flex items-center gap-2 text-xs font-medium sm:gap-3">
    {JOURNEY.map((step, index) => {
      const done = index < currentIndex;
      const current = index === currentIndex;
      return (
        <li key={step.key} className="flex items-center gap-2 sm:gap-3">
          <span className="flex items-center gap-2">
            <span
              className={`flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition ${
                done
                  ? "bg-[#152547] text-white"
                  : current
                    ? "bg-[#fc5f07] text-white ring-4 ring-[#fc5f07]/15"
                    : "bg-gray-100 text-gray-400"
              }`}
            >
              {done ? <CheckIcon className="size-3.5" /> : index + 1}
            </span>
            <span
              className={`whitespace-nowrap ${
                current
                  ? "hidden text-[#152547] md:inline"
                  : `hidden lg:inline ${done ? "text-gray-600" : "text-gray-400"}`
              }`}
            >
              {step.label}
            </span>
          </span>
          {index < JOURNEY.length - 1 && (
            <span
              className={`h-px w-4 sm:w-8 ${done ? "bg-[#152547]" : "bg-gray-200"}`}
            />
          )}
        </li>
      );
    })}
  </ol>
);

/**
 * Frame for every screen after sign-in: a light top bar with the journey
 * stepper, the form on the left and a live preview of the hotel's website on
 * the right. On small screens the preview opens from a floating button.
 */
const OnboardingShell = ({ current, email, onSignOut, preview, children }) => {
  const currentIndex = JOURNEY.findIndex((s) => s.key === current);
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur">
        <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <img
            src="/brand/logo-on-light.png"
            alt="Eazotel"
            className="h-7 w-auto object-contain"
          />
          <div className="hidden sm:block">
            <Stepper currentIndex={currentIndex} />
          </div>
          <p className="text-xs font-medium text-gray-500 sm:hidden">
            Step{" "}
            <span className="font-semibold text-[#fc5f07]">
              {currentIndex + 1}
            </span>{" "}
            of {JOURNEY.length}
          </p>
          <div className="flex items-center gap-3">
            {email && (
              <span className="hidden max-w-[200px] truncate text-xs text-gray-500 xl:inline">
                {email}
              </span>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-lg px-2 py-1.5 text-sm font-medium text-gray-500 transition hover:bg-gray-100 hover:text-[#152547]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Form side */}
        <main className="min-w-0 px-5 py-10 sm:px-8 md:py-14 lg:px-12 xl:px-16">
          <div className="screen-enter mx-auto w-full max-w-xl 2xl:max-w-2xl" key={current}>
            {children}
            <p className="mt-10 text-xs text-gray-400">
              Stuck? Our team can set it up with you:{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-medium text-gray-600 underline underline-offset-2 hover:text-[#152547]"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </div>
        </main>

        {/* Live preview side */}
        {preview && (
          <aside className="relative hidden border-l border-gray-100 bg-[#F6F4EF] lg:block">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-60 [background-image:radial-gradient(#d9d4c7_1px,transparent_1px)] [background-size:18px_18px]"
            />
            {/* Centred when it fits; scrolls on short laptop screens. */}
            <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col overflow-y-auto px-8 py-8 xl:px-14">
              <div className="my-auto">
              <p className="relative mx-auto mb-4 flex w-full max-w-[520px] items-center gap-2 text-xs 2xl:max-w-[580px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-green-500" />
                </span>
                Live preview of your website
              </p>
              <div className="relative mx-auto w-full max-w-[520px] 2xl:max-w-[580px]">
                {preview}
              </div>
              <p className="relative mt-4 text-center text-xs text-gray-400">
                You can change the design, photos and rooms later in your
                dashboard.
              </p>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Preview on phones and tablets */}
      {preview && (
        <>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="fixed bottom-28 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-[#152547] px-4 py-2.5 text-xs font-semibold text-white shadow-lg lg:hidden"
          >
            <span className="size-2 rounded-full bg-green-400" />
            Preview website
          </button>
          {previewOpen && (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center lg:hidden"
              onClick={() => setPreviewOpen(false)}
            >
              <div
                className="screen-enter max-h-full w-full max-w-md overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {preview}
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="mt-3 w-full rounded-xl bg-white py-3 text-sm font-semibold text-[#152547]"
                >
                  Close preview
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OnboardingShell;
