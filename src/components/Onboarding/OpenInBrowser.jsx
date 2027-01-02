import { useEffect, useRef, useState } from "react";
import { trackMetaInAppStep } from "../../utils/analytics";
import { externalBrowserUrls, inAppBrowserInfo } from "../../utils/inAppBrowser";
import { ArrowRightIcon, CheckIcon } from "../ui/icons";

// Still on this page this long after a try = the app ignored it.
const WAIT_MS = 1500;

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older in-app browsers have no clipboard API.
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    box.setSelectionRange(0, text.length);
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {
      done = false;
    }
    box.remove();
    return done;
  }
};

// Shown instead of the Google button inside the Facebook / Instagram browser.
// `secondary`: email sign-up is offered above it, so this is the quieter second choice.
const OpenInBrowser = ({ secondary = false }) => {
  const [stuck, setStuck] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  const tapped = useRef(false);
  const left = useRef(false);

  const info = inAppBrowserInfo();
  const urls = externalBrowserUrls();
  const browser = info.os === "ios" ? "Safari" : "Chrome";

  // How many ad visitors reach this extra step, and how many really get past it.
  useEffect(() => {
    trackMetaInAppStep("InAppBrowserShown", inAppBrowserInfo());
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      clearTimeout(timer.current);
      if (!tapped.current || left.current) return;
      left.current = true;
      trackMetaInAppStep("InAppBrowserLeft", inAppBrowserInfo());
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  const tryNext = (index) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (document.visibilityState === "hidden") return;
      if (index < urls.length) {
        window.location.href = urls[index];
        tryNext(index + 1);
      } else {
        setStuck(true);
        trackMetaInAppStep("InAppBrowserStuck", info);
      }
    }, WAIT_MS);
  };

  const onTap = () => {
    if (!tapped.current) trackMetaInAppStep("InAppBrowserTapped", info);
    tapped.current = true;
    tryNext(1);
  };

  const copyLink = async () => {
    if (await copyText(window.location.href)) {
      setCopied(true);
      trackMetaInAppStep("InAppBrowserLinkCopied", info);
    } else {
      window.prompt("Copy this link:", window.location.href);
    }
  };

  return (
    <div className="w-full max-w-[360px]">
      <a
        href={urls[0]}
        onClick={onTap}
        className={
          secondary
            ? "flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#152547] bg-white py-3 text-base font-semibold text-[#152547] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#152547]/20"
            : "flex w-full items-center justify-center gap-2 rounded-full bg-[#fc5f07] py-3.5 text-base font-semibold text-[#152547] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fc5f07]/30"
        }
      >
        {secondary ? `Use Google in ${browser}` : `Continue in ${browser}`}{" "}
        <ArrowRightIcon />
      </a>

      {stuck ? (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-[#152547]/15 bg-[#152547]/[0.04] p-4 text-[#152547]"
        >
          <p className="text-base font-semibold">
            {browser} didn&apos;t open? Do this:
          </p>
          <ol className="mt-3 space-y-2.5 text-sm">
            <li className="flex gap-2.5">
              <span className="font-semibold">1.</span>
              <span>
                Tap{" "}
                <span
                  aria-label="the three dots"
                  className="rounded-md bg-[#152547] px-2 py-0.5 font-bold tracking-widest text-white"
                >
                  •••
                </span>{" "}
                in the corner of this screen
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="font-semibold">2.</span>
              <span>
                Choose <b>Open in {browser}</b> or <b>Open in external browser</b>
              </span>
            </li>
          </ol>
          <p className="mt-3 text-sm text-gray-600">
            Or copy the link and paste it into {browser}:
          </p>
          <button
            type="button"
            onClick={copyLink}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#152547] bg-white py-3 text-base font-semibold text-[#152547]"
          >
            {copied ? (
              <>
                <CheckIcon className="size-4" /> Link copied
              </>
            ) : (
              "Copy the link"
            )}
          </button>
        </div>
      ) : secondary ? null : (
        <p className="mt-3 text-sm text-gray-600">
          Google sign-in needs {browser}.
        </p>
      )}
    </div>
  );
};

export default OpenInBrowser;
