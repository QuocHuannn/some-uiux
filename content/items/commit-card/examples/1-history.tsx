"use client";

import { CommitCard, type Commit } from "@/components/ui/some-uiux/commit-card/commit-card";

export const title = "A branch's commits";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 4, 10, 0);

const COMMITS: Commit[] = [
  { hash: "c41d9e0a7f", message: "test(billing): cover the leap-year cycle", author: { name: "Build agent", initials: "BA" }, date: NOW - 1000 * 60 * 3, files: [{ path: "tests/billing/proration.test.ts", status: "M", added: 18, removed: 0 }] },
  { hash: "7ab02c55e1", message: "refactor: move money helpers into lib/money and rename formatCents to formatMoney across the app", author: { name: "Jonas Pereira" }, date: NOW - DAY, branch: "main", files: [{ path: "src/lib/money/format.ts", oldPath: "src/utils/cents.ts", status: "R", added: 4, removed: 4 }, { path: "src/app/billing/page.tsx", status: "M", added: 2, removed: 2 }] },
  { hash: "e9917fd203", message: "chore: bump the lockfile", author: { name: "Mira Okafor" }, date: NOW - 9 * DAY },
];

export default function HistoryExample() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3 py-4">
      {COMMITS.map((c) => (
        <CommitCard key={c.hash} commit={c} href={`#${c.hash}`} now={NOW} />
      ))}
    </div>
  );
}
