import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reset-password",
  title: "Reset Password",
  description:
    "The page an emailed reset link opens: it checks the link, shows whose password is changing, takes the new one with a strength meter and a confirm field, offers to sign out every other device, and counts down to sign in. Expired, already-used and broken links each get their own screen with a way to ask for a new one.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Reset link landing page", "Expired or used reset link", "Sign out everywhere after a reset", "Set a new password"],
  examples: [{ title: "Reset password", controls: ["Link", "Checking Valid Expired Used Broken", "Save", "Succeeds Expires Fails"], registry: ["reset-password"] }],
  registry: ["reset-password"],
  props: [
    {
      rows: [
        { name: "link", type: "\"checking\" | \"valid\" | \"expired\" | \"used\" | \"invalid\"", description: "What the token turned out to be. Start on checking while the app looks it up; each dead state has its own copy." },
        { name: "account", type: "{ email, name? }", description: "Shown above the form so the user knows which account changes, and fed to the strength meter and password managers (a hidden username field)." },
        { name: "onSubmit", type: "(password, { signOutEverywhere }) => Promise<AuthResult>", description: "Save the password. kind \"expired\" moves to the expired screen; any other error shows above the form." },
        { name: "requestLinkHref / onRequestLink", type: "string / () => void", description: "Request a new link from a dead one. Neither: the button is hidden." },
        { name: "signInHref / onContinue / redirectAfterS", type: "string / () => void / number", default: "– / – / 10", description: "Where Done goes. The countdown calls onContinue (or follows signInHref) when it ends; Stay here pauses it. 0 turns it off." },
        { name: "defaultSignOutEverywhere", type: "boolean", default: "true", description: "Start with Sign out of all other devices ticked." },
        { name: "rules / userInputs / footer / className", type: "PasswordRule[] / string[] / ReactNode / string", description: "The checklist, extra personal words, small print and card classes." },
      ],
    },
  ],
  handles: [
    "Shows a skeleton with a status line while the link is checked.",
    "Explains expired, used and broken links differently, and leads each to a new link.",
    "Names the account, and gives password managers a username so they save the new password against it.",
    "Scores the password, fills both fields from Generate, and checks the confirm on blur and submit.",
    "Offers to sign out every other device, ticked by default, and says so on the done screen.",
    "Counts down to sign in with a pause, and moves focus to each new screen's heading.",
  ],
  states: [
    { state: "Checking", moves: "Pulsing placeholders and Checking your link…", timing: "until link changes" },
    { state: "Saving", moves: "The button spins and reads Saving; fields are disabled", timing: "until onSubmit settles" },
    { state: "Expired on save", moves: "The form gives way to the expired screen", timing: "none" },
    { state: "Done", moves: "A green check, the sign-out note and Taking you to sign in in 10s", timing: "1s ticks, pausable" },
  ],
  worksWith: [
    { slug: "forgot-password", title: "Forgot Password", note: "The first half: asking for the link. Its own reset step suits a single-page flow." },
    { slug: "password-strength", title: "Password Strength", note: "The meter, checklist and Generate." },
    { slug: "auth-split", title: "Auth Split", note: "Put the card on one half of a split page." },
  ],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "Check the token on the server before showing the form, make it single-use and short-lived, and end the other sessions when signOutEverywhere is true. Don't sign the user in automatically from a reset link unless your threat model allows it.",
      ],
    },
  ],
  whenToUse: ["A separate route for the link in the reset email.", "Admin-forced password resets with a link."],
  whenNotToUse: ["Asking for the link: use [Forgot Password](/docs/forgot-password).", "Changing a password while signed in: use the Security page of [Settings](/docs/settings-layout)."],
};

export default meta;
