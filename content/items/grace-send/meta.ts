import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grace-send",
  title: "Grace Send",
  description:
    "A Send button with a change-of-mind window before anything leaves. Pressing it starts a short countdown on a draining ring; Cancel or Escape stops it with nothing sent, and Send now skips the wait. The window runs off one deadline, so re-renders and a throttled background tab cannot stretch or skip it, closing the tab mid-countdown asks first, a double press cannot cancel by accident, and unmounting mid-window still sends.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Announcements, newsletters and replies to customers that cannot be recalled",
    "Payout runs, transfers and other sends that move money",
    "An agent's outgoing message a person approved but may still want to stop",
  ],
  examples: [
    { title: "Grace Send", controls: ["Send result", "Succeeds Fails", "Window", "3s 5s 10s", "Hidden tab", "Sends on time Waits"], registry: ["grace-send"] },
    { title: "Payout run", controls: [], registry: ["grace-send"] },
  ],
  registry: ["grace-send"],
  props: [
    {
      rows: [
        { name: "onSend", type: "() => unknown", default: "required", description: "The send. Runs once, when the window ends or on Send now. A promise shows Sending…; a rejection shows the failure with nothing sent." },
        { name: "delay", type: "number", default: "5000", description: "Length of the window, ms." },
        { name: "children", type: "ReactNode", default: "plane + \"Send\"", description: "The idle label." },
        { name: "countdownLabel", type: "(seconds) => string", default: "Sending in {s}s", description: "Text beside the ring, e.g. `Sending to 214 in 4s`." },
        { name: "onCancel / onPhaseChange", type: "() => void / (phase) => void", description: "Cancelled (button, Escape or handle); each phase: idle, counting, pending, sent." },
        { name: "pauseWhenHidden", type: "boolean", default: "false", description: "Hold the window while the tab is hidden and resume on return. Off: it sends on time." },
        { name: "onUnmount", type: "\"send\" | \"cancel\"", default: "\"send\"", description: "What a running window does when the component unmounts. It is never dropped silently." },
        { name: "warnOnLeave", type: "boolean", default: "true", description: "Ask before a reload or tab close while counting or sending." },
        { name: "ref", type: "Ref<GraceSendHandle>", description: "start(), cancel() and sendNow(), for a composer shortcut such as Cmd/Ctrl+Enter or for cancelling when the draft is edited." },
        { name: "cancelLabel / sendNowLabel / pendingLabel / sentLabel / cancelledText / failedText / escapeHint", type: "string", description: "Every visible string." },
        { name: "resetAfter / size / disabled", type: "number / \"md\" | \"lg\" / boolean", default: "2000 / \"md\" / -", description: "How long Sent shows (0 keeps it), the height, and disabled while there is nothing to send." },
      ],
    },
  ],
  handles: [
    "One clock: a deadline from performance.now. The display ticks every 100ms; a parent re-render or a new onSend never restarts the window.",
    "Escape anywhere on the page cancels while counting, unless another handler already took the key.",
    "Presses on Cancel and Send now within 400ms of starting are ignored and a held Enter counts once, so a double press or a held key on Send cannot undo itself.",
    "Starting from the Send button moves focus to Cancel; Cancel, Send now and the end of the window put focus back on the Send button, which stays focusable while busy. Started from a shortcut elsewhere, focus is left alone.",
    "A failed send shows an alert that says nothing went out, and the button is ready to try again.",
    "Your content is never touched: clear the draft in onSend, once the send really went out.",
  ],
  states: [
    { state: "Counting", moves: "The button becomes the ring, seconds, Cancel and Send now; the ring drains with the clock", timing: "linear over the window, 100ms steps" },
    { state: "Sending", moves: "The button shows a spinner and a sweeping band", timing: "until onSend settles" },
    { state: "Sent", moves: "A check draws beside Sent", timing: "180ms; back to idle after 2s" },
    { state: "Reduced motion", moves: "The ring steps once a second; no sweep or draw", timing: "1s steps" },
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "Call the handle's start() from the composer's send shortcut." },
    { slug: "undo-toast", title: "Undo Toast", note: "For removals that can be put back after the fact; Grace Send is for sends that cannot." },
  ],
  notes: [
    {
      title: "Hidden tabs and unmounting",
      paragraphs: [
        "By default the window keeps running in a hidden tab and sends on time, because the person pressed Send. With `pauseWhenHidden` the remaining time is held until the tab is visible again.",
        "If the component unmounts during the window (the person navigates within your app), it sends at once; pass `onUnmount=\"cancel\"` to cancel instead. Closing or reloading the tab asks first.",
      ],
    },
  ],
  whenToUse: [
    "A send that cannot be recalled, where a few seconds to change your mind is cheaper than an apology.",
  ],
  whenNotToUse: [
    "A destructive action that needs a question first: use [Confirm Morph](/docs/confirm-morph), which can also count down after Confirm.",
    "Removing items you can restore later: use [Undo Toast](/docs/undo-toast).",
  ],
};

export default meta;
