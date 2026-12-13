"use client";
/** @registry name="chat-projects" type="ui" title="Chat Projects" description="A project space for chats: a project switcher with New project, and for the open project its instructions, pinned files, what it remembers and the chats in it, with a box to start a new chat inside it. Folds to one column with a switcher menu on a phone." */
/*
 * Adapted from danny-avila/LibreChat (MIT, © 2026 LibreChat) client/src/components/Projects/{ProjectsView,ProjectWorkspace,
 * ProjectCreateDialog,ProjectInstructionsDialog,ProjectResources,ProjectChatList,ProjectDeleteDialog}.tsx @0587a81.
 * Rewritten as one controlled block on kit parts; memory added from the gap brief.
 */

import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { Menu } from "@/components/ui/some-uiux/menu";

export interface ProjectFile {
  id: string;
  name: string;
  /** Bytes. */
  size: number;
}

export interface ProjectChat {
  id: string;
  title: string;
  /** ISO date of the last message. */
  updatedAt: string;
}

export interface ProjectMemory {
  id: string;
  text: string;
}

export interface ChatProject {
  id: string;
  name: string;
  description?: string;
  /** Told to the model in every chat of the project. */
  instructions: string;
  files: ProjectFile[];
  chats: ProjectChat[];
  memory: ProjectMemory[];
}

export interface ChatProjectsProps {
  projects: ChatProject[];
  /** The list after a create, edit, delete, file or memory change. The block is controlled. */
  onProjectsChange: (projects: ChatProject[]) => void;
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  /** Files picked with Add files. Add them to the project through onProjectsChange (after uploading). */
  onAddFiles?: (projectId: string, files: File[]) => void;
  onOpenChat?: (projectId: string, chatId: string) => void;
  /** Start a chat in the project with this first message. */
  onNewChat?: (projectId: string, text: string) => void;
  /** Accept attribute of the file picker. */
  accept?: string;
  /** Prefix for ids of projects made here. Default "project". */
  idPrefix?: string;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  folder: (
    <svg {...svg}>
      <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.6l1.4 1.5h5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5v-7Z" />
    </svg>
  ),
  plus: (
    <svg {...svg}>
      <path d="M8 3v10M3 8h10" />
    </svg>
  ),
  file: (
    <svg {...svg}>
      <path d="M4 1.75h5l3 3V14.25H4V1.75Z" />
      <path d="M9 1.75v3h3" />
    </svg>
  ),
  chat: (
    <svg {...svg}>
      <path d="M2.5 4A1.5 1.5 0 0 1 4 2.5h8A1.5 1.5 0 0 1 13.5 4v5.5A1.5 1.5 0 0 1 12 11H7l-3 2.5V11a1.5 1.5 0 0 1-1.5-1.5V4Z" />
    </svg>
  ),
  brain: (
    <svg {...svg}>
      <path d="M8 3.5a2.25 2.25 0 0 0-4.25 1A2.5 2.5 0 0 0 3 9a2.25 2.25 0 0 0 2.5 3.5A2.5 2.5 0 0 0 8 13.5V3.5Zm0 0a2.25 2.25 0 0 1 4.25 1A2.5 2.5 0 0 1 13 9a2.25 2.25 0 0 1-2.5 3.5A2.5 2.5 0 0 1 8 13.5" />
    </svg>
  ),
  edit: (
    <svg {...svg}>
      <path d="M10.5 2.5l3 3L6 13H3v-3l7.5-7.5Z" />
    </svg>
  ),
  close: (
    <svg {...svg}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  ),
  send: (
    <svg {...svg}>
      <path d="M8 13V3M4 7l4-4 4 4" />
    </svg>
  ),
  chevron: (
    <svg {...svg}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  ),
};

/** "12 KB", "3.4 MB". */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** "Dec 9" in UTC, so server and browser print the same text. */
export function formatProjectDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(d);
}

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** A titled card in the side column. */
function Panel({ icon, title, count, action, children }: { icon: ReactNode; title: string; count?: number; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-xl border border-border bg-card">
      <header className="flex min-h-11 items-center gap-2 px-3.5 py-1.5">
        <span className="flex-none text-muted-foreground [&>svg]:size-3.5">{icon}</span>
        <h3 id={id} className="min-w-0 flex-1 truncate text-[13px] font-medium">
          {title}
          {count !== undefined && <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{count}</span>}
        </h3>
        {action && <span className="-mr-1.5 flex-none">{action}</span>}
      </header>
      <div className="border-t border-border px-3.5 py-3">{children}</div>
    </section>
  );
}

interface Draft {
  name: string;
  description: string;
  instructions: string;
}

/**
 * Projects for a chat app. The switcher lists projects (a menu button below 48rem of its own width); the open project
 * shows a new-chat box and its chats, and beside them its instructions, files and memory. Create and edit happen in a
 * dialog; deleting asks first. Everything is controlled through `projects` / `onProjectsChange`.
 */
export function ChatProjects({ projects, onProjectsChange, activeId, onActiveChange, onAddFiles, onOpenChat, onNewChat, accept, idPrefix = "project", className }: ChatProjectsProps) {
  const active = projects.find((p) => p.id === activeId) ?? null;
  const [dialog, setDialog] = useState<"create" | "edit" | "instructions" | null>(null);
  // What the dialog shows. Set only when it opens, so the content stays put while it animates closed.
  const [shown, setShown] = useState<{ kind: "create" | "edit" | "instructions"; name: string; chats: number }>({ kind: "create", name: "", chats: 0 });
  const kind = shown.kind;
  const [draft, setDraft] = useState<Draft>({ name: "", description: "", instructions: "" });
  const [nameError, setNameError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState("");
  const [announce, setAnnounce] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const ids = { name: useId(), description: useId(), instructions: useId(), message: useId() };

  const update = (id: string, fn: (p: ChatProject) => ChatProject) => onProjectsChange(projects.map((p) => (p.id === id ? fn(p) : p)));

  const openDialog = (kind: "create" | "edit" | "instructions") => {
    setDraft(kind === "create" || !active ? { name: "", description: "", instructions: "" } : { name: active.name, description: active.description ?? "", instructions: active.instructions });
    setNameError(null);
    setConfirmDelete(false);
    setShown({ kind, name: active?.name ?? "", chats: active?.chats.length ?? 0 });
    setDialog(kind);
  };

  const save = (e?: { preventDefault(): void }) => {
    e?.preventDefault();
    const name = draft.name.trim();
    if (dialog !== "instructions" && !name) {
      setNameError("Give the project a name.");
      return;
    }
    if (dialog !== "instructions" && projects.some((p) => p.name.toLowerCase() === name.toLowerCase() && p.id !== (dialog === "edit" ? active?.id : undefined))) {
      setNameError("A project with this name already exists.");
      return;
    }
    if (dialog === "create") {
      let id = `${idPrefix}-${++seq.current}`;
      while (projects.some((p) => p.id === id)) id = `${idPrefix}-${++seq.current}`;
      onProjectsChange([{ id, name, description: draft.description.trim() || undefined, instructions: draft.instructions.trim(), files: [], chats: [], memory: [] }, ...projects]);
      onActiveChange(id);
      setAnnounce(`Created ${name}`);
    } else if (active && dialog === "edit") {
      update(active.id, (p) => ({ ...p, name, description: draft.description.trim() || undefined }));
      setAnnounce("Project saved");
    } else if (active && dialog === "instructions") {
      update(active.id, (p) => ({ ...p, instructions: draft.instructions.trim() }));
      setAnnounce("Instructions saved");
    }
    setDialog(null);
  };

  const remove = () => {
    if (!active) return;
    const rest = projects.filter((p) => p.id !== active.id);
    onProjectsChange(rest);
    onActiveChange(rest[0]?.id ?? null);
    setAnnounce(`Deleted ${active.name}`);
    setDialog(null);
  };

  const send = (e: { preventDefault(): void }) => {
    e.preventDefault();
    const text = message.trim();
    if (!active || !text) return;
    onNewChat?.(active.id, text);
    setMessage("");
  };

  const switcherList = (
    <ul className="flex flex-col gap-0.5">
      {projects.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            aria-current={p.id === activeId ? "true" : undefined}
            onClick={() => onActiveChange(p.id)}
            className={cn("flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", p.id === activeId ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")}
          >
            <span className="flex-none [&>svg]:size-3.5">{I.folder}</span>
            <span className="min-w-0 flex-1 truncate">{p.name}</span>
            <span aria-hidden="true" className="flex-none text-[11.5px] text-muted-foreground tabular-nums">
              {p.chats.length}
            </span>
            <span className="sr-only">{`, ${plural(p.chats.length, "chat")}`}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div data-slot="chat-projects" className={cn("@container w-full text-[13px]", className)}>
      <div className="flex flex-col gap-4 @3xl:grid @3xl:grid-cols-[13rem_minmax(0,1fr)] @3xl:gap-6">
        {/* Switcher: a list in the side column, a menu button on narrow widths. */}
        <nav aria-label="Projects" className="hidden flex-col gap-2 @3xl:flex">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[12px] font-medium text-muted-foreground">Projects</h2>
            <Button size="xs" variant="ghost" icon={I.plus} aria-label="New project" onClick={() => openDialog("create")} />
          </div>
          {projects.length > 0 ? switcherList : <p className="px-2.5 text-[12.5px] text-muted-foreground">No projects yet.</p>}
        </nav>
        <div className="flex items-center gap-2 @3xl:hidden">
          {projects.length > 0 && (
            <Menu
              aria-label="Switch project"
              role="listbox"
              width="trigger"
              items={projects.map((p) => ({ id: p.id, label: (
                  <>
                    {p.name}
                    <span className="sr-only">{`, ${plural(p.chats.length, "chat")}`}</span>
                  </>
                ),
                textValue: p.name,
                trailing: <span aria-hidden="true">{p.chats.length}</span>, kind: "radio" as const, checked: p.id === activeId }))}
              onSelect={(item) => onActiveChange(item.id)}
              trigger={
                <Button variant="secondary" size="md" icon={I.folder} iconRight={I.chevron} aria-label={active ? `Project: ${active.name}. Switch project` : "Pick a project"} className="min-w-0 flex-1 justify-start [&>span.relative]:min-w-0 [&>span.relative]:flex-1 [&>span.relative]:truncate [&>span.relative]:text-left">
                  {active?.name ?? "Pick a project"}
                </Button>
              }
            />
          )}
          <Button variant="secondary" size="md" icon={I.plus} onClick={() => openDialog("create")} className={projects.length ? "" : "flex-1"}>
            New project
          </Button>
        </div>

        {active ? (
          <div className="flex min-w-0 flex-col gap-4">
            <header className="flex min-w-0 items-start gap-3">
              <span className="grid size-9 flex-none place-items-center rounded-xl bg-muted text-muted-foreground [&>svg]:size-4">{I.folder}</span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-semibold tracking-tight">{active.name}</h2>
                <p className={cn("line-clamp-2 text-muted-foreground", !active.description && "italic")}>{active.description ?? "No description"}</p>
              </div>
              <Button size="sm" variant="ghost" icon={I.edit} onClick={() => openDialog("edit")} aria-label={`Edit ${active.name}`} />
            </header>

            <div className="flex flex-col gap-4 @5xl:grid @5xl:grid-cols-[minmax(0,1fr)_17rem] @5xl:items-start">
              <div className="flex min-w-0 flex-col gap-4">
                {onNewChat && (
                  <form onSubmit={send} className="flex items-end gap-2">
                    <label htmlFor={ids.message} className="sr-only">
                      {`New chat in ${active.name}`}
                    </label>
                    <Textarea
                      id={ids.message}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                      rows={1}
                      autosize
                      maxRows={6}
                      placeholder={`New chat in ${active.name}`}
                      className="min-h-9 min-w-0 flex-1 py-1.5 leading-6"
                    />
                    <Button type="submit" size="lg" icon={I.send} aria-label="Start chat" disabled={!message.trim()} />
                  </form>
                )}
                <section aria-label={`Chats in ${active.name}`} className="flex flex-col gap-1">
                  <h3 className="px-1 text-[12px] font-medium text-muted-foreground">{`Chats · ${active.chats.length}`}</h3>
                  {active.chats.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-muted-foreground">No chats in this project yet. Start one above; it will use the instructions and files on the side.</p>
                  ) : (
                    <ul className="flex flex-col">
                      {[...active.chats]
                        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                        .map((c) => (
                          <li key={c.id}>
                            <button type="button" onClick={() => onOpenChat?.(active.id, c.id)} className="flex min-h-10 w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                              <span className="flex-none text-muted-foreground [&>svg]:size-3.5">{I.chat}</span>
                              <span className="min-w-0 flex-1 truncate">{c.title}</span>
                              <time dateTime={c.updatedAt} className="flex-none text-[12px] text-muted-foreground tabular-nums">
                                {formatProjectDate(c.updatedAt)}
                              </time>
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                </section>
              </div>

              <aside aria-label="Project context" className="flex min-w-0 flex-col gap-3">
                <Panel icon={I.edit} title="Instructions" action={<Button size="xs" variant="ghost" onClick={() => openDialog("instructions")} aria-label={active.instructions ? "Edit instructions" : "Add instructions"}>{active.instructions ? "Edit" : "Add"}</Button>}>
                  {active.instructions ? <p className="line-clamp-4 whitespace-pre-line text-[12.5px] leading-relaxed text-foreground/80">{active.instructions}</p> : <p className="text-[12.5px] text-muted-foreground">Tell the model how to work in this project: tone, format, what to assume.</p>}
                </Panel>
                <Panel
                  icon={I.file}
                  title="Files"
                  count={active.files.length}
                  action={
                    onAddFiles && (
                      <>
                        <Button size="xs" variant="ghost" icon={I.plus} onClick={() => fileRef.current?.click()}>
                          Add
                        </Button>
                        <input
                          ref={fileRef}
                          type="file"
                          multiple
                          accept={accept}
                          hidden
                          onChange={(e) => {
                            const files = Array.from(e.target.files ?? []);
                            if (files.length) onAddFiles(active.id, files);
                            e.target.value = "";
                          }}
                        />
                      </>
                    )
                  }
                >
                  {active.files.length === 0 ? (
                    <p className="text-[12.5px] text-muted-foreground">Pin documents every chat here can read.</p>
                  ) : (
                    <ul className="-mx-1.5 flex flex-col">
                      {active.files.map((f) => (
                        <li key={f.id} className="flex min-h-8 min-w-0 items-center gap-2 rounded-md px-1.5">
                          <span className="flex-none text-muted-foreground [&>svg]:size-3.5">{I.file}</span>
                          <span className="min-w-0 flex-1 truncate text-[12.5px]">{f.name}</span>
                          <span className="flex-none text-[11.5px] text-muted-foreground tabular-nums">{formatBytes(f.size)}</span>
                          <Button
                            size="xs"
                            variant="ghost"
                            icon={I.close}
                            aria-label={`Remove ${f.name}`}
                            onClick={() => {
                              update(active.id, (p) => ({ ...p, files: p.files.filter((x) => x.id !== f.id) }));
                              setAnnounce(`Removed ${f.name}`);
                            }}
                            className="-mr-1"
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
                <Panel icon={I.brain} title="Memory" count={active.memory.length}>
                  {active.memory.length === 0 ? (
                    <p className="text-[12.5px] text-muted-foreground">Nothing remembered yet. Facts from chats in this project collect here, and stay in this project.</p>
                  ) : (
                    <ul className="-mx-1.5 flex flex-col">
                      {active.memory.map((m) => (
                        <li key={m.id} className="flex min-w-0 items-start gap-2 rounded-md px-1.5 py-1">
                          <span className="min-w-0 flex-1 pt-0.5 text-[12.5px] leading-snug text-foreground/85">{m.text}</span>
                          <Button
                            size="xs"
                            variant="ghost"
                            icon={I.close}
                            aria-label={`Forget: ${m.text}`}
                            onClick={() => {
                              update(active.id, (p) => ({ ...p, memory: p.memory.filter((x) => x.id !== m.id) }));
                              setAnnounce("Forgotten");
                            }}
                            className="-mr-1 flex-none"
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </aside>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
            <span className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground [&>svg]:size-5">{I.folder}</span>
            <div>
              <p className="font-medium">{projects.length ? "Pick a project" : "Keep related chats together"}</p>
              <p className="mt-1 max-w-sm text-muted-foreground text-balance">A project holds chats with shared instructions, files and memory, so you don&apos;t repeat yourself.</p>
            </div>
            <Button size="sm" icon={I.plus} onClick={() => openDialog("create")}>
              New project
            </Button>
          </div>
        )}
      </div>

      <Dialog
        open={dialog !== null}
        onOpenChange={(o) => !o && setDialog(null)}
        sheet
        size={kind === "instructions" ? "lg" : "md"}
        title={kind === "create" ? "New project" : kind === "edit" ? "Edit project" : "Project instructions"}
        description={kind === "instructions" ? "Every chat in this project starts with these. Keep them short and specific." : undefined}
        footer={
          confirmDelete ? (
            <div className="flex w-full flex-wrap items-center gap-2">
              <span className="min-w-0 flex-[1_1_12rem] text-[12.5px]">{`Delete ${shown.name || "this project"} and its ${plural(shown.chats, "chat")}? This can't be undone.`}</span>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)} data-autofocus>
                Keep
              </Button>
              <Button size="sm" variant="destructive" onClick={remove}>
                Delete
              </Button>
            </div>
          ) : (
            <div className="flex w-full items-center gap-2">
              {kind === "edit" && (
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)} className="text-red-700 dark:text-red-300">
                  Delete project
                </Button>
              )}
              <span className="flex-1" />
              <Button size="sm" variant="ghost" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={() => save()}>
                {kind === "create" ? "Create" : "Save"}
              </Button>
            </div>
          )
        }
      >
        <form onSubmit={save} className="flex flex-col gap-3.5 pb-2">
          {kind !== "instructions" && (
            <>
              <Field id={ids.name} label="Name" required error={nameError ?? undefined}>
                <Input id={ids.name} value={draft.name} maxLength={60} data-autofocus onChange={(e) => (setDraft({ ...draft, name: e.target.value }), setNameError(null))} placeholder="Quarterly planning" />
              </Field>
              <Field id={ids.description} label="Description" optional>
                <Input id={ids.description} value={draft.description} maxLength={140} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="What this project is for" />
              </Field>
            </>
          )}
          {kind !== "edit" && (
            <Field id={ids.instructions} label="Instructions" optional={kind === "create"}>
              <Textarea id={ids.instructions} value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} rows={kind === "instructions" ? 8 : 4} count="characters" limit={4000} placeholder="Answer as a finance analyst. Use tables for numbers. Our fiscal year starts in February." data-autofocus={kind === "instructions" || undefined} />
            </Field>
          )}
          <button type="submit" hidden />
        </form>
      </Dialog>
      <span role="status" className="sr-only">
        {announce}
      </span>
    </div>
  );
}

export default ChatProjects;
