/** @registry part-of="onboarding-survey" */
/**
 * Sample questions for OnboardingSurvey (Quillbook, a fictional invoicing app for independent workers) and the pure
 * helpers the card uses: checklist labels from the answers, the summary rows and the order a sample run plays in.
 */
import type { ReactNode } from "react";
import { Banknote, CalendarRange, Clock3, CreditCard, Flag, Landmark, Package, Percent, Shuffle, Snowflake, Sprout, Sun, CircleSlash } from "lucide-react";

export interface SurveyOption {
  value: string;
  label: string;
  /** A short second line under the label. */
  detail?: string;
  /** A 16px glyph. */
  icon?: ReactNode;
}

export interface SurveyQuestion {
  id: string;
  title: string;
  /** A line under the title. */
  note?: string;
  /** Names the row on the summary. Default: the title. */
  summary?: string;
  /** Two, three or four fit the grid; the number keys reach the first nine. */
  options: SurveyOption[];
}

export type SurveyAnswers = Record<string, string | undefined>;

const icon = (Glyph: typeof Clock3) => <Glyph className="size-4" strokeWidth={1.75} />;

export const SURVEY_SAMPLE_QUESTIONS: SurveyQuestion[] = [
  {
    id: "sell",
    title: "What do you mostly bill for?",
    note: "We will shape your first invoice around it.",
    summary: "Billing",
    options: [
      { value: "hours", label: "Hours of work", detail: "Rates and time entries", icon: icon(Clock3) },
      { value: "projects", label: "Fixed projects", detail: "A price per milestone", icon: icon(Flag) },
      { value: "goods", label: "Things I make", detail: "Products with stock", icon: icon(Package) },
      { value: "mix", label: "Some of each", detail: "Mixed line items", icon: icon(Shuffle) },
    ],
  },
  {
    id: "paid",
    title: "How do clients usually pay?",
    summary: "Payments",
    options: [
      { value: "transfer", label: "Bank transfer", detail: "Account details on the invoice", icon: icon(Landmark) },
      { value: "card", label: "Card online", detail: "A pay button in the email", icon: icon(CreditCard) },
      { value: "cash", label: "Cash or cheque", detail: "A printable receipt", icon: icon(Banknote) },
    ],
  },
  {
    id: "tax",
    title: "Do you add sales tax?",
    note: "You can turn it on per client later.",
    summary: "Sales tax",
    options: [
      { value: "yes", label: "Yes, on most work", icon: icon(Percent) },
      { value: "no", label: "Not at the moment", icon: icon(CircleSlash) },
    ],
  },
  {
    id: "year",
    title: "When does your tax year end?",
    note: "Reports and reminders line up with it.",
    summary: "Year end",
    options: [
      { value: "dec", label: "31 December", icon: icon(Snowflake) },
      { value: "mar", label: "31 March", icon: icon(Sprout) },
      { value: "jun", label: "30 June", icon: icon(Sun) },
      { value: "other", label: "Another date", detail: "Set it in settings", icon: icon(CalendarRange) },
    ],
  },
];

const SAMPLE_STEPS: Record<string, Record<string, string>> = {
  sell: { hours: "Adding a time column to invoices", projects: "Setting up milestone billing", goods: "Creating your product list", mix: "Turning on mixed line items" },
  paid: { transfer: "Printing bank details on invoices", card: "Adding a pay-by-card button", cash: "Preparing a receipt template" },
  tax: { yes: "Applying your tax rate", no: "Leaving tax off for now" },
  year: { dec: "Ending reports on 31 December", mar: "Ending reports on 31 March", jun: "Ending reports on 30 June", other: "Leaving the year end for later" },
};

/** Checklist labels. The sample questions get one line per answer; your own questions get three general lines. */
export function defaultChecklist(questions: SurveyQuestion[], answers: SurveyAnswers): string[] {
  if (questions === SURVEY_SAMPLE_QUESTIONS) {
    const lines = questions.map((q) => {
      const a = answers[q.id];
      return a ? SAMPLE_STEPS[q.id]?.[a] : undefined;
    });
    const picked = lines.filter((l): l is string => Boolean(l));
    return [...picked, "Opening your first invoice"];
  }
  return ["Saving your answers", "Arranging your workspace", "Getting your first screen ready"];
}

/** Summary rows: the question's label and the picked option, or null when it was skipped. */
export function summaryRows(questions: SurveyQuestion[], answers: SurveyAnswers): { id: string; label: string; answer: SurveyOption | null }[] {
  return questions.map((q) => ({ id: q.id, label: q.summary ?? q.title, answer: q.options.find((o) => o.value === answers[q.id]) ?? null }));
}

/** Which option the sample run picks on each question (0-based), clamped to the options there are. */
export const SAMPLE_RUN = [0, 1, 0, 1];
export const sampleRunPick = (question: number, options: number) => Math.min(options - 1, SAMPLE_RUN[question % SAMPLE_RUN.length] ?? 0);
