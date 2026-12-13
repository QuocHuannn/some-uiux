import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-import-contacts",
  title: "Import contacts flow",
  description:
    "Drop a spreadsheet of contacts, map its columns, settle the problems and duplicates, give every row an owner and import, with an undo. Steps: Upload, Map columns, Review, Owners, Import.",
  section: "Flows",
  category: "Growth flows",
  usedFor: ["Bring a CSV of leads into a CRM", "Map a file's columns to your fields", "Settle bad values and duplicates before writing", "Share imported contacts out to a team", "Undo a whole import"],
  examples: [
    { title: "Upload", controls: ["Restart"], registry: ["flow-import-contacts"] },
    { title: "Map columns", controls: ["Restart"], registry: ["flow-import-contacts"] },
    { title: "Review", controls: ["Restart"], registry: ["flow-import-contacts"] },
    { title: "Owners", controls: ["Restart"], registry: ["flow-import-contacts"] },
    { title: "Import", controls: ["Restart"], registry: ["flow-import-contacts"] },
  ],
  registry: ["flow-import-contacts", "import-upload", "column-mapper", "import-review", "owner-rules", "import-job", "import-core", "template-import-wizard"],
  props: [
    {
      title: "ImportContactsFlow",
      rows: [
        { name: "adapter", type: "ImportAdapter", description: "Your backend: fields, members, findMatches and records for the review; start, progress, result, cancel, previewUndo and undo for the job. createMemoryImportAdapter is a working one in memory." },
        { name: "source", type: "File", description: "A file to read as if it was dropped, such as a sample. Changing it reads the new one; undefined empties the drop zone." },
        { name: "locale", type: "string", description: "\"vi\" tries the Vietnamese encodings and column synonyms first." },
        { name: "country", type: "string", description: "\"VN\" reads local phone numbers as Vietnamese and shows what changed." },
        { name: "limits", type: "ImportLimits", default: "50 MB, 200,000 rows", description: "Above them the upload asks for a smaller file or a server import." },
        { name: "fields", type: "TargetField[]", default: "adapter.fields()", description: "What a contact has." },
        { name: "members", type: "Member[]", default: "adapter.members()", description: "Who can own contacts. Inactive members are never given rows." },
        { name: "sample", type: "ReactNode", description: "A line under the empty drop zone, such as links to sample files." },
        { name: "onRead", type: "(read, file, opts) => void", description: "Every read of the file: the first and each reread from the encoding, separator and header menus." },
        { name: "onClear", type: "() => void", description: "The file was removed with its X. Clear `source` if you passed one." },
        { name: "onMappingChange", type: "(mapping) => void", description: "The column mapping after each change. It starts from suggestMapping on every new file." },
        { name: "onCreateField", type: "(column) => TargetField", description: "Offers Create a field on a column: return the field to make. The flow keeps its key unique. Leave out when people may not create fields." },
        { name: "onFix", type: "(key, value) => void", description: "A fix for every row with that field and value; null skips those rows; undefined clears the fix." },
        { name: "onDecide", type: "(clusterId, decision) => void", description: "Combine or Keep apart on rows that look like the same person." },
        { name: "onPolicyChange / defaultPolicy", type: "ImportPolicy", default: "\"fill-empty\"", description: "What happens to contacts already there: fill empty fields, overwrite, skip or create." },
        { name: "onPlanChange / defaultOwnerPlan", type: "OwnerPlan", default: "DEFAULT_OWNER_PLAN", description: "How owners are set: from the file, one person, a round robin or by a field, and where the rest go." },
        { name: "onResult", type: "(result) => void", description: "The job's outcome once it is in; `createdIds` lists the new contacts. Refresh your list here." },
        { name: "onUndone", type: "(report) => void", description: "An undo finished: what it removed, put back and kept." },
        { name: "onDone", type: "(result | null) => void", description: "Shows Open the contacts on the result, and Back to the contacts after an undo (with null)." },
        { name: "onCancel", type: "() => void", description: "Shows Cancel in the footer, before anything is written." },
        { name: "stage / defaultStage / onStageChange", type: "\"upload\" | \"map-columns\" | \"review\" | \"owners\" | \"import\"", default: "\"upload\"", description: "Controlled or uncontrolled stage. A later stage waits until the file is read; once the job runs, nothing goes back." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Upload", moves: "An empty drop zone, or the file as read: encoding, separator and header menus that reread it, and the first rows. Map columns turns on once it reads.", timing: "until a file reads" },
    { state: "Map columns", moves: "A guessed field per column with why; weak guesses say Check this. Review stays off while a column is undecided or a required field is missing.", timing: "until every column is decided" },
    { state: "Review", moves: "Problems grouped by value with one fix each, duplicates inside the file to combine or keep apart, and contacts already there under one policy. The footer counts what will happen.", timing: "after the lookup of existing contacts" },
    { state: "Owners", moves: "From the file, one person, a round robin or by a field; values that match nobody are listed with where they go, and the split shows per member.", timing: "until the person goes on" },
    { state: "Import", moves: "The confirm repeats the numbers; Import writes with a running count and Cancel, the result offers the error file and Undo, which says what it will remove and keep.", timing: "as the adapter reports progress" },
  ],
  worksWith: [
    { slug: "import-upload", title: "Import Upload", note: "The drop zone and the file as it was read, with its encoding and separator." },
    { slug: "column-mapper", title: "Column Mapper", note: "One field per column, with the guess and why." },
    { slug: "import-review", title: "Import Review", note: "Problems, duplicates inside the file and contacts already there." },
    { slug: "owner-rules", title: "Owner Rules", note: "Who gets each row, and the values that match nobody." },
    { slug: "import-job", title: "Import Job", note: "Confirm, progress, result with an error file, and the undo." },
    { slug: "template-import-wizard", title: "Import Wizard", note: "The same journey as a page on the CRM's App Shell." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-import-contacts.json`. The flow file is yours to edit; it reads the file, keeps the choices made about it and builds the plan with import-core.",
        "Write an `ImportAdapter` for your backend: `findMatches` and `records` feed the review, `start`, `progress` and `result` run the job, and `previewUndo` with `undo` back the undo. Refresh your contact list from `onResult` and `onUndone`; the other callbacks only report what the person chose, to save a mapping or a policy for next time.",
      ],
    },
  ],
  whenToUse: ["People bring contacts from a spreadsheet, a trade show or another tool, and bad rows or duplicates must not land silently.", "Imports need an owner per contact and a way back."],
  whenNotToUse: ["The data comes from an API sync, not a file: run it on the server and show the outcome.", "A handful of contacts: a form is faster than five steps."],
};

export default meta;

export const flow: FlowSpec = {
  order: 14,
  domain: "growth",
  blocks: ["import-upload", "column-mapper", "import-review", "owner-rules", "import-job", "import-core", "template-import-wizard"],
  states: ["empty", "approval", "ready", "done"],
  phone: true,
  steps: [
    {
      id: "upload",
      label: "Upload",
      hint: "A file to read",
      caption: "The file is read in the browser: the encoding, the delimiter and the header row are checked and can be changed before anything else.",
      state: "ready",
      data: ["source?", "locale?", "limits?"],
      callbacks: ["onRead(read, file, opts)"],
    },
    {
      id: "map-columns",
      label: "Map columns",
      hint: "Columns to fields",
      caption: "Each column gets a guessed field and the reason; a weak guess says Check this, and Review stays off until every column is decided.",
      state: "approval",
      data: ["fields?", "country?"],
      callbacks: ["onMappingChange(mapping)", "onCreateField(column)"],
    },
    {
      id: "review",
      label: "Review",
      hint: "Problems and duplicates",
      caption: "Bad values are fixed once per value, rows that look like the same person are combined or kept apart, and contacts already there follow one policy.",
      state: "approval",
      data: ["adapter.findMatches", "adapter.records", "defaultPolicy?"],
      callbacks: ["onFix(key, value)", "onDecide(clusterId, decision)", "onPolicyChange(policy)"],
    },
    {
      id: "owners",
      label: "Owners",
      hint: "Who gets each row",
      caption: "Every contact gets an owner from the file, one person, a round robin or a field, and a value that matches nobody is listed instead of given away.",
      state: "ready",
      data: ["members?", "defaultOwnerPlan?"],
      callbacks: ["onPlanChange(plan)"],
    },
    {
      id: "import",
      label: "Import",
      hint: "Write, then undo",
      caption: "The confirm repeats the review's numbers; Import writes with a running count, and the result offers an error file and an undo.",
      state: "approval",
      data: ["adapter"],
      callbacks: ["adapter.start(plan, info)", "adapter.progress(job)", "adapter.undo(job, opts)", "onResult(result)", "onDone(result)"],
    },
  ],
};
