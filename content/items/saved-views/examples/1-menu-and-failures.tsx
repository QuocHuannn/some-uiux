"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SavedViews, type SavedView } from "@/components/ui/some-uiux/saved-views/saved-views";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { Inbox, Siren, UserRound } from "lucide-react";

export const title = "Menu and failures";

interface Query {
  assignee: string;
  priority: string;
}
const VIEWS: SavedView<Query>[] = [
  { id: "mine", name: "Assigned to me", icon: <UserRound />, isDefault: true, data: { assignee: "me", priority: "any" } },
  { id: "urgent", name: "Urgent, unassigned", icon: <Siren />, data: { assignee: "nobody", priority: "p1" } },
  { id: "everything", name: "Everything open in the support queue this quarter", icon: <Inbox />, data: { assignee: "anyone", priority: "any" } },
];

export default function MenuExample() {
  const [server, setServer] = useState("ok");
  const [variant, setVariant] = useState<"select" | "tabs">("select");
  const [query, setQuery] = useState<Query>(VIEWS[0]!.data!);
  const [views, setViews] = useState(VIEWS);
  // Every callback answers after 0.7s; "Fails" rejects, so the change rolls back with a message.
  const call = () => new Promise<void>((resolve, reject) => setTimeout(() => (server === "ok" ? resolve() : reject(new Error("offline"))), 700));
  return (
    <>
      <div className="mx-auto grid w-full max-w-xl gap-3 p-4 sm:p-5">
        <SavedViews
          key={variant}
          variant={variant}
          aria-label="Ticket views"
          views={views}
          onViewsChange={setViews}
          currentData={query}
          onActiveChange={(id) => {
            const v = views.find((x) => x.id === id);
            if (v?.data) setQuery(v.data);
          }}
          onReset={(v) => v.data && setQuery(v.data)}
          onSave={call}
          onCreate={call}
          onRename={call}
          onDuplicate={call}
          onDelete={call}
          onSetDefault={call}
        />
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
          <span>Priority</span>
          <SegmentedControl aria-label="Priority" size="sm" value={query.priority} onValueChange={(p) => setQuery((q) => ({ ...q, priority: p }))} options={[{ value: "any", label: "Any" }, { value: "p1", label: "P1" }, { value: "p2", label: "P2" }]} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={variant} onValueChange={(v) => setVariant(v as "select" | "tabs")} options={[{ value: "select", label: "Menu" }, { value: "tabs", label: "Tabs" }]} />
          </PanelRow>
          <PanelRow label="Server">
            <SegmentedControl aria-label="Server" size="sm" value={server} onValueChange={setServer} options={[{ value: "ok", label: "Accepts" }, { value: "fail", label: "Fails" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
