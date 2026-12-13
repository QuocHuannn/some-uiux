"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SkillsLibrary, type Skill } from "@/components/ui/some-uiux/skills-library/skills-library";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Skills Library";

const md = (name: string, description: string, body: string, invocation = "auto") => `---\nname: ${name}\ndescription: ${description}\ninvocation: ${invocation}\n---\n\n${body}`;

const DATA: Skill[] = [
  {
    id: "pdf",
    name: "pdf-extract",
    description: "Pull text, tables and form fields out of PDFs. Use when a file is attached or a task mentions a PDF.",
    source: "built-in",
    category: "Documents",
    enabled: true,
    version: "2.3.0",
    updatedAt: "28 Nov",
    files: [{ path: "SKILL.md", size: "3 KB" }, { path: "scripts/extract_tables.py", size: "9 KB" }, { path: "reference/forms.md", size: "5 KB" }],
    content: md("pdf-extract", "Pull text, tables and form fields out of PDFs.", "# PDF extract\n\n1. Run scripts/extract_tables.py on the file.\n2. Keep page numbers with every quote.\n3. For forms, read reference/forms.md first."),
  },
  {
    id: "sql",
    name: "warehouse-sql",
    description: "Answer questions about revenue, seats and usage by writing read-only SQL against the analytics warehouse.",
    source: "team",
    category: "Data",
    author: "Data platform",
    enabled: true,
    version: "1.8.1",
    updatedAt: "3 Dec",
    files: [{ path: "SKILL.md", size: "4 KB" }, { path: "schema/tables.md", size: "18 KB" }],
    content: md("warehouse-sql", "Answer questions about revenue, seats and usage with read-only SQL.", "# Warehouse SQL\n\n- Never write to tables.\n- Read schema/tables.md before the first query.\n- Show the query with the answer."),
  },
  {
    id: "release",
    name: "release-notes",
    description: "Turn merged pull requests into customer-facing release notes in our house style.",
    source: "team",
    category: "Writing",
    author: "Product marketing",
    invocation: "manual",
    enabled: true,
    updatedAt: "9 Dec",
    content: md("release-notes", "Turn merged pull requests into release notes.", "# Release notes\n\nGroup by Added, Changed, Fixed. One plain sentence each.", "manual"),
  },
  {
    id: "incident",
    name: "incident-summary",
    description: "Write the first incident update from alerts and the on-call channel: impact, start time, what is being done.",
    source: "team",
    category: "Operations",
    author: "Platform on-call",
    enabled: false,
    updatedAt: "21 Nov",
  },
  {
    id: "brand",
    name: "brand-voice",
    description: "Check copy against the brand voice guide and suggest edits, sentence by sentence.",
    source: "personal",
    category: "Writing",
    author: "Mira Okafor",
    invocation: "manual",
    enabled: true,
    updatedAt: "Yesterday",
  },
  {
    id: "sheets",
    name: "spreadsheet-tidy",
    description: "Clean up a spreadsheet before analysis: fix headers, split merged cells, normalise dates and currencies.",
    source: "built-in",
    category: "Documents",
    enabled: false,
    version: "1.2.0",
    updatedAt: "14 Oct",
  },
];

type AddMode = "works" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SkillsLibraryExample() {
  const [skills, setSkills] = useState(DATA);
  const [mode, setMode] = useState<AddMode>("works");
  const [log, setLog] = useState("");

  return (
    <>
      <div className="mx-auto w-full max-w-[760px] py-2">
        <SkillsLibrary
          skills={skills}
          onEnabledChange={(id, on) => {
            setLog(`onEnabledChange("${id}", ${on})`);
            setSkills((xs) => xs.map((s) => (s.id === id ? { ...s, enabled: on } : s)));
          }}
          onUse={(s) => setLog(`onUse("${s.name}")`)}
          onDelete={(id) => {
            setLog(`onDelete("${id}")`);
            setSkills((xs) => xs.filter((s) => s.id !== id));
          }}
          onAdd={async (p, content) => {
            setLog(`onAdd("${p.name}")`);
            await wait(800);
            if (mode === "fails") throw new Error("Upload failed: the skills store is read-only for your role.");
            setSkills((xs) => [{ id: p.name, name: p.name, description: p.description, invocation: p.invocation, source: "personal", enabled: true, updatedAt: "Just now", content }, ...xs]);
          }}
        />
        <p className="mt-3 min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Add skill">
            <SegmentedControl
              aria-label="Add skill"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as AddMode)}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={skills.length ? "full" : "empty"}
              onValueChange={(v) => setSkills(v === "full" ? DATA : [])}
              options={[
                { value: "full", label: "Six skills" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSkills(DATA);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
