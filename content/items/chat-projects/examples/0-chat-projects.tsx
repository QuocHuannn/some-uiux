"use client";

import { useRef, useState } from "react";
import { ChatProjects, type ChatProject } from "@/components/ui/some-uiux/chat-projects/chat-projects";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Chat Projects";
export const flush = true;

const START: ChatProject[] = [
  {
    id: "p1",
    name: "Q1 planning",
    description: "Targets, hiring and budget for the first quarter of 2027.",
    instructions: "Answer as a finance partner. Put numbers in tables, in thousands of USD. Our fiscal year starts in February. Flag any assumption you make.",
    files: [
      { id: "f1", name: "budget-2027-draft.xlsx", size: 284_000 },
      { id: "f2", name: "headcount-plan.pdf", size: 1_240_000 },
      { id: "f3", name: "board-notes-december.md", size: 18_400 },
    ],
    chats: [
      { id: "c1", title: "Compare three hiring scenarios", updatedAt: "2026-12-11T15:20:00Z" },
      { id: "c2", title: "Where can we cut cloud spend by 10%?", updatedAt: "2026-12-10T09:05:00Z" },
      { id: "c3", title: "Draft the budget summary for the board", updatedAt: "2026-12-08T17:42:00Z" },
    ],
    memory: [
      { id: "m1", text: "Engineering headcount is capped at 42 until the Series B closes." },
      { id: "m2", text: "Prefers ranges over single-point forecasts." },
    ],
  },
  {
    id: "p2",
    name: "Support macros",
    description: "Reply templates for the help desk.",
    instructions: "Friendly, plain words, under 120 words per reply. Never promise a date.",
    files: [{ id: "f4", name: "refund-policy.pdf", size: 96_000 }],
    chats: [{ id: "c4", title: "Refund request after 30 days", updatedAt: "2026-12-09T11:00:00Z" }],
    memory: [],
  },
  { id: "p3", name: "Launch blog post", instructions: "", files: [], chats: [], memory: [] },
];

export default function ChatProjectsExample() {
  const [projects, setProjects] = useState(START);
  const [active, setActive] = useState<string | null>("p1");
  const [opened, setOpened] = useState<string | null>(null);
  const seq = useRef(0);

  return (
    <div className="px-4 py-8 sm:px-6">
      <ChatProjects
        projects={projects}
        onProjectsChange={setProjects}
        activeId={active}
        onActiveChange={setActive}
        onAddFiles={(pid, files) => setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, files: [...p.files, ...files.map((f) => ({ id: `u${seq.current++}`, name: f.name, size: f.size }))] } : p)))}
        onOpenChat={(_, cid) => setOpened(cid)}
        onNewChat={(pid, text) =>
          setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, chats: [{ id: `n${seq.current++}`, title: text.length > 60 ? `${text.slice(0, 57)}…` : text, updatedAt: "2026-12-12T10:00:00Z" }, ...p.chats] } : p)))
        }
      />
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => (setProjects(START), setActive("p1"))}>
            Reset
          </Button>
          <Button size="sm" variant="secondary" onClick={() => (setProjects([]), setActive(null))}>
            No projects
          </Button>
          <span className="text-[12px] text-muted-foreground">{opened ? `Opened chat ${opened}` : "Pick a chat to open it"}</span>
        </div>
      </ExamplePanel>
    </div>
  );
}
