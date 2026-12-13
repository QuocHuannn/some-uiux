"use client";

import { CohortRetention } from "@/components/ui/some-uiux/cohort-retention/cohort-retention";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { ACCENTS, COHORTS } from "./data";

export const title = "Accents";

/** The last five cohorts, so three tables fit side by side. Each cell's text picks the theme foreground or background by measured contrast. */
const RECENT = COHORTS.slice(-5);

export default function AccentsExample() {
  return (
    <div className="grid w-full max-w-[1080px] gap-3 lg:grid-cols-3">
      {(["orange", "teal", "deep"] as const).map((key) => (
        <Card key={key} className="min-w-0" style={{ "--su-accent": ACCENTS[key].value } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>{ACCENTS[key].label}</CardTitle>
          </CardHeader>
          <CardContent>
            <CohortRetention label={`Weekly retention, ${ACCENTS[key].label.toLowerCase()} accent`} cohorts={RECENT} unit="workspaces" legend={false} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
