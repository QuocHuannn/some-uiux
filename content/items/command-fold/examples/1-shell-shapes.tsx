"use client";

import { useState } from "react";
import { CommandFold } from "@/components/ui/some-uiux/command-fold/command-fold";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Loops, ifs, heredocs";

const COMMANDS: Record<string, { label: string; command: string }> = {
  if: {
    label: "if / else",
    command: `if [ -f .env.local ]; then echo "using local env"; set -a; . ./.env.local; set +a; else echo "no .env.local" >&2; exit 1; fi && node scripts/migrate.mjs --dry-run`,
  },
  loop: {
    label: "Loop + subshell",
    command: `for pkg in packages/*; do (cd "$pkg" && [ -f package.json ] && pnpm run --if-present build || echo "skip $pkg"); done; du -sh packages/*/dist | sort -h`,
  },
  heredoc: {
    label: "Heredoc",
    command: `mkdir -p tmp && cat > tmp/seed.sql <<'SQL'
insert into teams (id, name) values (1, 'Tidewater'); insert into runs (team_id, tokens) values (1, 48210);
SQL
psql "$DATABASE_URL" -f tmp/seed.sql && rm tmp/seed.sql`,
  },
  short: { label: "Already short", command: "git diff --stat main" },
};

export default function ShellShapesExample() {
  const [which, setWhich] = useState("if");
  const c = COMMANDS[which]!;
  return (
    <div className="mx-auto w-full max-w-[620px] py-4">
      <CommandFold key={which} title={c.label} command={c.command} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Command">
            <SegmentedControl aria-label="Command" size="sm" value={which} onValueChange={setWhich} options={Object.entries(COMMANDS).map(([value, { label }]) => ({ value, label }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
