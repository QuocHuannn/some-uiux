import { TEXT_LINK } from "@/components/landing/section";
import { ISSUES_URL, SUPPORT_EMAIL } from "@/lib/site";

const H3 = "text-[15px] font-semibold";
const P = "text-[14.5px] leading-6 text-muted-foreground";
const LIST = "flex list-disc flex-col gap-2 pl-5 text-[14.5px] leading-6 text-muted-foreground marker:text-muted-foreground/60";

/** What signing in stores and why: the body of /privacy, also shown under the account panel on /account. */
export function PrivacyPolicy() {
  return (
    <>
      <p className={P}>
        Previews, the docs, the CLI registry and the GitHub repository need no account. Nor do the commands and the prompts. An account is only asked for when you open an item&apos;s code, or copy its code or Markdown, on this site, so we can see which parts of the kit people use and keep improving them.
      </p>
      <h3 className={H3}>What we keep</h3>
      <ul className={LIST}>
        <li>Your email address, and the name and picture Google or GitHub share when you sign in with them.</li>
        <li>Which method you signed in with and when, your active sessions, and what Google or GitHub hand over to link the two accounts: your account ID there and the access tokens of that sign-in. We use the tokens for nothing else.</li>
        <li>What you copy while signed in: the item or style kit (for example dot-ripple) and the kind of copy (source, prompt, command, Markdown), with the time.</li>
        <li>Whether the GitHub star prompt was shown to you and whether you clicked it.</li>
        <li>If a maintainer changes or removes an account, a log of that with its email address. This log stays when the account is gone.</li>
      </ul>
      <h3 className={H3}>What we count without a name</h3>
      <ul className={LIST}>
        <li>Pages count anonymous visits: which item or style kit, which day, how many, and the kind of page that led there (for example the home page, or another site). No cookie, no account, no IP address is stored.</li>
        <li>In the same way we count how often an install command or a prompt is copied, a copy stops at the sign-in, a kit is shared, reported or asked for, a kit&apos;s files are downloaded (by a browser, a tool or an AI agent), and on which kind of page a new account was made. These are daily totals and cannot be traced back to you.</li>
        <li>If your browser sends the Global Privacy Control signal, none of this is counted.</li>
      </ul>
      <h3 className={H3}>Google sign-in</h3>
      <ul className={LIST}>
        <li>When you choose Continue with Google, we ask Google only for your name, email address and profile picture (the openid, email and profile scopes). We get no access to your Gmail, Drive, contacts or any other Google data.</li>
        <li>We use them only to create and show your account, and to let the site&apos;s maintainers see who signed in. They are not shared with anyone, used for ads, or used to train AI models.</li>
        <li>Deleting your account removes them. You can also remove some-uiux at any time from your Google Account under Security, Third-party apps and services.</li>
      </ul>
      <h3 className={H3}>What we don&apos;t</h3>
      <ul className={LIST}>
        <li>No third-party analytics, ads or tracking pixels.</li>
        <li>No IP addresses or browser details stored with your account. To slow down abuse, sign-in requests are counted under a salted one-way hash of your IP address, which is deleted within a day. The counts above use such a hash only to stop floods and to count one download once, and it is gone within minutes.</li>
        <li>We never sell or share this data. Only the site&apos;s maintainers can see it.</li>
      </ul>
      <h3 className={H3}>Cookies and email</h3>
      <ul className={LIST}>
        <li>When you sign in: one first-party session cookie (HttpOnly, Secure, SameSite=Lax), plus a signed copy of the session that expires after five minutes and saves a database read.</li>
        <li>Cloudflare, which delivers this site, may set a security cookie of its own (cf_clearance) to tell people from bots. We do not read it. No other cookies.</li>
        <li>Your browser&apos;s own storage remembers what you saved, the pages you opened last, your theme and package manager, and which pages this tab has already counted, so a reload is not counted twice. None of it leaves your browser.</li>
        <li>The only email we send is the sign-in link you ask for; replies to it reach {SUPPORT_EMAIL}.</li>
      </ul>
      <p className={P}>
        You can delete your account from the{" "}
        <a href="/account" className={TEXT_LINK}>
          account page
        </a>{" "}
        at any time: it removes your sessions, linked sign-ins and every recorded copy. Questions? Write to{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} className={TEXT_LINK}>
          {SUPPORT_EMAIL}
        </a>{" "}
        or open an issue on the{" "}
        <a href={ISSUES_URL} className={TEXT_LINK}>
          GitHub repository
        </a>
        .
      </p>
    </>
  );
}
