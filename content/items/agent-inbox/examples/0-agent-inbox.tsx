"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AgentInbox, type InboxGroupBy, type InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { DIGEST_LINES, incoming, seedItems } from "../demo-data";
import { renderDigest } from "./digest";

export const title = "Agent Inbox";

export default function AgentInboxExample() {
  const [items, setItems] = useState<InboxItem[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setItems(seedItems(Date.now())), []);
  const [group, setGroup] = useState<InboxGroupBy>("none");
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);
  const n = useRef(0);

  const onResolve = useCallback(async (item: InboxItem) => {
    await new Promise((r) => setTimeout(r, 300));
    if (failRef.current) {
      setFail(false);
      throw new Error("failed");
    }
    setItems((all) => all.filter((i) => i.id !== item.id));
  }, []);

  return (
    <>
      <AgentInbox key={group} items={items} defaultGroupBy={group} onResolve={onResolve} renderItem={(item) => renderDigest(item, DIGEST_LINES)} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Group">
            <SegmentedControl
              aria-label="Group"
              size="sm"
              value={group}
              onValueChange={(v) => setGroup(v as InboxGroupBy)}
              options={[
                { value: "none", label: "None" },
                { value: "agent", label: "Agent" },
                { value: "kind", label: "Kind" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
              Fail the next resolve
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setItems((all) => [{ ...incoming(Date.now(), n.current), id: `in-${n.current++}-${Date.now()}` }, ...all])}>
              An agent asks something
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setItems(seedItems(Date.now()))}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
