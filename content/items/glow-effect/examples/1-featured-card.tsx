"use client";

import { GlowEffect } from "@/components/ui/some-uiux/glow-effect/glow-effect";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Featured card";
export const flush = true;

const Tick = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-[3px] size-3.5 shrink-0">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function FeaturedCardExample() {
  return (
    <div className="flex justify-center px-6 py-16">
      <div className="relative isolate w-full max-w-[352px] rounded-[20px]">
        <GlowEffect mode="breathe" blur="strong" scale={0.96} colors={["var(--su-accent, #6366f1)", "#8b5cf6", "#ec4899"]} />
        <div className="relative rounded-[20px] border bg-card p-6">
          <p className="text-[12.5px] font-semibold text-indigo-600 dark:text-indigo-400">Team</p>
          <p className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[34px] font-semibold tracking-tight">$24</span>
            <span className="text-[13.5px] text-muted-foreground">per seat / month</span>
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-[13.5px]">
            {["Unlimited workspaces", "5,000 runs a month", "Approvals in chat", "Email support"].map((f) => (
              <li key={f} className="flex gap-2.5">
                <Tick />
                {f}
              </li>
            ))}
          </ul>
          <Button className="mt-6 w-full">Start a 14-day trial</Button>
        </div>
      </div>
    </div>
  );
}
