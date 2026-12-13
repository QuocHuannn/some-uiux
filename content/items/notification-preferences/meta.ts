import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "notification-preferences",
  title: "Notification Preferences",
  description:
    "Events by channel (in-app, email, push, webhook) in collapsible groups with a box per group and channel, saved as you click. Channels that aren't ready set up in place: push asks for permission, a webhook takes a URL and sends a test. Pause everything for an hour, until morning or a week.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Notification settings that save instantly", "Webhook notifications", "Push permission setup", "Pause notifications"],
  examples: [{ title: "Notification preferences", controls: ["Saving", "Succeeds Fails"], registry: ["notification-preferences"] }],
  registry: ["notification-preferences"],
  props: [
    {
      rows: [
        { name: "channels", type: "NotifyChannel[]", description: "{ id, label, kind, status?: \"ready\" | \"setup\" | \"blocked\", target? }. A channel that isn't ready shows Set up (or Blocked) in its column head and its boxes are disabled." },
        { name: "events", type: "NotifyEvent[]", description: "{ id, label, description?, group, channels?, required? }. Rows group by `group`; required rows stay on with a lock badge." },
        { name: "defaultValue", type: "Record<eventId, channelId[]>", description: "The saved matrix. Changes apply at once." },
        { name: "onChange", type: "(change, next) => Promise<NotifyResult>", description: "Save one change: a cell, or every cell of a group column. { ok: false } puts those boxes back and shows why." },
        { name: "onSetup / onTestWebhook", type: "(channelId, url?) => Promise<NotifyResult> / (url) => Promise<NotifyResult>", description: "Set up a channel: called directly for push, after a URL dialog for a webhook. Resolve { ok: true, secret } for a webhook to show its signing secret once, with Copy, before the dialog closes. The dialog's Send test calls onTestWebhook." },
        { name: "pausedUntil / onPause", type: "ISO | null / (until | null) => Promise<NotifyResult>", description: "Pause all for an hour, until 8:00 tomorrow or a week, and Resume. Without onPause the menu is hidden." },
        { name: "pausedNote", type: "ReactNode", default: "\"Security alerts still come through.\" when an event is required", description: "The line after the paused time in the banner. null hides it." },
        { name: "defaultCollapsed / title / description / className", type: "string[] / ReactNode", description: "Groups that start closed, and the card heading." },
      ],
    },
  ],
  handles: [
    "Saves each change on its own and puts back only the cells of a failed save.",
    "Shows a mixed state on a group box when some of its events are on.",
    "Keeps required events on with a lock badge.",
    "Sets up push and webhook channels in place; checks the webhook is https, sends a test, and shows a returned signing secret once with Copy.",
    "Moves focus to the new channel's first box after setup, since the Set up button goes away.",
    "Pauses everything with a banner that says security alerts still come through.",
    "Scrolls the table inside its own frame on a phone, with a keyboard-focusable region.",
  ],
  states: [
    { state: "Saving", moves: "The footer reads Saving…, then Saved with what changed", timing: "until onChange settles" },
    { state: "Save failed", moves: "The boxes flip back; the footer turns red with the reason", timing: "none" },
    { state: "Needs setup", moves: "The column head shows Set up; its boxes are disabled", timing: "none" },
    { state: "Paused", moves: "An amber banner with the end time and Resume; the table dims", timing: "until resumed" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings", note: "Its Notifications page is the draft-and-Save version with digest and quiet hours." },
    { slug: "notification-center", title: "Notification Center", note: "Where the in-app column ends up." },
  ],
  notes: [],
  whenToUse: ["A settings page where each toggle should apply immediately.", "Products that send notifications to webhooks or push."],
  whenNotToUse: ["A settings page with one Save for everything, digests and quiet hours: use the Notifications page of [Settings](/docs/settings-layout)."],
};

export default meta;
