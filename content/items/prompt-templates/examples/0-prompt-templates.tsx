"use client";

import { useState } from "react";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { PromptTemplates, type PromptTemplate, type TemplateValues } from "@/components/ui/some-uiux/prompt-templates/prompt-templates";

export const title = "Prompt Templates";

export const TEMPLATES: PromptTemplate[] = [
  {
    id: "release-notes",
    title: "Release notes",
    tag: "Writing",
    description: "Turn a change list into notes people read.",
    body: "Write release notes for {product} {version} for {audience:developers|end users|admins}. Group the changes under New, Improved and Fixed, keep each line under 15 words, and open with {highlight?}.",
  },
  {
    id: "code-review",
    title: "Code review",
    tag: "Engineering",
    description: "A focused review of one change.",
    body: "Review the {language:TypeScript|Python|Go|Rust} change in {file} for bugs, unclear names and missing tests. Pay most attention to {focus}. Reply with a short list, most serious first.",
  },
  {
    id: "triage",
    title: "Triage a bug report",
    tag: "Support",
    description: "Likely cause, urgency and the next step.",
    body: "Read the report from {customer} below and tell me the likely cause, how urgent it is ({urgency:low|medium|high}) and the one next step.\n\nReport: {report}",
  },
  {
    id: "interview",
    title: "Interview questions",
    tag: "Hiring",
    description: "A balanced set for one role.",
    body: "Write {count:5|8|10} interview questions for a {level?:junior|mid-level|senior} {role} joining the {team} team. Mix technical and behavioural questions and add what a strong answer covers.",
  },
  {
    id: "sql",
    title: "SQL from a question",
    tag: "Data",
    description: "A query plus one line on each join.",
    body: "Write a {dialect:ANSI|Main DB|Warehouse} query that answers: {question}. The tables are {tables}. Explain each join in one sentence.",
  },
  {
    id: "translate",
    title: "Translate and adapt",
    tag: "Writing",
    description: "Keep the tone, adapt the idioms.",
    body: "Translate the text below into {language} for readers in {region?}. Keep the tone {tone:friendly|neutral|formal} and leave product names in English.\n\nText: {text}",
  },
];

export const VALUES: TemplateValues = {
  "release-notes": { product: "Northwind", version: "4.2" },
  "code-review": { language: "TypeScript", file: "src/auth/session.ts", focus: "the token refresh path" },
  sql: { dialect: "ANSI", question: "which customers renewed late last quarter", tables: "customers, subscriptions and invoices" },
};

export default function Example() {
  const [text, setText] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-2">
      <div className="overflow-hidden rounded-xl border bg-card">
        <PromptTemplates templates={TEMPLATES} defaultValues={VALUES} frame={false} headingLevel={2} onUse={(t) => setText(t)} />
        <div className="border-t">
          <ChatComposer frame={false} value={text} onValueChange={setText} placeholder="Use a prompt above, or write your own…" onSubmit={() => setText("")} />
        </div>
      </div>
    </div>
  );
}
