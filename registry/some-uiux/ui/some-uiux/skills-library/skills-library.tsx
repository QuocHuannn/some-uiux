"use client";
/** @registry name="skills-library" type="ui" title="Skills Library" description="The skills an agent can load, as a searchable library: cards with source, how the skill is called and an on/off switch, a detail sheet with its SKILL.md and files, and an Add skill dialog that reads a pasted SKILL.md and checks it before adding." */
// Adapted from All-Hands-AI/OpenHands (MIT, © 2025 OpenHands contributors) src/components/features/skills/{skill-card,skill-detail-modal,skill-filter}.tsx @73d5cea
// and danny-avila/LibreChat (MIT, © 2026 LibreChat) client/src/components/Skills/{dialogs/UploadSkillDialog,utils/parseSkillMd}.tsx @0587a81. Rewritten for some-uiux.

import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { initials } from "@/lib/some-uiux/status";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { SOURCE_LABEL, parseSkillMd, skillMatches, type ParsedSkill, type Skill, type SkillSource } from "./skill-utils";

export * from "./skill-utils";

export interface SkillsLibraryProps {
  skills: Skill[];
  onEnabledChange?: (id: string, enabled: boolean) => void;
  /** Shows Use in chat in the details. */
  onUse?: (skill: Skill) => void;
  /** Shows Add skill. Gets the parsed SKILL.md and its text. A rejection keeps the dialog open with the reason. */
  onAdd?: (skill: ParsedSkill, content: string) => void | Promise<unknown>;
  /** Shows Delete in the details for team and personal skills; asks to confirm first. */
  onDelete?: (id: string) => void;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

type SourceFilter = "all" | SkillSource;
type StateFilter = "all" | "on" | "off";

const SAMPLE = `---
name: changelog-entry
description: Write a changelog entry from the merged pull requests since the last tag. Use when someone asks for release notes.
invocation: auto
---

# Changelog entry

1. List merged pull requests since the last tag.
2. Group them as Added, Changed and Fixed.
3. Write one plain sentence per change.`;

const SearchIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.4-3.4" />
  </svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const FileIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground">
    <path d="M4 1.8h5l3 3v9.4H4zM9 1.8v3h3" />
  </svg>
);

const SOURCE_TONE: Record<SkillSource, string> = {
  "built-in": "bg-muted text-muted-foreground",
  team: "bg-sky-500/12 text-sky-800 dark:text-sky-300",
  personal: "bg-violet-500/12 text-violet-800 dark:text-violet-300",
};

function SourceBadge({ source }: { source: SkillSource }) {
  return <span className={cn("inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-[11.5px] font-medium", SOURCE_TONE[source])}>{SOURCE_LABEL[source]}</span>;
}

function CallBadge({ skill }: { skill: Skill }) {
  return skill.invocation === "manual" ? (
    <span className="truncate font-mono text-[12px] text-muted-foreground">/{skill.name}</span>
  ) : (
    <span className="truncate text-[12px] text-muted-foreground">Used when relevant</span>
  );
}

function Monogram({ skill }: { skill: Skill }) {
  return (
    <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-lg border bg-card text-[11px] font-semibold shadow-[0_1px_2px_rgb(0_0_0/0.04)]", skill.enabled ? "text-foreground" : "text-muted-foreground")}>
      {initials(skill.name.replace(/-/g, " "))}
    </span>
  );
}

/**
 * The skills an agent can load, as a library: search, a source filter, a state and category filter, and a card per
 * skill with an on/off switch. A card opens a sheet with the skill's details, its files and its SKILL.md. Add skill
 * reads a pasted SKILL.md, shows what it understood and what is missing, and adds it only when it is valid.
 */
export function SkillsLibrary({ skills, onEnabledChange, onUse, onAdd, onDelete, title = "Skills", description = "Instructions and scripts the agent loads when a task calls for them.", className }: SkillsLibraryProps) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const [state, setState] = useState<StateFilter>("all");
  const [category, setCategory] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<Skill | null>(null);
  const [announce, setAnnounce] = useState("");
  const open = skills.find((s) => s.id === openId) ?? null;
  const categories = [...new Set(skills.map((s) => s.category).filter((c): c is string => !!c))].sort();
  const shown = skills.filter((s) => skillMatches(s, query) && (source === "all" || s.source === source) && (state === "all" || (state === "on") === s.enabled) && (!category || s.category === category));
  const filtered = !!query.trim() || source !== "all" || state !== "all" || !!category;
  const on = skills.filter((s) => s.enabled).length;
  const count = (k: SkillSource) => skills.filter((s) => s.source === k).length;

  const toggle = (s: Skill, v: boolean) => {
    onEnabledChange?.(s.id, v);
    setAnnounce(`${s.name} turned ${v ? "on" : "off"}`);
  };
  const clear = () => {
    setQuery("");
    setSource("all");
    setState("all");
    setCategory("");
  };

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="px-4 pt-4 pb-3 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={`${uid}-t`} className="text-[15px] leading-6 font-semibold tracking-tight">
              {title}
            </h3>
            <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{description}</p>
          </div>
          {onAdd ? (
            <Button size="sm" icon={<PlusIcon />} onClick={() => setAdding(true)} className="flex-none">
              Add<span className="max-sm:sr-only"> skill</span>
            </Button>
          ) : null}
        </div>
        {skills.length ? (
          <>
            <p className="mt-3 text-[13px] text-muted-foreground tabular-nums">
              {on} of {skills.length} on
            </p>
            <div className="mt-3 grid gap-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input size="sm" icon={<SearchIcon />} type="search" placeholder="Search skills" aria-label="Search skills" value={query} onChange={(e) => setQuery(e.target.value)} className="sm:min-w-0 sm:flex-1" />
                <div className="flex gap-2">
                  <Select
                    size="sm"
                    aria-label="State"
                    value={state}
                    onChange={(e) => setState(e.target.value as StateFilter)}
                    options={[
                      { value: "all", label: "On and off" },
                      { value: "on", label: "On" },
                      { value: "off", label: "Off" },
                    ]}
                    className="min-w-0 flex-1 sm:w-32 sm:flex-none"
                  />
                  {categories.length ? <Select size="sm" aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c, label: c }))]} className="min-w-0 flex-1 sm:w-40 sm:flex-none" /> : null}
                </div>
              </div>
              <div className="-mx-1 overflow-x-auto px-1 py-0.5">
                <SegmentedControl
                  aria-label="Source"
                  size="sm"
                  value={source}
                  onValueChange={(v) => setSource(v as SourceFilter)}
                  options={[
                    { value: "all", label: `All ${skills.length}` },
                    { value: "built-in", label: `Built-in ${count("built-in")}` },
                    { value: "team", label: `Team ${count("team")}` },
                    { value: "personal", label: `Personal ${count("personal")}` },
                  ]}
                  className="min-w-max"
                />
              </div>
            </div>
          </>
        ) : null}
      </header>

      {!skills.length ? (
        <div className="border-t px-5 py-10 text-center">
          <p className="text-[14px] font-medium">No skills yet</p>
          <p className="mx-auto mt-1 max-w-xs text-[13px] text-muted-foreground">A skill is a SKILL.md file: a name, a description of when to use it, and the steps.</p>
          {onAdd ? (
            <Button variant="secondary" size="sm" icon={<PlusIcon />} className="mt-4" onClick={() => setAdding(true)}>
              Add skill
            </Button>
          ) : null}
        </div>
      ) : !shown.length ? (
        <div role="status" className="border-t px-5 py-10 text-center">
          <p className="text-[14px] font-medium">No skills match</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Try another word, or show every source.</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={clear}>
            Clear filters
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3 border-t bg-muted/20 p-3 sm:grid-cols-2 sm:p-4" aria-label={filtered ? `${shown.length} of ${skills.length} skills` : `${skills.length} skills`}>
          {shown.map((s) => (
            <li key={s.id} className={cn("relative flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors duration-(--su-dur-fast) has-[button[data-card]:hover]:bg-accent/40", !s.enabled && "bg-muted/40")}>
              <div className="flex min-w-0 items-start gap-2.5">
                <Monogram skill={s} />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    data-card
                    aria-haspopup="dialog"
                    onClick={() => setOpenId(s.id)}
                    className="block max-w-full cursor-pointer truncate rounded-sm text-left text-[14px] leading-5 font-medium outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid"
                  >
                    <span className={cn(!s.enabled && "text-muted-foreground")}>{s.name}</span>
                  </button>
                  <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
                    <SourceBadge source={s.source} />
                    {s.category ? <span className="truncate text-[12px] text-muted-foreground">{s.category}</span> : null}
                  </span>
                </div>
                {onEnabledChange ? (
                  <span className="relative z-10">
                    <Switch checked={s.enabled} onCheckedChange={(v) => toggle(s, v)} aria-label={`${s.name} on`} />
                  </span>
                ) : null}
              </div>
              <p className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">{s.description}</p>
              <div className="mt-auto flex min-w-0 items-center justify-between gap-3 pt-1">
                <CallBadge skill={s} />
                {s.updatedAt ? <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">Updated {s.updatedAt}</span> : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={!!open}
        onOpenChange={(v) => !v && setOpenId(null)}
        size="lg"
        title={open?.name}
        description={open?.description}
        footer={
          open ? (
            <>
              {onDelete && open.source !== "built-in" ? (
                <Button variant="ghost" onClick={() => setConfirm(open)} className="mr-auto text-red-700 dark:text-red-400">
                  Delete
                </Button>
              ) : null}
              {onUse ? (
                <Button
                  disabled={!open.enabled}
                  onClick={() => {
                    onUse(open);
                    setOpenId(null);
                  }}
                >
                  Use in chat
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {open ? <Details skill={open} onToggle={onEnabledChange ? (v) => toggle(open, v) : undefined} /> : null}
      </Sheet>

      {onAdd ? (
        <AddSkillDialog
          open={adding}
          onOpenChange={setAdding}
          taken={skills.map((s) => s.name)}
          onAdd={async (p, text) => {
            await onAdd(p, text);
            setAnnounce(`${p.name} added`);
          }}
        />
      ) : null}

      {onDelete ? (
        <Dialog
          open={!!confirm}
          onOpenChange={(v) => !v && setConfirm(null)}
          size="sm"
          title={`Delete ${confirm?.name ?? "skill"}?`}
          description="Agents stop loading it straight away. Chats that used it keep their answers."
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (confirm) {
                    onDelete(confirm.id);
                    setAnnounce(`${confirm.name} deleted`);
                    if (openId === confirm.id) setOpenId(null);
                  }
                  setConfirm(null);
                }}
              >
                Delete
              </Button>
            </>
          }
        />
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </section>
  );
}

const sectionTitle = "text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase";

function Details({ skill, onToggle }: { skill: Skill; onToggle?: (on: boolean) => void }) {
  const rows: [string, ReactNode][] = [
    ["Source", SOURCE_LABEL[skill.source]],
    ["Called", skill.invocation === "manual" ? <span className="font-mono text-[12.5px]">/{skill.name}</span> : "When relevant"],
  ];
  if (skill.category) rows.push(["Category", skill.category]);
  if (skill.author) rows.push(["Author", skill.author]);
  if (skill.version) rows.push(["Version", skill.version]);
  if (skill.updatedAt) rows.push(["Updated", skill.updatedAt]);
  return (
    <div className="grid gap-5 pb-2 text-[13.5px]">
      <div className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
        <span className="min-w-0">
          <span className="block font-medium">{skill.enabled ? "On" : "Off"}</span>
          <span className="block text-[12.5px] text-muted-foreground">{skill.enabled ? (skill.invocation === "manual" ? "Loads when someone types its name." : "The agent loads it when a task fits the description.") : "Agents cannot load it."}</span>
        </span>
        {onToggle ? <Switch checked={skill.enabled} onCheckedChange={onToggle} aria-label={`${skill.name} on`} /> : null}
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="min-w-0 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {skill.files?.length ? (
        <div className="grid gap-1.5">
          <p className={sectionTitle}>Files</p>
          <ul className="grid rounded-xl border">
            {skill.files.map((f) => (
              <li key={f.path} className="flex items-center gap-2 border-t px-3 py-2 first:border-t-0">
                <FileIcon />
                <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{f.path}</span>
                {f.size ? <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{f.size}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {skill.content ? (
        <div className="grid gap-1.5">
          <p className={sectionTitle} id={`skill-md-${skill.id}`}>
            SKILL.md
          </p>
          <pre dir="ltr" tabIndex={0} aria-labelledby={`skill-md-${skill.id}`} className="max-h-80 overflow-auto rounded-xl bg-muted/60 px-3 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            {skill.content}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

function AddSkillDialog({ open, onOpenChange, onAdd, taken }: { open: boolean; onOpenChange: (open: boolean) => void; onAdd: (p: ParsedSkill, text: string) => Promise<void>; taken: string[] }) {
  const id = useId();
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const parsed = parseSkillMd(text);
  const problems = parsed.name && taken.includes(parsed.name) ? [...parsed.problems, `A skill called ${parsed.name} already exists.`] : parsed.problems;
  const show = tried || text.trim().length > 0;

  // Counts closings: an answer that comes after one must not empty or close the dialog that is open now.
  const turn = useRef(0);
  const reset = (v: boolean) => {
    if (!v) {
      turn.current++;
      setText("");
      setTried(false);
      setSaid("");
      setError(null);
      setPending(false);
    }
    onOpenChange(v);
  };
  const add = async () => {
    setTried(true);
    if (problems.length) {
      setSaid(`Not added. ${problems.join(" ")}`);
      return;
    }
    if (pending) return;
    setPending(true);
    setError(null);
    const mine = turn.current;
    try {
      await onAdd(parsed, text);
      if (mine === turn.current) reset(false);
    } catch (e) {
      if (mine !== turn.current) return;
      setError(e instanceof Error && e.message ? e.message : "The skill could not be added. Try again.");
      setPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={reset}
      size="lg"
      title="Add a skill"
      description="Paste a SKILL.md. The frontmatter needs a name and a description; the rest is the instructions."
      footer={
        <>
          <Button variant="ghost" onClick={() => setText(SAMPLE)} className="mr-auto">
            Use an example
          </Button>
          <Button variant="ghost" onClick={() => reset(false)}>
            Cancel
          </Button>
          <Button loading={pending} onClick={() => void add()}>
            Add skill
          </Button>
        </>
      }
    >
      <div className="grid gap-3 pb-2">
        <label htmlFor={`${id}-md`} className="text-[13px] font-medium">
          SKILL.md
        </label>
        <Textarea
          id={`${id}-md`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          minRows={8}
          spellCheck={false}
          placeholder={"---\nname: my-skill\ndescription: What it does and when to use it.\n---\n\nSteps…"}
          invalid={tried && problems.length > 0}
          aria-describedby={`${id}-check`}
          className="font-mono text-[12.5px]"
        />
        <div id={`${id}-check`} className="min-h-5 text-[12.5px]">
          {show ? (
            problems.length ? (
              <ul className="grid gap-0.5 text-red-700 dark:text-red-400">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : (
              <div className="grid gap-0.5 rounded-xl bg-muted/50 px-3 py-2.5">
                <p>
                  <span className="font-medium">{parsed.name}</span>
                  <span className="text-muted-foreground"> · {parsed.invocation === "manual" ? `called as /${parsed.name}` : "used when relevant"}</span>
                </p>
                <p className="text-muted-foreground">{parsed.description}</p>
              </div>
            )
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-400">
            {error}
          </p>
        ) : null}
        <span role="status" aria-live="polite" className="sr-only">
          {said}
        </span>
      </div>
    </Dialog>
  );
}

export default SkillsLibrary;
