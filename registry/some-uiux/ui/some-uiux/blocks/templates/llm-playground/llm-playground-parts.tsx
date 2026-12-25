"use client";

/**
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/app/(app)/examples/playground @4057453.
 *
 * The pieces of the LLM Playground template: the settings panel, the chat message editor, the output panel and the
 * sheets and dialogs (view code, share, save, history, content filter, delete). LlmPlaygroundTemplate in
 * ./llm-playground owns the state.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Plus, Trash2 } from "lucide-react";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { ModelPicker, type ModelOption } from "@/components/ui/some-uiux/model-picker/model-picker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { LIMITS, MODES, codeFor, msgId, type ChatMessage, type CodeLanguage, type PlaygroundMode, type PlaygroundState } from "./llm-playground-data";

const FIELD_LABEL = "text-[12.5px] font-medium text-foreground/80";

/* ── Settings ── */

export function SettingsPanel({ state, models, onChange, edited, onReset }: { state: PlaygroundState; models: ModelOption[]; onChange: (patch: Partial<PlaygroundState>) => void; edited: boolean; onReset?: () => void }) {
  const ids = useId();
  const mode = MODES.find((m) => m.value === state.mode)!;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span id={`${ids}-mode`} className={FIELD_LABEL}>
          Mode
        </span>
        <SegmentedControl
          aria-label="Mode"
          size="sm"
          value={state.mode}
          onValueChange={(v) => onChange({ mode: v as PlaygroundMode })}
          options={MODES.map((m) => ({ value: m.value, label: m.label }))}
          className="w-full [&>*]:flex-1"
        />
        <p className="text-[12.5px] leading-[18px] text-muted-foreground">{mode.hint}</p>
      </div>
      <div className="flex flex-col gap-2">
        <span className={FIELD_LABEL}>Model</span>
        <ModelPicker models={models} value={state.model} onValueChange={(id) => onChange({ model: id })} className="w-full" />
      </div>
      <Slider
        label="Temperature"
        value={state.temperature}
        onValueChange={(v) => onChange({ temperature: v })}
        {...LIMITS.temperature}
        largeStep={0.1}
        formatValue={(v) => v.toFixed(2)}
        hint="Lower is focused and repeatable; higher is more varied."
      />
      <Slider
        label="Maximum length"
        value={state.maxTokens}
        onValueChange={(v) => onChange({ maxTokens: v })}
        {...LIMITS.maxTokens}
        largeStep={256}
        formatValue={(v) => `${v.toLocaleString("en-US")} tokens`}
        hint="The answer stops when it reaches this many tokens."
      />
      <Slider label="Top P" value={state.topP} onValueChange={(v) => onChange({ topP: v })} {...LIMITS.topP} largeStep={0.1} formatValue={(v) => v.toFixed(2)} hint="Samples only from the most likely tokens that add up to this share." />
      {onReset && (
        <Button variant="secondary" size="sm" disabled={!edited} onClick={onReset} className="self-start">
          Reset to preset
        </Button>
      )}
    </div>
  );
}

/* ── Chat ── */

export function MessageEditor({ messages, onChange, disabled, streaming }: { messages: ChatMessage[]; onChange: (next: ChatMessage[]) => void; disabled: boolean; streaming?: ReactNode }) {
  const focusId = useRef<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!focusId.current) return;
    list.current?.querySelector<HTMLTextAreaElement>(`[data-message="${focusId.current}"]`)?.focus();
    focusId.current = null;
  }, [messages]);

  const set = (id: string, patch: Partial<ChatMessage>) => onChange(messages.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const add = () => {
    const last = messages[messages.length - 1];
    const id = msgId();
    focusId.current = id;
    onChange([...messages, { id, role: last?.role === "user" ? "assistant" : "user", content: "" }]);
  };

  return (
    <div className="flex flex-col gap-2">
      <ol ref={list} className="flex flex-col gap-2" aria-label="Messages">
        {messages.map((m, i) => (
          <li key={m.id} className="group/msg rounded-xl border bg-card transition-colors focus-within:border-ring/60">
            <div className="flex items-center gap-2 px-3 pt-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() => set(m.id, { role: m.role === "user" ? "assistant" : "user" })}
                aria-label={`Message ${i + 1}, from the ${m.role}. Change to ${m.role === "user" ? "assistant" : "user"}`}
                className="h-6 rounded-md px-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none"
              >
                {m.role}
              </button>
              <Button variant="ghost" size="xs" aria-label={`Remove message ${i + 1}`} disabled={disabled || messages.length === 1} onClick={() => onChange(messages.filter((x) => x.id !== m.id))} icon={<Trash2 />} className="ml-auto" />
            </div>
            <Textarea
              data-message={m.id}
              aria-label={`Message ${i + 1} (${m.role})`}
              autosize
              minRows={2}
              maxRows={14}
              value={m.content}
              readOnly={disabled}
              placeholder={m.role === "user" ? "Write what the user says" : "Write what the assistant answered"}
              onChange={(e) => set(m.id, { content: e.target.value })}
              className="rounded-none border-0 bg-transparent px-3 pb-3 pt-1 text-[14px] leading-[22px] shadow-none focus-visible:ring-0 dark:bg-transparent"
            />
          </li>
        ))}
        {streaming}
      </ol>
      <Button variant="ghost" size="sm" icon={<Plus />} disabled={disabled} onClick={add} className="self-start">
        Add message
      </Button>
    </div>
  );
}

/** The answer while it streams in, or the finished answer of a non-chat run. */
export function OutputPanel({ title, busy, children, actions, empty }: { title: string; busy: boolean; children?: ReactNode; actions?: ReactNode; empty?: ReactNode }) {
  return (
    <section aria-label={title} aria-busy={busy} className="flex min-h-[160px] flex-col rounded-xl border bg-muted/30">
      <div className="flex min-h-10 items-center gap-2 border-b px-3 py-1.5">
        <h3 className="text-[12.5px] font-medium text-foreground/80">{title}</h3>
        <div className="ml-auto flex items-center gap-1">{actions}</div>
      </div>
      <div className="flex-1 whitespace-pre-wrap break-words px-3 py-2.5 text-[14px] leading-[22px]">{children ?? <span className="text-muted-foreground">{empty}</span>}</div>
    </section>
  );
}

/** A blinking block at the end of streaming text. Still under reduced motion. */
export const Caret = () => <span aria-hidden="true" className="ml-0.5 inline-block h-[1.05em] w-[0.45em] translate-y-[0.18em] rounded-[1px] bg-foreground/70 motion-safe:animate-pulse" />;

/* ── Sheets and dialogs ── */

const LANGS: { value: CodeLanguage; label: string; code: string }[] = [
  { value: "typescript", label: "TypeScript", code: "ts" },
  { value: "python", label: "Python", code: "python" },
  { value: "bash", label: "cURL", code: "bash" },
];

export function CodeSheet({ open, onOpenChange, state }: { open: boolean; onOpenChange: (o: boolean) => void; state: PlaygroundState }) {
  const [lang, setLang] = useState<CodeLanguage>("typescript");
  const l = LANGS.find((x) => x.value === lang)!;
  return (
    <Sheet open={open} onOpenChange={onOpenChange} size="lg" title="View code" description="Start from this request to use the current prompt and settings in your app.">
      <div className="flex flex-col gap-3 pb-2">
        <SegmentedControl aria-label="Language" size="sm" value={lang} onValueChange={(v) => setLang(v as CodeLanguage)} options={LANGS.map(({ value, label }) => ({ value, label }))} className="self-start" />
        <CodeBlock code={codeFor(state, lang)} language={l.code} label={l.label} lineNumbers defaultWrap wrapToggle />
        <p className="text-[12.5px] leading-5 text-muted-foreground">
          Keep the key in an environment variable such as <code className="rounded bg-muted px-1 py-px font-mono text-[12px]">LLM_API_KEY</code> or in a secret manager; never ship it to the browser.
        </p>
      </div>
    </Sheet>
  );
}

/** The share link with Copy. `bare` leaves the title to the dialog around it. */
export function ShareBox({ url, bare }: { url: string; bare?: boolean }) {
  const ids = useId();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await writeClipboard(url);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex w-full flex-col gap-3 p-1">
      <div className="flex flex-col gap-1">
        {!bare && <h3 className="text-[14px] font-semibold">Share preset</h3>}
        <p className="text-[12.5px] leading-[18px] text-muted-foreground">Anyone with this link can open these settings in their own playground.</p>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={`${ids}-link`} className="sr-only">
          Link
        </label>
        <Input id={`${ids}-link`} readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 font-mono text-[12px]" />
        <Button variant="secondary" size="md" icon={copied ? <Check /> : <Copy />} aria-label={copied ? "Copied" : "Copy the link"} onClick={() => void copy()} />
      </div>
      <p aria-live="polite" className="sr-only">
        {copied ? "Link copied" : ""}
      </p>
    </div>
  );
}

export function SavePresetDialog({ open, onOpenChange, initialName, initialDescription, canUpdate, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; initialName: string; initialDescription: string; canUpdate: boolean; onSave: (v: { name: string; description: string; asNew: boolean }) => void }) {
  const ids = useId();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [tried, setTried] = useState(false);
  const invalid = !name.trim();
  const save = (asNew: boolean) => {
    setTried(true);
    if (invalid) return;
    onSave({ name: name.trim(), description: description.trim(), asNew });
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Save preset"
      description="Saves the mode, model, prompt and settings so you can come back to them or share them."
      sheet
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {canUpdate && (
            <Button variant="secondary" onClick={() => save(true)}>
              Save as new
            </Button>
          )}
          <Button variant="primary" onClick={() => save(!canUpdate)}>
            Save
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save(!canUpdate);
        }}
        className="flex flex-col gap-4 py-2"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-name`} className={FIELD_LABEL}>
            Name
          </label>
          <Input id={`${ids}-name`} data-autofocus="" value={name} onChange={(e) => setName(e.target.value)} invalid={tried && invalid} aria-describedby={tried && invalid ? `${ids}-err` : undefined} maxLength={60} />
          {tried && invalid && (
            <p id={`${ids}-err`} className="text-[12.5px] text-red-600 dark:text-red-400">
              Give the preset a name.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-desc`} className={FIELD_LABEL}>
            Description <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea id={`${ids}-desc`} autosize minRows={2} maxRows={6} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What the preset is for" />
        </div>
      </form>
    </Dialog>
  );
}

export function FilterDialog({ open, onOpenChange, warn, onWarn }: { open: boolean; onOpenChange: (o: boolean) => void; warn: boolean; onWarn: (v: boolean) => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Answer check"
      description={'Compares each finished chat answer with the "Never …" and "Do not …" rules in the system prompt. It is a plain word match to catch slips, not a safety classifier.'}
      sheet
      footer={
        <Button variant="secondary" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      }
    >
      <div className="flex items-start justify-between gap-4 py-3">
        <div className="flex flex-col gap-1">
          <span id="su-filter-label" className="text-[13.5px] font-medium">
            Warn when an answer may break a rule
          </span>
          <span className="text-[12.5px] leading-[18px] text-muted-foreground">A notice above the conversation names the rule and the word that matched.</span>
        </div>
        <Switch checked={warn} onCheckedChange={onWarn} aria-label="Warn when an answer may break a rule" />
      </div>
    </Dialog>
  );
}

export function ConfirmDeleteDialog({ open, onOpenChange, name, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; name: string; onConfirm: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Delete "${name}"?`}
      description="The preset leaves your list. The playground keeps its current settings, and links you already shared keep working because they carry the settings."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)} data-autofocus="">
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Delete preset
          </Button>
        </>
      }
    />
  );
}

export interface HistoryRun {
  id: string;
  at: number;
  state: PlaygroundState;
  output: string;
  tokens: number;
  presetName: string;
}

const ago = (t: number, now: number) => {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return "Just now";
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

export function HistorySheet({ open, onOpenChange, runs, models, onRestore }: { open: boolean; onOpenChange: (o: boolean) => void; runs: HistoryRun[]; models: ModelOption[]; onRestore: (run: HistoryRun) => void }) {
  const [now, setNow] = useState(0);
  // Relative times are read when the sheet opens.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read each time the sheet opens, never while rendering
    if (open) setNow(Date.now());
  }, [open]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="History" description="Runs from this session, newest first. Pick one to bring back its prompt, settings and answer." bodyClassName="px-3 py-2">
      {runs.length === 0 ? (
        <p className="px-2 py-8 text-center text-[13px] text-muted-foreground">No runs yet. Submit a prompt and it shows up here.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {runs.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onRestore(r)}
                className="flex w-full flex-col gap-1 rounded-xl px-3 py-2.5 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span className="flex w-full items-center gap-2 text-[12.5px] text-muted-foreground">
                  <span className="font-medium text-foreground">{r.presetName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{models.find((m) => m.id === r.state.model)?.name ?? r.state.model}</span>
                  <span className="ml-auto shrink-0 tabular-nums">{now ? ago(r.at, now) : ""}</span>
                </span>
                <span className="line-clamp-2 text-[13px] leading-5">{r.output.trim() || "(no answer)"}</span>
                <span className="text-[12px] text-muted-foreground">
                  {MODES.find((m) => m.value === r.state.mode)?.label} · {r.tokens} tokens
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

