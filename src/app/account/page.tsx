import { PrivacyPolicy } from "@/components/site/privacy-policy";
import { nameVars } from "@/components/site/thing";
import { nameFit } from "@/lib/grounds";
import { AccountPanel } from "./_components/account-panel";
import "@/components/docs/docs.css";

/** Your account (rendered in the browser) and, as static text, what signing in stores and why. */
export default function AccountPage() {
  return (
    <div className="px-(--site-gutter) pt-4">
      <header className="pb-8 [--site-name-max:clamp(3.25rem,8.4vw,9rem)]">
        <div className="site-fit">
          <h1 className="site-name" style={nameVars(nameFit("Account"))}>
            Account
          </h1>
        </div>
      </header>
      <AccountPanel />

      <section id="privacy" aria-labelledby="privacy-title" className="mt-(--site-section) scroll-mt-24">
        <h2 id="privacy-title" className="site-h2 mb-10">
          Privacy
        </h2>
        <div className="site-policy">
          <PrivacyPolicy />
        </div>
      </section>
    </div>
  );
}
