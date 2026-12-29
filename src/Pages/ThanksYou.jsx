import React from "react";
import { ArrowRightIcon, CheckIcon } from "../components/ui/icons";

const DASHBOARD_URL = "https://dashboard.eazotel.com/login";

const ready = [
  { title: "Hotel website", text: "Built from your property details." },
  { title: "Booking engine", text: "Commission-free, linked to your site." },
  { title: "Dashboard", text: "Manage rooms, rates, guests and leads." },
];

const nextUp = [
  "Add room types and photos",
  "Set your rates and availability",
  "Connect WhatsApp to reply to guests",
];

const ThankYou = () => (
  <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#F6F4EF]">
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(#d9d4c7_1px,transparent_1px)] [background-size:18px_18px]"
    />

    <header className="mx-auto w-full max-w-7xl px-6 pt-7 sm:px-12">
      <img
        src="/brand/logo-on-light.png"
        alt="Eazotel"
        className="h-8 w-auto object-contain"
      />
    </header>

    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <section className="screen-enter w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl shadow-[#152547]/10 ring-1 ring-gray-100 sm:p-10">
        <span className="flex size-14 items-center justify-center rounded-full bg-green-50 text-green-600 ring-8 ring-green-50/60">
          <CheckIcon className="size-7" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#fc5f07]">
          You're all set
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#152547]">
          Your hotel is ready on Eazotel
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Your 1-month free trial has started with every app unlocked.
        </p>

        <ul className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-100">
          {ready.map((r) => (
            <li key={r.title} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
                <CheckIcon className="size-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800">{r.title}</p>
                <p className="text-xs text-gray-500">{r.text}</p>
              </div>
              <span className="ml-auto text-xs font-semibold text-green-600">
                Ready
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Next, in your dashboard
          </p>
          <ol className="mt-3 space-y-2">
            {nextUp.map((n, i) => (
              <li key={n} className="flex items-center gap-3 text-sm text-gray-600">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#152547]/5 text-[10px] font-bold text-[#152547]">
                  {i + 1}
                </span>
                {n}
              </li>
            ))}
          </ol>
        </div>

        <a
          href={DASHBOARD_URL}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#152547] py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#152547]/20 transition hover:bg-[#0f1c38] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#152547]/25"
        >
          Go to my dashboard <ArrowRightIcon />
        </a>
        <p className="mt-3 text-center text-xs text-gray-400">
          Log in with the same Google account.
        </p>
      </section>
    </main>
  </div>
);

export default ThankYou;
