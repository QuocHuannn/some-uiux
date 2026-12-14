import { CONTAINER } from "@/components/landing/section";
import { PrivacyPolicy } from "@/components/site/privacy-policy";
import { cn } from "@/lib/some-uiux/utils";
import { AccountPanel } from "./_components/account-panel";

const H2 = "text-[19px] font-semibold tracking-[-0.02em]";

/** Your account (rendered in the browser) and, as static text, what signing in stores and why. */
export default function AccountPage() {
  return (
    <div className={cn(CONTAINER, "max-w-3xl py-10 sm:py-14")}>
      <header className="mb-8 flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">some-uiux</p>
        <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] leading-none font-semibold tracking-[-0.035em]">Account</h1>
      </header>
      <AccountPanel />

      <section id="privacy" aria-labelledby="privacy-title" className="mt-14 flex scroll-mt-24 flex-col gap-5 border-t pt-10">
        <h2 id="privacy-title" className={H2}>
          Privacy
        </h2>
        <PrivacyPolicy />
      </section>
    </div>
  );
}
