"use client";

import { useRef, useState } from "react";
import { Smile } from "lucide-react";
import { EmojiPicker, EmojiPickerPopover, type EmojiPick } from "@/components/ui/some-uiux/emoji-picker/emoji-picker";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Emoji Picker";

export default function EmojiPickerExample() {
  const [picked, setPicked] = useState<EmojiPick | null>(null);
  const [status, setStatus] = useState("Reviewing the eval run");
  const [statusEmoji, setStatusEmoji] = useState("🧪");
  const [note, setNote] = useState("Ship the new retriever on Thursday ");
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [key, setKey] = useState(0);

  // Insert at the caret and move the caret after the emoji (focus stays in the picker; it returns to the button on close).
  const insert = (emoji: string) => {
    const el = noteRef.current;
    const start = el?.selectionStart ?? note.length;
    const end = el?.selectionEnd ?? note.length;
    setNote(note.slice(0, start) + emoji + note.slice(end));
    requestAnimationFrame(() => {
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  return (
    <>
      <div className="flex flex-col items-center gap-8 px-4 py-8 md:flex-row md:items-start md:justify-center">
        <div className="flex flex-col items-center gap-3">
          <EmojiPicker key={key} persist="su-emoji-demo" onSelect={setPicked} />
          <p role="status" className="h-5 text-[12.5px] text-muted-foreground">
            {picked ? (
              <>
                Picked <span className="text-[15px]">{picked.emoji}</span> {picked.name}
              </>
            ) : (
              "Nothing picked yet"
            )}
          </p>
        </div>

        <div className="flex w-full max-w-[320px] flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <span id="emoji-status" className="text-[13px] font-medium">
              Your status
            </span>
            <div className="flex items-center gap-2">
              <EmojiPickerPopover
                persist="su-emoji-demo"
                onSelect={(s) => setStatusEmoji(s.emoji)}
                trigger={
                  <Button variant="secondary" size="md" aria-label={`Status emoji: ${statusEmoji}. Change`} className="w-9 px-0 text-[17px]">
                    {statusEmoji}
                  </Button>
                }
              />
              <input
                aria-labelledby="emoji-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-8 min-w-0 flex-1 rounded-[9px] border bg-background px-3 text-[13.5px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="emoji-note" className="text-[13px] font-medium">
              Note to the team
            </label>
            <div className="rounded-xl border bg-background focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25">
              <textarea
                id="emoji-note"
                ref={noteRef}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="block w-full resize-none bg-transparent px-3 pt-2.5 text-[13.5px] leading-5 outline-none"
              />
              <div className="flex items-center justify-between px-1.5 pb-1.5">
                <EmojiPickerPopover
                  side="top"
                  closeOnSelect={false}
                  persist="su-emoji-demo"
                  onSelect={(s) => insert(s.emoji)}
                  trigger={<Button variant="ghost" size="sm" icon={<Smile />} aria-label="Insert emoji" />}
                />
                <span className="pr-1.5 text-[11.5px] text-muted-foreground">Stays open to add several</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Recents">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                localStorage.removeItem("su-emoji-demo");
                setKey((k) => k + 1);
                setPicked(null);
              }}
            >
              Clear recently used
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
