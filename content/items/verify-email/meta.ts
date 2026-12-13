import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "verify-email",
  title: "Verify Email",
  description:
    "Confirm an address after sign-up, by a one-time code or by a link. The code is checked as soon as the last digit is in; wrong, expired and locked codes each say what to do next. Resend countdown, change email, and a verified state with a Continue action.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Email verification after sign-up", "Confirm a changed email address", "Verify by link with an I've clicked it check"],
  examples: [{ title: "Verify email", controls: ["Method", "Code Link", "Demo"], registry: ["verify-email"] }],
  registry: ["verify-email"],
  props: [
    {
      rows: [
        { name: "email", type: "string", description: "The address being confirmed, shown in the copy." },
        { name: "method", type: "\"code\" | \"link\"", default: "\"code\"", description: "code: an OtpInput that verifies when complete. link: an Open inbox shortcut for known providers and an I've clicked the link button." },
        { name: "onVerify", type: "(code) => Promise<AuthResult>", description: "Check a code. A wrong code shakes the input, clears it and shows your error (say how many tries are left). kind \"expired\" enables resend at once; kind \"locked\" disables the input until a resend." },
        { name: "onCheck", type: "() => Promise<AuthResult>", description: "Link method: ask the server whether the link was opened. Resolve an error while it was not." },
        { name: "onResend", type: "() => Promise<AuthResult>", description: "Send a new code or link. kind \"rate-limit\" with retryAfterS locks it with a countdown. A success shows \"A new code is on its way\"." },
        { name: "verified / onVerified", type: "boolean / () => void", description: "Controlled verified state, for when the app learns another way (the link opened in another tab), and a callback once verified." },
        { name: "continueHref / onContinue / continueLabel", type: "string / () => void / string", default: "\"Continue\"", description: "The action on the verified state." },
        { name: "onChangeEmail", type: "() => void", description: "Shows Change email; the app goes back to the form that set the address." },
        { name: "codeLength / ttlMinutes / resendAfterS / justSent", type: "number / number / number / boolean", default: "6 / 10 / 30 / true", description: "Code size, the expiry in the copy, the resend cooldown, and whether that cooldown starts at once (the first email was just sent)." },
      ],
    },
  ],
  handles: [
    "Verifies on the last digit with the OtpInput merge: the slots join into a pill that turns green with Verified, or shake and split back.",
    "Keeps the error under the code and clears it as soon as the user types again (except a lock, which stays until a resend).",
    "Runs one countdown for the resend cooldown and a rate limit.",
    "Moves focus to the verified heading when it appears and announces it.",
  ],
  states: [
    { state: "Checking", moves: "The slots merge into one pill with a spinner", timing: "until onVerify settles" },
    { state: "Wrong code", moves: "The pill shakes once, splits back empty, the first slot takes focus, the error stays", timing: "280ms" },
    { state: "Verified", moves: "The pill turns green with Verified, then the card shows Email verified", timing: "900ms hold" },
    { state: "Reduced motion", moves: "No shake or merge motion; the states change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "otp-input", title: "OTP Input", note: "The code field, with its merge, shake and verified pill." },
    { slug: "auth-card", title: "Auth", note: "Sign up there, then land here to confirm the address." },
    { slug: "auth-split", title: "Auth Split", note: "Keep the sign-up layout for this step." },
  ],
  notes: [],
  whenToUse: ["Right after sign-up, before the user gets into the product.", "When a signed-in user changes their email address."],
  whenNotToUse: ["Signing in with a code: the Auth card already has the code step.", "Two-factor codes from an authenticator app: they are not tied to an email address."],
};

export default meta;
