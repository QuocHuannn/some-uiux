import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stream-status",
  title: "Stream Status",
  description: "One quiet line under a streaming reply that says what is happening to it: generating with Stop, stopped with Continue, cut off at the length limit, connection lost, reconnecting with a countdown, back online, or failed with Retry.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Stop and continue a reply", "Flaky networks and resumable streams", "Model errors and timeouts", "Replies cut at the token limit"],
  examples: [
    { title: "Stream Status", controls: [], registry: ["stream-status", "markdown-stream"] },
    { title: "Every state", controls: [], registry: ["stream-status"] }
  ],
  registry: ["stream-status"],
  props: [
    {
      rows: [
        { name: "status", type: "\"idle\" | \"streaming\" | \"stopped\" | \"length\" | \"dropped\" | \"reconnecting\" | \"resumed\" | \"error\"", description: "What is happening to the reply. idle renders nothing visible." },
        { name: "tokens", type: "number", description: "Output tokens so far, shown while streaming, stopped or cut off." },
        { name: "attempt / maxAttempts / retryAt", type: "number / number / epoch ms", description: "Reconnecting: \"attempt 2 of 5\" and a countdown to the next try." },
        { name: "resumedTokens", type: "number", description: "Back online: tokens picked up after the reconnect." },
        { name: "title / detail", type: "ReactNode", description: "Error headline and message; for stopped, detail says why (\"Stopped by you\")." },
        { name: "onStop / onContinue / onDiscard / onReconnect / onRetry", type: "() => void", description: "Each shows its button in the states where it applies." }
      ]
    }
  ],
  handles: [
    "Shows a breathing three-dot line with the token count and Stop while the reply streams.",
    "Offers Continue and Discard after a stop, and Continue when the reply hit the length limit.",
    "Says the connection dropped (the server keeps writing), counts down to the next reconnect attempt, then confirms it picked up where it left off.",
    "Turns into a red panel with a headline, the reason and Retry when the reply fails.",
    "Announces each state change once in a polite live region, without reading token counts or countdown ticks; errors are alerts."
  ],
  states: [
    { state: "State change", moves: "The new line fades up from 35%", timing: "180ms, ease out" },
    { state: "Streaming", moves: "Three dots breathe in turn", timing: "1.2s loop" },
    { state: "Reconnecting", moves: "Spinner turns, countdown ticks", timing: "per second" },
    { state: "Reduced motion", moves: "Dots and spinner stay still", timing: "0ms" }
  ],
  worksWith: [
    { slug: "markdown-stream", title: "Markdown Stream", note: "Put the status under the reply it describes." },
    { slug: "chat-thread", title: "Chat Thread", note: "Pass it in a ChatMessage's actions slot." },
    { slug: "regenerate-menu", title: "Regenerate Menu", note: "Offer it after an error for a retry with another model." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- One stable polite live region says \"Generating a reply\", \"Connection lost\", \"Reconnecting, attempt 2 of 5\" and so on, once per change.",
        "- The error panel is role=\"alert\" and its Retry is a real button.",
        "- State is never colour alone: each has an icon and words."
      ]
    }
  ],
  whenToUse: ["Under any reply that streams, so stops, drops and failures are explained in place."],
  whenNotToUse: ["The thinking steps before an answer: use [Thinking State](/docs/thinking-state)."]
};

export default meta;
