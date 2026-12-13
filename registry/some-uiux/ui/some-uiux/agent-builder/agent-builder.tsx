"use client";
/** @registry name="agent-builder" type="ui" title="Agent Builder" description="One card to configure, test and publish an agent. Name and version, model, instructions, tools with permission notes, knowledge files, a simulated test chat, what changed since the live version and a check before Publish." */

import { useEffect, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { CheckSection, FileGlyph, ModelPicker, Section, TestPanel, ToolGlyph, type CheckState } from "./builder-parts";
import { EMPTY_CONFIG, changesSince, formatBytes, missingOf, same, summaryOf, type AgentBuilderProps, type AgentConfig } from "./builder-utils";

export { changesSince, lineDiff, missingOf, summaryOf, formatBytes } from "./builder-utils";
export type { AgentBuilderProps, AgentConfig, AgentFile, BuilderTool, CheckCase, CheckResult, ModelOption, TestStep } from "./builder-utils";

type Upload = { id: string; name: string; bytes: number; file: File; status: "uploading" | "failed" | "done"; progress: number; error?: string };
type Publish = { status: "idle" | "pending" | "error" | "done"; text?: string };

const errorText = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Configure, test and publish one agent: name and version, model, instructions, tools, knowledge files, a simulated test chat, what changed since the live version and a check before Publish. */
export function AgentBuilder({
  config: configProp,
  defaultConfig,
  onConfigChange,
  published: publishedProp,
  version: versionProp,
  models,
  tools,
  limits,
  onUpload,
  accept,
  onTest,
  samplePrompts,
  checks,
  onCheck,
  evalHref,
  onPublish,
  className,
}: AgentBuilderProps) {
  const [own, setOwn] = useState<AgentConfig>(defaultConfig ?? EMPTY_CONFIG);
  const config = configProp ?? own;
  const latest = useRef(config);
  latest.current = config;
  const first = useRef(config);
  const [live, setLive] = useState<{ config: AgentConfig; version: number } | null>(null);
  const baseline = live?.config ?? publishedProp ?? first.current;
  const version = live?.version ?? versionProp ?? 1;

  const [tab, setTab] = useState<"configure" | "test">("configure");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const ctls = useRef(new Map<string, AbortController>());
  const seq = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [checkStates, setCheckStates] = useState<Record<string, CheckState>>({});
  const [checking, setChecking] = useState(false);
  const checkCtl = useRef<AbortController | null>(null);
  const [publish, setPublish] = useState<Publish>({ status: "idle" });
  const publishCtl = useRef<AbortController | null>(null);

  const update = (patch: Partial<AgentConfig>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    if (configProp === undefined) setOwn(next);
    onConfigChange?.(next);
    setPublish((p) => (p.status === "done" ? { status: "idle" } : p));
  };

  useEffect(
    () => () => {
      ctls.current.forEach((c) => c.abort());
      checkCtl.current?.abort();
      publishCtl.current?.abort();
    },
    [],
  );

  /* uploads */
  const patchUpload = (id: string, p: Partial<Upload>) => setUploads((all) => all.map((u) => (u.id === id ? { ...u, ...p } : u)));
  const runUpload = async (u: Upload) => {
    if (!onUpload) return;
    const ctl = new AbortController();
    ctls.current.set(u.id, ctl);
    patchUpload(u.id, { status: "uploading", progress: 0, error: undefined });
    try {
      await onUpload(u.file, ctl.signal, (f) => patchUpload(u.id, { progress: Math.max(0, Math.min(1, f)) }));
      if (ctl.signal.aborted) return;
      patchUpload(u.id, { status: "done", progress: 1 });
      update({ files: [...latest.current.files, { id: u.id, name: u.name, bytes: u.bytes }] });
    } catch (e) {
      if (!ctl.signal.aborted) patchUpload(u.id, { status: "failed", error: errorText(e, "The upload failed.") });
    } finally {
      ctls.current.delete(u.id);
    }
  };
  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const added = [...list].map<Upload>((file) => ({ id: `up-${++seq.current}-${file.name}`, name: file.name, bytes: file.size, file, status: "uploading", progress: 0 }));
    setUploads((all) => [...all, ...added]);
    added.forEach((u) => void runUpload(u));
  };
  const dropUpload = (id: string) => {
    ctls.current.get(id)?.abort();
    setUploads((all) => all.filter((u) => u.id !== id));
  };
  const removeFile = (id: string) => {
    dropUpload(id);
    update({ files: latest.current.files.filter((f) => f.id !== id) });
  };

  /* checks */
  const runChecks = async () => {
    if (!checks || !onCheck || checking) return;
    checkCtl.current?.abort();
    const ctl = (checkCtl.current = new AbortController());
    setChecking(true);
    setCheckStates(Object.fromEntries(checks.map((c) => [c.id, { status: "pending" } as CheckState])));
    for (const c of checks) {
      if (ctl.signal.aborted) return;
      setCheckStates((s) => ({ ...s, [c.id]: { status: "running" } }));
      try {
        const result = await onCheck(c, latest.current, ctl.signal);
        if (ctl.signal.aborted) return;
        setCheckStates((s) => ({ ...s, [c.id]: { status: "done", result } }));
      } catch (e) {
        if (ctl.signal.aborted) return;
        setCheckStates((s) => ({ ...s, [c.id]: { status: "done", result: { pass: false, note: errorText(e, "the check could not run") } } }));
      }
    }
    setChecking(false);
  };

  /* publish */
  const doPublish = async () => {
    publishCtl.current?.abort();
    const ctl = (publishCtl.current = new AbortController());
    const sent = latest.current;
    setPublish({ status: "pending" });
    try {
      const text = onPublish ? await onPublish(sent, ctl.signal) : undefined;
      if (ctl.signal.aborted) return;
      const n = version + 1;
      setLive({ config: sent, version: n });
      setPublish({ status: "done", text: typeof text === "string" && text ? text : `Published as v${n}` });
    } catch (e) {
      if (!ctl.signal.aborted) setPublish({ status: "error", text: errorText(e, "Publishing failed.") });
    }
  };

  const changes = changesSince(baseline, config, models, tools);
  const changed = !same(baseline, config);
  const missing = missingOf(config, limits?.instructions);
  const uploading = uploads.filter((u) => u.status === "uploading").length;
  const checkFailed = Object.values(checkStates).some((s) => s.status === "done" && !s.result?.pass);
  const pending = publish.status === "pending";
  const canPublish = changed && !missing && !uploading && !pending;

  let status: string;
  if (uploading) status = `${uploading} ${uploading === 1 ? "file" : "files"} still uploading.`;
  else if (pending) status = "Publishing…";
  else if (publish.status === "done" && !changed) status = publish.text ?? `Published as v${version}`;
  else if (changed) status = missing ?? `Unsaved changes${checkFailed ? ". A check failed." : ""}`;
  else status = `Matches v${version}`;

  const fileRows = [...config.files.filter((f) => !uploads.some((u) => u.id === f.id)).map((f) => ({ id: f.id, name: f.name, bytes: f.bytes, upload: undefined as Upload | undefined })), ...uploads.map((u) => ({ id: u.id, name: u.name, bytes: u.bytes, upload: u }))];

  return (
    <section aria-label={config.name || "Agent builder"} className={cn("overflow-hidden rounded-[16px] border border-border bg-card", className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border px-6 py-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <input
            aria-label="Agent name"
            value={config.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="Name your agent"
            className="-ml-1.5 h-[30px] min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 text-[16px] font-medium text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground hover:border-border focus-visible:border-ring"
          />
          <span className="shrink-0 rounded-[5px] border border-border px-1.5 text-[11px] leading-[18px] font-medium text-muted-foreground tabular-nums">v{version}</span>
        </div>
        <SegmentedControl
          aria-label="Builder view"
          size="sm"
          value={tab}
          onValueChange={(v) => setTab(v as "configure" | "test")}
          options={[
            { value: "configure", label: "Configure" },
            { value: "test", label: "Test" },
          ]}
        />
      </header>

      {tab === "test" ? (
        <TestPanel config={config} tools={tools} samplePrompts={samplePrompts} onTest={onTest} />
      ) : (
        <div className="divide-y divide-border">
          <Section title="Model" className="border-b-0">
            <div>
              <ModelPicker models={models} value={config.model} onChange={(model) => update({ model })} />
            </div>
          </Section>

          <section className="flex flex-col gap-2 px-6 py-5">
            <label htmlFor="su-ab-instructions" className="text-[14px] leading-6 font-medium text-foreground">
              Instructions
            </label>
            <Textarea
              id="su-ab-instructions"
              minRows={5}
              count="characters"
              limit={limits?.instructions}
              value={config.instructions}
              onChange={(e) => update({ instructions: e.target.value })}
              placeholder="What the agent does, how it answers and what it must never do."
              invalid={limits?.instructions != null && config.instructions.length > limits.instructions}
              className="[&_textarea]:text-[13.5px]"
            />
          </section>

          <section className="flex flex-col gap-1 px-6 py-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[14px] leading-6 font-medium text-foreground">Tools</h3>
              <p className="text-[13px] text-muted-foreground tabular-nums">
                {config.tools.length} of {tools.length} on
              </p>
            </div>
            <ul>
              {tools.map((t) => {
                const on = config.tools.includes(t.id);
                return (
                  <li key={t.id} className="flex items-start gap-2.5 border-b border-border py-3 last:border-b-0">
                    <span aria-hidden="true" className="mt-0.5 grid size-4 shrink-0 place-items-center text-muted-foreground [&>svg]:size-4">
                      {t.icon ?? <ToolGlyph />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline gap-1.5 text-[14px] leading-5 font-medium text-foreground">
                        {t.name}
                        {t.risky && <span className="text-[13px] font-normal text-muted-foreground">Asks first</span>}
                      </p>
                      <p className="text-[13px] leading-[18px] text-muted-foreground">{t.note}</p>
                    </div>
                    <Switch
                      aria-label={`${t.name}: ${t.note}`}
                      checked={on}
                      onCheckedChange={(v) => update({ tools: tools.map((x) => x.id).filter((id) => (id === t.id ? v : latest.current.tools.includes(id))) })}
                      className="shrink-0"
                    />
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="flex flex-col gap-1 px-6 py-5" aria-label="Knowledge">
            <div className="flex min-h-7 items-center justify-between gap-3">
              <h3 className="text-[14px] leading-6 font-medium text-foreground">Knowledge</h3>
              {onUpload && (
                <>
                  <input
                    ref={fileInput}
                    type="file"
                    multiple
                    accept={accept}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="hidden"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                        <path d="M8 3.5v9M3.5 8h9" />
                      </svg>
                    }
                    onClick={() => fileInput.current?.click()}
                  >
                    Add files
                  </Button>
                </>
              )}
            </div>
            {fileRows.length === 0 ? (
              <p className="text-[14px] leading-5 text-muted-foreground">No files yet. The agent answers from its instructions only.</p>
            ) : (
              <ul>
                {fileRows.map(({ id, name, bytes, upload }) => (
                  <li key={id} className="flex items-start gap-2.5 border-b border-border py-2.5 last:border-b-0">
                    <span aria-hidden="true" className="mt-[11px] shrink-0 text-muted-foreground">
                      <FileGlyph />
                    </span>
                    <div className="min-w-0 flex-1 self-center">
                      <p className="truncate text-[14px] leading-5 text-foreground">{name}</p>
                      {upload?.status === "uploading" ? (
                        <>
                          <p className="text-[13px] leading-[18px] text-muted-foreground">Uploading, {Math.round(upload.progress * 100)}%</p>
                          <Progress aria-label={`Uploading ${name}`} value={upload.progress * 100} size="sm" valueLabel="none" className="mt-1.5" />
                        </>
                      ) : upload?.status === "failed" ? (
                        <>
                          <p className="text-[13px] leading-[18px] text-muted-foreground">Upload failed</p>
                          <p role="alert" className="mt-1 text-[13.5px] leading-5 text-foreground">
                            {upload.error}
                          </p>
                        </>
                      ) : (
                        <p className="text-[13px] leading-[18px] text-muted-foreground">{formatBytes(bytes)}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 self-center">
                      {upload?.status === "failed" && (
                        <Button variant="secondary" size="xs" aria-label={`Retry ${name}`} onClick={() => void runUpload(upload)}>
                          Retry
                        </Button>
                      )}
                      <button
                        type="button"
                        aria-label={upload?.status === "uploading" ? `Cancel ${name}` : `Remove ${name}`}
                        onClick={() => (upload?.status === "uploading" ? dropUpload(id) : removeFile(id))}
                        className={cn("cursor-pointer rounded-[5px] px-0.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground", focusRing)}
                      >
                        {upload?.status === "uploading" ? "Cancel" : "Remove"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p role="status" aria-live="polite" className="sr-only">
              {uploading ? `${uploading} ${uploading === 1 ? "file" : "files"} uploading.` : ""}
            </p>
          </section>

          <section className="flex flex-col gap-2 px-6 py-5" aria-label="Changes">
            <h3 className="text-[14px] leading-6 font-medium text-foreground">Changes since v{version}</h3>
            {changes.length === 0 ? (
              <p className="text-[14px] leading-5 text-muted-foreground">Nothing yet. Publish will have nothing to change.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {changes.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-[14px] leading-5 text-foreground">
                    <span aria-hidden="true" className="mt-[7px] size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {checks && checks.length > 0 && <CheckSection checks={checks} states={checkStates} running={checking} evalHref={evalHref} onRun={() => void runChecks()} canRun={!!onCheck} />}
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border px-6 py-4">
        <div className="min-w-0">
          <p className="text-[14px] leading-5 text-foreground">{summaryOf(config, models)}</p>
          <p role="status" aria-live="polite" className="text-[13px] leading-[18px] text-muted-foreground">
            {status}
          </p>
          {publish.status === "error" && (
            <p role="alert" className="mt-1 text-[13.5px] leading-5 text-foreground">
              {publish.text}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="quiet"
            size="sm"
            disabled={!changed || pending}
            onClick={() => {
              setUploads([]);
              ctls.current.forEach((c) => c.abort());
              update({ ...baseline });
            }}
          >
            Reset
          </Button>
          <Button size="sm" loading={pending} disabled={!canPublish && !pending} onClick={() => void doPublish()}>
            {publish.status === "error" ? "Try again" : "Publish"}
          </Button>
        </div>
      </footer>
    </section>
  );
}

export default AgentBuilder;
