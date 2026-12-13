"use client";
/** @flow slug="act-on-a-budget-alert" */

/**
 * Act on a budget alert: Spend Insights shows what the agent noticed, and an alert's main action opens its category in
 * Category Budget, where a tap on the row opens the limit sheet (stepper, quick amounts, alert, rollover). Wire
 * `categoryFor` to say which category an insight belongs to, `onAction` for the other actions, and `onLimitChange` to
 * save the new limit. Steps and states: https://someuiux.ventrarocket.vn/flows/act-on-a-budget-alert
 */
import { useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SpendInsights, type AskAnswer, type Insight, type InsightAction } from "@/components/ui/some-uiux/blocks/expense/spend-insights";
import { CategoryBudget, type BudgetLimitChange, type BudgetLine } from "@/components/ui/some-uiux/blocks/expense/category-budget";
import { categoryOf, DEFAULT_CATEGORIES, type ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";
import { formatWhole } from "@/components/ui/some-uiux/blocks/expense/expense-utils";

export type ActOnABudgetAlertStage = "insights" | "category" | "limit";

export interface ActOnABudgetAlertFlowProps {
  /** What the agent noticed, as cards. */
  insights: Insight[];
  /** The category an insight is about. Its main action opens that category; return nothing for one that opens none. */
  categoryFor: (insight: Insight) => string | null | undefined;
  /** Every action press, the one that opens the category too. "dismiss" also hides the card. */
  onAction?: (insight: Insight, action: InsightAction) => void;
  /** Answers about the spending, citing the transactions; stop when the signal aborts. Without it there is no Ask. */
  ask?: (question: string, signal: AbortSignal) => Promise<AskAnswer>;
  /** Questions offered as chips under Ask. */
  suggestions?: string[];
  /** YYYY-MM-DD, for the dates in the evidence. */
  today?: string;
  /** The month's budget by category. */
  lines: BudgetLine[];
  /** Day of the period, from 1. */
  day: number;
  /** Days in the period. */
  days: number;
  /** "December". */
  periodLabel?: string;
  /** Past totals per category, oldest first, shown in the limit sheet as a guide. */
  history?: Record<string, number[]>;
  /** Step of the stepper's - and +. Default 50. */
  step?: number;
  /** Save a category's limit, alert and rollover. The flow shows the new limit at once; put it in `lines`. */
  onLimitChange?: (category: string, change: BudgetLimitChange) => void;
  /** The category open at first, for a link straight to it (with `defaultStage` "category" or "limit"). */
  defaultCategory?: string;
  categories?: ExpenseCategory[];
  /** Default "USD". */
  currency?: string;
  /** Default "en-US". */
  locale?: string;
  /** Controlled stage. Leave it out and the flow keeps its own. "limit" is the category with its limit sheet open. */
  stage?: ActOnABudgetAlertStage;
  defaultStage?: ActOnABudgetAlertStage;
  onStageChange?: (stage: ActOnABudgetAlertStage) => void;
  className?: string;
}

/** A saved limit, kept until `lines` carries it: `from` is the limit it replaced. */
interface Saved {
  from: number;
  change: BudgetLimitChange;
}

/** See the alert, open its category, set a new limit. */
export function ActOnABudgetAlertFlow({ insights, categoryFor, onAction, ask, suggestions, today, lines, day, days, periodLabel, history, step, onLimitChange, defaultCategory, categories = DEFAULT_CATEGORIES, currency = "USD", locale = "en-US", stage: stageProp, defaultStage = "insights", onStageChange, className }: ActOnABudgetAlertFlowProps) {
  const [own, setOwn] = useState<ActOnABudgetAlertStage>(defaultStage);
  const stage = stageProp ?? own;
  const go = (s: ActOnABudgetAlertStage) => {
    setOwn(s);
    onStageChange?.(s);
  };
  const [category, setCategory] = useState<string | null>(defaultCategory ?? null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [saved, setSaved] = useState<Record<string, Saved>>({});
  const [last, setLast] = useState<string | null>(null);

  if (stage === "insights") {
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <SpendInsights
          insights={insights.filter((i) => !dismissed.includes(i.id))}
          ask={ask}
          suggestions={suggestions}
          today={today}
          categories={categories}
          currency={currency}
          locale={locale}
          onAction={(insight, action) => {
            onAction?.(insight, action);
            if (action.id === "dismiss") {
              setDismissed((d) => [...d, insight.id]);
              return;
            }
            const main = insight.actions?.find((a, n) => a.primary ?? n === 0);
            const target = main?.id === action.id ? categoryFor(insight) : null;
            if (!target) return;
            setCategory(target);
            setLast(null);
            go("category");
          }}
        />
      </div>
    );
  }

  // A saved limit shows at once, until the host's lines move off the limit it replaced.
  const shown = lines.map((l) => {
    const s = saved[l.category];
    return s && l.limit === s.from ? { ...l, ...s.change } : l;
  });
  const lastLine = last ? shown.find((l) => l.category === last) : undefined;
  const message = lastLine ? `${categoryOf(categories, lastLine.category).label} limit is now ${formatWhole(lastLine.limit, currency, locale)}.` : category ? `Choose ${categoryOf(categories, category).label} to set a new limit.` : null;

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {message && (
        <p aria-live="polite" className="text-[13px] text-muted-foreground">
          {message}
        </p>
      )}
      <CategoryBudget
        lines={shown}
        day={day}
        days={days}
        periodLabel={periodLabel}
        history={history}
        step={step}
        categories={categories}
        currency={currency}
        locale={locale}
        editing={stage === "limit" ? category : null}
        onEditingChange={(c) => {
          if (c) setCategory(c);
          go(c ? "limit" : "category");
        }}
        onLimitChange={(c, change) => {
          const line = lines.find((l) => l.category === c);
          if (line) setSaved((s) => ({ ...s, [c]: { from: line.limit, change } }));
          setLast(c);
          onLimitChange?.(c, change);
        }}
      />
      <Button variant="secondary" className="self-start" onClick={() => go("insights")}>
        Back to insights
      </Button>
    </div>
  );
}

export default ActOnABudgetAlertFlow;
