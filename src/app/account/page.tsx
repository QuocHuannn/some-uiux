import { CONTAINER, TEXT_LINK } from "@/components/landing/section";
import { ISSUES_URL, SUPPORT_EMAIL } from "@/lib/site";
import { cn } from "@/lib/some-uiux/utils";
import { AccountPanel } from "./_components/account-panel";

const H2 = "text-[19px] font-semibold tracking-[-0.02em]";
const LIST = "flex list-disc flex-col gap-2 pl-5 text-[14.5px] leading-6 text-muted-foreground marker:text-muted-foreground/60";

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
        <p className="text-[14.5px] leading-6 text-muted-foreground">
          Previews, the docs, the CLI registry and the GitHub repository need no account. An account is only asked for when you copy code on this site, so we can see which parts of the kit people use and keep improving them.
        </p>
        <h3 className="text-[15px] font-semibold">What we keep</h3>
        <ul className={LIST}>
          <li>Your email address, and the name and picture Google or GitHub share when you sign in with them.</li>
          <li>Which method you signed in with and when, your active sessions, and the provider&apos;s account ID that links them.</li>
          <li>What you copy: the item (for example dot-ripple) and the kind of copy (source, prompt, Markdown), with the time.</li>
          <li>Whether the GitHub star prompt was shown to you and whether you clicked it.</li>
        </ul>
        <h3 className="text-[15px] font-semibold">What we don&apos;t</h3>
        <ul className={LIST}>
          <li>No third-party analytics, ads or tracking pixels.</li>
          <li>No IP addresses or browser details stored with your account. To slow down abuse, sign-in requests are counted under a salted one-way hash of your IP address, which is deleted within a day.</li>
          <li>We never sell or share this data. Only the site&apos;s maintainers can see it.</li>
        </ul>
        <h3 className="text-[15px] font-semibold">Cookies and email</h3>
        <ul className={LIST}>
          <li>One first-party session cookie (HttpOnly, Secure, SameSite=Lax), plus a signed copy of the session that expires after five minutes and saves a database read. No other cookies.</li>
          <li>The only email we send is the sign-in link you ask for; replies to it reach {SUPPORT_EMAIL}.</li>
        </ul>
        <p className="text-[14.5px] leading-6 text-muted-foreground">
          You can delete your account above at any time: it removes your sessions, linked sign-ins and every recorded copy. Questions? Write to{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className={TEXT_LINK}>
            {SUPPORT_EMAIL}
          </a>{" "}
          or open an issue on the{" "}
          <a href={ISSUES_URL} className={TEXT_LINK}>
            GitHub repository
          </a>
          .
        </p>
      </section>
    </div>
  );
}
