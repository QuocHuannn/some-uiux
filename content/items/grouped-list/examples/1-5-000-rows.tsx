"use client";

import { useMemo, useState } from "react";
import { GroupedList, type GroupedGroup } from "@/components/ui/some-uiux/grouped-list/grouped-list";
import { GROUP_ICON, IssueRow, caption, type Issue, type Status } from "./0-grouped-list";
import type { Priority } from "@/components/ui/some-uiux/priority-bars";

export const title = "5,000 rows";

const COUNTS: [Status, string, number][] = [
  ["progress", "In progress", 605],
  ["todo", "Todo", 881],
  ["backlog", "Backlog", 1492],
  ["done", "Done", 2022],
];
const VERBS = ["Split", "Rename", "Wire", "Add", "Fix", "Trim", "Audit", "Move", "Polish", "Guard"];
const NOUNS = ["mobile nav", "webhook retries", "seat limits", "usage meter", "drawer focus trap", "empty states", "run timeline", "api key rotation", "dark mode contrast", "sign-in redirect"];
const TAGS = ["Billing", "Docs", "Bug", "Design", "Growth", "API"];
const WHO = ["MN", "TA", "SR", "VH", "LK", "DP"];
const PRIO: Priority[] = ["none", "low", "low", "medium", "high", "urgent"];

/** The first rows of "In progress", fixed so the top of the list reads the same on every render. */
const HEAD: [number, string, Priority, string, string, number][] = [
  [110, "Split mobile nav", "none", "Billing", "MN", 16],
  [122, "Rename webhook retries", "none", "Docs", "TA", 26],
  [135, "Wire webhook retries", "high", "Docs", "SR", 18],
  [143, "Add webhook retries", "medium", "Bug", "MN", 9],
  [147, "Fix drawer focus trap", "urgent", "Design", "MN", 19],
  [154, "Trim seat limits", "low", "Growth", "SR", 8],
  [166, "Audit empty states", "medium", "Design", "VH", 8],
  [173, "Add run timeline", "urgent", "Docs", "MN", 21],
  [180, "Split usage meter", "low", "Bug", "LK", 24],
  [201, "Move webhook retries", "low", "Billing", "MN", 17],
  [208, "Wire usage meter", "low", "Design", "SR", 15],
  [217, "Polish drawer focus trap", "none", "Bug", "LK", 16],
];

/** A seeded generator, so the list is the same on every render. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeGroups(): GroupedGroup<Issue>[] {
  const r = rng(7);
  let n = 217;
  return COUNTS.map(([status, label, count]) => ({
    id: status,
    label,
    icon: GROUP_ICON[status],
    items: Array.from({ length: count }, (_, i): Issue => {
      const head = status === "progress" ? HEAD[i] : undefined;
      if (head) {
        const code = `KT-${head[0]}`;
        return { id: code, code, name: head[1], priority: head[2], status, tag: head[3], who: head[4], due: `Nov ${head[5]}` };
      }
      const code = `KT-${(n += 1 + Math.floor(r() * 4))}`;
      const day = 1 + Math.floor(r() * 28);
      return {
        id: code,
        code,
        name: `${VERBS[Math.floor(r() * VERBS.length)]} ${NOUNS[Math.floor(r() * NOUNS.length)]}`,
        priority: PRIO[Math.floor(r() * PRIO.length)],
        status,
        tag: TAGS[Math.floor(r() * TAGS.length)],
        who: WHO[Math.floor(r() * WHO.length)],
        due: `Nov ${day}`,
      };
    }),
  }));
}

export default function GroupedListBig() {
  const groups = useMemo(() => makeGroups(), []);
  const [selected, setSelected] = useState<string | undefined>();
  return (
    <div>
      <GroupedList groups={groups} height={458} label="Issues" selectedId={selected} onSelect={(item) => setSelected(item.id)} onAdd={() => {}} renderRow={(item) => <IssueRow item={item} />} />
      <p className={`mt-2 ${caption}`}>Select a row to open it in a drawer.</p>
    </div>
  );
}
