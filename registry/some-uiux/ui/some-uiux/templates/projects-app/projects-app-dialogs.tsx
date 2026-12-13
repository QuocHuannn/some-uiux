"use client";

/** The topbar's dialogs: search, Ask (a grounded answer from the tasks) and New task. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { PillPicker } from "@/components/ui/some-uiux/pill-picker";
import { GroundedAnswer } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import { PRIORITIES, PROJECTS, TODAY, type Priority, type Task } from "./projects-app-data";
import { glyph, ICON, PriorityIcon, ProjectMark, StageIcon, useApp } from "./projects-app-parts";
import { fromHash, isOpen, milestoneInfo, milestonesOf, nameOf, nextId, pause, projectOf, scriptAnswer, stageTitle, toDay, fromDay, type Answer, type Route } from "./projects-app-utils";

/* ── Search ── */

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tasks, go } = useApp();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const projects = PROJECTS.filter((p) => !needle || p.name.toLowerCase().includes(needle));
  const found = tasks.filter((t) => needle && `${t.id} ${t.title} ${nameOf(t.owner)}`.toLowerCase().includes(needle)).slice(0, 8);
  const results: { key: string; route: Route; node: React.ReactNode }[] = [
    ...projects.map((p) => ({
      key: p.id,
      route: { screen: "project", id: p.id } as Route,
      node: (
        <>
          <ProjectMark project={p.id} size={18} />
          <span className="min-w-0 flex-1 truncate">{p.name}</span>
          <span className="text-[12px] text-muted-foreground">Project</span>
        </>
      ),
    })),
    ...found.map((t) => ({
      key: t.id,
      route: { screen: "task", id: t.id } as Route,
      node: (
        <>
          <StageIcon stage={t.stage} />
          <span className="font-mono text-[11.5px] text-muted-foreground">{t.id}</span>
          <span className="min-w-0 flex-1 truncate">{t.title}</span>
          <span className="text-[12px] text-muted-foreground max-sm:hidden">{stageTitle(t.stage)}</span>
        </>
      ),
    })),
  ];
  const open_ = (r: Route) => {
    go(r);
    setQ("");
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} title="Search" description="Projects and tasks by id, title or owner." sheet>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (results[0]) open_(results[0].route);
        }}
        className="flex flex-col gap-3 pb-2"
      >
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="LKR-42, pickup, Mara…" icon={glyph(ICON.search, "size-3.5")} aria-label="Search tasks and projects" />
        <ul className="flex max-h-80 flex-col overflow-y-auto" aria-label="Results">
          {results.map((r) => (
            <li key={r.key}>
              <button type="button" onClick={() => open_(r.route)} className={cn("flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13.5px] hover:bg-muted", focusRing)}>
                {r.node}
              </button>
            </li>
          ))}
          {needle && results.length === 0 && <li className="px-2 py-6 text-center text-[13px] text-muted-foreground">Nothing matches “{q}”.</li>}
        </ul>
      </form>
    </Dialog>
  );
}

/* ── Ask ── */

/** The scripted stand-in for onAsk: a short think, then the tasks that match, cited. */
export async function askScripted(question: string, project: string | undefined, tasks: Task[], signal: AbortSignal): Promise<Answer> {
  await pause(700, signal);
  return scriptAnswer(question, project, tasks);
}

export function AskDialog({ open, onClose, project }: { open: boolean; onClose: () => void; project?: string }) {
  const { tasks, handlers, go } = useApp();
  const [q, setQ] = useState("");
  const [state, setState] = useState<{ status: "idle" | "thinking" | "done" | "error"; answer?: Answer; question?: string }>({ status: "idle" });
  const run = useRef<AbortController | null>(null);
  useEffect(() => () => run.current?.abort(), []);
  const name = projectOf(project)?.name;
  const open_ = tasks.filter((t) => isOpen(t) && (!project || t.project === project)).length;

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    const question = q.trim();
    if (!question) return;
    run.current?.abort();
    const ctrl = new AbortController();
    run.current = ctrl;
    setState({ status: "thinking", question });
    try {
      const answer = handlers.onAsk ? await handlers.onAsk(question, project, ctrl.signal) : await askScripted(question, project, tasks, ctrl.signal);
      if (!ctrl.signal.aborted) setState({ status: "done", answer, question });
    } catch {
      if (!ctrl.signal.aborted) setState({ status: "error", question });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} title={name ? `Ask ${name}` : "Ask your projects"} description="Answers come from the tasks, with a source on every sentence." sheet size="lg">
      <div className="flex flex-col gap-4 pb-3">
        <form onSubmit={ask} className="flex gap-2">
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="What is blocked? What does Tomas have this week?" aria-label="Question" className="min-w-0 flex-1" />
          <Button type="submit" disabled={!q.trim()} loading={state.status === "thinking"}>
            Ask
          </Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {["What is blocked?", "What is late?", "What does Priya have?"].map((s) => (
            <button key={s} type="button" onClick={() => setQ(s)} className={cn("h-7 rounded-full bg-muted px-3 text-[12.5px] text-muted-foreground hover:text-foreground", focusRing)}>
              {s}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="min-h-6">
          {state.status === "thinking" && <p className="animate-pulse text-[13px] text-muted-foreground motion-reduce:animate-none">Reading {open_} open tasks{name ? ` in ${name}` : ""}…</p>}
          {state.status === "error" && <p className="text-[13px] text-red-600 dark:text-red-400">The answer did not come through. Ask again.</p>}
          {state.status === "done" && state.answer && (
            <GroundedAnswer
              size="sm"
              question={<span className="text-[13px] font-medium">{state.question}</span>}
              sentences={state.answer.sentences}
              sources={state.answer.sources}
              onOpenSource={(s) => {
                const r = s.url ? fromHash(s.url) : null;
                if (r) {
                  go(r);
                  onClose();
                }
              }}
            />
          )}
        </div>
      </div>
    </Dialog>
  );
}

/* ── New task ── */

const toDate = (iso: string) => {
  const [y = 2026, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function NewTaskDialog({ open, project: initialProject, milestone: initialMilestone, onClose, onCreate }: { open: boolean; project?: string; milestone?: string; onClose: () => void; onCreate: (task: Task) => void }) {
  const { tasks, people } = useApp();
  const [form, setForm] = useState<{ title: string; project: string; milestone: string; owner?: string; priority: Priority; due: string }>(() => blank(initialProject, initialMilestone, tasks));
  const [wasOpen, setWasOpen] = useState(open);
  // Each opening starts from the screen it was opened on.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setForm(blank(initialProject, initialMilestone, tasks));
  }
  const valid = form.title.trim() !== "";
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!valid) return;
    onCreate({
      id: nextId(form.project, tasks),
      project: form.project,
      milestone: form.milestone,
      title: form.title.trim(),
      stage: "todo",
      owner: form.owner,
      priority: form.priority,
      labels: [],
      start: TODAY,
      due: form.due < TODAY ? TODAY : form.due,
      rank: Math.max(0, ...tasks.map((t) => t.rank)) + 1,
      events: [],
    });
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="New task"
      description="It lands in To do."
      sheet
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid} onClick={() => submit()}>
            Create task
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-3 py-1">
        <label className="flex flex-col gap-1 text-[12.5px] text-muted-foreground">
          Title
          <Input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What needs doing" />
        </label>
        <div className="flex flex-wrap gap-2">
          <PillPicker
            label="Project"
            value={[form.project]}
            options={PROJECTS.map((p) => ({ value: p.id, label: p.name, icon: <ProjectMark project={p.id} size={14} /> }))}
            onChange={([p]) => p && setForm(blank(p, undefined, tasks, form.title))}
          />
          <PillPicker label="Milestone" value={[form.milestone]} options={milestonesOf(form.project).map((m) => ({ value: m.id, label: m.title }))} onChange={([m]) => m && setForm({ ...form, milestone: m })} />
          <PillPicker label="Owner" emptyText="No owner" value={form.owner ? [form.owner] : []} options={people.map((p) => ({ value: p.id, label: p.name }))} onChange={([o]) => setForm({ ...form, owner: o })} />
          <PillPicker
            label="Priority"
            value={[form.priority]}
            options={PRIORITIES.map((p) => ({ value: p.id, label: p.title, icon: <PriorityIcon priority={p.id} /> }))}
            onChange={([p]) => p && setForm({ ...form, priority: p as Priority })}
          />
          <PillPicker kind="date" label="Due date" value={toDate(form.due)} now={toDate(TODAY)} onChange={(d) => setForm({ ...form, due: d ? toIso(d) : form.due })} />
        </div>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Dialog>
  );
}

function blank(project = "lockers", milestone: string | undefined, tasks: Task[], title = "") {
  const info = milestoneInfo(project, tasks);
  const m = (milestone && info.find((x) => x.id === milestone)) || info.find((x) => x.state === "active") || info[0];
  return { title, project, milestone: m?.id ?? "", owner: undefined, priority: "medium" as Priority, due: m && m.due > TODAY ? m.due : fromDay(toDay(TODAY) + 7) };
}
