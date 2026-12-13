"use client";

import { ConversationList } from "@/components/ui/some-uiux/blocks/chat/conversation-list";

export const title = "Empty";

export default function ConversationListEmpty() {
  return (
    <div className="w-full max-w-[384px] rounded-2xl border bg-card p-2">
      <ConversationList conversations={[]} onSelect={() => {}} search={false} empty="Nothing here yet. Your chats will be listed here." />
    </div>
  );
}
