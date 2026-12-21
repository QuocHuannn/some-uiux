import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "auth-card",
  title: "Auth",
  description: "Sign-in and sign-up pages: an email card that sends a code, a magic link or both, or asks for a password once it knows who you are, with OAuth buttons, resend and rate-limit countdowns, and a page layout around it (centered, split with a brand panel, or immersive with a frosted card over a full-bleed photo). No auth library inside: wire it to Better Auth, Auth.js, Supabase or your own API.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Sign in to a console",
    "Sign-in and sign-up page",
    "Login page",
    "Create an account",
    "Email code login",
    "Magic link step",
    "Email-first password sign-in",
    "Full-bleed photo login page",
    "OAuth buttons",
    "Company single sign-on by email domain"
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
    },
    {
      title: "Immersive page",
      controls: [
        "Backdrop",
        "Drawn scene Photo",
        "Sending",
        "Succeeds Rate limited"
      ],
      registry: [
        "auth-page",
        "auth-card"
      ],
    },
    {
      title: "Single sign-on by domain",
      controls: [
        "Address",
        "SSO only SSO or password No SSO"
      ],
      registry: [
        "auth-card"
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
          type: "\"code\" | \"link\" | \"both\" | \"password\"",
          default: "\"code\"",
          description: "code: a 6-digit OtpInput step. link: a Check your inbox step where a letter drops into an envelope that folds shut, with an Open Gmail/Outlook shortcut for known domains. both: the code step says a link was sent too. password: Continue calls onLookup and a password step follows, headed by the account's name and a chip to change the email. linkSent still works as both."
        },
        {
          name: "onLookup",
          type: "(email) => Promise<{ ok: true, account?: { name?, avatar? }, sso?: { name, detail?, allowPassword? } } | AuthResult>",
          description: "Password delivery (sign-in only; mode is ignored): find the account behind the email. For privacy resolve { ok: true } with no account for unknown addresses, so the card shows the neutral password step, and return the name and photo only for a remembered device. Resolve sso for a domain that signs in through its company's identity provider: a single sign-on step replaces the password step. Left out, the password step shows the email alone."
        },
        {
          name: "onSso",
          type: "(email, sso) => Promise<AuthResult | void>",
          description: "Start the identity provider's redirect from the single sign-on step's Continue button. The button spins until the page navigates; resolve an error to show it above the button. With sso.allowPassword and onPassword, a Use a password instead link leads to the password step; leave allowPassword out when the domain enforces single sign-on."
        },
        {
          name: "onPassword / onForgotPassword",
          type: "(email, password) => Promise<AuthResult> / (email) => Promise<AuthResult>",
          description: "Password delivery: check the password (on ok the card stays loading while you navigate; a wrong one is selected for retyping), and send a reset link from the Forgot password? link beside the label, which then counts down resendAfterS before it can send again."
        },
        {
          name: "passwordHint",
          type: "ReactNode",
          description: "A line under the password field while there is no error, such as the password rules."
        },
        {
          name: "onSendCode",
          type: "(email, { mode, name? }) => Promise<AuthResult>",
          description: "Optional in the type because delivery \"password\" sends nothing, but required for code, link and both: without it Continue does nothing. Send the code or link. Resolve { ok: false, kind: \"rate-limit\", retryAfterS } to lock the form with a countdown."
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
          description: "Every field is labelled; step changes are announced; the code step focuses the first digit, the link step its heading and the password step its field. Change on the account chip returns focus to the email field."
        }
      ]
    },
    {
      title: "Auth page",
      rows: [
        {
          name: "variant",
          type: "\"centered\" | \"split\" | \"immersive\"",
          default: "\"centered\"",
          description: "centered: logo, card and links. split: a brand panel beside the form from lg up. immersive: a photo fills the page under the card, with the logo, top-right and footer in white on soft scrims."
        },
        {
          name: "backdrop",
          type: "{ src, srcDark?, alt?, position? } | ReactNode",
          default: "a drawn dusk scene",
          description: "Immersive only. A photo is decorative unless you pass alt, and is dimmed a little in dark mode without srcDark. Any node (a Backgrounds block) works too."
        },
        {
          name: "authGlassClass",
          type: "string",
          description: "Give it to the AuthCard on an immersive page: a translucent card with a backdrop blur and a deep shadow, solid where backdrop-filter is missing."
        },
        {
          name: "aside / logo / topRight / footer / fill",
          type: "AuthPageAside / ReactNode / \"screen\" | \"parent\"",
          description: "The split panel's content; the top row and footer; full viewport height with a <main> landmark, or the parent's height without one."
        }
      ]
    }
  ],
  handles: [
    "Slides each step in from the side it lies on, a fade only with reduced motion",
    "Seals the magic link in an envelope once it is sent: the letter drops in and the flap folds shut, drawn sealed with reduced motion",
    "Looks the account up before asking for a password, so people see the name and photo they are signing in as",
    "Keeps the email and password fields focusable while a request runs, so a failure hands focus straight back for the fix",
    "Pairs the hidden username with the password field for password managers",
    "Routes a company email to its identity provider: a single sign-on step names the provider, keeps the email chip to change it, and offers a password only when the domain allows one"
  ],
  states: [
    { state: "Step change", moves: "The new step fades in with a 12px slide from its side", timing: "180ms ease-out; 120ms fade with reduced motion" },
    { state: "Link sent", moves: "The letter drops into the envelope, then the flap folds shut", timing: "280ms, then 420ms" },
    { state: "Reset link sent", moves: "The Forgot password? link counts down and a green line names the address", timing: "1s ticks" }
  ],
  worksWith: [],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "The password step can tell whoever types an email whether an account exists and whose it is (a greeting with a name, an error for unknown addresses). The code and link deliveries never do. Unless your product already shows that, resolve onLookup with { ok: true } and no account for every address you do not recognise, show the account only on a device that signed in before, and answer a wrong password and an unknown account with the same message. Rate-limit lookups and password checks on the server; the card shows a rate-limit error with its countdown.",
      ],
    },
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
