import React, { useEffect, useState } from "react";
import axios from "axios";
import { GIAN_URL } from "../../constants/constant";
import {
  ArrowRightIcon,
  PinIcon,
  SearchIcon,
  SparkleIcon,
} from "../ui/icons";

// Gmail etc. never match a hotel website, so skip the email lookup for them.
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in",
  "hotmail.com", "outlook.com", "live.com", "msn.com", "icloud.com", "me.com",
  "aol.com", "rediffmail.com", "proton.me", "protonmail.com", "zoho.com",
  "ymail.com", "gmx.com", "mail.com",
]);

const isBusinessEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "") &&
  !FREE_EMAIL_DOMAINS.has(email.split("@")[1].toLowerCase());

// gian /onboarding/lookup searches Google Maps by name (q) or by the website
// domain of a work email. Its `details` keys match propertyDetails.
const lookup = async (params) => {
  const { data } = await axios.get(`${GIAN_URL}/onboarding/lookup`, { params });
  return data?.result?.matches || [];
};

/**
 * First screen of the form: the hotel types its name, picks its Google
 * listing and the details step opens pre-filled. Not listed, or the search
 * is down? onManual opens the same step empty, keeping the typed name.
 */
const PropertySearch = ({
  email,
  initialQuery = "",
  onPick,
  onManual,
  onQueryChange = () => {},
  onHover = () => {},
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [matches, setMatches] = useState([]);
  const [emailMatches, setEmailMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState("");
  const [failed, setFailed] = useState(false);

  // On load: a business email often leads straight to the right listing.
  useEffect(() => {
    if (!isBusinessEmail(email)) return;
    let cancelled = false;
    lookup({ email })
      .then((found) => !cancelled && setEmailMatches(found))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [email]);

  // Search by name once the user stops typing.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setMatches([]);
      setSearched("");
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      setLoading(true);
      lookup({ q })
        .then((found) => {
          if (cancelled) return;
          setMatches(found);
          setFailed(false);
        })
        .catch(() => {
          if (cancelled) return;
          setMatches([]);
          setFailed(true);
        })
        .finally(() => {
          if (cancelled) return;
          setLoading(false);
          setSearched(q);
        });
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  // An email-domain hit is a confident match, so it goes first.
  const emailIds = new Set(emailMatches.map((m) => m.placeId));
  const seen = new Set();
  const shown = [...emailMatches, ...matches]
    .filter((m) => {
      const id = m.placeId || m.title;
      return !seen.has(id) && seen.add(id);
    })
    .slice(0, 5);

  const noResults = !loading && !failed && searched && !shown.length;

  return (
    <section>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fc5f07]/10 px-3 py-1 text-xs font-semibold text-[#fc5f07]">
        <SparkleIcon className="size-3.5" />
        We'll fill it in for you
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#152547] md:text-[2.6rem] md:leading-tight">
        What's your property called?
      </h1>
      <p className="mt-2 max-w-xl text-base text-gray-500">
        Search for it on Google and watch your website build itself on the
        right. We bring in your address, phone and property type.
      </p>

      <div className="mt-8">
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault();
            if (shown.length === 1) onPick(shown[0]);
          }}
        >
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-gray-400">
            <SearchIcon className="size-5" />
          </span>
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onQueryChange(e.target.value);
            }}
            placeholder="Property name and city, e.g. Sunrise Resort Goa"
            aria-label="Property name"
            className="w-full rounded-xl border-2 border-gray-200 bg-white py-4 pl-12 pr-12 text-base shadow-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#152547] focus:bg-white focus:ring-4 focus:ring-[#152547]/10"
          />
          {loading && (
            <span className="absolute right-4 top-1/2 size-5 -translate-y-1/2 animate-spin rounded-full border-2 border-gray-300 border-t-[#152547]" />
          )}
        </form>

        {!shown.length && !noResults && !failed && (
          <p className="mt-3 text-xs text-gray-400">
            Type at least 3 letters. Results appear as you type.
          </p>
        )}

        {shown.length > 0 && (
          <div className="mt-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Is this your property?
            </p>
            <ul className="space-y-2.5">
              {shown.map((m) => (
                <li key={m.placeId || m.title}>
                  <button
                    type="button"
                    onClick={() => onPick(m)}
                    onMouseEnter={() => onHover(m)}
                    onMouseLeave={() => onHover(null)}
                    onFocus={() => onHover(m)}
                    onBlur={() => onHover(null)}
                    className="group flex w-full items-center gap-4 rounded-xl border border-gray-200 bg-white p-3 text-left transition hover:border-[#fc5f07] hover:shadow-md hover:shadow-[#fc5f07]/5 focus-visible:border-[#fc5f07] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#fc5f07]/10"
                  >
                    {m.thumbnail ? (
                      <img
                        src={m.thumbnail}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="size-16 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-[#152547]/5 text-[#152547]/40">
                        <PinIcon className="size-6" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-semibold text-gray-800">
                        <span className="truncate">{m.title}</span>
                        {emailIds.has(m.placeId) && (
                          <span className="shrink-0 rounded-full bg-[#fc5f07]/10 px-2 py-0.5 text-[10px] font-semibold text-[#fc5f07]">
                            Matches your email
                          </span>
                        )}
                      </span>
                      <span className="mt-1 flex items-center gap-1 truncate text-sm text-gray-500">
                        <PinIcon className="size-3.5 shrink-0" />
                        <span className="truncate">{m.fullAddress}</span>
                      </span>
                      {m.rating != null && (
                        <span className="mt-1 block text-xs text-gray-500">
                          <span className="text-[#F5A623]">★</span> {m.rating}{" "}
                          on Google
                        </span>
                      )}
                    </span>
                    <span className="hidden shrink-0 rounded-lg bg-[#152547] px-3 py-2 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100 sm:inline-flex sm:items-center sm:gap-1">
                      This is mine <ArrowRightIcon className="size-3.5" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {noResults && (
          <p className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
            We couldn't find "{searched}" on Google. Try adding the city, or
            enter your details yourself.
          </p>
        )}
        {failed && (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Search isn't available right now. You can enter your details
            yourself and it'll only take a minute.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-gray-300 px-5 py-4">
        <p className="text-sm text-gray-500">
          {shown.length ? "Not listed here?" : "Not on Google yet?"} Add your
          details yourself.
        </p>
        <button
          type="button"
          onClick={() => onManual(query.trim())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-[#152547] shadow-sm transition hover:border-[#152547]"
        >
          Enter manually <ArrowRightIcon className="size-3.5" />
        </button>
      </div>
    </section>
  );
};

export default PropertySearch;
