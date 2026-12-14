"use client";

import { useEffect, useState } from "react";
import { AgentInbox, type InboxItem } from "@/components/ui/some-uiux/agent-inbox/agent-inbox";
import { DIGEST_LINES, seedItems } from "../demo-data";
import { renderDigest } from "./digest";

export const title = "Your own kind";

export default function YourOwnKind() {
  const [items, setItems] = useState<InboxItem[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setItems(seedItems(Date.now()).filter((i) => i.id === "digest" || i.id === "refund")), []);
  return <AgentInbox className="h-[26rem]" items={items} onResolve={(item) => setItems((all) => all.filter((i) => i.id !== item.id))} renderItem={(item) => renderDigest(item, DIGEST_LINES)} />;
}
