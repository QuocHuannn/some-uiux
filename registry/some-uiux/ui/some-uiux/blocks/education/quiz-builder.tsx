"use client";
/** @registry name="quiz-builder" type="block" title="Quiz Builder" description="Author a quiz: add, remove and reorder questions, pick the kind, mark the right answers, add an explanation, points and a time limit, import and export JSON. All from the keyboard." */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { DownloadGlyph, DownGlyph, CrossGlyph, PlusGlyph, SparkGlyph, TrashGlyph, UpGlyph, UploadGlyph, CheckGlyph } from "@/lib/some-uiux/quiz-glyphs";
import { Fold } from "@/lib/some-uiux/motion";
import { pointsOf, validateQuestion, validateQuiz, type Quiz, type QuizKind, type QuizQuestion } from "@/lib/some-uiux/quiz";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { parseQuiz, serializeQuiz } from "./quiz-io";

export { parseQuiz, serializeQuiz, validateQuiz, validateQuestion };

export interface QuizBuilderProps {
  /** The quiz being edited. Controlled. */
  value?: Quiz;
  defaultValue?: Quiz;
  /** Gets the whole quiz after every edit, valid or not. */
  onChange?: (quiz: Quiz) => void;
  /** Shows Generate from text. Call your own model or service and return questions; they are added at the end. */
  onGenerate?: (text: string, signal?: AbortSignal) => Promise<QuizQuestion[]>;
  /** The text above the generate box. */
  generateHint?: ReactNode;
  className?: string;
}

const EMPTY: Quiz = { id: "quiz", title: "", questions: [] };
const KIND_LABEL: Record<QuizKind, string> = { single: "Pick one", multi: "Pick many", truefalse: "True or false", short: "Short answer" };
const KIND_TAG: Record<QuizKind, string> = { single: "One", multi: "Many", truefalse: "T/F", short: "Text" };
const KINDS: QuizKind[] = ["single", "multi", "truefalse", "short"];
const LABEL = "font-mono text-[11px] tracking-wide text-muted-foreground uppercase";
const FIELD = "w-full rounded-lg border border-input bg-background px-3 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";
const ICON_BTN = "inline-grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

const letterId = (taken: readonly string[]): string => {
  for (const c of "abcdefghijklmnopqrstuvwxyz") if (!taken.includes(c)) return c;
  return `c${taken.length + 1}`;
};
const freshId = (taken: readonly string[], base = "q"): string => {
  let n = taken.length + 1;
  while (taken.includes(`${base}${n}`)) n++;
  return `${base}${n}`;
};
const blank = (taken: readonly string[]): QuizQuestion => ({ id: freshId(taken), kind: "single", prompt: "", choices: ["a", "b", "c", "d"].map((id) => ({ id, label: "" })), answer: [] });

/** Moves a question to another kind, keeping what still fits. */
function changeKind(q: QuizQuestion, kind: QuizKind): QuizQuestion {
  if (q.kind === kind) return q;
  const base = { id: q.id, prompt: q.prompt, explanation: q.explanation, points: q.points, timeLimitSec: q.timeLimitSec };
  const choices = q.choices?.length ? q.choices : ["a", "b", "c", "d"].map((id) => ({ id, label: "" }));
  if (kind === "single") return { ...base, kind, choices, answer: q.kind === "multi" ? q.answer.slice(0, 1) : [] };
  if (kind === "multi") return { ...base, kind, choices, answer: q.kind === "single" ? q.answer : [] };
  if (kind === "truefalse") return { ...base, kind, answer: ["true"] };
  const labelOf = (id: string) => q.choices?.find((c) => c.id === id)?.label ?? "";
  return { ...base, kind, answer: q.kind === "single" || q.kind === "multi" ? q.answer.map(labelOf).filter(Boolean) : [] };
}

/** Writes a quiz: the list of questions on the left, the open one on the right. */
export function QuizBuilder({ value, defaultValue, onChange, onGenerate, generateHint, className }: QuizBuilderProps) {
  const uid = useId();
  const [inner, setInner] = useState<Quiz>(defaultValue ?? EMPTY);
  const quiz = value ?? inner;
  const qs = quiz.questions;
  const [sel, setSel] = useState<string | null>(qs[0]?.id ?? null);
  const [panel, setPanel] = useState<"generate" | "import" | "export" | null>(null);
  const [live, setLive] = useState("");
  const [gen, setGen] = useState({ text: "", busy: false, error: "" });
  const [imp, setImp] = useState({ text: "", errors: [] as string[] });
  const focusField = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const index = Math.max(0, qs.findIndex((q) => q.id === sel));
  const q = qs[index];

  const commit = (next: Quiz) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const setQs = (questions: QuizQuestion[]) => commit({ ...quiz, questions });
  const patch = (p: Partial<QuizQuestion>) => q && setQs(qs.map((x) => (x.id === q.id ? { ...x, ...p } : x)));

  useEffect(() => {
    const f = focusField.current;
    if (!f) return;
    focusField.current = null;
    root.current?.querySelector<HTMLElement>(`[data-field="${f}"]`)?.focus();
  });

  const select = (id: string, focus = false) => {
    setSel(id);
    if (focus) root.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"]`)?.focus();
  };

  const add = () => {
    const nq = blank(qs.map((x) => x.id));
    setQs([...qs, nq]);
    setSel(nq.id);
    setLive(`Question ${qs.length + 1} added`);
    focusField.current = "prompt";
  };
  const remove = () => {
    if (!q) return;
    const rest = qs.filter((x) => x.id !== q.id);
    setQs(rest);
    setSel(rest[Math.min(index, rest.length - 1)]?.id ?? null);
    setLive(`Question ${index + 1} removed. ${rest.length} left`);
  };
  const move = (id: string, dir: -1 | 1) => {
    const i = qs.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= qs.length) return;
    const next = [...qs];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setQs(next);
    setLive(`Question moved to position ${j + 1} of ${qs.length}`);
    requestAnimationFrame(() => select(id, true));
  };

  const onNavKey = (e: KeyboardEvent<HTMLButtonElement>, id: string, i: number) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const dir = e.key === "ArrowUp" ? -1 : 1;
      if (e.altKey) return move(id, dir);
      const t = qs[i + dir];
      if (t) select(t.id, true);
    }
  };

  const setChoiceLabel = (ci: number, label: string) => q && patch({ choices: (q.choices ?? []).map((c, k) => (k === ci ? { ...c, label } : c)) });
  const addChoice = (after?: number) => {
    if (!q) return;
    const cs = q.choices ?? [];
    const at = after === undefined ? cs.length : after + 1;
    const next = [...cs.slice(0, at), { id: letterId(cs.map((c) => c.id)), label: "" }, ...cs.slice(at)];
    patch({ choices: next });
    focusField.current = `choice-${next[at]!.id}`;
  };
  const removeChoice = (ci: number, focusPrev = false) => {
    if (!q) return;
    const cs = q.choices ?? [];
    const gone = cs[ci];
    if (!gone || cs.length <= 2) return;
    patch({ choices: cs.filter((_, k) => k !== ci), answer: q.answer.filter((a) => a !== gone.id) });
    const near = cs[ci - 1] ?? cs[ci + 1];
    if (focusPrev && near) focusField.current = `choice-${near.id}`;
  };
  const toggleRight = (id: string) => {
    if (!q) return;
    if (q.kind === "multi") patch({ answer: q.answer.includes(id) ? q.answer.filter((a) => a !== id) : [...q.answer, id] });
    else patch({ answer: [id] });
  };

  const setAnswerText = (ai: number, text: string) => q && patch({ answer: q.answer.map((a, k) => (k === ai ? text : a)) });
  const addAnswer = (after?: number) => {
    if (!q) return;
    const at = after === undefined ? q.answer.length : after + 1;
    patch({ answer: [...q.answer.slice(0, at), "", ...q.answer.slice(at)] });
    focusField.current = `answer-${at}`;
  };
  const removeAnswer = (ai: number, focusPrev = false) => {
    if (!q) return;
    patch({ answer: q.answer.filter((_, k) => k !== ai) });
    if (focusPrev && ai > 0) focusField.current = `answer-${ai - 1}`;
  };

  const generate = async () => {
    if (!onGenerate || !gen.text.trim()) return;
    setGen((g) => ({ ...g, busy: true, error: "" }));
    try {
      const made = await onGenerate(gen.text, undefined);
      const taken = qs.map((x) => x.id);
      const added = made.map((m) => {
        const id = taken.includes(m.id) ? freshId(taken) : m.id;
        taken.push(id);
        return { ...m, id };
      });
      if (added.length) {
        setQs([...qs, ...added]);
        setSel(added[0]!.id);
      }
      setGen({ text: "", busy: false, error: "" });
      setLive(`${added.length} questions added`);
      setPanel(null);
    } catch (err) {
      setGen((g) => ({ ...g, busy: false, error: err instanceof Error ? err.message : "Could not make questions." }));
    }
  };

  const load = () => {
    const r = parseQuiz(imp.text);
    if (!r.ok) return setImp((s) => ({ ...s, errors: r.errors }));
    commit({ ...r.quiz, id: r.quiz.id || quiz.id });
    setSel(r.quiz.questions[0]?.id ?? null);
    setImp({ text: "", errors: [] });
    setLive(`Quiz loaded with ${r.quiz.questions.length} questions`);
    setPanel(null);
  };

  const json = serializeQuiz(quiz);
  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(quiz.title || quiz.id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "quiz"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const problems = validateQuiz(qs);
  const qProblems = q ? validateQuestion(q) : [];
  const points = qs.reduce((s, x) => s + pointsOf(x), 0);
  const toggle = (p: "generate" | "import" | "export") => setPanel((cur) => (cur === p ? null : p));
  const iconCls = "px-3 [&_svg]:size-3.5";

  return (
    <div ref={root} data-slot="quiz-builder" className={cn("w-full rounded-xl border bg-card text-card-foreground", className)}>
      <div className="flex flex-wrap items-end gap-3 border-b p-4 sm:p-5">
        <label className="grid min-w-[200px] flex-1 gap-1.5">
          <span className={LABEL}>Quiz title</span>
          <input value={quiz.title} onChange={(e) => commit({ ...quiz, title: e.target.value })} className={cn(FIELD, "h-9 text-[15px] font-semibold")} />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <Button data-action="add" icon={<PlusGlyph size={14} />} className={iconCls} onClick={add}>
            Add question
          </Button>
          {onGenerate && (
            <Button variant="secondary" aria-expanded={panel === "generate"} icon={<SparkGlyph size={14} />} className={iconCls} onClick={() => toggle("generate")}>
              Generate from text
            </Button>
          )}
          <Button variant="secondary" aria-expanded={panel === "import"} icon={<UploadGlyph size={14} />} className={iconCls} onClick={() => toggle("import")}>
            Import
          </Button>
          <Button variant="secondary" aria-expanded={panel === "export"} icon={<DownloadGlyph size={14} />} className={iconCls} onClick={() => toggle("export")}>
            Export
          </Button>
        </div>
      </div>

      {onGenerate && (
        <Fold open={panel === "generate"}>
          <div className="grid gap-2 border-b bg-muted/30 p-4 sm:p-5">
            <label htmlFor={`${uid}-gen`} className="text-sm text-muted-foreground">
              {generateHint ?? "Paste a passage or your notes. Your own function turns it into questions, which are added at the end."}
            </label>
            <textarea id={`${uid}-gen`} rows={4} value={gen.text} onChange={(e) => setGen((g) => ({ ...g, text: e.target.value }))} className={cn(FIELD, "py-2 text-sm")} />
            <div className="flex items-center gap-3">
              <Button variant="secondary" disabled={!gen.text.trim() || gen.busy} loading={gen.busy} icon={<SparkGlyph size={14} />} className={iconCls} onClick={generate}>
                Generate questions
              </Button>
              {gen.error && (
                <span role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {gen.error}
                </span>
              )}
            </div>
          </div>
        </Fold>
      )}
      <Fold open={panel === "import"}>
        <div className="grid gap-2 border-b bg-muted/30 p-4 sm:p-5">
          <label htmlFor={`${uid}-imp`} className="text-sm text-muted-foreground">
            Paste a quiz as JSON. It replaces the questions here.
          </label>
          <textarea id={`${uid}-imp`} rows={6} spellCheck={false} value={imp.text} onChange={(e) => setImp({ text: e.target.value, errors: [] })} className={cn(FIELD, "py-2 font-mono text-xs")} />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" className={iconCls} disabled={!imp.text.trim()} onClick={load}>
              Load quiz
            </Button>
            {imp.errors.length > 0 && (
              <ul role="alert" className="text-sm text-red-600 dark:text-red-400">
                {imp.errors.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Fold>
      <Fold open={panel === "export"}>
        <div className="grid gap-2 border-b bg-muted/30 p-4 sm:p-5">
          <label htmlFor={`${uid}-exp`} className="text-sm text-muted-foreground">
            The quiz as JSON.
          </label>
          <textarea id={`${uid}-exp`} readOnly rows={6} value={json} className={cn(FIELD, "py-2 font-mono text-xs")} />
          <div className="flex gap-2">
            <Button variant="secondary" className={iconCls} onClick={() => void navigator.clipboard?.writeText(json)}>
              Copy JSON
            </Button>
            <Button variant="secondary" className={iconCls} onClick={download}>
              Download
            </Button>
          </div>
        </div>
      </Fold>

      <div className="grid md:grid-cols-[250px_minmax(0,1fr)]">
        <nav aria-label="Questions" className="min-w-0 border-b p-3 md:border-r md:border-b-0">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
            {qs.map((x, i) => (
              <li key={x.id}>
                <div data-selected={x.id === q?.id || undefined} className="group/row flex items-center gap-1 rounded-lg transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) data-[selected]:bg-foreground/10">
                  <button
                    type="button"
                    data-item={x.id}
                    aria-current={x.id === q?.id ? "true" : undefined}
                    aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                    onClick={() => select(x.id)}
                    onKeyDown={(e) => onNavKey(e, x.id, i)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <span className="w-5 shrink-0 text-center font-mono text-[11px] text-muted-foreground tabular-nums group-data-[selected]/row:text-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{x.prompt || "Untitled question"}</span>
                    <span className="shrink-0 rounded border px-1 font-mono text-[11px] text-muted-foreground group-data-[selected]/row:text-foreground">{KIND_TAG[x.kind]}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </nav>

        {q ? (
          <div className="grid min-w-0 content-start gap-4 p-4 sm:p-5" data-slot="quiz-question-editor">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={LABEL}>
                Question {index + 1} of {qs.length}
              </p>
              <div className="flex items-center gap-0.5">
                <button type="button" aria-label="Move question up" disabled={index === 0} onClick={() => move(q.id, -1)} className={ICON_BTN}>
                  <UpGlyph />
                </button>
                <button type="button" aria-label="Move question down" disabled={index === qs.length - 1} onClick={() => move(q.id, 1)} className={ICON_BTN}>
                  <DownGlyph />
                </button>
                <button type="button" aria-label="Remove question" onClick={remove} className={cn(ICON_BTN, "hover:text-red-600 dark:hover:text-red-400")}>
                  <TrashGlyph />
                </button>
              </div>
            </div>

            <fieldset className="grid gap-1.5 border-0 p-0">
              <legend className={cn(LABEL, "mb-1.5")}>Kind</legend>
              <div className="flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1">
                {KINDS.map((k) => (
                  <label key={k} className="relative cursor-pointer">
                    <input type="radio" name={`${uid}-kind`} checked={q.kind === k} onChange={() => setQs(qs.map((x) => (x.id === q.id ? changeKind(x, k) : x)))} className="peer sr-only" />
                    <span className="block rounded-md px-3 py-1 text-sm text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">{KIND_LABEL[k]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="grid gap-1.5">
              <span className={LABEL}>Question</span>
              <textarea data-field="prompt" rows={2} value={q.prompt} placeholder="What do you want to ask?" onChange={(e) => patch({ prompt: e.target.value })} className={cn(FIELD, "py-2 text-[15px]")} />
            </label>

            {(q.kind === "single" || q.kind === "multi") && (
              <fieldset className="grid gap-2 border-0 p-0">
                <legend className={cn(LABEL, "mb-1.5")}>{q.kind === "multi" ? "Choices (mark the right ones)" : "Choices (mark the right one)"}</legend>
                {(q.choices ?? []).map((c, ci) => {
                  const on = q.answer.includes(c.id);
                  const multi = q.kind === "multi";
                  return (
                    <div key={c.id} className="flex items-center gap-2">
                      <label className="relative grid size-8 shrink-0 cursor-pointer place-items-center">
                        <input type={multi ? "checkbox" : "radio"} name={`${uid}-right`} aria-label={`Choice ${ci + 1} is right`} checked={on} onChange={() => toggleRight(c.id)} className="peer sr-only" />
                        <span className={cn("grid size-5 place-items-center border text-primary-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50", multi ? "rounded-md" : "rounded-full", on ? "border-emerald-600 bg-emerald-600" : "bg-background")}>
                          {on && (multi ? <CheckGlyph size={12} /> : <span className="size-1.5 rounded-full bg-white" />)}
                        </span>
                      </label>
                      <input
                        data-field={`choice-${c.id}`}
                        aria-label={`Choice ${ci + 1}`}
                        placeholder={`Choice ${ci + 1}`}
                        value={c.label}
                        onChange={(e) => setChoiceLabel(ci, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addChoice(ci);
                          } else if (e.key === "Backspace" && c.label === "") {
                            e.preventDefault();
                            removeChoice(ci, true);
                          }
                        }}
                        className={cn(FIELD, "h-9 text-sm")}
                      />
                      <button type="button" aria-label={`Remove choice ${ci + 1}`} disabled={(q.choices ?? []).length <= 2} onClick={() => removeChoice(ci)} className={ICON_BTN}>
                        <CrossGlyph size={14} />
                      </button>
                    </div>
                  );
                })}
                <Button variant="secondary" icon={<PlusGlyph size={14} />} className={cn(iconCls, "justify-self-start")} onClick={() => addChoice()}>
                  Add choice
                </Button>
                <p className="text-xs text-muted-foreground">Enter adds the next choice. Backspace in an empty one removes it.</p>
              </fieldset>
            )}

            {q.kind === "truefalse" && (
              <fieldset className="grid gap-1.5 border-0 p-0">
                <legend className={cn(LABEL, "mb-1.5")}>Right answer</legend>
                <div className="flex w-fit gap-1 rounded-lg border bg-muted/40 p-1">
                  {(["true", "false"] as const).map((v) => (
                    <label key={v} className="relative cursor-pointer">
                      <input type="radio" name={`${uid}-tf`} checked={q.answer[0] === v} onChange={() => patch({ answer: [v] })} className="peer sr-only" />
                      <span className="block rounded-md px-3 py-1 text-sm text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">{v === "true" ? "True" : "False"}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {q.kind === "short" && (
              <fieldset className="grid gap-2 border-0 p-0">
                <legend className={cn(LABEL, "mb-1.5")}>Accepted answers (case and extra spaces are ignored)</legend>
                {q.answer.map((a, ai) => (
                  <div key={ai} className="flex items-center gap-2">
                    <input
                      data-field={`answer-${ai}`}
                      aria-label={`Accepted answer ${ai + 1}`}
                      placeholder="Accepted answer"
                      value={a}
                      onChange={(e) => setAnswerText(ai, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addAnswer(ai);
                        } else if (e.key === "Backspace" && a === "") {
                          e.preventDefault();
                          removeAnswer(ai, true);
                        }
                      }}
                      className={cn(FIELD, "h-9 text-sm")}
                    />
                    <button type="button" aria-label={`Remove accepted answer ${ai + 1}`} onClick={() => removeAnswer(ai)} className={ICON_BTN}>
                      <CrossGlyph size={14} />
                    </button>
                  </div>
                ))}
                <Button variant="secondary" icon={<PlusGlyph size={14} />} className={cn(iconCls, "justify-self-start")} onClick={() => addAnswer()}>
                  {q.answer.length === 0 ? "Add an accepted answer" : "Add another accepted answer"}
                </Button>
              </fieldset>
            )}

            <label className="grid gap-1.5">
              <span className={LABEL}>Explanation (shown after the answer)</span>
              <textarea rows={2} value={q.explanation ?? ""} placeholder="Why is that the answer?" onChange={(e) => patch({ explanation: e.target.value || undefined })} className={cn(FIELD, "py-2 text-sm")} />
            </label>

            <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
              <label className="grid gap-1.5">
                <span className={LABEL}>Points</span>
                <input type="number" min={0} step="any" inputMode="decimal" placeholder="1" value={q.points ?? ""} onChange={(e) => patch({ points: e.target.value === "" ? undefined : Number(e.target.value) })} className={cn(FIELD, "h-9 text-sm")} />
              </label>
              <label className="grid gap-1.5">
                <span className={LABEL}>Time limit (s)</span>
                <input type="number" min={1} step={1} inputMode="numeric" placeholder="None" value={q.timeLimitSec ?? ""} onChange={(e) => patch({ timeLimitSec: e.target.value === "" ? undefined : Number(e.target.value) })} className={cn(FIELD, "h-9 text-sm")} />
              </label>
            </div>

            {qProblems.length > 0 && (
              <ul className="grid gap-0.5 text-xs text-amber-700 dark:text-amber-400">
                {qProblems.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="grid min-w-0 place-items-center p-8 text-sm text-muted-foreground">No questions yet. Add one to start.</div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">
        <span className="font-mono tabular-nums">
          {qs.length} {qs.length === 1 ? "question" : "questions"} · {points} {points === 1 ? "point" : "points"}
        </span>
        <span role="status" className={problems.length === 0 ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}>
          {problems.length === 0 ? "Ready to use" : `${problems.length} ${problems.length === 1 ? "thing" : "things"} to fix`}
        </span>
      </div>
      <div role="status" aria-live="polite" className="sr-only">
        {live}
      </div>
    </div>
  );
}

export default QuizBuilder;
