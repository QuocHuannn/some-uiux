"use client";
/** @registry name="issue-composer" type="ui" title="Issue Composer" description="A New issue dialog that keeps up with you: a large title, a rich description, a row of property pills, acceptance criteria, a kept draft, Create more and Cmd or Ctrl + Enter. Also a compact form for a popover." */

import { useEffect, useId, useImperativeHandle, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Switch } from "@/components/ui/some-uiux/switch";
import { PillPicker, type PillOption } from "@/components/ui/some-uiux/pill-picker";
import { IssueStatusGlyph, ISSUE_STATUSES, ISSUE_STATUS_LABEL } from "@/components/ui/some-uiux/issue-chip";
import { PriorityBars, PRIORITIES, PRIORITY_LABEL } from "@/components/ui/some-uiux/priority-bars";
import { RichEditor, type RichEditorHandle, type RichMentions } from "@/components/ui/some-uiux/rich-editor/rich-editor";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/* ── Types ── */

export interface IssueCriterion {
  id: string;
  text: string;
  done: boolean;
}

export interface IssueDraft {
  title: string;
  /** Markdown. */
  description: string;
  status: string;
  priority: string;
  assignee: string | null;
  labels: string[];
  due: Date | null;
  project: string | null;
  criteria: IssueCriterion[];
}

export type IssueField = "status" | "priority" | "assignee" | "labels" | "due";
export type IssueCreateResult = void | { id: string } | Promise<void | { id: string }>;

export const DEFAULT_STATUSES: PillOption[] = ISSUE_STATUSES.map((s) => ({ value: s, label: ISSUE_STATUS_LABEL[s], icon: <IssueStatusGlyph status={s} /> }));
export const DEFAULT_PRIORITIES: PillOption[] = [...PRIORITIES].reverse().map((p) => ({ value: p, label: p === "none" ? "No priority" : PRIORITY_LABEL[p].replace(" priority", ""), icon: <PriorityBars priority={p} /> }));

const ALL_FIELDS: IssueField[] = ["status", "priority", "assignee", "labels", "due"];
let seq = 0;
const newId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`;

export function emptyDraft(start: Partial<IssueDraft> = {}): IssueDraft {
  return { title: "", description: "", status: "todo", priority: "none", assignee: null, labels: [], due: null, project: null, criteria: [], ...start };
}

/** Something typed that closing would lose. */
export const hasContent = (d: IssueDraft) => !!(d.title.trim() || d.description.trim() || d.criteria.some((c) => c.text.trim()));

/** The draft as it is sent: the title trimmed, empty criteria dropped. */
export const cleanDraft = (d: IssueDraft): IssueDraft => ({ ...d, title: d.title.trim(), description: d.description.trim(), criteria: d.criteria.filter((c) => c.text.trim()).map((c) => ({ ...c, text: c.text.trim() })) });

function readDraft(key: string): IssueDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw) as IssueDraft & { due: string | null };
    return { ...emptyDraft(), ...d, due: d.due ? new Date(d.due) : null };
  } catch {
    return null;
  }
}
function writeDraft(key: string, d: IssueDraft | null) {
  try {
    if (d && hasContent(d)) localStorage.setItem(key, JSON.stringify(d));
    else localStorage.removeItem(key);
  } catch {
    /* storage that refuses is ignored */
  }
}

/* ── Icons ── */

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PersonIcon = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="6.75" r="2" />
    <path d="M4.4 12.6c.8-1.5 2-2.2 3.6-2.2s2.8.7 3.6 2.2" />
  </svg>
);
const TagIcon = () => (
  <svg {...S}>
    <path d="M2.5 2.5h5l6 6-5 5-6-6Z" />
    <circle cx="5.5" cy="5.5" r=".8" fill="currentColor" />
  </svg>
);
const FolderIcon = () => (
  <svg {...S}>
    <path d="M2 4.25c0-.69.56-1.25 1.25-1.25h3l1.5 1.5h5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25h-9.5C2.56 12.5 2 11.94 2 11.25Z" />
  </svg>
);
const Plus = () => (
  <svg {...S}>
    <path d="M8 3v10M3 8h10" />
  </svg>
);

/* ── Criteria ── */

export interface CriteriaChecklistProps {
  value: IssueCriterion[];
  onChange: (value: IssueCriterion[]) => void;
  /** Default "Acceptance criteria". */
  legend?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** A checklist of what done means: Enter adds the next row, Backspace in an empty row removes it. */
export function CriteriaChecklist({ value, onChange, legend = "Acceptance criteria", disabled, className }: CriteriaChecklistProps) {
  const rows = value.length ? value : [{ id: "first", text: "", done: false }];
  const focusNext = useRef<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    list.current?.querySelector<HTMLInputElement>(`[data-criterion="${focusNext.current}"]`)?.focus();
    focusNext.current = null;
  });
  const set = (id: string, patch: Partial<IssueCriterion>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const add = (after?: string) => {
    const c = { id: newId(), text: "", done: false };
    const i = after ? rows.findIndex((r) => r.id === after) + 1 : rows.length;
    focusNext.current = c.id;
    onChange([...rows.slice(0, i), c, ...rows.slice(i)]);
  };
  const onKey = (e: ReactKeyboardEvent<HTMLInputElement>, r: IssueCriterion, i: number) => {
    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      add(r.id);
    } else if (e.key === "Backspace" && !r.text && rows.length > 1) {
      e.preventDefault();
      focusNext.current = rows[i - 1]?.id ?? rows[i + 1]?.id ?? null;
      onChange(rows.filter((x) => x.id !== r.id));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const to = rows[i + (e.key === "ArrowUp" ? -1 : 1)];
      if (to) {
        e.preventDefault();
        list.current?.querySelector<HTMLInputElement>(`[data-criterion="${to.id}"]`)?.focus();
      }
    }
  };
  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className="mb-1.5 text-[12.5px] font-medium text-foreground/85">{legend}</legend>
      <ul ref={list} className="flex flex-col">
        {rows.map((r, i) => (
          <li key={r.id} role="group" aria-label={`Criterion ${i + 1}`} className="flex h-7 items-center gap-2.5">
            <input
              type="checkbox"
              checked={r.done}
              aria-label={`Criterion ${i + 1} done`}
              onChange={(e) => set(r.id, { done: e.target.checked })}
              className={cn("size-3.5 flex-none cursor-pointer appearance-none rounded-[4px] border border-foreground/30 bg-background checked:border-foreground checked:bg-foreground checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><path d=%22m4 8.5 2.5 2.5 5.5-6%22 fill=%22none%22 stroke=%22white%22 stroke-width=%222%22 stroke-linecap=%22round%22/></svg>')] dark:checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><path d=%22m4 8.5 2.5 2.5 5.5-6%22 fill=%22none%22 stroke=%22black%22 stroke-width=%222%22 stroke-linecap=%22round%22/></svg>')]", focusRing)}
            />
            <input
              data-criterion={r.id}
              value={r.text}
              aria-label={`Criterion ${i + 1}`}
              placeholder="Add a criterion"
              onChange={(e) => set(r.id, { text: e.target.value })}
              onKeyDown={(e) => onKey(e, r, i)}
              className={cn("h-7 min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground", r.done && "text-muted-foreground line-through")}
            />
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => add()} className={cn("mt-1 -ml-1 inline-flex h-7 items-center gap-1.5 rounded-md px-1 text-[13px] text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-3.5", focusRing)}>
        <Plus />
        Add criterion
      </button>
    </fieldset>
  );
}

/* ── The fields ── */

export interface IssueComposerFormProps {
  value: IssueDraft;
  onChange: (value: IssueDraft) => void;
  /** Compact Enter in the title; the dialog's Cmd or Ctrl + Enter. */
  onSubmit?: () => void;
  /** "full" (dialog) or "compact" (popover): a plain description, 24px pills, no criteria. */
  size?: "full" | "compact";
  /** A line under the title, such as where the issue comes from. */
  context?: ReactNode;
  titleRef?: Ref<HTMLTextAreaElement>;
  statuses?: PillOption[];
  priorities?: PillOption[];
  people?: PillOption[];
  labels?: string[];
  fields?: IssueField[];
  criteria?: boolean;
  description?: "rich" | "plain" | false;
  mentions?: RichMentions;
  onUploadImage?: (file: File, signal: AbortSignal) => Promise<{ src: string; alt?: string }>;
  /** Labels typed into the picker that are not known yet. */
  onCreateLabel?: (label: string) => void;
  now?: Date;
  /** The fields are read only (while creating). */
  busy?: boolean;
  /** Rebuild the description editor from value (after a reset). */
  resetKey?: number;
  className?: string;
}

export function IssueComposerForm({
  value,
  onChange,
  onSubmit,
  size = "full",
  context,
  titleRef,
  statuses = DEFAULT_STATUSES,
  priorities = DEFAULT_PRIORITIES,
  people,
  labels = [],
  fields = ALL_FIELDS,
  criteria = true,
  description,
  mentions,
  onUploadImage,
  onCreateLabel,
  now,
  busy = false,
  resetKey = 0,
  className,
}: IssueComposerFormProps) {
  const compact = size === "compact";
  const desc = description ?? (compact ? "plain" : "rich");
  const uid = useId();
  const editor = useRef<RichEditorHandle>(null);
  const plain = useRef<HTMLTextAreaElement>(null);
  const [extraLabels, setExtraLabels] = useState<string[]>([]);
  const set = (patch: Partial<IssueDraft>) => onChange({ ...value, ...patch });
  const labelOptions: PillOption[] = Array.from(new Set([...labels, ...extraLabels, ...value.labels])).map((l) => ({ value: l, label: l }));
  const pill = compact ? "sm" : "md";

  // Grow the title with its text.
  const own = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle<HTMLTextAreaElement | null, HTMLTextAreaElement | null>(titleRef, () => own.current, []);
  useEffect(() => {
    const t = own.current;
    if (!t) return;
    t.style.height = "auto";
    // Hidden (a closed dialog) measures 0: stay one row tall until it shows.
    if (t.scrollHeight) t.style.height = `${t.scrollHeight}px`;
  }, [value.title, compact]);

  const pills: Record<IssueField, ReactNode> = {
    status: <PillPicker key="status" label="Status" size={pill} options={statuses} value={[value.status]} onChange={(v) => v[0] && set({ status: v[0] })} disabled={busy} />,
    priority: <PillPicker key="priority" label="Priority" size={pill} options={priorities} value={[value.priority]} onChange={(v) => v[0] && set({ priority: v[0] })} disabled={busy} />,
    assignee: people ? (
      <PillPicker key="assignee" label="Assignee" size={pill} icon={<PersonIcon />} options={people} value={value.assignee ? [value.assignee] : []} onChange={(v) => set({ assignee: v[0] ?? null })} disabled={busy} />
    ) : null,
    labels: (
      <PillPicker
        key="labels"
        label="Labels"
        size={pill}
        multiple
        icon={<TagIcon />}
        options={labelOptions}
        value={value.labels}
        onChange={(v) => set({ labels: v })}
        onCreate={(t) => {
          setExtraLabels((x) => [...x, t]);
          onCreateLabel?.(t);
          set({ labels: [...value.labels, t] });
        }}
        disabled={busy}
      />
    ),
    due: <PillPicker key="due" kind="date" label="Due date" size={pill} value={value.due} onChange={(d) => set({ due: d })} now={now} lateIsWarning disabled={busy} />,
  };

  return (
    <div role="group" aria-labelledby={`${uid}-t`} className={cn("flex min-w-0 flex-col", className)}>
      <label id={`${uid}-t`} htmlFor={`${uid}-title`} className="sr-only">
        Issue title
      </label>
      <textarea
        id={`${uid}-title`}
        data-autofocus
        ref={own}
        rows={1}
        value={value.title}
        readOnly={busy}
        placeholder="Issue title"
        onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.shiftKey || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          if (compact) onSubmit?.();
          else if (desc === "rich") editor.current?.focus();
          else plain.current?.focus();
        }}
        className={cn("w-full resize-none overflow-hidden bg-transparent font-semibold tracking-tight outline-none placeholder:text-muted-foreground/70", compact ? "text-[14.5px] leading-6" : "text-[19px] leading-7")}
      />
      {context && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{context}</p>}
      {desc === "rich" && (
        <RichEditor
          key={resetKey}
          handle={editor}
          defaultValue={value.description}
          onChange={(md) => set({ description: md as string })}
          toolbar={false}
          footer={false}
          dragHandle={false}
          readOnly={busy}
          mentions={mentions}
          onUploadImage={onUploadImage}
          placeholder="Add a description. Type / for blocks, or paste an image."
          minHeight={compact ? "3rem" : "5.5rem"}
          maxHeight="18rem"
          aria-label="Description"
          className="mt-2 rounded-none bg-transparent shadow-none has-[.ProseMirror:focus-visible]:shadow-none [&_.ProseMirror]:p-0! [&_.ProseMirror]:text-[14px]!"
        />
      )}
      {desc === "plain" && (
        <textarea
          ref={plain}
          value={value.description}
          readOnly={busy}
          aria-label="Description"
          placeholder="Add a description"
          rows={compact ? 2 : 4}
          onChange={(e) => set({ description: e.target.value })}
          className="mt-1.5 w-full resize-none bg-transparent text-[13.5px] leading-relaxed outline-none placeholder:text-muted-foreground"
        />
      )}
      <div role="group" aria-label="Properties" className={cn("flex flex-wrap gap-1.5", compact ? "mt-2" : "mt-4")}>
        {fields.map((f) => pills[f])}
      </div>
      {criteria && !compact && (
        <div className="mt-4 border-t border-border/70 pt-4">
          <CriteriaChecklist value={value.criteria} onChange={(c) => set({ criteria: c })} disabled={busy} />
        </div>
      )}
    </div>
  );
}

/* ── The dialog ── */

export interface IssueComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Creates the issue. A promise shows the button busy; a rejection shows its message. */
  onCreate: (draft: IssueDraft, o: { createMore: boolean }) => IssueCreateResult;
  value?: IssueDraft;
  onChange?: (value: IssueDraft) => void;
  /** Where a fresh draft starts (a status, the project). */
  defaultValue?: Partial<IssueDraft>;
  statuses?: PillOption[];
  priorities?: PillOption[];
  people?: PillOption[];
  labels?: string[];
  projects?: PillOption[];
  fields?: IssueField[];
  criteria?: boolean;
  description?: "rich" | "plain" | false;
  /** Keep the draft in localStorage under this key and bring it back on open. */
  draftKey?: string;
  createMore?: boolean;
  defaultCreateMore?: boolean;
  onCreateMoreChange?: (on: boolean) => void;
  /** Fields kept by Create more. Default status, priority, labels, project. */
  keepOnCreateMore?: (keyof IssueDraft)[];
  mentions?: RichMentions;
  onUploadImage?: (file: File, signal: AbortSignal) => Promise<{ src: string; alt?: string }>;
  /** The header's words. Default "New issue". */
  title?: string;
  /** A note of your own in the footer. */
  notice?: ReactNode;
  /** Today, for the due date. */
  now?: Date;
}

export function IssueComposer({
  open,
  onOpenChange,
  onCreate,
  value,
  onChange,
  defaultValue,
  statuses,
  priorities,
  people,
  labels,
  projects,
  fields,
  criteria = true,
  description = "rich",
  draftKey,
  createMore: createMoreProp,
  defaultCreateMore = false,
  onCreateMoreChange,
  keepOnCreateMore = ["status", "priority", "labels", "project"],
  mentions,
  onUploadImage,
  title = "New issue",
  notice,
  now,
}: IssueComposerProps) {
  const [own, setOwn] = useState<IssueDraft>(() => emptyDraft(defaultValue));
  const draft = value ?? own;
  const [resetKey, setResetKey] = useState(0);
  const [moreOwn, setMoreOwn] = useState(defaultCreateMore);
  const more = createMoreProp ?? moreOwn;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState("");
  const [restored, setRestored] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const setDraft = (d: IssueDraft) => {
    if (value === undefined) setOwn(d);
    onChange?.(d);
    if (draftKey) writeDraft(draftKey, d);
  };
  const reset = (d: IssueDraft) => {
    setDraft(d);
    setResetKey((k) => k + 1);
  };

  // Each opening starts without the last one's messages.
  const [shown, setShown] = useState({ open: false, draftKey });
  if (shown.open !== open || shown.draftKey !== draftKey) {
    setShown({ open, draftKey });
    if (open) {
      setError(null);
      setConfirm(false);
      setNote("");
    }
  }

  // Bring a kept draft back on open; a fresh one otherwise. Set at once, not later: a parent that fills the draft in when
  // it opens the dialog does so in its own effect, which runs after this one and has the last word.
  useEffect(() => {
    if (!open) return;
    const stored = draftKey ? readDraft(draftKey) : null;
    const kept = stored && hasContent(stored) ? stored : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the kept draft is read from storage after mount so the server render matches
    setRestored(!!kept);
    if (kept) reset(kept);
    else if (!hasContent(draft)) reset(emptyDraft(defaultValue));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draftKey]);

  const close = (force = false) => {
    if (!force && !draftKey && hasContent(draft) && !busy) return setConfirm(true);
    setConfirm(false);
    onOpenChange(false);
    if (force && !draftKey) reset(emptyDraft(defaultValue));
  };

  const create = async () => {
    if (busy) return;
    const clean = cleanDraft(draft);
    if (!clean.title) {
      setError("Give the issue a title.");
      titleRef.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await onCreate(clean, { createMore: more });
      const id = res && typeof res === "object" && "id" in res ? res.id : null;
      if (draftKey) writeDraft(draftKey, null);
      setRestored(false);
      if (more) {
        const kept = Object.fromEntries(keepOnCreateMore.map((k) => [k, draft[k]])) as Partial<IssueDraft>;
        reset(emptyDraft({ ...defaultValue, ...kept }));
        setNote(id ? `Created ${id}. Write the next one.` : "Created. Write the next one.");
        requestAnimationFrame(() => titleRef.current?.focus());
      } else {
        reset(emptyDraft(defaultValue));
        onOpenChange(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const project = projects?.find((p) => p.value === draft.project);
  const header = (
    <span className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-medium">
      {projects?.length ? (
        <PillPicker label="Project" icon={<FolderIcon />} options={projects} value={draft.project ? [draft.project] : []} onChange={(v) => setDraft({ ...draft, project: v[0] ?? null })} disabled={busy} />
      ) : null}
      {projects?.length ? (
        <svg {...S} className="size-3.5 flex-none text-muted-foreground">
          <path d="m6 3.5 4.5 4.5L6 12.5" />
        </svg>
      ) : null}
      <span className="truncate">{title}</span>
      <span className="sr-only">{project ? ` in ${project.label}` : ""}</span>
    </span>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(true) : close())}
      title={header}
      size="lg"
      sheet
      className="[&>div:first-of-type_h2]:font-medium"
      bodyClassName="px-5 pb-4 pt-1"
      footer={
        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
          {confirm ? (
            <>
              <p role="alert" className="mr-auto text-[13px]">
                Discard this issue? What you typed will be lost.
              </p>
              <Button size="sm" variant="ghost" autoFocus onClick={() => setConfirm(false)}>
                Keep editing
              </Button>
              <Button size="sm" variant="destructive" onClick={() => close(true)}>
                Discard
              </Button>
            </>
          ) : (
            <>
              <Switch
                checked={more}
                onCheckedChange={(v) => {
                  setMoreOwn(v);
                  onCreateMoreChange?.(v);
                }}
                label="Create more"
                disabled={busy}
              />
              <div className="mr-auto min-w-0 text-[12.5px] text-muted-foreground">
                {error ? (
                  <span role="alert" className="text-red-600 dark:text-red-400">
                    {error}
                  </span>
                ) : (
                  <span role="status" aria-live="polite" className="flex items-center gap-2">
                    {note ||
                      (restored ? (
                        <>
                          Draft restored
                          <button
                            type="button"
                            onClick={() => {
                              if (draftKey) writeDraft(draftKey, null);
                              setRestored(false);
                              reset(emptyDraft(defaultValue));
                              titleRef.current?.focus();
                            }}
                            className={cn("rounded-sm font-medium text-foreground underline underline-offset-2", focusRing)}
                          >
                            Start over
                          </button>
                        </>
                      ) : (
                        notice
                      ))}
                  </span>
                )}
              </div>
              <span aria-hidden className="flex items-center gap-1 max-sm:hidden">
                <Kbd size="sm">⌘</Kbd>
                <Kbd size="sm">Enter</Kbd>
              </span>
              <Button size="sm" variant={draft.title.trim() ? "primary" : "secondary"} onClick={() => void create()} disabled={busy} aria-busy={busy || undefined} aria-keyshortcuts="Meta+Enter Control+Enter">
                {busy ? "Creating…" : "Create issue"}
              </Button>
            </>
          )}
        </div>
      }
    >
      <div
        onKeyDownCapture={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            e.stopPropagation();
            void create();
          }
        }}
      >
        <IssueComposerForm
          value={draft}
          onChange={setDraft}
          titleRef={titleRef}
          statuses={statuses}
          priorities={priorities}
          people={people}
          labels={labels}
          fields={fields}
          criteria={criteria}
          description={description}
          mentions={mentions}
          onUploadImage={onUploadImage}
          now={now}
          busy={busy}
          resetKey={resetKey}
        />
      </div>
    </Dialog>
  );
}

export default IssueComposer;
