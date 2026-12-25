/** @registry part-of="form-builder" */
/* The form as plain data: kinds of question, "show if", checks, and JSON in and out. No React. */

export type QuestionKind = "text" | "long" | "email" | "number" | "date" | "one" | "many" | "list" | "yesno" | "rating";

export interface FormOption {
  id: string;
  label: string;
}

/** Compares the answer to an earlier question. All but `empty` need an answer to hold. */
export type RuleOp = "is" | "not" | "min" | "max" | "filled" | "empty";

export interface FormRule {
  /** Id of an earlier question. */
  question: string;
  op: RuleOp;
  /** An option id for "is" and "not" ("yes" or "no" for a yes/no question), a number for "min" and "max". */
  value?: string;
}

export interface FormQuestion {
  id: string;
  kind: QuestionKind;
  title: string;
  hint?: string;
  required?: boolean;
  /** For "one", "many" and "list". */
  options?: readonly FormOption[];
  /** Smallest and largest number; for "many" how many may be ticked. */
  min?: number;
  max?: number;
  /** The question is asked only while this holds. */
  showIf?: FormRule;
}

export interface FormSchema {
  title: string;
  description?: string;
  /** Word on the button. Default "Send". */
  submitLabel?: string;
  questions: readonly FormQuestion[];
}

/** Answers by question id while the form is filled in: text, or option ids for "many". */
export type FormDraft = Readonly<Record<string, string | readonly string[]>>;
/** Answers as they are sent: numbers are numbers and yes or no is true or false. */
export type FormAnswers = Record<string, string | number | boolean | string[]>;

export const EMPTY_FORM: FormSchema = { title: "", questions: [] };

export const KINDS: Record<QuestionKind, string> = {
  text: "Short text",
  long: "Long text",
  email: "Email address",
  number: "Number",
  date: "Date",
  one: "One choice",
  many: "Several choices",
  list: "List to pick from",
  yesno: "Yes or no",
  rating: "Stars",
};
const ORDER = Object.keys(KINDS) as QuestionKind[];

export const hasOptions = (kind: QuestionKind) => kind === "one" || kind === "many" || kind === "list";
export const hasLimits = (kind: QuestionKind) => kind === "number" || kind === "many";
export const YES_NO: readonly FormOption[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
];

/** What an answer can be compared with. */
export const choicesOf = (q: FormQuestion): readonly FormOption[] => (q.kind === "yesno" ? YES_NO : hasOptions(q.kind) ? (q.options ?? []) : []);

/** The comparisons that make sense for a kind of question. */
export function opsFor(kind: QuestionKind): RuleOp[] {
  if (hasOptions(kind) || kind === "yesno") return ["is", "not", "filled", "empty"];
  if (kind === "number" || kind === "rating") return ["min", "max", "filled", "empty"];
  return ["filled", "empty"];
}
export const OPS: Record<RuleOp, string> = { is: "is", not: "is not", min: "is at least", max: "is at most", filled: "is filled in", empty: "is left empty" };

/** An id nobody has: "q4", "o3". It counts on from the highest, so a gap left by something taken out is not filled with something else. */
export function freeId(prefix: string, taken: readonly (string | undefined)[]): string {
  const highest = Math.max(0, ...taken.map((id) => (id?.startsWith(prefix) && /^\d{1,9}$/.test(id.slice(prefix.length)) ? Number(id.slice(prefix.length)) : 0)));
  return `${prefix}${highest + 1}`;
}
/** Ids of questions, also those a condition still points to. */
const questionIds = (questions: readonly FormQuestion[]) => questions.flatMap((q) => [q.id, q.showIf?.question]);

/** A new question. Choices begin with two empty options. */
export function newQuestion(kind: QuestionKind, taken: readonly FormQuestion[]): FormQuestion {
  return {
    id: freeId("q", questionIds(taken)),
    kind,
    title: "",
    ...(hasOptions(kind) && {
      options: [
        { id: "o1", label: "" },
        { id: "o2", label: "" },
      ],
    }),
  };
}

/** The question as another kind. What both kinds have is kept: title, hint, options between choices. */
export function changeKind(q: FormQuestion, kind: QuestionKind): FormQuestion {
  const { options, min, max, ...rest } = q;
  return {
    ...rest,
    kind,
    ...(hasOptions(kind) && { options: options ?? newQuestion(kind, []).options }),
    ...(q.kind === kind && min !== undefined && { min }),
    ...(q.kind === kind && max !== undefined && { max }),
  };
}

/** Copies a question under itself. `gone`: ids that are not to be used again. */
export function duplicateQuestion(questions: readonly FormQuestion[], id: string, gone: readonly string[] = []): { questions: FormQuestion[]; id: string } {
  const i = questions.findIndex((q) => q.id === id);
  const copy: FormQuestion = { ...questions[i]!, id: freeId("q", [...questionIds(questions), ...gone]) };
  return { questions: [...questions.slice(0, i + 1), copy, ...questions.slice(i + 1)], id: copy.id };
}

/* ── "Show if" ── */

/** Why a rule cannot work as it stands: its question is gone or comes later, its option is gone, or it is not finished. */
export function ruleProblem(questions: readonly FormQuestion[], q: FormQuestion): "gone" | "later" | "option" | "open" | null {
  const r = q.showIf;
  if (!r) return null;
  const at = questions.findIndex((x) => x.id === r.question);
  const source = questions[at];
  if (!source) return "gone";
  if (at >= questions.findIndex((x) => x.id === q.id)) return "later";
  if (!opsFor(source.kind).includes(r.op)) return "open";
  if (r.op === "is" || r.op === "not") return !r.value ? "open" : choicesOf(source).some((o) => o.id === r.value) ? null : "option";
  if (r.op === "min" || r.op === "max") return r.value !== undefined && r.value.trim() !== "" && Number.isFinite(Number(r.value)) ? null : "open";
  return null;
}

const name = (q: FormQuestion) => `“${q.title.trim() || "Untitled question"}”`;

/** "Shown if “Do you eat fish?” is “No”" */
export function describeRule(questions: readonly FormQuestion[], q: FormQuestion): string {
  const r = q.showIf;
  const source = r && questions.find((x) => x.id === r.question);
  if (!r || !source) return "";
  const value = r.op === "is" || r.op === "not" ? ` “${choicesOf(source).find((o) => o.id === r.value)?.label || "…"}”` : r.op === "min" || r.op === "max" ? ` ${r.value || "…"}` : "";
  return `Shown if ${name(source)} ${OPS[r.op]}${value}`;
}

/** An answer brought into the shape its question has now, so a changed kind does not leave a wrong one behind. */
export function answerOf(q: FormQuestion, draft: FormDraft): string | readonly string[] {
  const v = draft[q.id];
  const known = (id: string) => choicesOf(q).some((o) => o.id === id);
  if (q.kind === "many") return Array.isArray(v) ? (v as readonly string[]).filter(known) : [];
  if (typeof v !== "string") return "";
  if (hasOptions(q.kind) || q.kind === "yesno") return known(v) ? v : "";
  if (q.kind === "rating") return /^[1-5]$/.test(v) ? v : "";
  if (q.kind === "date") return realDay(v.trim()) ? v : "";
  return v;
}
/** A number as people type it: with a point or a comma for the fraction. */
const toNumber = (text: string) => Number(text.trim().replace(",", "."));
const isEmpty = (v: string | readonly string[]) => (typeof v === "string" ? v.trim() === "" : v.length === 0);

/** The questions that are asked, given the answers so far. A hidden question counts as not answered. A rule that cannot work is ignored. */
export function askedQuestions(questions: readonly FormQuestion[], draft: FormDraft): FormQuestion[] {
  const answers = new Map<string, string | readonly string[]>();
  const out: FormQuestion[] = [];
  for (const q of questions) {
    const r = q.showIf;
    if (r && !ruleProblem(questions, q)) {
      const v = answers.get(r.question) ?? "";
      const have = typeof v === "string" ? [v] : v;
      const n = typeof v === "string" ? toNumber(v) : NaN;
      const holds = r.op === "empty" ? isEmpty(v) : !isEmpty(v) && (r.op === "filled" || (r.op === "is" ? have.includes(r.value!) : r.op === "not" ? !have.includes(r.value!) : r.op === "min" ? n >= Number(r.value) : n <= Number(r.value)));
      if (!holds) continue;
    }
    answers.set(q.id, answerOf(q, draft));
    out.push(q);
  }
  return out;
}

/* ── Checking ── */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const realDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

/** What is wrong with an answer, in words, or undefined. */
export function answerProblem(q: FormQuestion, v: string | readonly string[]): string | undefined {
  const count = (q.options ?? []).length;
  // Nobody can answer a choice without options, so it holds nobody up. The same goes for ticking more than there are.
  if (hasOptions(q.kind) && !count) return undefined;
  if (isEmpty(v)) return q.required ? (hasOptions(q.kind) || q.kind === "yesno" ? "Pick an answer." : q.kind === "rating" ? "Give it some stars." : "This needs an answer.") : undefined;
  if (typeof v !== "string") {
    const min = Math.min(q.min ?? 0, count);
    if (v.length < min) return `Tick at least ${min}.`;
    if (q.max !== undefined && v.length > q.max) return `Tick ${q.max} at most.`;
    return undefined;
  }
  const text = v.trim();
  if (q.kind === "email" && !EMAIL.test(text)) return "This does not look like an email address.";
  if (q.kind === "date" && !realDay(text)) return "Enter a real date.";
  if (q.kind === "number") {
    // In "1,000" the comma may stand for thousands or for a fraction.
    if (/^-?[1-9]\d{0,2},\d{3}$/.test(text)) return `Write ${text.replace(",", "")}, or ${text.replace(",", ".")} for a fraction.`;
    const n = toNumber(text);
    if (!Number.isFinite(n)) return "Enter a number.";
    if (q.min !== undefined && n < q.min) return `At least ${q.min}.`;
    if (q.max !== undefined && n > q.max) return `At most ${q.max}.`;
  }
  return undefined;
}

/** Everything that keeps the form from being sent, by question id. */
export function formProblems(form: FormSchema, draft: FormDraft): Record<string, string> {
  const found = askedQuestions(form.questions, draft).flatMap((q) => {
    const p = answerProblem(q, answerOf(q, draft));
    return p ? [[q.id, p] as const] : [];
  });
  // Without a prototype: a question may be called "constructor".
  return Object.assign(Object.create(null), Object.fromEntries(found));
}

/** The answers to send: only questions that were asked and answered, each in its own type. */
export function formAnswers(form: FormSchema, draft: FormDraft): FormAnswers {
  const typed = (q: FormQuestion, v: string | readonly string[]) => {
    if (typeof v !== "string") return [...v];
    if (q.kind === "number" || q.kind === "rating") return toNumber(v);
    return q.kind === "yesno" ? v === "yes" : v.trim();
  };
  return Object.fromEntries(
    askedQuestions(form.questions, draft).flatMap((q) => {
      const v = answerOf(q, draft);
      return isEmpty(v) ? [] : [[q.id, typed(q, v)]];
    }),
  );
}

/** An answer in words, for a receipt. */
export function answerText(q: FormQuestion, v: FormAnswers[string] | undefined): string {
  if (v === undefined) return "Not answered";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (q.kind === "rating") return `${String(v)} of 5`;
  const label = (id: string) => choicesOf(q).find((o) => o.id === id)?.label || id;
  if (Array.isArray(v)) return v.map(label).join(", ");
  return hasOptions(q.kind) ? label(String(v)) : String(v);
}

/** What still needs work before the form can be used, by question id. */
export function questionProblems(questions: readonly FormQuestion[], q: FormQuestion): string[] {
  const out: string[] = [];
  if (!q.title.trim()) out.push("It has no question yet.");
  if (hasOptions(q.kind)) {
    const labels = (q.options ?? []).map((o) => o.label.trim().toLowerCase());
    if (labels.filter(Boolean).length < 2) out.push("It needs at least two options.");
    else if (labels.some((l) => !l)) out.push("One option is empty.");
    else if (new Set(labels).size < labels.length) out.push("Two options are the same.");
  }
  if (q.min !== undefined && q.max !== undefined && q.min > q.max) out.push("The smallest is larger than the largest.");
  if (q.kind === "many" && q.min !== undefined && q.min > (q.options ?? []).length) out.push(`There are only ${(q.options ?? []).length} options to tick.`);
  const r = ruleProblem(questions, q);
  if (r) out.push({ gone: "The question it depends on is gone, so it is always shown.", later: "It depends on a question that comes later, so it is always shown.", option: "The answer it depends on is gone, so it is always shown.", open: "Its condition is not finished, so it is always shown." }[r]);
  return out;
}

/* ── JSON ── */

export const formToJson = (form: FormSchema) => JSON.stringify(form, null, 2);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Reads a form from JSON. Says in one sentence what is wrong and where. Fields it does not know are left out. */
export function formFromJson(text: string): { form: FormSchema; error?: undefined } | { form?: undefined; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: "This is not JSON. Look for a missing comma or bracket." };
  }
  if (!isRecord(raw) || !Array.isArray(raw.questions)) return { error: "There is no list called “questions” in it." };
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  // Written by hand an id is often a plain number.
  const idOf = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? String(v) : str(v)?.trim() || undefined);
  const idsIn = (list: unknown[]) => list.map((x) => (isRecord(x) ? idOf(x.id) : undefined));
  const short = (s: string) => (s.length > 40 ? `${s.slice(0, 40)}…` : s);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  const given = idsIn(raw.questions);
  const questions: FormQuestion[] = [];
  for (const [i, q] of raw.questions.entries()) {
    const where = `Question ${i + 1}`;
    if (!isRecord(q)) return { error: `${where} is not an object.` };
    const kind = str(q.kind) as QuestionKind | undefined;
    if (!kind || !ORDER.includes(kind)) return { error: `${where} has the kind “${short(str(q.kind) ?? "")}”. It can be ${ORDER.join(", ")}.` };
    const id = given[i] ?? freeId("q", [...given, ...questionIds(questions)]);
    if (questions.some((x) => x.id === id)) return { error: `${where} has the id “${short(id)}”, which an earlier one has too.` };
    let options: FormOption[] | undefined;
    if (hasOptions(kind)) {
      if (!Array.isArray(q.options)) return { error: `${where} needs a list of options.` };
      options = [];
      const ids = idsIn(q.options);
      for (const [k, o] of q.options.entries()) {
        // A plain word is an option too.
        const label = str(o) ?? (isRecord(o) ? str(o.label) : undefined);
        if (label === undefined) return { error: `${where} has an option without a label.` };
        const oid = ids[k] ?? freeId("o", [...ids, ...options.map((x) => x.id)]);
        if (options.some((x) => x.id === oid)) return { error: `${where} has two options with the id “${short(oid)}”.` };
        options.push({ id: oid, label });
      }
    }
    const r = q.showIf ?? undefined;
    const source = isRecord(r) ? idOf(r.question) : undefined;
    const op = isRecord(r) ? (str(r.op) as RuleOp | undefined) : undefined;
    if (r !== undefined && (!source || !op || !Object.hasOwn(OPS, op))) return { error: `${where} has a “showIf” without a question or a comparison.` };
    const value = isRecord(r) ? (typeof r.value === "boolean" ? (r.value ? "yes" : "no") : idOf(r.value)) : undefined;
    questions.push({
      id,
      kind,
      title: str(q.title) ?? "",
      ...(str(q.hint) && { hint: str(q.hint) }),
      ...(q.required === true && { required: true }),
      ...(options && { options }),
      ...(hasLimits(kind) && num(q.min) !== undefined && { min: num(q.min) }),
      ...(hasLimits(kind) && num(q.max) !== undefined && { max: num(q.max) }),
      ...(source && { showIf: { question: source, op: op!, ...(value !== undefined && { value }) } }),
    });
  }
  return { form: { title: str(raw.title) ?? "", ...(str(raw.description) && { description: str(raw.description) }), ...(str(raw.submitLabel) && { submitLabel: str(raw.submitLabel) }), questions } };
}
