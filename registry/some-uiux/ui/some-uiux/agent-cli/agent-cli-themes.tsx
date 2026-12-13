"use client";
/** @registry part-of="agent-cli" */
/** What each theme draws its own way: the opening header, the slash menu and, for mono, the shell command's words. */

import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import {
  BlockWordmark,
  CliPrompt as CorePrompt,
  EmberMark,
  Own,
  PAD,
  PixelMark,
  SlashOptions,
  TERMINAL_GLYPH,
  WELCOME,
  headerShell,
  useCliLook,
  type CliSlashMenuProps,
  type CliWelcome,
  type ThemeHeaderProps,
} from "../agent-cli-core/agent-cli-core";

type Commands = NonNullable<CliWelcome["commands"]>;

/* ── Neutral ──────────────────────────────────────────────────────────────────────────────────────────────────── */

/** The neutral header bar: the glyph, the name, the model and the folder. */
export function NeutralHeader({ agent, model, cwd, mark }: ThemeHeaderProps) {
  const look = useCliLook("neutral");
  const name = agent ?? "Agent";
  return headerShell(look)(
    <header className={cn(PAD, "flex min-h-10 min-w-0 items-center gap-2 border-b border-[var(--cli-border)] bg-[var(--cli-head)] py-2")}>
      <span aria-hidden className="grid size-3.5 flex-none place-items-center [&>*]:size-full [&_svg]:size-full">
        {mark ?? TERMINAL_GLYPH}
      </span>
      <span className="flex-none font-semibold">{name}</span>
      {model && <span className="min-w-0 truncate text-[var(--cli-muted)]">{model}</span>}
      {cwd && <span className="ml-auto hidden min-w-0 truncate text-[var(--cli-muted)] @[30rem]:block">{cwd}</span>}
    </header>,
  );
}

/* ── Plum ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * The plum opening: the pixel fruit beside three lines (name and version, model and team, folder). Pass a greeting,
 * tips or news and it opens on a framed welcome box instead, the name set into its top edge.
 */
export function PlumHeader({ agent, model, cwd, ...welcome }: ThemeHeaderProps) {
  const look = useCliLook("plum");
  const name = agent ?? "Agent";
  const shell = headerShell(look);
  const w = { ...WELCOME, ...welcome };
  const logo = (size: string, fallback: ReactNode) =>
    welcome.logo ? (
      <span aria-hidden className={cn("grid flex-none place-items-center text-[var(--cli-accent)] [&>*]:size-full [&_svg]:size-full", size)}>
        {welcome.logo}
      </span>
    ) : (
      fallback
    );
  if (!(welcome.user || welcome.tips || welcome.whatsNew)) {
    return shell(
      <div data-role="welcome" className={cn(PAD, "flex min-w-0 items-center gap-[2ch] pt-3 pb-1")}>
        {logo("size-9", <PixelMark scale={3} className="text-[var(--cli-accent)]" />)}
        <div className="min-w-0">
          <p className="m-0 truncate">
            <span className="font-bold">{w.product ?? name}</span> <span className="text-[var(--cli-muted)]">{w.version}</span>
          </p>
          {model && <p className="m-0 truncate text-[var(--cli-muted)]">{[model, welcome.org].filter(Boolean).join(" · ")}</p>}
          {cwd && <p className="m-0 truncate text-[var(--cli-muted)]">{cwd}</p>}
        </div>
      </div>,
    );
  }
  return shell(
    <div className={cn(PAD, "pt-2.5 pb-1")}>
      <fieldset data-role="welcome" className="m-0 min-w-0 rounded-[var(--cli-input-radius)] border border-[var(--cli-frame)] px-3 pt-1 pb-3.5 @[34rem]:px-4">
        <legend className="max-w-full truncate px-2 text-[var(--cli-accent)]">
          {w.product ?? name} <span className="text-[var(--cli-muted)]">{w.version}</span>
        </legend>
        <div className="grid min-w-0 gap-4 @[34rem]:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.1fr)]">
          <div className="flex min-w-0 flex-col items-center gap-2 py-1 text-center">
            <p className="m-0 font-semibold">Good to see you, {w.user}</p>
            {logo("my-1.5 size-10", <PixelMark scale={4} className="my-1.5 text-[var(--cli-accent)]" />)}
            <div className="min-w-0 space-y-0.5 break-words text-[var(--cli-muted)]">
              {model && <p className="m-0">{model}</p>}
              {w.org && <p className="m-0">{w.org}</p>}
              {cwd && <p className="m-0">{cwd}</p>}
            </div>
          </div>
          <div aria-hidden className="hidden bg-[var(--cli-frame)]/40 @[34rem]:block" />
          <div className="min-w-0 space-y-1">
            <p className="m-0 font-semibold text-[var(--cli-accent)]">Start here</p>
            {w.tips.map((t) => (
              <p key={t} className="m-0 truncate">
                <span aria-hidden className="text-[var(--cli-dim)]">· </span>
                {t}
              </p>
            ))}
            <div aria-hidden className="my-1.5 h-px bg-[var(--cli-frame)]/60" />
            <p className="m-0 font-semibold text-[var(--cli-accent)]">Recently added</p>
            {w.whatsNew.map((t) => (
              <p key={t} className="m-0 truncate">
                <span aria-hidden className="text-[var(--cli-dim)]">· </span>
                {t}
              </p>
            ))}
            <p className="m-0 truncate text-[var(--cli-muted)]">/changes lists the rest</p>
          </div>
        </div>
      </fieldset>
    </div>,
  );
}

/** The plum slash menu, under the input: the highlighted row in the accent with ▸, descriptions in a second column. */
export function PlumSlashMenu(props: Omit<CliSlashMenuProps, "preset" | "floating">) {
  const look = useCliLook("plum");
  return (
    <Own look={look}>
      <SlashOptions
        {...props}
        className="mt-1.5"
        row={(c, on) => ({
          className: cn("grid grid-cols-[2ch_minmax(0,16ch)_minmax(0,1fr)] gap-x-[2ch] @[34rem]:grid-cols-[2ch_minmax(0,24ch)_minmax(0,1fr)]", on ? "text-[var(--cli-menu)]" : "text-[var(--cli-muted)]"),
          children: (
            <>
              <span aria-hidden className="select-none">
                {on ? "▸" : " "}
              </span>
              <span className="truncate">/{c.name}</span>
              {c.description && <span className={on ? "break-words" : "truncate"}>{c.description}</span>}
            </>
          ),
        })}
        footer={({ end, count }) => end < count && <p className="m-0 pl-[4ch] text-[var(--cli-dim)]">+{count - end} more</p>}
      />
    </Own>
  );
}

/* ── Mono ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** The mono opening: a square, the name and version, the folder and the access line; news and commands on request. */
export function MonoHeader({ agent, cwd, ...welcome }: ThemeHeaderProps) {
  const look = useCliLook("mono");
  const name = agent ?? "Agent";
  const w = { version: WELCOME.version, permissions: "workspace write", commands: [] as Commands, ...welcome };
  return headerShell(look)(
    <div data-role="welcome" className={cn(PAD, "min-w-0 pt-3 pb-1")}>
      <p className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-[1ch]">
        {w.logo ? (
          <span aria-hidden className="grid size-3.5 flex-none place-items-center self-center [&>*]:size-full [&_svg]:size-full">
            {w.logo}
          </span>
        ) : (
          <span aria-hidden className="flex-none text-[var(--cli-accent)]">
            ■
          </span>
        )}
        <span className="font-bold">{w.product ?? name}</span>
        <span className="text-[var(--cli-muted)]">{w.version}</span>
      </p>
      {cwd && <p className="m-0 truncate pl-[2ch] text-[var(--cli-muted)]">{cwd}</p>}
      {w.permissions && (
        <p className="m-0 pl-[2ch] break-words">
          <span className="text-[var(--cli-muted)]">access</span> <span className="font-bold">{w.permissions}</span>
        </p>
      )}
      {w.headline && <p className="m-0 mt-[1.6em] font-bold break-words">{w.headline}</p>}
      {w.subhead && <p className="m-0 break-words text-[var(--cli-muted)]">{w.subhead}</p>}
      {w.commands.length > 0 && (
        <ul aria-label="Start commands" className="m-0 mt-[1.6em] list-none p-0">
          {w.commands.map((c) => (
            <li key={c.name} className="break-words">
              {c.name}
              {c.description && <span className="text-[var(--cli-muted)]"> · {c.description}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>,
  );
}

/** The mono slash menu, over the input: the highlighted row bold with », names in a padded column, descriptions dim. */
export function MonoSlashMenu(props: Omit<CliSlashMenuProps, "preset" | "floating">) {
  const look = useCliLook("mono");
  const width = Math.max(...props.commands.map((c) => c.name.length + 1), 4) + 2;
  return (
    <Own look={look}>
      <SlashOptions
        {...props}
        className="mb-1.5"
        row={(c, on) => ({
          className: cn("gap-x-0", on && "font-bold"),
          children: (
            <>
              <span aria-hidden className="w-[2ch] flex-none select-none">
                {on ? "»" : " "}
              </span>
              <span className="flex-none truncate" style={{ width: `min(${width}ch, 45%)` }}>
                /{c.name}
              </span>
              {c.description && <span className={cn("min-w-0 truncate", !on && "text-[var(--cli-dim)]")}>{c.description}</span>}
            </>
          ),
        })}
      />
    </Own>
  );
}

const OPERATOR = /^(&&|\|\||\||;|>>?|<)$/;

/** A shell line as the mono theme prints it: each command word bright, the arguments plain, the operators quiet. */
export function shellWords(line: string) {
  let lead = true;
  return line.split(/(\s+)/).map((w, i) => {
    if (!w.trim()) return w;
    if (OPERATOR.test(w)) {
      lead = true;
      return (
        <span key={i} className="text-[var(--cli-op)]">
          {w}
        </span>
      );
    }
    const cmd = lead;
    lead = false;
    return (
      <span key={i} className={cmd ? "text-[var(--cli-cmd)]" : "text-[var(--cli-arg)]"}>
        {w}
      </span>
    );
  });
}

/* ── Tide ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** The tide launch screen: the name as a block wordmark, start commands, the prompt when used alone, then folder and version. */
export function TideHeader({ agent, model, cwd, meta, ...welcome }: ThemeHeaderProps) {
  const look = useCliLook("tide");
  const name = agent ?? "Agent";
  const w = { version: WELCOME.version, commands: [] as Commands, provider: "", branch: "main", ...welcome };
  // Inside a CliFrame the frame's own prompt is the box, so the header leaves it out rather than draw a second one.
  const own = !look.framed;
  return headerShell(look)(
    <div data-role="welcome" className={cn(PAD, "flex min-w-0 flex-col items-center pt-6 pb-2")}>
      {w.logo ? (
        <span aria-hidden className="grid h-10 place-items-center [&_svg]:h-full [&_svg]:w-auto">
          {w.logo}
        </span>
      ) : (
        <BlockWordmark text={w.product ?? name} />
      )}
      {w.commands.length > 0 && (
        <ul aria-label="Start commands" className="m-0 mt-[1.6em] grid max-w-full list-none grid-cols-[auto_minmax(0,1fr)_auto] gap-x-[2ch] p-0">
          {w.commands.map((c) => (
            <li key={c.name} className="col-span-3 grid grid-cols-subgrid">
              <span className="font-semibold">{c.name}</span>
              <span className="min-w-0 truncate text-[var(--cli-muted)]">{c.description}</span>
              <span className="text-[var(--cli-dim)]">{c.keys}</span>
            </li>
          ))}
        </ul>
      )}
      {own && (
        <div className="mt-[1.6em] w-full max-w-[75ch] min-w-0">
          <CorePrompt readOnly placeholder="Ask, plan or build…" mode="build" model={[model, w.provider].filter(Boolean).join(" · ")} />
          <p className="m-0 mt-1 text-right">
            tab <span className="text-[var(--cli-muted)]">modes</span>
            <span className="ml-[2ch]">ctrl+k</span> <span className="text-[var(--cli-muted)]">commands</span>
          </p>
        </div>
      )}
      <p className="m-0 mt-[1.6em] flex w-full min-w-0 flex-wrap items-baseline gap-x-[2ch] text-[var(--cli-muted)]">
        <span className="sr-only">{name} </span>
        {cwd && (
          <span className="min-w-0 truncate">
            {cwd}
            {w.branch && <span className="text-[var(--cli-dim)]"> on {w.branch}</span>}
          </span>
        )}
        <span className="flex-none">
          {meta ?? (
            <>
              <span className="text-[var(--cli-ok)]">●</span> <span className="text-[var(--cli-fg)]">2 servers</span>
            </>
          )}
        </span>
        <span className="ml-auto flex-none">{w.version}</span>
      </p>
    </div>,
  );
}

/* ── Ember ────────────────────────────────────────────────────────────────────────────────────────────────────── */

const EMBER_WELCOME: { version: string; org: string; provider: string; tips: string[]; commands: Commands; servers: Commands; skills: Commands } = {
  version: "v2.4.0 · stable",
  org: "session 4c19e2",
  provider: "Kestrel Cloud",
  tips: ["/resume opens the last session in this folder, tools and memory included."],
  commands: [
    { name: "files", description: "read, write, patch, search" },
    { name: "shell", description: "run, background" },
    { name: "web", description: "fetch, search" },
    { name: "memory", description: "recall, remember" },
    { name: "agents", description: "delegate" },
  ],
  servers: [
    { name: "runbooks", description: "stdio" },
    { name: "tickets", description: "http" },
  ],
  skills: [
    { name: "review", description: "diff-review, test-gaps, +1 more" },
    { name: "debug", description: "bisect, flaky-tests" },
    { name: "docs", description: "changelog, api-docs, +2 more" },
    { name: "ops", description: "deploy-check, +2 more" },
  ],
};

/** "+3 more" counts three; every other comma-separated name counts one. */
const countTools = (rows: Commands) =>
  rows.reduce((n, r) => n + (r.description ?? "").split(",").reduce((m, part) => m + (Number(/^\s*\+(\d+) more/.exec(part)?.[1]) || (part.trim() ? 1 : 0)), 0), 0);

/** The ember opening: a rounded panel with the name in its edge, rings of dots beside the toolsets, servers and skills. */
export function EmberHeader({ agent, model, cwd, ...welcome }: ThemeHeaderProps) {
  const look = useCliLook("ember");
  const name = agent ?? "Agent";
  const w = { ...EMBER_WELCOME, ...welcome };
  const product = w.product ?? name;
  const group = (title: string, rows: Commands, label: string) =>
    rows.length > 0 && (
      <div className="min-w-0">
        <p className="m-0 font-bold text-[var(--cli-accent)]">{title}</p>
        <ul aria-label={label} className="m-0 list-none p-0">
          {rows.map((c) => (
            <li key={c.name} className="truncate">
              <span className="text-[var(--cli-muted)]">{c.name}</span> {c.description}
            </li>
          ))}
        </ul>
      </div>
    );
  return headerShell(look)(
    <div className={cn(PAD, "pt-3 pb-1")}>
      <fieldset data-role="welcome" className="m-0 min-w-0 rounded-[var(--cli-radius)] border border-[var(--cli-frame)] px-3 pt-1 pb-3 @[34rem]:px-4">
        <legend className="mx-auto max-w-full truncate px-2 font-bold text-[var(--cli-model)]">
          {product} <span className="font-normal text-[var(--cli-muted)]">{w.version}</span>
        </legend>
        <div className="grid min-w-0 gap-x-[3ch] gap-y-3 @[34rem]:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-0.5">
            {w.logo ? (
              <span aria-hidden className="mb-2 grid size-8 place-items-center text-[var(--cli-accent)] [&>*]:size-full [&_svg]:size-full">
                {w.logo}
              </span>
            ) : (
              <EmberMark className="mb-[1.6em] hidden @[34rem]:block" />
            )}
            {model && <p className="m-0 break-words text-[var(--cli-accent)]">{[model, w.provider].filter(Boolean).join(" · ")}</p>}
            {cwd && <p className="m-0 truncate text-[var(--cli-muted)]">{cwd}</p>}
            {w.org && <p className="m-0 truncate text-[var(--cli-dim)]">{w.org}</p>}
          </div>
          <div className="flex min-w-0 flex-col gap-[1.6em]">
            {group("Tools", w.commands, "Tools")}
            {w.servers.length > 0 && (
              <div className="min-w-0">
                <p className="m-0 font-bold text-[var(--cli-accent)]">Servers</p>
                <ul aria-label="Servers" className="m-0 list-none p-0">
                  {w.servers.map((m) => (
                    <li key={m.name} className="truncate">
                      {m.name} <span className="text-[var(--cli-muted)]">· {m.description ?? "stdio"} · ready</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {group("Skills", w.skills, "Skills")}
            <p className="m-0 text-[var(--cli-muted)]">
              {countTools(w.commands)} tools · {countTools(w.skills)} skills · /help lists commands
            </p>
          </div>
        </div>
      </fieldset>
      <p className="m-0 mt-2 break-words">{product} is ready. Type a message, or /help for the commands.</p>
      {w.tips[0] && (
        <p className="m-0 break-words text-[var(--cli-muted)]">
          <span className="text-[var(--cli-accent)]">Tip</span> {w.tips[0]}
        </p>
      )}
    </div>,
  );
}

/** The ember slash menu, under the input on a panel: names in a column, the highlighted one in the menu colour. */
export function EmberSlashMenu(props: Omit<CliSlashMenuProps, "preset" | "floating">) {
  const look = useCliLook("ember");
  return (
    <Own look={look}>
      <SlashOptions
        {...props}
        className="mt-1.5 bg-[var(--cli-panel)] py-0.5"
        row={(c, on) => ({
          className: cn("gap-x-[2ch] px-[1ch]", on && "bg-[var(--cli-sel)]"),
          children: (
            <>
              <span className={cn("w-[min(24ch,40%)] flex-none truncate", on && "text-[var(--cli-menu)]")}>/{c.name}</span>
              {c.description && <span className="min-w-0 truncate text-[var(--cli-muted)]">{c.description}</span>}
            </>
          ),
        })}
      />
    </Own>
  );
}
