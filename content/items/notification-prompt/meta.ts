import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "notification-prompt",
  title: "Notification Prompt",
  description:
    "A soft ask before the browser's permission prompt: why notifications help, then Turn on or Not now. Only Turn on calls the browser, never page load. Confirms the answer in place, explains how to unblock a refusal, snoozes Not now for days and hands focus back when it closes.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Asking for push or browser notifications at a moment that makes sense, such as after someone follows a thread or starts an export",
    "Recovering people who blocked notifications earlier, with plain steps to undo it",
    "A compact row inside notification settings that turns the channel on in place",
  ],
  examples: [
    { title: "Notification prompt", controls: ["Browser answers", "Allow Block Close", "Start", "Not asked Blocked", "Layout", "Card Compact"], registry: ["notification-prompt", "button", "segmented-control"] },
    { title: "With the real browser prompt", controls: [], registry: ["notification-prompt"] },
  ],
  registry: ["notification-prompt"],
  props: [
    {
      rows: [
        { name: "labels", type: "Partial<NotificationPromptLabels>", description: "Title, description, button texts and the granted and blocked copy. Say what you will notify about, in your product's words." },
        { name: "icon", type: "ReactNode", default: "bell", description: "Icon in the tile while asking." },
        { name: "delay", type: "number", default: "0", description: "Milliseconds before it appears." },
        { name: "whenBlocked", type: "\"hint\" | \"hide\"", default: "\"hint\"", description: "When notifications are blocked, before or after asking: explain how to allow them, or stay hidden." },
        { name: "snoozeDays", type: "number", default: "7", description: "How long Not now (or Got it on the blocked hint) hides it, kept in localStorage. 0 only hides it until the page reloads." },
        { name: "storageKey", type: "string", default: "\"su-notification-prompt\"", description: "localStorage key for the snooze; use one per prompt if you have several." },
        { name: "compact", type: "boolean", default: "false", description: "One row with no description and no close button." },
        { name: "floating", type: "boolean", default: "false", description: "Pinned to the bottom of the viewport, clear of the safe area." },
        { name: "permission", type: "\"default\" | \"granted\" | \"denied\" | \"unsupported\"", description: "Force a state instead of reading the browser's, for demos, reviews and tests. Storage is ignored." },
        { name: "request", type: "() => Promise<NotificationPermission>", default: "Notification.requestPermission", description: "What Turn on calls. Swap it to subscribe to push in the same step, or to simulate an answer." },
        { name: "onResult / onDismiss / onClose", type: "callbacks", description: "The browser's answer; Not now or dismiss; any close. Move focus in onClose when focus arrived from nowhere." },
      ],
    },
  ],
  handles: [
    "It only reads the current permission on mount; the browser is asked only from the Turn on button, so the real prompt never appears uninvited",
    "Allowed already or unsupported (no Notification API, or a page not served over HTTPS): it renders nothing. Blocked: it says how to undo it instead of offering a button that cannot work",
    "Turn on shows a spinner and keeps focus; a yes confirms in place and closes after a moment, a block switches to the hint and focuses Got it, and a prompt closed unanswered keeps the ask",
    "Not now, the close button and Escape snooze it for snoozeDays; dismissing the blocked hint snoozes it too, so it does not come back on every visit",
    "When it closes with focus inside, focus goes back to the element it came from",
  ],
  states: [
    { state: "Appear", moves: "Fades and rises in", timing: "220ms" },
    { state: "Waiting for the browser", moves: "Spinner on Turn on; Not now disabled", timing: "until answered" },
    { state: "Allowed", moves: "Green check and confirmation, then closes", timing: "2.6s" },
    { state: "Blocked", moves: "Muted bell-off tile and the steps to allow", timing: "instant" },
    { state: "Close", moves: "Fades and drops out", timing: "220ms" },
    { state: "Reduced motion", moves: "Fades only", timing: "120ms" },
  ],
  worksWith: [
    { slug: "notification-preferences", title: "Notification Preferences", note: "The full channel-by-event settings it leads into." },
    { slug: "toast", title: "Toast", note: "Confirm later events once notifications are on." },
    { slug: "trial-banner", title: "Trial Banner", note: "Another quiet banner for a product nudge." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The prompt is a labelled complementary region; its buttons are native and Escape snoozes it. The outcome after Turn on is announced through a polite status, and focus is never dropped: it stays on the card for the confirmation, moves to Got it for the blocked hint, and returns to where it came from on close.",
      ],
    },
    {
      title: "Ask at the right moment",
      paragraphs: [
        "Browsers quietly block sites that ask on load, and a refused prompt is hard to undo. Show this after an action that makes notifications useful, keep the copy specific, and respect Not now.",
      ],
    },
  ],
  whenToUse: ["Before calling the browser's notification permission, to explain the value first and ask once."],
  whenNotToUse: [
    "Per-event, per-channel settings: use [Notification Preferences](/docs/notification-preferences).",
    "An agent asking to run a command or use a capability: use [Permission Grant](/docs/permission-grant).",
  ],
};

export default meta;
