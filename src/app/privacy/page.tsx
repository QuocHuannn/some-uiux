import type { Metadata } from "next";
import { PrivacyPolicy } from "@/components/site/privacy-policy";
import { nameVars } from "@/components/site/thing";
import { nameFit } from "@/lib/grounds";
import "@/components/docs/docs.css";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What signing in to some-uiux stores, what the site counts without a name, what it never stores, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

/** The public privacy policy (also linked from the footer and the Google sign-in consent screen). */
export default function PrivacyPage() {
  return (
    <div className="px-(--site-gutter) pt-4">
      <header className="pb-12 [--site-name-max:clamp(3.25rem,8.4vw,9rem)]">
        <div className="site-fit">
          <h1 className="site-name" style={nameVars(nameFit("Privacy policy"))}>
            Privacy policy
          </h1>
        </div>
        <p className="mt-4 text-(--site-soft)">Last updated December 25, 2026</p>
      </header>
      <section aria-labelledby="policy" className="site-policy">
        <h2 id="policy" className="sr-only">
          What we keep, count and never store
        </h2>
        <PrivacyPolicy />
      </section>
    </div>
  );
}
