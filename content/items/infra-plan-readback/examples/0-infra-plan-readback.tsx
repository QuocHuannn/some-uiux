"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { InfraPlanReadback } from "@/components/ui/some-uiux/infra-plan-readback/infra-plan-readback";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Infra Plan Readback";
export const flush = true;

const WORKSPACES = [
  { value: "staging-ap", label: "staging-ap" },
  { value: "prod-ap", label: "prod-ap" },
];
const PLANS = [
  { value: "storage", label: "Storage change" },
  { value: "routine", label: "Routine" },
  { value: "odd", label: "Odd action" },
];
const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

type Rc = Record<string, unknown>;
const rc = (address: string, type: string, actions: string[], { change = {}, ...rest }: { change?: Rc } & Rc = {}): Rc => ({ address, type, mode: "managed", change: { actions, before: null, after: {}, ...change }, ...rest });

/** A ledger service on a made-up cloud account: the storage plan rebuilds its database and drops an export bucket. */
function planFor(kind: string, env: string) {
  const routine = [
    rc("aws_ecs_service.ledger_api", "aws_ecs_service", ["update"]),
    rc("aws_cloudwatch_log_group.ledger_jobs", "aws_cloudwatch_log_group", ["create"]),
    rc("aws_iam_role_policy.ledger_reader", "aws_iam_role_policy", ["update"]),
    rc('aws_route53_record.ledger["api.ledger.internal"]', "aws_route53_record", ["create"]),
  ];
  const changes =
    kind === "routine"
      ? routine
      : kind === "odd"
        ? [...routine, rc("aws_sqs_queue.ledger_events", "aws_sqs_queue", ["archive"])]
        : [
            rc("aws_db_instance.ledger", "aws_db_instance", ["delete", "create"], {
              action_reason: "replace_because_cannot_update",
              change: {
                before: { storage_encrypted: false, kms_key_id: null, skip_final_snapshot: true, password: "not-a-real-secret" },
                after: { storage_encrypted: true, password: "not-a-real-secret" },
                replace_paths: [["storage_encrypted"], ["kms_key_id"]],
                after_unknown: { kms_key_id: true },
                before_sensitive: { password: true },
                after_sensitive: { password: true },
              },
            }),
            rc("aws_s3_bucket.ledger_exports", "aws_s3_bucket", ["delete"], { action_reason: "delete_because_no_resource_config", change: { before: { bucket: `ledger-exports-${env}`, force_destroy: true }, after: null } }),
            rc("aws_lb_target_group.ledger_blue", "aws_lb_target_group", ["create", "delete"], { action_reason: "replace_because_cannot_update", change: { before: { port: 8080 }, after: { port: 9090 }, replace_paths: [["port"]] } }),
            ...routine,
          ];
  return { format_version: "1.2", terraform_version: "1.9.5", variables: { environment: { value: env.startsWith("prod") ? "production" : "staging" } }, resource_changes: changes, planned_values: {} };
}

export default function InfraPlanReadbackExample() {
  const [workspace, setWorkspace] = useState("prod-ap");
  const [kind, setKind] = useState("storage");
  const [outcome, setOutcome] = useState("ok");
  const [note, setNote] = useState("");
  const plan = useMemo(() => planFor(kind, workspace), [kind, workspace]);

  return (
    <div className="mx-auto grid w-full max-w-[600px] justify-items-center gap-3 px-4 py-10">
      <InfraPlanReadback
        plan={plan}
        workspace={workspace}
        onApply={() => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          setNote("");
          window.setTimeout(() => {
            if (outcome === "fail") {
              setNote("Apply stopped: the state lock is held by another run. Nothing changed.");
              return reject(new Error("locked"));
            }
            setNote(`Applied to ${workspace}.`);
            resolve();
          }, 1200);
          return promise;
        }}
        onCancel={() => setNote("Cancelled. Nothing was applied.")}
      />
      <p role="status" className="min-h-5 w-full max-w-xl text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">
        {note}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Workspace">
            <SegmentedControl aria-label="Workspace" size="sm" options={WORKSPACES} value={workspace} onValueChange={setWorkspace} />
          </PanelRow>
          <PanelRow label="Plan">
            <SegmentedControl aria-label="Plan" size="sm" options={PLANS} value={kind} onValueChange={setKind} />
          </PanelRow>
          <PanelRow label="Apply">
            <SegmentedControl aria-label="Apply result" size="sm" options={OUTCOMES} value={outcome} onValueChange={setOutcome} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
