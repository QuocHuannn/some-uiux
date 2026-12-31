"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { HANDWRITING_WORDS } from "@/components/ui/some-uiux/handwriting/handwriting-words";
import { Input } from "@/components/ui/some-uiux/input";
import { SignedFooter } from "@/components/ui/some-uiux/signed-footer/signed-footer";

export const title = "Any name, or strokes of your own";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();
const LINKS = [
  { title: "Site", links: [{ label: "Work", href: "#work" }, { label: "Journal", href: "#journal" }] },
  { title: "Elsewhere", links: [{ label: "Newsletter", href: "#letter" }, { label: "Say hello", href: "#hello" }] },
];

export default function Example() {
  const [typed, setTyped] = useState("Zoë Lindqvist");
  const [name, setName] = useState(typed);
  const [turn, setTurn] = useState(0);
  const [drawn, setDrawn] = useState(false);
  return (
    <div className="mx-auto w-full max-w-4xl">
      <form
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!typed.trim()) return;
          setDrawn(false);
          setName(typed.trim());
          setTurn((n) => n + 1);
        }}
      >
        <label className="min-w-48 flex-1 text-[13px] font-medium">
          Name
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={28} autoComplete="off" className="mt-1.5" />
        </label>
        <Button type="submit">Sign</Button>
        <Button
          variant="secondary"
          onClick={() => {
            setDrawn(true);
            setTurn((n) => n + 1);
          }}
        >
          Use drawn strokes
        </Button>
      </form>
      <div className="overflow-hidden rounded-2xl border">
        <SignedFooter name={drawn ? "Welcome" : name} strokes={drawn ? HANDWRITING_WORDS.welcome : undefined} nib={drawn ? 7 : undefined} playKey={turn} href="#top" columns={LINKS} copyright="© 2026" onNavigate={noNav} className="border-t-0" />
      </div>
    </div>
  );
}
