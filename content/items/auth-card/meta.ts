import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "auth-card",
  title: "Auth",
  description: "Sign-in and sign-up pages: an email card that sends a code, a magic link or both, with OAuth buttons, resend and rate-limit countdowns, and a page layout around it (centered, or split with a brand panel). No auth library inside: wire it to Better Auth, Auth.js, Supabase or your own API.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Sign in to a console",
    "Sign-in and sign-up page",
    "Login page",
    "Create an account",
    "Email code login",
    "Magic link step",
    "OAuth buttons"
  ],
  examples: [
    {
      title: "Auth card",
      controls: [
        "Mode",
        "Sign in Sign up",
        "Delivery",
        "Code Magic link Link + code",
        "OAuth"
      ],
      registry: [
        "auth-card"
      ],
    },
    {
      title: "Auth page",
      controls: [
        "Layout",
        "Split Centered"
      ],
      registry: [
        "auth-page"
      ],
    }
  ],
  registry: [
    "auth-card",
    "auth-page"
  ],
  props: [
    {
      title: "Auth card",
      rows: [
        {
          name: "mode / onModeChange",
          type: "\"sign-in\" | \"sign-up\" / (mode) => void",
          default: "\"sign-in\"",
          description: "Sign-up adds an optional Name field, the Create account button and `terms`. onModeChange shows the switch link under the card."
        },
        {
          name: "delivery",
          type: "\"code\" | \"link\" | \"both\"",
          default: "\"code\"",
          description: "code: a 6-digit OtpInput step. link: a Check your inbox step with an Open Gmail/Outlook shortcut for known domains. both: the code step says a link was sent too. linkSent still works as both."
        },
        {
          name: "onSendCode",
          type: "(email, { mode, name? }) => Promise<AuthResult>",
          description: "Send the code or link. Resolve { ok: false, kind: \"rate-limit\", retryAfterS } to lock the form with a countdown."
        },
        {
          name: "onVerify",
          type: "(email, code) => Promise<AuthResult>",
          description: "Check the code. On { ok: true } navigate away; the card keeps its loading state meanwhile. A wrong code clears the input and shows the error."
        },
        {
          name: "providers",
          type: "(\"github\" | \"google\" | \"microsoft\" | \"apple\" | { id, label, icon? })[]",
          default: "[]",
          description: "OAuth buttons above the email form, with brand marks for the built-ins. Built-ins call onSocial, objects call onProvider."
        },
        {
          name: "onSocial / onProvider",
          type: "(provider) => Promise<AuthResult | void>",
          description: "Start the redirect. Resolve an error to show it on the card; the button spins until then."
        },
        {
          name: "codeLength / codeTtlMinutes / resendAfterS",
          type: "number",
          default: "6 / 10 / 30",
          description: "The code size, the expiry in the copy, and the resend cooldown."
        },
        {
          name: "initialError / onSent / terms / footer",
          type: "string / (email) => void / ReactNode / ReactNode",
          description: "An error from a failed link that sent the user back; a hook after sending (e.g. a dev mail panel); the sign-up terms line; small print."
        },
        {
          name: "a11y",
          type: "labels, live region, focus",
          description: "Every field is labelled; step changes are announced; the code step focuses the first digit and the link step focuses its heading."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
