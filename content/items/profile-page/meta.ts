import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "profile-page",
  title: "Profile Page",
  description:
    "One person's page inside your product. A cover drawn with theme tokens sits above a large avatar, the name, role, handle and a line of details (where they are based, a website, when they joined). An About column holds the bio and a grid of counts; two tabs hold a field log grouped by period and the things the person keeps, each card with a Follow toggle that counts. Edit details slides a form in from the right; when the save lands the header and About column update on the spot, and a brief tint marks each value that is new. Share puts the public link on the clipboard, and the button keeps its width while it confirms.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Letting someone fix their name, role or bio without leaving the page", "Showing what a contributor has been doing lately, grouped by week", "The page a directory row or an @mention opens", "Teammates' pages that others can follow but not change"],
  examples: [
    { title: "Profile Page", controls: ["Demo", "Start over"], registry: ["profile-page", "button"] },
    { title: "Visitor view and save errors", controls: ["Viewer", "Owner / Save fails / Visitor", "Last onSave"], registry: ["profile-page", "segmented-control"] },
  ],
  registry: ["profile-page"],
  props: [
    {
      rows: [
        { name: "profile", type: "ProfileDetails", default: "a river hydrologist", description: "{ name, role, base, link, bio, handle, since, avatarSrc? }. link is a bare host and path; https is added for the anchor. A new object resets the page to it." },
        { name: "stats", type: "{ id; label; value: number }[]", default: "four counts", description: "Counts in a two-column grid under the bio, formatted with thousands separators. An empty array hides the grid." },
        { name: "log", type: "ProfileLogEntry[]", default: "six entries", description: "{ id, kind, text, subject, detail?, when, group }. kind (reading, note, calibrated, flagged, followed) picks the icon and tone; neighbouring entries with the same group share a heading." },
        { name: "stations", type: "ProfileStation[]", default: "three stations", description: "Cards for what the person keeps: { id, name, river, summary, access, crew, updated, followers, followed? }. river is the place line under the name; crew holds initials." },
        { name: "tab / defaultTab / onTabChange", type: '"log" | "stations"', default: '"log"', description: "Controlled or uncontrolled tab." },
        { name: "onSave", type: "(next: ProfileDetails) => void | Promise<void>", description: "Gets the trimmed values. Until its promise settles the button reads Saving…; a rejection puts its message at the top of the form, where nothing typed is lost. No handler means a short pretend save." },
        { name: "onFollowChange", type: "(stationId, followed) => void", description: "Fires on every Follow press. The toggle and its count survive tab switches." },
        { name: "shareUrl", type: "string", default: "https://<link>", description: "What Share copies." },
        { name: "editable", type: "boolean", default: "true", description: "false hides the edit button, for pages viewed by anyone but their owner." },
        { name: "className", type: "string", description: "Class on the root section (up to 960px wide)." },
        { name: "Helpers", type: "functions", description: "profileProblems(draft) returns the validation messages by field, so a server can check the same rules." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of profile, stats, log or stations is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Pressing Return in Name, Role, Based in or Website submits; in Bio it starts a new line. Escape, Cancel or a backdrop click drop what was typed and give focus back to Edit details",
    "A save attempt with problems shows each message under its field and moves focus to the first one; a name is required and the website must look like an address",
    "The bio counts down from 240 characters and turns red past the limit",
    "While saving, the button reads Saving… and further presses are ignored; closing the form mid-save discards that save's result",
    "Fields that changed glow once on the page; a save with no changes says so in the status line",
    "Two columns from 768px of card width, stacked below; station cards pair up from 672px; at 390px nothing scrolls sideways and long names, roles and places wrap",
  ],
  states: [
    { state: "Tab switch", moves: "Underline slides; the panel fades up", timing: "220ms" },
    { state: "Edit form", moves: "Slides in from the right over a scrim", timing: "sheet spring" },
    { state: "Saving", moves: "Save reads Saving…", timing: "until onSave settles" },
    { state: "Saved", moves: "Changed fields glow with the primary tint and fade", timing: "1.6s" },
    { state: "Save failed", moves: "Message at the top of the form; typed values kept", timing: "static" },
    { state: "Follow", moves: "Eye fills with a small spring pop; count moves by one", timing: "320ms" },
    { state: "Share", moves: "Check and Copied, or a warning and Retry, at the same width", timing: "2.4s" },
    { state: "Reduced motion", moves: "No pop or fade-up; the glow and every state change stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings Layout", note: "Its profile section is the account form behind this page." },
    { slug: "avatar", title: "Avatar", note: "Pass avatarSrc for a photo; initials are drawn without one." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The page is a section named by the person's name. Tabs follow the tabs pattern with arrow keys, and each tab names its count. Edit details opens a native modal dialog, titled Your details; the caret lands in Name, and when the dialog goes away Edit details has focus again.",
        "When a save is refused, the first bad field gets focus after its message renders, so a screen reader reads both together; the message is wired as the field's description and the field reports itself invalid. A refusal from onSave is spoken right away. A polite status line says how many fields a save changed. Each Follow toggle is a pressed or unpressed button whose name carries the station and how many people follow it; Share reports the result in a status region.",
      ],
    },
  ],
  whenToUse: ["Someone should edit their own details where they read them, not in a separate settings screen.", "Read-only pages for teammates or creators, with editable turned off."],
  whenNotToUse: [
    "Listing a whole team or searching for people: this block shows one person.",
    "Passwords, sessions, invoices and other account controls: [Settings Layout](/docs/settings-layout) covers those.",
  ],
};

export default meta;
