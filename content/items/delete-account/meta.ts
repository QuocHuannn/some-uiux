import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "delete-account",
  title: "Delete Account",
  description:
    "Leaving, in one card: what gets deleted and what is kept, anything to settle first, a data export, an optional reason survey, type-your-email to confirm, then a grace period with the date, the days left and Restore. Callbacks only.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Delete account flow", "Exit survey", "Export before leaving", "Grace period and restore"],
  examples: [{ title: "Delete account", controls: ["Step", "Review Reason Confirm Scheduled Restored", "Owns a workspace", "No Yes"], registry: ["delete-account"] }],
  registry: ["delete-account"],
  props: [
    {
      rows: [
        { name: "account", type: "{ email, name? }", description: "The email is what the user types to confirm." },
        { name: "deletes / keeps", type: "{ label, detail? }[] / ReactNode[]", description: "What goes, with counts, and what stays and why (invoices for tax law, posts in shared workspaces)." },
        { name: "blockers", type: "{ id, label, description?, action? }[]", description: "Things to settle first, each with an action such as Transfer ownership. While any are listed, Continue is disabled." },
        { name: "onExport", type: "() => Promise<{ ok, href? } | { ok: false, error }>", description: "Prepare an export. A href turns the button into Download; without one the copy says it will be emailed." },
        { name: "reasons", type: "{ value, label }[]", default: "DEFAULT_LEAVE_REASONS", description: "The survey options. [] skips the survey step." },
        { name: "onDelete", type: "({ reason?, feedback? }) => Promise<{ ok: true, scheduledFor } | { ok: false, error }>", description: "Schedule the deletion and resolve the ISO date it happens." },
        { name: "onRestore / onSignOut / onContinue", type: "() => Promise<DeleteResult> / () => void", description: "Restore during the grace period, sign out from it, and leave the restored screen." },
        { name: "step / defaultStep / onStepChange", type: "\"review\" | \"reason\" | \"confirm\" | \"scheduled\" | \"restored\"", default: "\"review\"", description: "Uncontrolled by default. Open on scheduled (with scheduledFor) when a user signs in during the grace period." },
        { name: "exportDescription / graceNote", type: "ReactNode", description: "What the export holds, and what happens during the grace period. Defaults describe agents, prompts and runs as JSON and CSV, and paused agents and schedules." },
        { name: "graceDays / scheduledFor / now", type: "number / ISO / ISO", default: "30", description: "The grace period for the copy and the days-left bar, the deletion date, and a fixed now." },
      ],
    },
  ],
  handles: [
    "Lists what goes and what stays before anything is asked.",
    "Stops the flow while something must be settled first, with the action next to it.",
    "Offers an export with preparing, ready and emailed states.",
    "Keeps the survey optional, with Skip.",
    "Enables Delete only when the email is typed (any case) and the box is ticked.",
    "Shows the deletion date and days left with Restore, and moves focus to each step's heading.",
  ],
  states: [
    { state: "Blocked", moves: "An amber box lists what to settle; Continue is disabled", timing: "none" },
    { state: "Exporting", moves: "Export data spins; the line reads Preparing your export", timing: "until onExport settles" },
    { state: "Deleting", moves: "Delete my account spins and reads Deleting", timing: "until onDelete settles" },
    { state: "Scheduled", moves: "An amber clock, the date, a days-left bar and Restore my account", timing: "none" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings", note: "Open this from the Danger zone row on the Profile page." },
    { slug: "auth-card", title: "Auth", note: "Signing in during the grace period lands on the scheduled step." },
  ],
  notes: [
    {
      title: "Data",
      paragraphs: [
        "Pause agents and schedules when the deletion is scheduled, delete on the server when the date passes, and email the user both when it is scheduled and a few days before it happens.",
      ],
    },
  ],
  whenToUse: ["Self-serve account deletion with a grace period.", "An exit survey that doesn't get in the way."],
  whenNotToUse: ["Removing a member from a workspace: use the Team page of [Settings](/docs/settings-layout).", "Cancelling a subscription while keeping the account."],
};

export default meta;
