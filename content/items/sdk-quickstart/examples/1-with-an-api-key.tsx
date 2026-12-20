"use client";

import { useState } from "react";
import { SdkQuickstart } from "@/components/ui/some-uiux/sdk-quickstart/sdk-quickstart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "With an API key";

const TS = `import { Postlark } from "postlark";

const mail = new Postlark("{{key}}");

await mail.send({
  to: "ines@harbourcafe.example",
  template: "table-ready",
  data: { table: 12, wait: "5 minutes" },
});`;

const PY = `from postlark import Postlark

mail = Postlark("{{key}}")

mail.send(
    to="ines@harbourcafe.example",
    template="table-ready",
    data={"table": 12, "wait": "5 minutes"},
)`;

const CURL = `curl https://api.example.com/v1/send \\
  -H "Authorization: Bearer {{key}}" \\
  -d to=ines@harbourcafe.example \\
  -d template=table-ready`;

const OUTPUT = `queued msg_7Hc2 → ines@harbourcafe.example
delivered in 1.4 s`;

export default function WithAnApiKeyExample() {
  const [mode, setMode] = useState("generate");
  return (
    <>
      <SdkQuickstart
        key={mode}
        className="py-6 sm:py-8"
        title="Send your first message"
        lead="Three short steps from an empty project to a delivered email."
        install={[
          { label: "npm", command: "npm install postlark" },
          { label: "pnpm", command: "pnpm add postlark" },
          { label: "pip", command: "pip install postlark" },
        ]}
        apiKey={{
          filename: "postlark.env",
          code: "POSTLARK_KEY={{key}}",
          placeholder: "PASTE_KEY_HERE",
          value: mode === "signed-in" ? "pl_demo_q4m8wz2c7tnk5hrx" : undefined,
          generate:
            mode === "fails"
              ? (signal) =>
                  new Promise((_, reject) => {
                    const t = setTimeout(() => reject(new Error("Key service is unavailable. Nothing was created.")), 900);
                    signal.addEventListener("abort", () => clearTimeout(t));
                  })
              : undefined,
        }}
        snippets={[
          { label: "TypeScript", language: "ts", filename: "send.ts", code: TS, output: OUTPUT },
          { label: "Python", language: "python", filename: "send.py", code: PY, output: OUTPUT },
          { label: "cURL", language: "bash", code: CURL, output: OUTPUT },
        ]}
        stepTitles={["Install", "Write the call", "Send it"]}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Key">
            <SegmentedControl
              aria-label="Key"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "generate", label: "Generate" },
                { value: "fails", label: "Service fails" },
                { value: "signed-in", label: "Signed in" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
