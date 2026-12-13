"use client";

import { useState } from "react";
import { AgentInbox, type InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";
import { DIGEST_LINES, seedItems } from "../demo-data";
import { renderDigest } from "./digest";

export const title = "On a phone";

export default function OnAPhone() {
  const [items, setItems] = useState<InboxItem[]>(() => seedItems(Date.now()));
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <AgentInbox className="h-[32rem]" items={items} onResolve={(item) => setItems((all) => all.filter((i) => i.id !== item.id))} renderItem={(item) => renderDigest(item, DIGEST_LINES)} />
    </div>
  );
}
