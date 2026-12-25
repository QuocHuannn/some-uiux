import type { Metadata } from "next";
import { CONTAINER } from "@/components/landing/section";
import { PrivacyPolicy } from "@/components/site/privacy-policy";
import { cn } from "@/lib/some-uiux/utils";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What signing in to some-uiux stores, what the site counts without a name, what it never stores, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

/** The public privacy policy (also linked from the footer and the Google sign-in consent screen). */
export default function PrivacyPage() {
  return (
    <div className={cn(CONTAINER, "max-w-3xl py-10 sm:py-14")}>
      <header className="mb-8 flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">some-uiux</p>
        <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] leading-none font-semibold tracking-[-0.035em]">Privacy policy</h1>
        <p className="text-[13px] text-muted-foreground">Last updated December 25, 2026</p>
      </header>
      <section aria-label="Privacy policy" className="flex flex-col gap-5">
        <PrivacyPolicy />
      </section>
    </div>
  );
}
