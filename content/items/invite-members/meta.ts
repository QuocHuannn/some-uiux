import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "invite-members",
  title: "Invite Members",
  description:
    "Invite people to a workspace on its own, as a card or a dialog: type or paste any number of addresses (a whole list from a mail client works), give each one its own role, share an invite link with its expiry, copy and reset, and resend or revoke pending invites. Callbacks only.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Invite teammates to a workspace", "Invite dialog behind a members table", "Shareable join link", "Pending invites with resend and revoke"],
  examples: [
    { title: "Invite people", controls: ["Send", "Succeeds Fails", "Seats", "5 seats Unlimited"], registry: ["invite-members"] },
    { title: "In a dialog", controls: [], registry: ["invite-members"] },
  ],
  registry: ["invite-members"],
  props: [
    {
      rows: [
        { name: "roles / defaultRole", type: "InviteRole[] / string", default: "last role", description: "The roles an invite can carry, most powerful first, each with an optional one-line description shown under the rows. New rows start on defaultRole." },
        { name: "onInvite", type: "(invites: { email, role }[]) => Promise<InviteResult>", description: "Send the invites. { ok: false, error } keeps the rows and shows the error; a thrown error reads as a network failure." },
        { name: "members", type: "string[]", description: "Addresses already in the workspace. Pasting one of them, or a pending address, is refused with a note." },
        { name: "pending / onResend / onRevoke", type: "PendingInvite[] / (invite) => Promise<InviteResult>", description: "The pending list with sent and expiry dates. Past expiresAt a row reads Expired. Each action spins on its own row." },
        { name: "link / onResetLink", type: "InviteLink | null / () => Promise<InviteLink | InviteResult>", description: "The shareable link ({ url, expiresAt?, role? }) with Copy and its expiry; the copy names the role a joiner gets, or says \"join the workspace\". Reset asks once more (the old link stops working) before calling onResetLink." },
        { name: "seatsLeft / maxPerSend", type: "number", default: "– / 50", description: "Refuse a send that needs more seats than are left, and cap the rows in one send." },
        { name: "expiryNote", type: "ReactNode", default: "\"Invites expire after 7 days.\"", description: "The line beside Send before anything is added: your invite policy." },
        { name: "now", type: "ISO string", description: "Fixed now for relative dates (hydration-safe demos and tests). Default the clock after mount." },
        { name: "title / description / className", type: "ReactNode / string", description: "Card heading and intro. title={null} drops the header." },
      ],
    },
    {
      title: "InviteMembersDialog",
      rows: [{ name: "open / onOpenChange", type: "boolean / (open) => void", description: "The same card in a Dialog, a bottom sheet below 640px. Takes every InviteMembers prop." }],
    },
  ],
  handles: [
    "Splits a paste on commas, semicolons, spaces and new lines, and reads “Name <a@b.co>” lists from a mail client.",
    "Keeps the addresses it couldn't add in the field with the reason: not an email, already a member or invited, over the send cap.",
    "Gives every address its own role, and sums up what each role may do under the rows.",
    "Backspace in an empty field pulls the last row back for editing; Enter on an empty field sends.",
    "Checks seats before sending, and keeps the rows if the send fails.",
    "Copies the link with a fallback that selects it when the clipboard is blocked; reset needs a second press.",
    "Announces sends, copies and row actions in polite live regions.",
  ],
  states: [
    { state: "Sending", moves: "The button spins and reads Sending; the field and rows are disabled", timing: "until onInvite settles" },
    { state: "Send failed", moves: "The footer turns red with the error; the rows stay", timing: "none" },
    { state: "Link expired", moves: "The link field turns red, Copy is disabled and the line asks for a reset", timing: "none" },
    { state: "Confirm reset", moves: "Reset link becomes a red Reset: old link stops working, with Cancel", timing: "until pressed or focus leaves" },
    { state: "Invite expired", moves: "The pending row reads Expired in amber; Resend renews it", timing: "none" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings", note: "The Team page lists members; open this dialog from its Invite button." },
    { slug: "roles-permissions", title: "Roles & Permissions", note: "Define what each role offered here may do." },
  ],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "Check roles on the server: the role picker offers what the inviter may grant, but only the server can enforce it. Make invite links single-workspace, revocable and short-lived, and rate-limit sends.",
      ],
    },
  ],
  whenToUse: ["An Invite button on a members page or in onboarding.", "Inviting a list of people at once with different roles."],
  whenNotToUse: ["Managing existing members' roles: use the Team page of [Settings](/docs/settings-layout).", "A consumer referral programme with rewards."],
};

export default meta;
