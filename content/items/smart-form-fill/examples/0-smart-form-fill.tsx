"use client";

import { useRef, useState } from "react";
import { SmartFormFill } from "@/components/ui/some-uiux/smart-form-fill/smart-form-fill";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { DELIVERY_FIELDS, DELIVERY_SAMPLES, demoExtract } from "./demo-data";

export const title = "Smart Form Fill";

export default function SmartFormFillExample() {
  const [failRead, setFailRead] = useState(false);
  const [failSave, setFailSave] = useState(false);
  // Read when a call starts, so flipping a switch never changes a call already running.
  const flags = useRef({ read: false, save: false });

  return (
    <>
      <SmartFormFill
        model={{ name: "Lumen Swift 2" }}
        className="mx-auto"
        title="Delivery request"
        description="Paste the customer's message or your call notes and the fields fill themselves. Anything uncertain is marked for you to check."
        submitLabel="Save request"
        fields={DELIVERY_FIELDS}
        samples={DELIVERY_SAMPLES}
        autoPlay
        simulated
        extract={(text, context) => {
          const fail = flags.current.read;
          return demoExtract(text, context, fail);
        }}
        onSubmit={async () => {
          await new Promise((r) => setTimeout(r, 700));
          if (flags.current.save) throw new Error("The delivery desk is offline. Nothing was saved.");
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reading">
            <Switch
              checked={failRead}
              onCheckedChange={(on) => {
                flags.current.read = on;
                setFailRead(on);
              }}
              label="Fail every read"
            />
          </PanelRow>
          <PanelRow label="Saving">
            <Switch
              checked={failSave}
              onCheckedChange={(on) => {
                flags.current.save = on;
                setFailSave(on);
              }}
              label="Fail the save"
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
