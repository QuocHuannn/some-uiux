"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { InfraPlanReadback } from "@/components/ui/some-uiux/infra-plan-readback/infra-plan-readback";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Paste a plan";
export const flush = true;

/** A search cluster plan for a made-up workspace, written as `terraform show -json` would print it. */
const JSON_PLAN = JSON.stringify(
  {
    format_version: "1.2",
    terraform_version: "1.8.2",
    variables: { environment: { value: "live" } },
    resource_changes: [
      { address: "module.search.aws_opensearch_domain.catalog", type: "aws_opensearch_domain", mode: "managed", change: { actions: ["create", "delete"], before: { engine_version: "OpenSearch_2.11" }, after: { engine_version: "OpenSearch_2.13" }, replace_paths: [["vpc_options", 0, "subnet_ids"]], before_sensitive: {}, after_sensitive: {} } },
      { address: "module.search.aws_security_group.catalog", type: "aws_security_group", mode: "managed", change: { actions: ["update"], before: {}, after: {} } },
      { address: "aws_cloudwatch_metric_alarm.catalog_red", type: "aws_cloudwatch_metric_alarm", mode: "managed", change: { actions: ["create"], before: null, after: {} } },
      { address: "aws_cloudwatch_metric_alarm.catalog_cpu", type: "aws_cloudwatch_metric_alarm", mode: "managed", previous_address: "aws_cloudwatch_metric_alarm.cpu", change: { actions: ["no-op"], before: {}, after: {} } },
    ],
    planned_values: {},
  },
  null,
  2,
);

const SAMPLES: Record<string, string> = {
  json: JSON_PLAN,
  human: "Terraform will perform the following actions:\n\n  # aws_opensearch_domain.catalog must be replaced\n-/+ resource \"aws_opensearch_domain\" \"catalog\" {\n\nPlan: 1 to add, 0 to change, 1 to destroy.",
  state: JSON.stringify({ format_version: "1.0", terraform_version: "1.8.2", values: { root_module: { resources: [] } } }),
  broken: JSON_PLAN.slice(0, 260),
};
const OPTIONS = [
  { value: "json", label: "Plan JSON" },
  { value: "human", label: "Plan text" },
  { value: "state", label: "State" },
  { value: "broken", label: "Cut off" },
];

export default function PasteAPlanExample() {
  const [sample, setSample] = useState("json");
  const [text, setText] = useState(SAMPLES.json);
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-3 px-4 py-10">
      <label className="grid gap-1.5 text-[13px] font-medium">
        terraform show -json output
        <Textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setNote("");
          }}
          minRows={4}
          spellCheck={false}
          className="max-h-48 font-mono text-[12px]"
        />
      </label>
      <InfraPlanReadback
        plan={text}
        onApply={() => {
          const { promise, resolve } = Promise.withResolvers<void>();
          window.setTimeout(() => {
            setNote("Applied.");
            resolve();
          }, 900);
          return promise;
        }}
        className="justify-self-center"
      />
      <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
        {note}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Paste">
            <SegmentedControl
              aria-label="Sample to paste"
              size="sm"
              options={OPTIONS}
              value={sample}
              onValueChange={(v) => {
                setSample(v);
                setText(SAMPLES[v]);
                setNote("");
              }}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
