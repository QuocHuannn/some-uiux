"use client";

import { useState } from "react";
import { AgentInbox, type InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";
import { DIGEST_LINES, seedItems } from "../demo-data";
import { renderDigest } from "./digest";

export const title = "Your own kind";

export default function YourOwnKind() {
  const [items, setItems] = useState<InboxItem[]>(() => seedItems(Date.now()).filter((i) => i.id === "digest" || i.id === "refund"));
  return <AgentInbox className="h-[26rem]" items={items} onResolve={(item) => setItems((all) => all.filter((i) => i.id !== item.id))} renderItem={(item) => renderDigest(item, DIGEST_LINES)} />;
}
