"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import {
  CONTACT_FIELDS,
  DEFAULT_OWNER_PLAN,
  assignOwners,
  buildPlan,
  clusterRows,
  columnsOf,
  createMemoryImportAdapter,
  errorFile,
  ownerRows,
  parseTable,
  planUnits,
  suggestMapping,
  tradeShowCsv,
  validateRows,
} from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import type { ImportPlan } from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import { ImportJob } from "@/components/ui/some-uiux/blocks/crm/import-job/import-job";

export const title = "Import Job";

const { table } = parseTable(tradeShowCsv());
const mapping = suggestMapping(columnsOf(table), CONTACT_FIELDS, {});

/** The plan the review would hand over for the trade show list: 147 new, 2 updated, 3 skipped, 2 held. */
async function trade(): Promise<ImportPlan> {
  const lookup = createMemoryImportAdapter({ latency: 1 });
  const validated = validateRows(table, mapping, CONTACT_FIELDS, {});
  const { clusters, possible } = clusterRows(validated.rows);
  const units = planUnits({ validated, clusters, possible });
  const existing = await lookup.findMatches(units.map((u) => ({ line: u.line, email: u.values.email, phone: u.values.phone, code: u.values.code })));
  const records = await lookup.records(existing.flatMap((m) => m.recordIds));
  const input = { validated, clusters, possible, existing, records, tag: "Import 25 Nov" };
  const owners = assignOwners(ownerRows(planUnits(input)), DEFAULT_OWNER_PLAN, await lookup.members());
  return buildPlan({ ...input, owners });
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m3.4 8.4 3 3 6.2-6.6" />
  </svg>
);

/** What the demo controls say about the backend. The adapter reads it when it works, so a click changes the very next step. */
const live = { slow: false, edits: true };

export default function ImportJobExample() {
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [slow, setSlow] = useState(live.slow);
  const [edits, setEdits] = useState(live.edits);
  // A fresh adapter, and a fresh block, each time: Start over.
  const [round, setRound] = useState(0);
  const adapter = useMemo(
    () => createMemoryImportAdapter({ pace: () => (live.slow ? 60 : 7), latency: () => (live.slow ? 900 : 120), teammateEdits: () => live.edits }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round],
  );

  useEffect(() => {
    let alive = true;
    void trade().then((p) => alive && setPlan(p));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <div className="my-2">
        {plan && (
          <ImportJob
            key={round}
            adapter={adapter}
            plan={plan}
            source="trade-show-leads-nov.csv"
            details={["Owners from the file, the rest by round robin"]}
            errorFile={(rows) => errorFile(table, rows)}
            onOpen={() => setRound((r) => r + 1)}
          />
        )}
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" aria-pressed={slow} icon={slow ? <Check /> : undefined} className={`${slow ? PRESSED : UNPRESSED} px-[9px]`} onClick={() => ((live.slow = !live.slow), setSlow(live.slow))}>
              Slow backend
            </Button>
            <Button variant="secondary" size="sm" aria-pressed={edits} icon={edits ? <Check /> : undefined} className={`${edits ? PRESSED : UNPRESSED} px-[9px]`} onClick={() => ((live.edits = !live.edits), setEdits(live.edits))}>
              A teammate edits after
            </Button>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRound((r) => r + 1)}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
