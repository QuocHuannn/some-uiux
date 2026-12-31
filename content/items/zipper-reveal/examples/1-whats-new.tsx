"use client";

import { ZipperReveal } from "@/components/ui/some-uiux/zipper-reveal/zipper-reveal";

export const title = "What's new";
export const flush = true;

const NEWS = [
  { name: "Shared drafts", text: "Write in the same note at once, with a cursor for everyone." },
  { name: "Offline search", text: "Finds every note on this device, signal or not." },
  { name: "Quieter evenings", text: "Nothing pings after the hour you choose." },
];

/** The theme's own grey cloth and a brass zip. */
export default function WhatsNew() {
  return (
    <div className="mx-auto w-full max-w-xl px-3 py-8">
      <ZipperReveal label="What is new in January" metal="brass" print="January" openLabel="See what is new" closeLabel="Close it">
        <div className="min-h-[264px] p-6 sm:p-7">
          <h3 className="text-[20px] font-semibold tracking-[-0.02em]">New in January</h3>
          <ul className="mt-4 grid gap-3.5">
            {NEWS.map((n) => (
              <li key={n.name} className="grid gap-0.5 text-[13.5px] sm:grid-cols-[140px_1fr] sm:gap-4">
                <span className="font-medium">{n.name}</span>
                <span className="text-pretty text-muted-foreground">{n.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </ZipperReveal>
    </div>
  );
}
