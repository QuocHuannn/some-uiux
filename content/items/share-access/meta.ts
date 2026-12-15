import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "share-access",
  title: "Share Access",
  description:
    "Decide who may open one file, board or project, and how much they may do. Addresses typed into the field turn into chips (a bad one is flagged with the reason), known colleagues are suggested as you type, every person's permission lives in a small menu, a removal can be undone, and the public link has its own switch, permission and copy button. Each change animates where it happens and is read out to screen readers.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "The Share button of a document, board, dataset or project",
    "Bringing colleagues into one file by address, with names offered from your team list",
    "Changing who can edit, comment or only view, next to link sharing",
  ],
  examples: [
    { title: "Share Access", controls: ["Next invite", "Succeeds Fails", "Link sharing", "Invite only Anyone holding the link"], registry: ["share-access"] },
    { title: "From a Share button", controls: [], registry: ["share-access", "button"] },
    { title: "Many people and long names", controls: [], registry: ["share-access"] },
  ],
  registry: ["share-access"],
  props: [
    {
      rows: [
        { name: "title", type: "string", default: '"this file"', description: "Name of the shared object, shown in the heading and used in the field's accessible label." },
        { name: "members / defaultMembers / onMembersChange", type: "ShareAccessMember[] / (members) => void", description: "Current collaborators, each { id, email, name?, src?, role, pending? } with role one of owner, editor, commenter or viewer. onMembersChange receives the complete updated array whenever anyone is invited, re-roled, removed or restored." },
        { name: "access / defaultAccess / onAccessChange", type: '"restricted" | "link"', default: '"restricted"', description: "Invite-only, or open to anyone holding the link." },
        { name: "linkRole / defaultLinkRole / onLinkRoleChange", type: '"editor" | "commenter" | "viewer"', default: '"viewer"', description: "Permission granted through the public link. Its menu shows up next to general access once the link is open." },
        { name: "directory", type: "{ email, name?, src? }[]", default: "[]", description: "Colleagues to suggest. A query hits the beginning of a first name, last name or address; people already in the list or in the field are skipped, and typing someone's full name picks them." },
        { name: "defaultInviteRole", type: '"editor" | "commenter" | "viewer"', default: '"editor"', description: "Permission the invite row starts on." },
        { name: "onInvite", type: "(people, role) => void | Promise", description: "Gets the chipped contacts and the chosen permission when Invite is pressed. Return a promise and the button reads Sending until it settles; on rejection the chips stay and its message appears under the field; on success the people are appended with a Pending tag." },
        { name: "link / onCopyLink", type: "string / (link) => void", description: "URL for the copy button (no link, no button) and a callback after it reached the clipboard." },
        { name: "selfId", type: "string", description: "Id of the signed-in member, tagged (you) and never offered Remove access." },
        { name: "onDone", type: "() => void", description: "Adds a Done button, for instance to close whatever surface holds the panel." },
        { name: "visibleRows / className", type: "number / string", default: "5", description: "How many people show before the list scrolls; class on the panel." },
      ],
    },
  ],
  handles: [
    "Enter, comma, semicolon or Tab turn what you typed into a chip, and Space does too once it contains an @; a pasted list (commas, new lines, Name <address>) becomes several chips at once",
    "An invalid address, or someone who already has access, is a red chip with an icon and a reason under the field; Invite asks you to fix or remove it first, and pressing an invalid chip puts it back in the field to edit",
    "Backspace in an empty field marks the last chip, a second press removes it (an invalid one returns to the field)",
    "Suggestions are a real combobox: arrows move, Enter picks, Escape clears the text and closes them",
    "A failed invite keeps the chips and explains why; a sent one slides the people into the list as Pending with a short tint",
    "Removing someone folds their row away and offers Undo, which puts them back at the same place; focus goes to Undo, then back to the restored row",
    "Role labels crossfade while the trigger's width glides, so the chevron never jumps; the count of people rolls",
    "The copy button holds one width whether it says Copy link, Link copied or Couldn’t copy, so nothing beside it shifts",
    "Many people scroll inside the list; long names and addresses truncate with the full value on hover",
    "Every change is announced in a polite live region",
  ],
  states: [
    { state: "Chip added", moves: "Pops in from 85%", timing: "180ms" },
    { state: "Suggestions", moves: "Fade in 6px under the field", timing: "120ms" },
    { state: "Problem / invite row", moves: "Unfold in height", timing: "glide" },
    { state: "Person added", moves: "Row unfolds and slides in, then a tint fades", timing: "glide, 600ms tint" },
    { state: "Person removed", moves: "Row folds to nothing, the Undo bar unfolds below", timing: "240ms; glide" },
    { state: "Role change", moves: "Label settles 4px, the trigger's width glides", timing: "180ms; 300ms" },
    { state: "Link access", moves: "Lock and globe swap with a pop; the link role menu slides in; the line settles", timing: "180ms" },
    { state: "Copy link", moves: "Labels crossfade in place, back after 1.8s", timing: "120ms" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "invite-members", title: "Invite Members", note: "Inviting people to a whole workspace, with per-row roles, an invite link with expiry and pending invites." },
    { slug: "copy-button", title: "Copy Button", note: "A lone public URL with nobody to manage." },
    { slug: "tags-input", title: "Tags Input", note: "Free text values as chips without people or roles." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "In the field, Enter picks the highlighted suggestion or chips the text; with chips waiting and the field empty it sends the invite. Comma, semicolon and Tab chip the text as well, and Arrow Up/Down walk the suggestions. Backspace on an empty field selects the last chip first and deletes it on the second press, while Escape wipes the text and hides the list. A role trigger opens with Enter or Space; arrows move, Enter chooses, a letter jumps to a matching option, and Escape shuts the menu with focus back on its trigger.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The panel is a labelled section whose heading carries the shared object's name. The input behaves as a combobox: it says whether its listbox is open, which list it controls and which suggestion is active. When something is wrong the input is marked invalid and points at the message through aria-describedby, and bad chips show an icon besides the colour. Every chip's delete button and every permission trigger include the person's name, and the trigger also says the current permission (for example “Role for Theo Lindqvist: Editor”). Permission menus use radio items, so assistive tech hears which option is ticked. A polite live region reports chips, invites, permission changes, removals, restores, link changes and copies.",
      ],
    },
    {
      title: "Persisting changes",
      paragraphs: [
        "Keep members in your own state and save on every call: the panel always passes the whole new array, so an optimistic update makes rows land at once. Reject the promise from onInvite to keep the chips for a retry. Owners cannot be edited or removed from this panel.",
      ],
    },
  ],
  whenToUse: [
    "Controlling who can open one object and what each person can do, with link sharing in the same place.",
    "Bringing people into a single document or project by address, picking from known colleagues.",
  ],
  whenNotToUse: [
    "Inviting people to a whole workspace with seats, an expiring invite link and pending invites: use [Invite Members](/docs/invite-members).",
    "Nothing to manage but one public URL: use [Copy Button](/docs/copy-button).",
    "Organisations with hundreds of members and groups: use a settings page with a data table.",
  ],
};

export default meta;
