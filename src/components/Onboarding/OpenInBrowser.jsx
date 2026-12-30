import { useEffect, useState } from "react";
import { trackMetaInAppStep } from "../../utils/analytics";
import { externalBrowserUrl } from "../../utils/inAppBrowser";
import { ArrowRightIcon } from "../ui/icons";

// Shown instead of the Google button inside the Facebook / Instagram browser.
const OpenInBrowser = () => {
  const [copied, setCopied] = useState(false);

  // How many ad visitors reach this extra step, and how many get past it.
  useEffect(() => trackMetaInAppStep("InAppBrowserShown"), []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      window.prompt("Copy this link:", window.location.href);
    }
  };

  return (
    <div className="w-full max-w-[360px]">
      <a
        href={externalBrowserUrl()}
        onClick={() => trackMetaInAppStep("InAppBrowserLeft")}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#fc5f07] py-3.5 text-base font-semibold text-[#152547] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fc5f07]/30"
      >
        Continue in your browser <ArrowRightIcon />
      </a>
      <p className="mt-3 text-sm text-gray-600">
        Google sign-in needs Chrome or Safari. Nothing happened?{" "}
        <button
          type="button"
          onClick={copyLink}
          className="font-semibold text-[#152547] underline underline-offset-2"
        >
          {copied ? "Link copied" : "Copy the link"}
        </button>
      </p>
    </div>
  );
};

export default OpenInBrowser;
