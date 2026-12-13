import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "passkeys",
  title: "Passkeys",
  description:
    "The passkeys on an account: add one (name it, then follow the device prompt), see where each lives with when it was added and last used, rename it in place and remove it with a warning before the last way in goes. Empty, loading and unsupported-browser states. Callbacks only.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Security settings: passkeys", "Passwordless sign-in setup", "Hardware security keys"],
  examples: [{ title: "Passkeys", controls: ["State", "List Empty Loading Unsupported", "Device prompt", "Confirmed Cancelled"], registry: ["passkeys"] }],
  registry: ["passkeys"],
  props: [
    {
      rows: [
        { name: "passkeys", type: "Passkey[]", description: "{ id, name, createdAt, lastUsedAt?, kind?: \"synced\" | \"device\" | \"security-key\", device? }. Dates are ISO strings." },
        { name: "onAdd", type: "(name) => Promise<PasskeyResult>", description: "Run navigator.credentials.create() through your auth library. kind \"cancelled\" (or a thrown NotAllowedError) keeps the dialog open with Try again; InvalidStateError reads as already registered." },
        { name: "onRename / onRemove", type: "(id, name?) => Promise<PasskeyResult>", description: "Rename in place (Enter saves, Escape cancels) and remove after a confirm dialog. Without them the buttons are hidden." },
        { name: "supported", type: "boolean", default: "detected", description: "Whether the browser can make passkeys. Detected from PublicKeyCredential after mount; false shows a notice and disables Add." },
        { name: "passwordless", type: "boolean", default: "false", description: "The account has no other way in: removing the last passkey gets a red warning instead of an amber one." },
        { name: "lastPasskeyNote", type: "ReactNode", default: "\"You'll sign in with your password and two-factor code instead.\"", description: "The warning before the last passkey goes, on an account that isn't passwordless: say how this user will sign in." },
        { name: "suggestedName / max / loading / now", type: "string / number / boolean / ISO", description: "The name the add dialog proposes, the most passkeys an account may hold, placeholder rows while loading, and a fixed now for relative dates." },
      ],
    },
  ],
  handles: [
    "Names the passkey before the device prompt, and refuses a blank or duplicate name.",
    "Shows a waiting state while the device prompt is open, and ignores a late answer after Cancel.",
    "Reads the browser's NotAllowedError and InvalidStateError as cancelled and already registered.",
    "Says where each passkey lives (synced, device-bound, security key), when it was added and last used.",
    "Warns before the last passkey goes, more strongly on a passwordless account.",
    "Returns focus to the button that opened each dialog or editor, and announces adds and removals.",
  ],
  states: [
    { state: "Waiting for device", moves: "The dialog title asks to follow the prompt; Continue spins and reads Waiting", timing: "until onAdd settles" },
    { state: "Cancelled", moves: "The name field shows why nothing was saved; the button reads Try again", timing: "none" },
    { state: "Unsupported", moves: "An amber notice explains; Add is disabled", timing: "none" },
    { state: "Loading", moves: "Two pulsing placeholder rows (still under reduced motion)", timing: "until loading is false" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings", note: "Put it on the Security page next to the password and two-factor sections." },
    { slug: "auth-card", title: "Auth", note: "The sign-in side of the same accounts." },
  ],
  notes: [],
  whenToUse: ["Any product that offers passkey sign-in.", "Managing hardware security keys."],
  whenNotToUse: ["Signing in with a passkey: that's a button on the sign-in page, see [Auth](/docs/auth-card).", "Authenticator-app two-factor codes."],
};

export default meta;
