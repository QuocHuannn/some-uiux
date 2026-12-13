import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "access-denied",
  title: "Access Denied",
  description:
    "The two \"you can't see this\" pages. 401: you're not signed in, so sign in and come right back. 403: who is signed in, a switch-account action, and a request-access flow with a role and a note that ends in a pending state you can withdraw. Same frame as Error Pages.",
  section: "Blocks",
  category: "Layout",
  usedFor: ["Session expired page", "Shared link opened without access", "Request access to a document or board", "Wrong account signed in"],
  examples: [{ title: "Access denied", controls: ["Status", "401 Sign in 403 No access", "Demo"], registry: ["access-denied"] }],
  registry: ["access-denied"],
  props: [
    {
      rows: [
        { name: "status", type: "401 | 403", description: "401: not signed in or the session ended. 403: signed in, but this account has no access." },
        { name: "resource", type: "ReactNode", description: "What they tried to open, named in the default copy (\"Q3 planning board is shared with specific people\")." },
        { name: "signInHref / onSignIn", type: "string / () => void", description: "401: the sign-in link (put the return URL in it) or button." },
        { name: "account / onSwitchAccount", type: "{ name, email, avatar? } / () => void", description: "403: the signed-in account and the Switch account action beside it." },
        { name: "onRequestAccess", type: "({ role?, message }) => Promise<AuthResult>", description: "403: shows Request access, which opens a small form. Resolve { ok: true } once filed; an error shows in the form." },
        { name: "roles / defaultRole", type: "{ value, label }[] / string", description: "Access levels to ask for, as a segmented choice. Leave empty to ask for plain access." },
        { name: "requested / onWithdrawRequest", type: "boolean / () => Promise<AuthResult | void>", description: "Start on the pending state (filed in an earlier visit), and offer Withdraw request on it." },
        { name: "approver", type: "ReactNode", default: "\"the owners\"", description: "Who decides, in the copy." },
        { name: "title / description / art / home", type: "ReactNode / ReactNode / ReactNode / { label?, href }", description: "Override the copy, the illustration (default: a locked page in the theme colours; null for none) and the way out." },
        { name: "fullHeight / as / className", type: "boolean / \"h1\" | \"h2\" / string", default: "true / \"h1\"", description: "From Error Pages: fill the viewport, and the heading level (h2 inside another page)." },
      ],
    },
  ],
  handles: [
    "Draws an open lock for 401 and a closed one for 403 in currentColor with the accent on the lock.",
    "Opens the request form in place with a height fold, focusing the note; Cancel closes it and returns focus to Request access.",
    "Files the request, then swaps the copy to Access requested with the chosen role and moves focus to the pending notice.",
    "Withdraws a pending request and goes back to the request button.",
    "Caps the note at 500 characters with the Textarea counter; the note grows with its text up to 160px, then scrolls.",
  ],
  states: [
    { state: "Request form opens", moves: "The form folds open under the account row", timing: "180ms, ease out" },
    { state: "Sending request", moves: "Send request spins; Cancel and the note are disabled", timing: "until onRequestAccess settles" },
    { state: "Pending", moves: "Title Access requested, a green notice, Withdraw request", timing: "none" },
    { state: "Reduced motion", moves: "The form appears at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "error-pages", title: "Error Pages", note: "The same frame for 404, 500 and Maintenance." },
    { slug: "auth-card", title: "Auth", note: "Where Sign in leads; send the user back to the page afterwards." },
    { slug: "app-shell", title: "App Shell", note: "Render it in the content area so the navigation stays." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pending notice is a status region and takes focus when it appears, so screen readers hear that the request went through. The role choice is a radio group with arrow keys.",
      ],
    },
  ],
  whenToUse: ["A shared link opened by someone who isn't on the share list.", "A session that ended while the user was away."],
  whenNotToUse: ["A page that does not exist: use the 404 in [Error Pages](/docs/error-pages).", "A feature not in the user's plan: show an upgrade prompt, not an access error."],
};

export default meta;
