"use client";

import { useState } from "react";
import { ProfilePage } from "@/components/ui/some-uiux/profile-page/profile-page";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Profile Page";

export default function ProfilePageExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <ProfilePage key={run} className="mx-auto" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
