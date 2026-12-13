"use client";

import { useMemo, useState } from "react";
import { KanbanBoard, type KanbanCard, type KanbanColumn, type KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-board";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Kanban Board";

const COLUMNS: KanbanColumn[] = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To do" },
  { id: "doing", title: "In progress", limit: 3 },
  { id: "review", title: "In review", limit: 4 },
  { id: "agents", title: "Agent running", locked: true },
  { id: "done", title: "Done" },
];

const PEOPLE: KanbanPerson[] = [
  { id: "mai", name: "Mai Tran" },
  { id: "jonas", name: "Jonas Weber" },
  { id: "priya", name: "Priya Nair", avatar: "/demo/avatars/ana-costa.svg" },
  { id: "builder", name: "Builder agent", kind: "agent", model: "Atlas 5" },
  { id: "checker", name: "QA agent", kind: "agent", model: "Nova 5" },
];

const BUG = { text: "Bug", tone: "danger" } as const;

/** The sample board. Blocked cards get their Deny / Approve footer at render time. */
function sample(): KanbanCard[] {
  return [
    { id: "c1", column: "backlog", key: "INV-201", title: "Credit notes for partial refunds", labels: ["API"], points: 5, assignee: "priya" },
    { id: "c2", column: "backlog", key: "INV-214", title: "Invoice PDF: right-to-left languages", labels: ["UI"], points: 3 },
    { id: "c3", column: "backlog", key: "INV-219", title: "Dunning emails: pause during disputes", points: 2, assignee: "mai" },
    { id: "c4", column: "todo", key: "INV-188", title: "VAT reverse charge for EU business customers", labels: ["Tax", "API"], due: "2026-06-14", checklist: { done: 1, total: 4 }, points: 8, assignee: "jonas" },
    { id: "c5", column: "todo", key: "INV-190", title: "Proration preview in the plan switcher", labels: ["UI"], due: "2026-06-18", points: 3, assignee: "mai" },
    { id: "c6", column: "todo", key: "INV-193", title: "Rounding drift on multi-currency totals", labels: [BUG], points: 2, assignee: "priya" },
    { id: "c7", column: "doing", key: "INV-171", title: "Usage-based line items from the metering service", labels: ["API"], due: "2026-06-10", checklist: { done: 3, total: 5 }, points: 8, assignee: "jonas" },
    { id: "c8", column: "doing", key: "INV-176", title: "Invoice timeline component", labels: ["UI"], checklist: { done: 2, total: 6 }, points: 5, assignee: "mai" },
    { id: "c9", column: "doing", key: "INV-180", title: "Backfill tax IDs for legacy accounts", labels: ["Infra"], points: 3, assignee: "priya" },
    { id: "c10", column: "doing", key: "INV-182", title: "Webhook retries with jittered backoff", labels: ["Infra", "API"], due: "2026-06-09", points: 3, assignee: "builder", state: "failed" },
    { id: "c11", column: "review", key: "INV-165", title: "Migrate invoice numbering to per-entity sequences", labels: ["API"], points: 5, assignee: "builder", state: "blocked" },
    { id: "c12", column: "review", key: "INV-168", title: "Empty state for the invoices list", labels: ["UI"], checklist: { done: 4, total: 4 }, points: 1, assignee: "mai" },
    { id: "c13", column: "agents", key: "INV-170", title: "Write tests for proration edge cases", points: 3, assignee: "checker", state: "busy", locked: true },
    { id: "c14", column: "agents", key: "INV-172", title: "Regenerate API client from OpenAPI spec", points: 2, assignee: "builder", state: "busy", locked: true, progress: 0.62 },
    { id: "c15", column: "done", key: "INV-150", title: "Paylane customer sync", labels: ["API"], checklist: { done: 3, total: 3 }, points: 5, assignee: "jonas" },
    { id: "c16", column: "done", key: "INV-155", title: "Invoice email template refresh", labels: ["UI"], points: 2, assignee: "priya" },
  ];
}

/** 100 cards spread over the five open columns, for a feel of a long board. */
function stress(): KanbanCard[] {
  const lanes = [
    { column: "backlog", title: "Reconcile payouts", label: "API", points: 1, assignee: "mai" },
    { column: "todo", title: "Audit refund flow", label: "UI", points: 2, assignee: "jonas" },
    { column: "doing", title: "Tax rate lookup cache", label: BUG, points: 3, assignee: "priya" },
    { column: "review", title: "Invoice preview polish", label: "Tax", points: 5, assignee: "builder" },
    { column: "done", title: "Ledger export to CSV", label: "Infra", points: 8, assignee: "checker" },
  ];
  return Array.from({ length: 100 }, (_, i): KanbanCard => {
    const l = lanes[i % 5]!;
    return {
      id: `s${i}`,
      column: l.column,
      key: `INV-${400 + i}`,
      title: `${l.title} #${i + 1}`,
      labels: [l.label],
      points: l.points,
      ...(i % 7 === 0 ? {} : { assignee: l.assignee }),
      ...(i % 3 === 0 ? { checklist: { done: (4 - ((i / 3) % 4)) % 4, total: 4 } } : {}),
    };
  });
}

type Mode = "sample" | "stress";

export default function Example() {
  const [mode, setMode] = useState<Mode>("sample");
  const [cards, setCards] = useState<KanbanCard[]>(sample);
  const [open, setOpen] = useState<KanbanCard | null>(null);
  const [log, setLog] = useState<{ who: string; text: string }[]>([]);
  const [next, setNext] = useState(301);

  const decide = (id: string, ok: boolean) =>
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, state: ok ? undefined : "failed", column: ok ? "done" : c.column } : c)));
  // Footers are derived on every render (cards coming back through onCardsChange still carry the old ones).
  const withFooters = cards.map((c) => ({
    ...c,
    footer:
      c.state === "blocked" ? (
        <div className="flex gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => decide(c.id, false)}>
            Deny
          </Button>
          <Button size="sm" onClick={() => decide(c.id, true)}>
            Approve
          </Button>
        </div>
      ) : undefined,
  }));

  const switchMode = (m: string) => {
    setMode(m as Mode);
    setCards(m === "stress" ? stress() : sample());
    setLog([]);
  };

  const person = useMemo(() => (open?.assignee ? PEOPLE.find((p) => p.id === open.assignee) : undefined), [open]);
  const colTitle = (id: string) => COLUMNS.find((c) => c.id === id)?.title ?? id;

  return (
    <div>
      <KanbanBoard
        title="Invoicing revamp"
        actions={<Badge>Sprint 14</Badge>}
        columns={COLUMNS}
        people={PEOPLE}
        cards={withFooters}
        onCardsChange={setCards}
        onMove={({ card, to, assignee }) => {
          const who = PEOPLE.find((p) => p.id === (assignee ?? card.assignee))?.name ?? "Someone";
          setLog((l) => [{ who, text: `moved ${card.key ?? card.title} to ${colTitle(to)}` }, ...l]);
        }}
        onAddCard={(column, t) => {
          setCards((cs) => [...cs, { id: `n${next}`, column, key: `INV-${next}`, title: t }]);
          setNext((n) => n + 1);
        }}
        onCardOpen={setOpen}
        className="h-[620px]"
      />
      <p className="mt-3 text-[12.5px] text-muted-foreground">
        {cards.length} cards. Drag with the mouse, hold to drag on touch, or focus a card and press Space, then the arrow keys. &quot;Agent running&quot; is locked: agents move those cards.
      </p>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open?.title} description={open?.key} size="md">
        {open && (
          <div className="flex flex-col gap-4 text-[13.5px]">
            <div className="flex flex-wrap items-center gap-3">
              {person && (
                <span className="inline-flex items-center gap-2">
                  <Avatar label={person.name} size="xs" shape="circle" decorative />
                  {person.name}
                </span>
              )}
              {(open.labels ?? []).map((l) => {
                const label = typeof l === "string" ? { text: l } : l;
                return (
                  <Badge key={label.text} tone={label.tone ?? "neutral"}>
                    {label.text}
                  </Badge>
                );
              })}
              {open.points !== undefined && (
                <span className="text-muted-foreground">
                  Points <span className="text-foreground tabular-nums">{open.points}</span>
                </span>
              )}
            </div>
            <div>
              <h3 className="mb-2 font-medium">Recent activity</h3>
              {log.filter((e) => open.key && e.text.includes(open.key)).length === 0 ? (
                <p className="text-muted-foreground">No activity yet.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {log
                    .filter((e) => open.key && e.text.includes(open.key))
                    .map((e, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <Avatar label={e.who} size="xs" shape="circle" decorative />
                        <span>
                          <span className="font-medium">{e.who}</span> <span className="text-muted-foreground">{e.text}</span>
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Sheet>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cards">
            <SegmentedControl
              size="sm"
              aria-label="Cards"
              value={mode}
              onValueChange={switchMode}
              options={[
                { value: "sample", label: "Sample board" },
                { value: "stress", label: "100 cards" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
