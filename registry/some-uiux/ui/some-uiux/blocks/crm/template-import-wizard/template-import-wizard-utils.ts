import { dateText } from "@/lib/some-uiux/utils";
import { createMemoryImportAdapter, fieldsInWords, missingRequired, undecided } from "../import-core";
import type { ColumnMapping, ImportAdapter, Member, OwnerPlan, OwnerRule, TargetField } from "../import-core";

/**
 * template-import-wizard / utils: the words and small decisions of the wizard, as pure functions.
 */

export type WizardSample = "tradeShow" | "vietnamese";

export const STEPS = ["Upload", "Map columns", "Review", "Owners", "Confirm"] as const;

/** The page header of each step: its heading and the sentence under it (after the file name, from step 2). */
export const STEP_COPY: { title: string; hint: string }[] = [
  { title: "Import contacts", hint: "Bring a spreadsheet of contacts. Nothing is saved until you press Import." },
  { title: "Map columns", hint: "Each column goes to a field. Check the guesses marked Check this." },
  { title: "Review", hint: "What happens to every row. Fix problems once per value; decide what is the same person." },
  { title: "Owners", hint: "Every contact gets an owner. Values that match nobody are listed, never given to you by accident." },
  { title: "Confirm", hint: "The same numbers as the review. Import, then undo for 7 days if you need to." },
];

/** The heading of the last step follows the job. */
export const JOB_TITLE = { confirm: "Confirm", running: "Importing", result: "Import finished", undone: "Import undone" } as const;

export const rowsWord = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "row" : "rows"}`;

/** "Import 27 Nov": the tag every imported contact gets. */
export const importTag = (now = new Date()) => `Import ${dateText(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }), now)}`;

/** What the Map columns step still needs before Review, in words; null when it can go on. */
export function mappingBlocker(mapping: ColumnMapping[], fields: TargetField[]): string | null {
  const open = undecided(mapping).length;
  if (open > 0) return `Decide ${open} ${open === 1 ? "column" : "columns"}: a field, a new one or Don't import`;
  const missing = missingRequired(mapping, fields);
  return missing.length ? `Map ${missing.map(fieldsInWords).join(" and ")} to go on` : null;
}

/** "9 of 10 columns imported". */
export const importedLine = (mapping: ColumnMapping[]) => `${mapping.filter((m) => m.field).length} of ${mapping.length} columns imported`;

function describe(rule: OwnerRule, members: Member[], fields: TargetField[]): string {
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? id;
  switch (rule.type) {
    case "file":
      return "owners from the file";
    case "one":
      return `every contact to ${name(rule.member)}`;
    case "round-robin":
      return "contacts shared out in turn";
    case "field":
      return `owners by ${fields.find((f) => f.key === rule.field)?.label.toLowerCase() ?? rule.field}`;
  }
}

/** The owner method under the confirm: "Owners from the file, the rest shared out in turn". */
export function ownerSentence(plan: OwnerPlan, members: Member[], fields: TargetField[]): string {
  const parts = plan.rules.map((r) => describe(r, members, fields));
  const settlesAll = plan.rules.some((r) => r.type === "one" || r.type === "round-robin");
  if (!settlesAll) {
    const fallback = plan.fallback;
    parts.push(
      fallback.type === "round-robin" ? "the rest shared out in turn" : fallback.type === "member" ? `the rest to ${members.find((m) => m.id === fallback.member)?.name ?? fallback.member}` : "the rest without an owner",
    );
  }
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The demo backend: in memory, with two contacts it refuses so the result shows what a refusal looks like.
 * Replace it with the adapter of your own backend.
 */
export function createDemoImportAdapter(): ImportAdapter {
  return createMemoryImportAdapter({
    refuse: (values) => {
      if (values.email?.toLowerCase() === "uma.dubois@nook.example") return "The mail server for this domain refuses new contacts.";
      if (values.phone?.replace(/\D/g, "") === "14155552116") return "A contact with this phone was added a moment ago by another import.";
      return null;
    },
  });
}
