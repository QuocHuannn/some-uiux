"use client";

import { useState } from "react";
import { SetupWizard } from "@/components/ui/some-uiux/blocks/setup/setup-wizard";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { useSteps } from "./0-setup-wizard";

export const title = "In a dialog";

export default function InDialogExample() {
  const [open, setOpen] = useState(false);
  const { steps } = useSteps();
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open the wizard
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Set up Northwind" size="lg">
        <SetupWizard variant="plain" steps={steps} success={{ title: "You're set up", description: "Your first agent can run now." }} onFinish={() => {}} />
      </Dialog>
    </>
  );
}
