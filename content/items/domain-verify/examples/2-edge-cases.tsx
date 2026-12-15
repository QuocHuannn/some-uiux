"use client";

import { useState } from "react";
import { DomainVerify, type CheckResult, type DnsRecord } from "@/components/ui/some-uiux/domain-verify/domain-verify";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

type Case = "apex" | "many" | "never";

const MAIL: DnsRecord[] = [
  { id: "mx1", type: "MX", host: "mail-delivery.notifications.customer-portal", value: "10 inbound-primary.mailrelay-eu-west.quillhost.net", purpose: "Receives replies" },
  { id: "spf", type: "TXT", host: "mail-delivery.notifications.customer-portal", value: "v=spf1 include:spf.mailrelay.quillhost.net include:_spf.backup-relay.quillhost.net ~all", purpose: "Allows our servers to send for you" },
  { id: "dkim", type: "TXT", host: "q1._domainkey.mail-delivery.notifications.customer-portal", value: "k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC7vZr1xq9", purpose: "Signs outgoing mail" },
  { id: "dmarc", type: "TXT", host: "_dmarc.mail-delivery.notifications.customer-portal", value: "v=DMARC1; p=none; rua=mailto:reports@quillhost.net", purpose: "Tells inboxes what to do with failures" },
  { id: "caa", type: "CAA", host: "@", value: '0 issue "certs.quillhost.net"', purpose: "Lets us issue the certificate" },
];

const waitFor = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

export default function EdgeCasesExample() {
  const [kase, setKase] = useState<Case>("apex");
  return (
    <>
      <div className="mx-auto w-full max-w-[640px] p-4 sm:p-6">
        <div tabIndex={0} role="region" aria-label="Edge case" className="max-h-[560px] overflow-y-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {kase === "apex" ? (
          <DomainVerify key="apex" defaultDomain="orchardnotes.test" defaultAdded />
        ) : kase === "many" ? (
          <DomainVerify
            key="many"
            title="Notification email domain"
            description="Verify the domain your notification emails come from."
            defaultDomain="mail-delivery.notifications.customer-portal.orchardnotes.test"
            defaultAdded
            recordsFor={() => MAIL}
            lookup={async ({ records, signal, poll }): Promise<CheckResult> => {
              await waitFor(500, signal);
              return { resolvers: { agree: Math.min(5, poll), total: 5 }, records: records.map((r, i) => ({ id: r.id, status: i < poll ? "valid" : "missing" })) };
            }}
          />
        ) : (
          <DomainVerify
            key="never"
            defaultDomain="status.orchardnotes.test"
            defaultAdded
            maxChecks={3}
            pollInterval={600}
            lookup={async ({ records, signal }): Promise<CheckResult> => {
              await waitFor(500, signal);
              return { resolvers: { agree: 0, total: 5 }, records: records.map((r) => ({ id: r.id, status: "missing" })) };
            }}
          />
        )}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl aria-label="Case" value={kase} onValueChange={(v) => setKase(v as Case)} options={[{ value: "apex", label: "Bare" }, { value: "many", label: "Many" }, { value: "never", label: "Stuck" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
