import { PinIcon } from "../ui/icons";

// Grey bar shown where a detail hasn't been filled in yet.
const Skeleton = ({ className = "" }) => (
  <span className={`block rounded-full bg-current opacity-15 ${className}`} />
);

// Inline gradients: this app loads two Tailwind builds whose gradient
// utilities clash, so the hero is styled directly.
const PLACEHOLDER_HERO =
  "linear-gradient(135deg, #152547 0%, #2c3e6b 55%, #c2541a 100%)";
const HERO_SHADE =
  "linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.15) 55%, rgba(0,0,0,0.3) 100%)";

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 28);

/** Domain shown in the fake address bar: their own site, else a made-up one. */
const siteAddress = ({ hotelWebsite, hotelName }) => {
  if (hotelWebsite) {
    return hotelWebsite.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
  return slugify(hotelName) ? `www.${slugify(hotelName)}.com` : "www.yourhotel.com";
};

/**
 * A mock of the hotel website Eazotel will build, drawn from the form as the
 * hotel types. Nothing here is the real site: it shows what the details are
 * used for, so empty fields read as gaps on "their" website.
 */
const WebsitePreview = ({ details = {}, photo }) => {
  const {
    hotelName,
    accommodationType,
    starCategory,
    hotelDescription,
    hotelEmail,
    hotelPhone,
    hotelPhoneCode,
    address,
    city,
    state,
    country,
    currency,
  } = details;
  const place = [city, state || country].filter(Boolean).join(", ");
  const subtitle = [accommodationType, place].filter(Boolean).join(" · ");
  const navName = hotelName || "Your Hotel";

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-[#152547]/10">
      {/* Browser chrome */}
      <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-md bg-white px-3 py-1 text-[11px] text-gray-500 ring-1 ring-gray-200">
          <svg viewBox="0 0 24 24" className="size-3 shrink-0 text-green-600" fill="currentColor" aria-hidden="true">
            <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3H9z" />
          </svg>
          <span className="truncate">{siteAddress(details)}</span>
        </span>
      </div>

      {/* Hero */}
      <div className="relative h-56 overflow-hidden text-white [@media(max-height:820px)]:h-44">
        {photo ? (
          <img
            src={photo}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0" style={{ background: PLACEHOLDER_HERO }} />
        )}
        <div className="absolute inset-0" style={{ background: HERO_SHADE }} />

        <div className="relative flex items-center justify-between px-5 py-3 text-[11px]">
          <span className="max-w-[45%] truncate font-heading text-sm font-bold tracking-wide">
            {navName}
          </span>
          <span className="hidden gap-4 text-white/80 sm:flex">
            <span>Rooms</span>
            <span>Gallery</span>
            <span>Contact</span>
          </span>
        </div>

        <div className="relative px-5 pt-6">
          {starCategory && (
            <p className="text-xs tracking-widest text-[#ffc48f]">
              {"★".repeat(Number(starCategory) || 0)}
            </p>
          )}
          {hotelName ? (
            <h3 className="mt-1 line-clamp-2 text-2xl font-bold leading-tight">
              {hotelName}
            </h3>
          ) : (
            <div className="mt-2 text-white">
              <Skeleton className="h-5 w-48" />
            </div>
          )}
          {subtitle ? (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-white/85">
              <PinIcon className="size-3" /> {subtitle}
            </p>
          ) : (
            <div className="mt-2.5 text-white">
              <Skeleton className="h-2.5 w-32" />
            </div>
          )}
        </div>
      </div>

      {/* Booking bar */}
      <div className="relative z-10 mx-4 -mt-6 grid grid-cols-[1fr_1fr_auto] items-center gap-2 rounded-xl bg-white p-2 text-[10px] shadow-lg ring-1 ring-gray-100">
        <span className="rounded-lg bg-gray-50 px-2.5 py-1.5">
          <span className="block text-gray-400">Check-in</span>
          <span className="font-semibold text-gray-700">Fri, 12 Dec</span>
        </span>
        <span className="rounded-lg bg-gray-50 px-2.5 py-1.5">
          <span className="block text-gray-400">Check-out</span>
          <span className="font-semibold text-gray-700">Sun, 14 Dec</span>
        </span>
        <span className="rounded-lg bg-[#fc5f07] px-3 py-2.5 text-[11px] font-semibold text-white">
          Book now
        </span>
      </div>

      {/* About */}
      <div className="px-5 pb-5 pt-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#fc5f07]">
          Welcome
        </p>
        {hotelDescription ? (
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-gray-600">
            {hotelDescription}
          </p>
        ) : (
          <div className="mt-2.5 space-y-2 text-gray-400">
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-2 w-11/12" />
            <Skeleton className="h-2 w-2/3" />
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 [@media(max-height:760px)]:hidden">
          {["Deluxe Room", "Suite", "Family Room"].map((room, i) => (
            <div key={room} className="overflow-hidden rounded-lg ring-1 ring-gray-100">
              <div
                className="h-12"
                style={{
                  background: ["#e8ecf5", "#fdeadf", "#e9f3ee"][i],
                }}
              />
              <p className="truncate px-2 py-1.5 text-[10px] font-medium text-gray-700">
                {room}
                <span className="block text-[9px] font-normal text-gray-400">
                  from {currency || "INR"} ···
                </span>
              </p>
            </div>
          ))}
        </div>

        {/* Contact strip */}
        <div className="mt-4 grid gap-1.5 rounded-lg bg-[#152547] px-3.5 py-3 text-[10px] text-white/80">
          {[
            [
              "Phone",
              hotelPhone ? `${hotelPhoneCode || ""} ${hotelPhone}`.trim() : "",
            ],
            ["Email", hotelEmail],
            ["Address", [address, city].filter(Boolean).join(", ")],
          ].map(([label, value]) => (
            <p key={label} className="flex items-center gap-2">
              <span className="w-12 shrink-0 text-white/50">{label}</span>
              {value ? (
                <span className="truncate text-white">{value}</span>
              ) : (
                <Skeleton className="h-1.5 w-24 text-white" />
              )}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WebsitePreview;
