/** @registry part-of="settings-command" */
/**
 * The schema behind SettingsCommand (sample: Fieldwise, a fictional scheduling tool for repair crews) and the pure
 * parts: search ranking with match ranges, validation and the list of changed fields. No React.
 */

export type SettingValue = string | boolean;
export type SettingValues = Record<string, SettingValue>;

export interface SettingsGroup {
  id: string;
  label: string;
  /** One line under the group heading. */
  description?: string;
}

export interface SettingField {
  id: string;
  /** The group id it belongs to. */
  group: string;
  label: string;
  hint?: string;
  /** toggle: a switch. choice: a segmented control (two to four short options). menu: a select. text: a text field. */
  type: "toggle" | "choice" | "menu" | "text";
  options?: { value: string; label: string }[];
  /** Extra words people search for (2fa, dark mode, invoice). */
  terms?: string[];
  placeholder?: string;
  /** Text fields: fixed text before the value, such as a domain. */
  prefix?: string;
  /** Text fields: return a message when the value cannot be saved. */
  validate?: (value: string) => string | null;
}

export const SAMPLE_GROUPS: SettingsGroup[] = [
  { id: "brand", label: "Brand", description: "How customers see you." },
  { id: "scheduling", label: "Scheduling", description: "Defaults for every new visit." },
  { id: "messages", label: "Customer messages", description: "What customers hear from you, and when." },
  { id: "security", label: "Security", description: "Who can sign in, and for how long." },
  { id: "data", label: "Data", description: "What is kept and exported." },
];

const HOURS = ["06:00", "07:00", "08:00", "09:00"].map((h) => ({ value: h, label: h }));

export const SAMPLE_FIELDS: SettingField[] = [
  {
    id: "accent",
    group: "brand",
    label: "Accent colour",
    hint: "Buttons and headers on your booking page.",
    type: "choice",
    options: [
      { value: "teal", label: "Teal" },
      { value: "amber", label: "Amber" },
      { value: "slate", label: "Slate" },
    ],
    terms: ["color", "theme", "brand"],
  },
  { id: "company-name", group: "brand", label: "Company name", hint: "On invoices, emails and the booking page.", type: "text", terms: ["business", "title"], validate: (v) => (v.trim() ? null : "A company name is needed.") },
  { id: "crew-photos", group: "brand", label: "Crew photos for customers", hint: "Customers see who is coming before the visit.", type: "toggle", terms: ["pictures", "staff", "faces"] },
  {
    id: "visit-length",
    group: "scheduling",
    label: "Default visit length",
    type: "choice",
    options: [
      { value: "30", label: "30 min" },
      { value: "60", label: "1 h" },
      { value: "90", label: "1.5 h" },
    ],
    terms: ["duration", "appointment"],
  },
  {
    id: "buffer",
    group: "scheduling",
    label: "Travel buffer",
    hint: "Blocked between visits so crews can get across town.",
    type: "menu",
    options: [
      { value: "0", label: "None" },
      { value: "15", label: "15 minutes" },
      { value: "30", label: "30 minutes" },
      { value: "45", label: "45 minutes" },
    ],
    terms: ["gap", "drive", "travel time"],
  },
  { id: "same-day", group: "scheduling", label: "Same-day bookings", hint: "Let customers book a slot later today.", type: "toggle", terms: ["urgent", "today"] },
  { id: "auto-assign", group: "scheduling", label: "Assign crews for me", hint: "Picks the nearest free crew with the right skills.", type: "toggle", terms: ["dispatch", "routing", "technician"] },
  { id: "opens", group: "scheduling", label: "First bookable slot", type: "menu", options: HOURS, terms: ["hours", "opening", "morning"] },
  {
    id: "week-start",
    group: "scheduling",
    label: "Calendar week starts",
    type: "choice",
    options: [
      { value: "sat", label: "Sat" },
      { value: "sun", label: "Sun" },
      { value: "mon", label: "Mon" },
    ],
    terms: ["calendar", "monday", "sunday"],
  },
  { id: "confirmations", group: "messages", label: "Booking confirmations", hint: "An email the moment a visit is booked.", type: "toggle", terms: ["email", "receipt"] },
  {
    id: "reminder",
    group: "messages",
    label: "Reminder before a visit",
    type: "menu",
    options: [
      { value: "off", label: "Don't remind" },
      { value: "2h", label: "2 hours before" },
      { value: "eve", label: "The evening before" },
      { value: "2d", label: "Two days before" },
    ],
    terms: ["sms", "text", "notification"],
  },
  { id: "reply-to", group: "messages", label: "Replies go to", hint: "Where customer answers to your emails land.", type: "text", placeholder: "office@yourcompany.com", terms: ["email", "inbox", "contact"], validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : "Enter an email address, like office@yourcompany.com.") },
  {
    id: "language",
    group: "messages",
    label: "Email language",
    type: "menu",
    options: [
      { value: "en", label: "English" },
      { value: "es", label: "Español" },
      { value: "pt", label: "Português" },
      { value: "pl", label: "Polski" },
    ],
    terms: ["locale", "translation"],
  },
  {
    id: "booking-page",
    group: "messages",
    label: "Booking page address",
    hint: "Emails you already sent keep the old address, and those links will stop working.",
    type: "text",
    prefix: "fw.example/",
    terms: ["url", "link", "slug"],
    validate: (v) => (/^[a-z0-9-]{3,40}$/.test(v) ? null : "Use 3 to 40 lowercase letters, numbers or dashes."),
  },
  { id: "two-step", group: "security", label: "Two-step sign-in for everyone", hint: "Staff confirm each new device with a code.", type: "toggle", terms: ["2fa", "mfa", "otp", "authentication"] },
  {
    id: "timeout",
    group: "security",
    label: "Sign out idle sessions after",
    type: "menu",
    options: [
      { value: "1h", label: "1 hour" },
      { value: "8h", label: "8 hours" },
      { value: "7d", label: "7 days" },
    ],
    terms: ["session", "logout", "inactive"],
  },
  { id: "domain", group: "security", label: "Only allow staff emails at", hint: "Leave empty to allow any address.", type: "text", prefix: "@", placeholder: "yourcompany.com", terms: ["sso", "domain", "restrict"] },
  {
    id: "photos",
    group: "data",
    label: "Keep job photos for",
    type: "menu",
    options: [
      { value: "90d", label: "90 days" },
      { value: "1y", label: "1 year" },
      { value: "forever", label: "Until deleted" },
    ],
    terms: ["retention", "images", "storage"],
  },
  { id: "export", group: "data", label: "Monday export by email", hint: "Last week's visits as a spreadsheet.", type: "toggle", terms: ["csv", "report", "backup"] },
];

export const SAMPLE_VALUES: SettingValues = {
  accent: "teal",
  "company-name": "Copper Kettle Plumbing",
  "crew-photos": true,
  "visit-length": "60",
  buffer: "15",
  "same-day": true,
  "auto-assign": false,
  opens: "07:00",
  "week-start": "mon",
  confirmations: true,
  reminder: "eve",
  "reply-to": "office@copperkettle.example",
  language: "en",
  "booking-page": "copper-kettle",
  "two-step": false,
  timeout: "8h",
  domain: "",
  photos: "1y",
  export: false,
};

/** Suggested while the search is still empty. */
export const SAMPLE_PINNED = ["two-step", "reminder", "booking-page", "buffer"];

export interface SearchHit {
  field: SettingField;
  /** [start, end) in the label to mark, when the label matched. */
  marks: [number, number][];
  /** Why it matched when the label did not: a search word or the hint. */
  via?: string;
}

/**
 * Settings that match every typed word, best first: a label that starts with the query, then label words, then
 * search terms, then the group name and the hint.
 */
export function searchSettings(fields: readonly SettingField[], groups: readonly SettingsGroup[], query: string, limit = 8): SearchHit[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const groupLabel = new Map(groups.map((g) => [g.id, g.label.toLowerCase()]));
  const scored: { hit: SearchHit; score: number; order: number }[] = [];
  fields.forEach((field, order) => {
    const label = field.label.toLowerCase();
    const terms = (field.terms ?? []).map((t) => t.toLowerCase());
    const hint = (field.hint ?? "").toLowerCase();
    const group = groupLabel.get(field.group) ?? "";
    let score = 0;
    const marks: [number, number][] = [];
    let via: string | undefined;
    for (const w of words) {
      const at = wordStart(label, w);
      if (at >= 0) {
        score += at === 0 ? 6 : 4;
        marks.push([at, at + w.length]);
        continue;
      }
      const term = terms.find((t) => t.startsWith(w) || t.split(/\s+/).some((p) => p.startsWith(w)));
      if (term) {
        score += 3;
        via ??= term;
        continue;
      }
      if (group.split(/\s+/).some((p) => p.startsWith(w))) {
        score += 1;
        continue;
      }
      if (hint.split(/[\s,.]+/).some((p) => p.startsWith(w))) {
        score += 1;
        via ??= "hint";
        continue;
      }
      return;
    }
    scored.push({ hit: { field, marks: marks.sort((a, b) => a[0] - b[0]), via: marks.length ? undefined : via }, score, order });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.hit);
}

/** Where `word` begins a word of `text` (after a space or dash), or -1. */
function wordStart(text: string, word: string): number {
  for (let i = 0; i < text.length; i++) {
    if ((i === 0 || text[i - 1] === " " || text[i - 1] === "-") && text.startsWith(word, i)) return i;
  }
  return -1;
}

/** Error messages by field id for the fields that cannot be saved as they are. */
export function validationErrors(fields: readonly SettingField[], values: SettingValues): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    if (f.type !== "text" || !f.validate) continue;
    const msg = f.validate(String(values[f.id] ?? ""));
    if (msg) out[f.id] = msg;
  }
  return out;
}

/** Ids of the fields whose draft differs from the saved value, in schema order. */
export function changedFields(fields: readonly SettingField[], draft: SettingValues, saved: SettingValues): string[] {
  return fields.filter((f) => draft[f.id] !== saved[f.id]).map((f) => f.id);
}
