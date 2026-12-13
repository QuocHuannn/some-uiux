"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import {
  CONTACT_FIELDS,
  DEFAULT_OWNER_PLAN,
  DEMO_MEMBERS,
  assignOwners,
  columnsOf,
  importable,
  parseTable,
  suggestMapping,
  tradeShowCsv,
  validateRows,
} from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import type { OwnerPlan } from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import { OwnerRules } from "@/components/ui/some-uiux/blocks/crm/owner-rules/owner-rules";

export const title = "Owner Rules";

// The 153 rows of the trade show list that can be imported: 129 name an owner, 20 leave it empty, 4 name no one we can use.
const { table } = parseTable(tradeShowCsv());
const rows = validateRows(table, suggestMapping(columnsOf(table), CONTACT_FIELDS, {}), CONTACT_FIELDS, {}).rows.filter(importable);

/** What "Fallback" switches: the rows no rule settles go to one person instead of being shared out. */
const BY_PERSON: OwnerPlan["fallback"] = { type: "member", member: "noor" };

export default function OwnerRulesExample() {
  const [plan, setPlan] = useState<OwnerPlan>(DEFAULT_OWNER_PLAN);
  const result = useMemo(() => assignOwners(rows, plan, DEMO_MEMBERS), [plan]);
  const toOnePerson = plan.fallback.type === "member";
  return (
    <>
      <OwnerRules
        className="my-2"
        members={DEMO_MEMBERS}
        plan={plan}
        onPlanChange={setPlan}
        result={result}
        hasOwnerColumn
        updating={2}
        byField={[
          { key: "source", label: "Lead source", values: ["Trade show", "Referral", "Website"].map((value) => ({ value, count: rows.filter((r) => r.values.source === value).length })) },
        ]}
      />
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={toOnePerson}
            className={toOnePerson ? PRESSED : UNPRESSED}
            onClick={() => setPlan((p) => ({ ...p, fallback: toOnePerson ? DEFAULT_OWNER_PLAN.fallback : BY_PERSON }))}
          >
            Fallback
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
