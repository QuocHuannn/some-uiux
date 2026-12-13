import { Activity, Gauge, ShieldCheck, Workflow } from "lucide-react";

/** Four steps of a product tour, each with a tiny figure drawn from tokens. */
export const PANES = [
  {
    id: "plan",
    icon: <Workflow />,
    step: "Step 1",
    title: "The agent plans in the open",
    body: "Before it calls a tool, the plan is on screen: goals, steps and the tools each step may use. Edit it, or let it run.",
    rows: ["Read the ticket", "Look up the order", "Draft a refund"],
    tone: "var(--chart-1)",
  },
  {
    id: "trace",
    icon: <Activity />,
    step: "Step 2",
    title: "Every call is traced",
    body: "Tokens, latency and cost per step, as they happen. A failed call shows its error and the retry next to it.",
    rows: ["search_orders · 412 ms", "get_customer · 188 ms", "draft_reply · 1.9 s"],
    tone: "var(--chart-3)",
  },
  {
    id: "guard",
    icon: <ShieldCheck />,
    step: "Step 3",
    title: "Risky actions wait for a person",
    body: "Refunds over your limit, emails to many people and deletes stop and ask. Approve from the run or from chat.",
    rows: ["Refund $240 · needs approval", "Email 1 customer · allowed", "Delete draft · allowed"],
    tone: "var(--chart-4)",
  },
  {
    id: "budget",
    icon: <Gauge />,
    step: "Step 4",
    title: "Budgets end runaway runs",
    body: "Caps per run, per day and per team. A run that hits its cap stops cleanly and tells you where it got to.",
    rows: ["This run · $0.18 of $1.00", "Today · $41 of $200", "Support team · 62% of month"],
    tone: "var(--chart-5)",
  },
];

export function TourPane({ icon, step, title, body, rows, tone }: (typeof PANES)[number]) {
  return (
    <article className="grid min-h-[340px] gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:grid-cols-[1.1fr_1fr] sm:p-8">
      <div className="flex flex-col">
        <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg text-white [&_svg]:size-4" style={{ background: tone }}>
            {icon}
          </span>
          {step}
        </p>
        <h3 className="mt-4 text-[22px] leading-tight font-semibold tracking-tight">{title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-pretty text-muted-foreground">{body}</p>
        <a href={`#${step.toLowerCase().replace(" ", "-")}`} className="mt-auto inline-flex min-h-10 items-center pt-4 text-[13px] font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Read the docs for this step
        </a>
      </div>
      <ul className="flex flex-col justify-center gap-2 self-center rounded-xl border border-border bg-background p-3">
        {rows.map((r) => (
          <li key={r} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px]">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: tone }} />
            {r}
          </li>
        ))}
      </ul>
    </article>
  );
}
