import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "forgot-password",
  title: "Forgot Password",
  description:
    "The password reset flow in one card: ask for the email, say a link is on its way without revealing whether the account exists, then choose a new password with a strength meter and a confirm field. Resend and rate-limit countdowns, an expired-link state, callbacks only.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Forgot password page", "Reset password from an emailed link", "Expired reset link", "Rate-limited reset requests"],
  examples: [{ title: "Forgot password", controls: ["Step", "Request Sent Reset Done", "Reset link", "Valid Expired"], registry: ["forgot-password"] }],
  registry: ["forgot-password"],
  props: [
    {
      rows: [
        { name: "onRequest", type: "(email) => Promise<AuthResult>", description: "Send the reset link. Resolve { ok: true } whether or not the account exists, so the form never tells an attacker which addresses are registered. { ok: false, kind: \"rate-limit\", retryAfterS } locks the button with a countdown." },
        { name: "onReset", type: "(password) => Promise<AuthResult>", description: "Save the new password; the app reads the token from the link. kind \"expired\" shows the error with a Request a new link button and disables the fields." },
        { name: "step / defaultStep / onStepChange", type: "\"request\" | \"sent\" | \"reset\" | \"done\"", default: "\"request\"", description: "Uncontrolled by default. Open the page from the emailed link with defaultStep \"reset\". Errors clear when the step changes." },
        { name: "rules / userInputs", type: "PasswordRule[] / string[]", default: "passwordRules()", description: "The checklist the new password must pass (12+ characters, mixed case, a number, not common, not personal), and the name and email the meter checks against." },
        { name: "initialError", type: "string", description: "An error on the first step shown, e.g. an expired link with defaultStep \"reset\"." },
        { name: "signInHref / onBackToSignIn", type: "string / () => void", description: "The Back to sign in link (or button) under each step and the Continue to sign in action on done. Neither: no way back is drawn." },
        { name: "linkTtlMinutes / resendAfterS", type: "number", default: "30 / 30", description: "The expiry named in the copy and the resend cooldown." },
        { name: "defaultEmail / footer / className", type: "string / ReactNode / string", description: "Prefill the address, small print under the card, classes on the card (authSplitFormClass flattens it inside Auth Split)." },
      ],
    },
  ],
  handles: [
    "Validates the email before sending and keeps a rate-limit countdown on the button.",
    "Words the sent step as \"if an account exists\", so the flow never confirms an address.",
    "Offers the webmail shortcut for known providers and a resend link with a countdown.",
    "Scores the new password with Password Strength, checks it against the rules, and fills both fields from Generate.",
    "Checks that the confirmation matches on blur and on submit.",
    "Moves focus to the new step's heading after each step change, and announces sends and the final update.",
  ],
  states: [
    { state: "Sending", moves: "The button spins and reads Sending link; the field is disabled", timing: "until onRequest settles" },
    { state: "Rate limited", moves: "The error reads Try again in 45s and the button stays disabled until the countdown ends", timing: "1s ticks" },
    { state: "Expired link", moves: "A red notice with Request a new link; the password fields and Update are disabled", timing: "none" },
    { state: "Done", moves: "A check icon, Password updated, and Continue to sign in", timing: "none" },
  ],
  worksWith: [
    { slug: "auth-card", title: "Auth", note: "Shares AuthResult and the helpers, and links back to it." },
    { slug: "password-strength", title: "Password Strength", note: "The meter, checklist and Generate on the reset step." },
    { slug: "auth-split", title: "Auth Split", note: "Put the card on one half of a split page, flattened with authSplitFormClass." },
  ],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "Resolve onRequest with { ok: true } for unknown addresses too, and keep the reset token single-use and short-lived on the server. The card names linkTtlMinutes in the copy so users know the link expires.",
      ],
    },
  ],
  whenToUse: ["A password-based product that needs its reset flow: request, inbox, new password, done.", "A reset link landing page, with defaultStep \"reset\"."],
  whenNotToUse: ["Passwordless sign-in by code or magic link: there is nothing to reset, use [Auth](/docs/auth-card).", "Changing a password while signed in: use the Security page of [Settings](/docs/settings-layout)."],
};

export default meta;
