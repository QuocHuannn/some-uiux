import type { InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";

const LABELS: Record<string, string> = { to: "To", from: "From", sends: "Sends", subject: "Subject" };

/** The detail of the digest request: its fields, what will be sent, and a note. */
export function renderDigest(item: InboxItem, lines: string[]) {
  if (item.kind !== "custom") return null;
  const data = (item.data ?? {}) as Record<string, string>;
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col gap-2">
        {Object.entries(data).map(([k, v]) => (
          <div key={k} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 text-[13.5px]">
            <dt className="text-muted-foreground">{LABELS[k] ?? k}</dt>
            <dd className="min-w-0">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-[12px] border bg-background p-4">
        <div className="text-[12.5px] text-muted-foreground">What will be sent</div>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-4 text-[13.5px] leading-relaxed">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
      <p className="text-[12.5px] leading-relaxed text-muted-foreground">Approve sends it at the time above. Deny keeps it as a draft for the agent to rewrite.</p>
    </div>
  );
}
