"use client";

import { TrialBanner } from "@/components/ui/some-uiux/trial-banner/trial-banner";

export const title = "Sidebar and header";
export const flush = true;

const NAV = ["Inbox", "Projects", "Proofs", "Clients"];

/** A small app shell: the pill sits in the header, the card at the foot of the sidebar, both in the last days. */
export default function TrialBannerShellExample() {
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border bg-background">
        <header className="flex h-12 items-center justify-between gap-3 border-b px-4">
          <span className="truncate text-[13.5px] font-medium">Tidewater Atelier</span>
          <TrialBanner variant="pill" plan="Studio" fallback="Starter" daysLeft={2} trialDays={21} endsAt="2027-05-07" atStake="brand kits and guest reviews" losses={[{ id: "kits", label: "Shared brand kits", detail: "3 kits" }, { id: "guests", label: "Guest reviewers", detail: "4 guests" }]} />
        </header>
        <div className="grid min-h-[360px] grid-cols-1 sm:grid-cols-[236px_minmax(0,1fr)]">
          <aside className="flex flex-col justify-between gap-6 border-b p-3 sm:border-r sm:border-b-0">
            <nav aria-label="Sections">
              <ul className="flex flex-col gap-0.5">
                {NAV.map((n, i) => (
                  <li key={n}>
                    <span className={i === 1 ? "block rounded-lg bg-muted px-2.5 py-1.5 text-[13px] font-medium" : "block px-2.5 py-1.5 text-[13px] text-muted-foreground"}>{n}</span>
                  </li>
                ))}
              </ul>
            </nav>
            <TrialBanner variant="card" plan="Studio" fallback="Starter" daysLeft={2} trialDays={21} endsAt="2027-05-07" afterHide="nothing" atStake="brand kits and guest reviews" losses={[{ id: "kits", label: "Shared brand kits", detail: "3 kits" }, { id: "guests", label: "Guest reviewers", detail: "4 guests" }]} />
          </aside>
          <div className="flex flex-col gap-3 p-5" aria-hidden="true">
            <div className="h-4 w-40 rounded bg-muted" />
            <div className="h-24 rounded-xl border border-dashed" />
            <div className="h-24 rounded-xl border border-dashed" />
          </div>
        </div>
      </div>
    </div>
  );
}
