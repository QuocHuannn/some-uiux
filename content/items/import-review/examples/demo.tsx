"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CONTACT_FIELDS,
  clusterRows,
  columnsOf,
  createMemoryImportAdapter,
  parseTable,
  suggestMapping,
  tradeShowCsv,
  unitsOf,
  validateRows,
  vietnameseCsv,
} from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import type { Decision, ExistingMatch, ImportPolicy, Rec, Side, Table, ValueFixes } from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import { ImportReview } from "@/components/ui/some-uiux/blocks/crm/import-review/import-review";

export type ReviewSample = "tradeShow" | "vietnamese";

const SAMPLES: Record<ReviewSample, { table: Table; opts: { locale?: string; country?: string } }> = {
  tradeShow: { table: parseTable(tradeShowCsv()).table, opts: {} },
  vietnamese: { table: parseTable(vietnameseCsv()).table, opts: { locale: "vi", country: "VN" } },
};

/** The whole review step on one of the sample files: validate, find duplicates, look the contacts up, keep the person's choices. */
export function ReviewDemo({ sample }: { sample: ReviewSample }) {
  const { table, opts } = SAMPLES[sample];
  const mapping = useMemo(() => suggestMapping(columnsOf(table), CONTACT_FIELDS, opts), [table, opts]);
  const adapter = useMemo(() => createMemoryImportAdapter({ latency: 120 }), []);
  const [fixes, setFixes] = useState<ValueFixes>({});
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [policy, setPolicy] = useState<ImportPolicy>("fill-empty");
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [overrides, setOverrides] = useState<Record<number, Record<string, Side>>>({});
  const [existing, setExisting] = useState<ExistingMatch[] | undefined>();
  const [records, setRecords] = useState<Record<string, Rec>>({});
  const [error, setError] = useState<string | undefined>();
  const [attempt, setAttempt] = useState(0);

  const validated = useMemo(() => validateRows(table, mapping, CONTACT_FIELDS, { ...opts, fixes }), [table, mapping, opts, fixes]);
  const { clusters, possible } = useMemo(() => clusterRows(validated.rows), [validated]);
  const units = useMemo(() => unitsOf({ validated, clusters, possible, decisions }), [validated, clusters, possible, decisions]);

  // The lookup runs on the contacts the file makes, so combining rows asks again.
  useEffect(() => {
    const abort = new AbortController();
    // The previous error stays until this lookup answers; Try again clears it.
    const keys = units.map((u) => ({ line: u.line, email: u.values.email, phone: u.values.phone, code: u.values.code }));
    adapter
      .findMatches(keys, abort.signal)
      .then(async (found) => {
        const ids = [...new Set(found.flatMap((m) => m.recordIds))];
        const recs = await adapter.records(ids, abort.signal);
        if (abort.signal.aborted) return;
        setExisting(found);
        setRecords(recs);
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : "The lookup failed.");
      });
    return () => abort.abort();
  }, [adapter, units, attempt]);

  return (
    <ImportReview
      className="mt-[8.5px] mb-[7.5px]"
      validated={validated}
      fixes={fixes}
      onFix={(key, value) =>
        setFixes((f) => {
          const next = { ...f };
          if (value === undefined) delete next[key];
          else next[key] = value;
          return next;
        })
      }
      clusters={clusters}
      possible={possible}
      decisions={decisions}
      onDecide={(id, d) => setDecisions((all) => ({ ...all, [id]: d }))}
      existing={existing}
      records={records}
      policy={policy}
      onPolicyChange={setPolicy}
      picks={picks}
      onPick={(line, id) => setPicks((p) => ({ ...p, [line]: id }))}
      overrides={overrides}
      onOverride={(line, field, side) => setOverrides((o) => ({ ...o, [line]: { ...o[line], [field]: side } }))}
      checking={existing === undefined && !error}
      checkError={error}
      onRetry={() => (setError(undefined), setAttempt((n) => n + 1))}
      country={opts.country}
      fields={CONTACT_FIELDS}
    />
  );
}
