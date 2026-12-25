"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Dropdown, DropdownButton } from "@/components/ui/some-uiux/dropdown";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Switch } from "@/components/ui/some-uiux/switch";
import { applyResult, buildBracket, layoutBracket, resolveBracket, roundName, winnerOf, type Bracket, type BracketFormat, type BracketMatch, type BracketResults, type BracketSource, type BracketTeam, type MatchResult, type MatchState, type Slot } from "./tournament-bracket-utils";

export * from "./tournament-bracket-utils";

export interface TournamentBracketProps {
  /** Best seed first. The draw keeps the best two apart until the final and gives them the byes. */
  teams: readonly BracketTeam[];
  /** Names the bracket for screen readers, such as "Club cup 2026". */
  label: string;
  /** "double": a team is out after its second defeat. Default "single". */
  format?: BracketFormat;
  /** Single elimination: the beaten semi-finalists play for third. */
  thirdPlace?: boolean;
  /** Double elimination: a second final when the team from the lower side wins the first. Default true. */
  secondFinal?: boolean;
  /** Games in a match, or a function that tells it per match. Default 1: the score is points. */
  bestOf?: number | ((match: BracketMatch) => number);
  /** Results by match id. Pass it with onResultsChange, or leave it out and the bracket keeps them. */
  results?: BracketResults;
  defaultResults?: BracketResults;
  /** A result was entered, changed or taken back. `results` already leaves out later ones that no longer stand. */
  onResultsChange?: (results: BracketResults, change: { match: BracketMatch; result: MatchResult | null }) => void;
  /** Lets people enter results. Default true when onResultsChange is given. */
  editable?: boolean;
  /** A line per match id: a time, a court, a pitch. */
  schedule?: Readonly<Record<string, string>>;
  /** Hide the seeds when the draw was by lot. Default true. */
  showSeeds?: boolean;
  /** Id of the team whose way is lit. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (team: string | null) => void;
  /** "auto" (default) draws the tree from 640px and one round at a time below. */
  view?: "auto" | "tree" | "rounds";
  className?: string;
}

const TREE_FROM = 640;
const HEAD = 24;
const ROW = 31;
const CARD = ROW * 2 + 2;
const PITCH = HEAD + CARD + 12;
const GAP = 40;
const NAMES = 36;
const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const NONE: BracketResults = {};
const digits = (s: string) => s.replace(/\D/g, "").slice(0, 3);

/** A line from the middle of one match to a team row of the next, with round corners. */
function connector(x1: number, y1: number, x2: number, y2: number) {
  const mid = x2 - GAP / 2;
  const dy = y2 - y1;
  const r = Math.min(8, Math.abs(dy) / 2);
  if (r < 0.5) return `M${x1} ${y1}H${x2}`;
  const s = Math.sign(dy);
  return `M${x1} ${y1}H${mid - r}Q${mid} ${y1} ${mid} ${y1 + r * s}V${y2 - r * s}Q${mid} ${y2} ${mid + r} ${y2}H${x2}`;
}

export function TournamentBracket({
  teams,
  label,
  format = "single",
  thirdPlace = false,
  secondFinal = true,
  bestOf = 1,
  results: resultsProp,
  defaultResults = NONE,
  onResultsChange,
  editable = !!onResultsChange,
  schedule,
  showSeeds = true,
  selected: selectedProp,
  defaultSelected = null,
  onSelect,
  view = "auto",
  className,
}: TournamentBracketProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bracket = useMemo(() => buildBracket(teams.length, { format, thirdPlace, secondFinal }), [teams.length, format, thirdPlace, secondFinal]);
  const [ownResults, setOwnResults] = useState(defaultResults);
  const results = resultsProp ?? ownResults;
  const games = (m: BracketMatch) => (typeof bestOf === "function" ? bestOf(m) : bestOf);
  const state = resolveBracket(bracket, teams, results, games);
  const byId = useMemo(() => new Map(teams.map((t, i) => [t.id, { ...t, seed: i + 1 }])), [teams]);
  const numbers = useMemo(() => new Map(bracket.matches.map((m) => [m.id, m.number])), [bracket]);

  const [ownPicked, setOwnPicked] = useState<string | null>(defaultSelected);
  const picked = selectedProp !== undefined ? selectedProp : ownPicked;
  const [pointed, setPointed] = useState<string | null>(null);
  const lit = pointed ?? picked;
  const pin = (team: string) => {
    const next = picked === team ? null : team;
    if (selectedProp === undefined) setOwnPicked(next);
    onSelect?.(next);
  };

  const save = (match: BracketMatch, result: MatchResult | null) => {
    const next = applyResult(bracket, teams, results, match.id, result, games);
    if (resultsProp === undefined) setOwnResults(next);
    onResultsChange?.(next, { match, result });
  };
  /** Later results that would no longer stand. */
  const undone = (match: BracketMatch, result: MatchResult | null) => {
    const next = applyResult(bracket, teams, results, match.id, result, games);
    return Object.keys(results).filter((id) => id !== match.id && !(id in next)).length;
  };

  const sourceText = (s: BracketSource) => (s.from === "seed" ? "" : s.from === "again" ? "If needed" : `${s.from === "winner" ? "Winner" : "Loser"} of match ${numbers.get(s.match)}`);

  const card = (m: BracketMatch) => {
    const st = state.matches.get(m.id)!;
    const n = games(m);
    const round = roundName(bracket, m.side, m.round);
    const isLit = !!lit && (st.a === lit || st.b === lit);
    const row = (slot: Slot) => {
      const team = st[slot] ? byId.get(st[slot]) : undefined;
      const score = st.result?.[slot];
      const won = !!team && st.winner === team.id;
      const lost = !!team && st.loser === team.id;
      const out = won ? "won" : lost ? "lost" : "";
      if (!team)
        return (
          <div className="flex items-center px-2.5 text-[12.5px] text-muted-foreground" style={{ height: ROW }}>
            <span className="truncate">{st.status === "skipped" ? "Not needed" : sourceText(m[slot]) || "To be drawn"}</span>
          </div>
        );
      return (
        <button
          type="button"
          data-stop=""
          tabIndex={-1}
          title={team.name}
          aria-pressed={picked === team.id}
          aria-label={[team.name, showSeeds && `seed ${team.seed}`, score !== undefined && `score ${score}`, out].filter(Boolean).join(", ")}
          onClick={() => pin(team.id)}
          onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(team.id)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setPointed(null)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPointed(team.id)}
          onBlur={() => setPointed(null)}
          className={cn(
            "flex w-full min-w-0 cursor-pointer items-center gap-2 px-2.5 text-start text-[13px] transition-colors duration-(--su-dur-fast) motion-reduce:transition-none",
            lit === team.id ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)]" : "hover:bg-[color-mix(in_srgb,var(--muted)_55%,transparent)]",
            focusRing,
            "focus-visible:-outline-offset-2",
          )}
          style={{ height: ROW }}
        >
          {showSeeds && <span className="w-[2ch] flex-none text-end text-[11.5px] text-muted-foreground tabular-nums">{team.seed}</span>}
          <SwapText value={team.id} className={cn("block min-w-0 flex-1 truncate", won ? "font-semibold" : lost ? "text-muted-foreground" : "font-medium")}>
            {team.name}
          </SwapText>
          {st.result?.games?.map((g, i) => {
            const [mine, theirs] = slot === "a" ? g : [g[1], g[0]];
            return (
              <span key={i} className={cn("w-[2ch] flex-none text-end text-[12px] tabular-nums", mine > theirs ? "text-foreground" : "text-muted-foreground")}>
                {mine}
              </span>
            );
          })}
          {score !== undefined && (
            <span className={cn("min-w-[2ch] flex-none text-end font-semibold tabular-nums", st.result?.games && "border-s border-border ps-2", lost && "font-medium text-muted-foreground", st.status === "live" && "text-red-700 dark:text-red-300")}>{score}</span>
          )}
        </button>
      );
    };
    return (
      <div role="group" aria-label={`Match ${m.number}, ${round}${st.status === "live" ? ", being played" : ""}`} data-match={m.id} className={cn("transition-opacity duration-(--su-dur) motion-reduce:transition-none", pointed && !isLit && "opacity-55")}>
        <div className="flex items-center justify-between gap-2 px-0.5 text-[11.5px] text-muted-foreground" style={{ height: HEAD }}>
          <span className="flex min-w-0 items-center gap-1.5">
            {st.status === "live" ? (
              <span className="flex flex-none items-center gap-1.5 font-medium text-red-700 dark:text-red-300">
                <span aria-hidden="true" className="relative size-1.5 rounded-full bg-red-500">
                  <span className="absolute inset-0 animate-ping rounded-full bg-red-500 motion-reduce:hidden" />
                </span>
                Live
              </span>
            ) : (
              <span className="flex-none tabular-nums">Match {m.number}</span>
            )}
            {(schedule?.[m.id] || (n > 1 && !st.result)) && <span className="truncate">{[schedule?.[m.id], n > 1 && !st.result && `best of ${n}`].filter(Boolean).join(", ")}</span>}
          </span>
          {editable && st.a && st.b && <Editor key={`${st.a}-${st.b}`} match={m} state={st} a={byId.get(st.a)!} b={byId.get(st.b)!} bestOf={n} round={round} onSave={(r) => save(m, r)} undone={(r) => undone(m, r)} />}
        </div>
        <div className={cn("divide-y divide-border overflow-hidden rounded-[min(10px,calc(var(--radius,1rem)*99))] border bg-card shadow-xs transition-colors duration-(--su-dur) motion-reduce:transition-none", st.status === "skipped" || !(st.a || st.b) ? "border-dashed border-border" : "border-border", isLit && "border-[color-mix(in_srgb,var(--su-accent,var(--primary))_55%,var(--border))]")}>
          {row("a")}
          {row("b")}
        </div>
      </div>
    );
  };

  /* ── One tab stop, arrows inside ── */
  const onKeyDown = (e: KeyboardEvent) => {
    const from = (e.target as HTMLElement).closest<HTMLElement>("[data-stop]");
    if (!from || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" && picked) {
      e.preventDefault();
      return pin(picked);
    }
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const at = from.getBoundingClientRect();
    const [ax, ay] = [at.left + at.width / 2, at.top + at.height / 2];
    let best: HTMLElement | null = null;
    let least = Infinity;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-stop]") ?? []) {
      if (el === from || el.closest("[inert]")) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - ax;
      const dy = r.top + r.height / 2 - ay;
      // Up and down stay in the round; left and right go to the nearest match in the next one.
      const along = dir[0] ? dx * dir[0] : dy * dir[1]!;
      const aside = Math.abs(dir[0] ? dy : dx);
      if (along <= (dir[0] ? 60 : 2) || (!dir[0] && aside > at.width)) continue;
      const cost = dir[0] ? along * 2 + aside : along + aside * 0.2;
      if (cost < least) {
        least = cost;
        best = el;
      }
    }
    best?.focus();
  };
  const onFocus = (e: React.FocusEvent) => {
    const stop = (e.target as HTMLElement).closest<HTMLElement>("[data-stop]");
    if (!stop) return;
    root.current?.querySelectorAll('[data-stop][tabindex="0"]').forEach((el) => el !== stop && el.setAttribute("tabindex", "-1"));
    stop.setAttribute("tabindex", "0");
  };
  // One stop is always reachable, also after matches were drawn anew.
  useEffect(() => {
    const all = root.current?.querySelectorAll<HTMLElement>("[data-stop]");
    const open = [...(all ?? [])].filter((el) => !el.closest("[inert]"));
    if (open.length && !open.some((el) => el.tabIndex === 0)) open[0]!.setAttribute("tabindex", "0");
  });

  const rounds = view === "rounds" || (view === "auto" && width > 0 && width < TREE_FROM);
  const champion = state.champion ? byId.get(state.champion) : undefined;

  if (!bracket.matches.length)
    return (
      <section ref={root} data-slot="tournament-bracket" aria-label={label} className={cn("w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
        <Empty size="md" title={teams.length ? "One team so far" : "No teams yet"} description="The draw is made as soon as there are two." />
      </section>
    );

  return (
    <section ref={root} data-slot="tournament-bracket" aria-label={label} onKeyDown={onKeyDown} onFocus={onFocus} className={cn("w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs", !width && "invisible", className)}>
      <MotionStyle />
      <div role="status" className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border px-4 py-2 text-[13px] text-muted-foreground tabular-nums">
        <span>
          {state.played} of {state.total} matches played{state.live > 0 && `, ${state.live} on now`}
        </span>
        {champion && (
          <span className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
            <svg {...S} className="size-4 flex-none text-amber-600 dark:text-amber-400">
              <path d="M5 2.5h6v4a3 3 0 0 1-6 0zM5 3.75H2.75c0 2 .75 3.25 2.4 3.4M11 3.75h2.25c0 2-.75 3.25-2.4 3.4M8 9.5v2.25M5.5 13.5h5M6.25 13.5c0-1 .7-1.75 1.75-1.75s1.75.75 1.75 1.75" />
            </svg>
            <SwapText value={champion.id} className="truncate">
              {champion.name} won
            </SwapText>
          </span>
        )}
      </div>
      {rounds ? <Rounds bracket={bracket} matches={state.matches} card={card} byes={bracket.byes.map((i) => teams[i]!.name)} label={label} /> : <Tree uid={uid} bracket={bracket} matches={state.matches} lit={lit} card={card} wide={Object.values(results).some((r) => r.games?.length)} />}
    </section>
  );
}

/* ── The whole tree ── */

function Tree({ uid, bracket, matches, lit, card, wide }: { uid: string; bracket: Bracket; matches: ReadonlyMap<string, MatchState>; lit: string | null; card: (m: BracketMatch) => ReactNode; wide: boolean }) {
  const { spots, rows, split } = useMemo(() => layoutBracket(bracket, (NAMES + 8) / PITCH), [bracket]);
  const cardW = wide ? 248 : 208;
  const x = (column: number) => column * (cardW + GAP);
  const y = (row: number) => row * PITCH;
  /** Middle of the two team rows. */
  const mid = (row: number) => y(row) + HEAD / 2;
  const w = x(bracket.columns - 1) + cardW;
  const h = y(rows);

  // Where a team that is still in goes from here.
  const ahead = useMemo(() => {
    const ids = new Set<string>();
    if (!lit) return ids;
    let at = bracket.matches.find((m) => {
      const s = matches.get(m.id)!;
      return (s.a === lit || s.b === lit) && s.status !== "done" && s.status !== "skipped";
    });
    while (at) {
      const from = at.id;
      const next = bracket.matches.find((m) => [m.a, m.b].some((s) => s.from === "winner" && s.match === from));
      if (next) ids.add(`${from}>${next.id}`);
      at = next;
    }
    return ids;
  }, [bracket, matches, lit]);

  const lines = bracket.matches.flatMap((m) => {
    const to = spots.get(m.id)!;
    if (m.ifNeeded) {
      const again = matches.get(m.id)!;
      const from = spots.get(m.ifNeeded)!;
      return [{ key: m.id, d: `M${x(from.column) + cardW} ${mid(from.y)}H${x(to.column)}`, on: !!lit && (again.a === lit || again.b === lit), soft: false, dashed: true }];
    }
    return (["a", "b"] as const).flatMap((slot) => {
      const s = m[slot];
      if (s.from !== "winner") return [];
      const from = spots.get(s.match)!;
      const on = !!lit && matches.get(s.match)!.winner === lit;
      return [{ key: `${s.match}>${m.id}`, d: connector(x(from.column) + cardW, mid(from.y), x(to.column), mid(to.y) + (slot === "a" ? -ROW / 2 : ROW / 2)), on, soft: !on && ahead.has(`${s.match}>${m.id}`), dashed: false }];
    });
  });
  // Lit lines are drawn last, so they lie over the others.
  lines.sort((p, q) => Number(p.on || p.soft) - Number(q.on || q.soft));

  const heads = [...new Map(bracket.matches.filter((m) => m.side !== "third").map((m) => [`${m.side}-${m.round}`, m])).values()];
  return (
    <div className="su-scroll su-scroll-fade-x overflow-x-auto overscroll-x-contain">
      <div className="relative mx-auto" style={{ width: w + 40, height: h + NAMES + 28 }}>
        <div className="absolute left-5" style={{ top: 12, width: w, height: h + NAMES }}>
          {heads.map((m) => (
            <h3 key={`${m.side}-${m.round}`} id={`${uid}-${m.side}-${m.round}`} className="absolute truncate px-0.5 text-[13px] font-semibold" style={{ left: x(m.column), top: m.side === "losers" && split !== null ? y(split) + 4 : 4, width: cardW }}>
              {roundName(bracket, m.side, m.round)}
            </h3>
          ))}
          <div className="absolute inset-x-0 bottom-0" style={{ top: NAMES }}>
            <svg aria-hidden="true" width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible" fill="none">
              {lines.map((l) => (
                <path
                  key={l.key}
                  d={l.d}
                  strokeWidth={l.on ? 2 : 1.25}
                  strokeDasharray={l.dashed || l.soft ? "4 4" : undefined}
                  className={cn("transition-[stroke] duration-(--su-dur) motion-reduce:transition-none", l.on ? "stroke-[color:var(--su-accent,var(--primary))]" : l.soft ? "stroke-[color-mix(in_srgb,var(--su-accent,var(--primary))_65%,var(--border))]" : "stroke-[color-mix(in_srgb,var(--foreground)_18%,transparent)]")}
                />
              ))}
            </svg>
            {bracket.matches.map((m) => {
              const s = spots.get(m.id)!;
              return (
                <div key={m.id} className="absolute" style={{ left: x(s.column), top: y(s.y) - (HEAD + CARD) / 2, width: cardW }}>
                  {m.side === "third" ? <div className="absolute -top-4 px-0.5 text-[12.5px] font-semibold">Third place</div> : null}
                  {card(m)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── One round at a time ── */

/** Which way the pages lie: a right-to-left strip scrolls into negative numbers. */
const onward = (el: Element) => (getComputedStyle(el).direction === "rtl" ? -1 : 1);

function Rounds({ bracket, matches, card, byes, label }: { bracket: Bracket; matches: ReadonlyMap<string, MatchState>; card: (m: BracketMatch) => ReactNode; byes: string[]; label: string }) {
  const pages = useMemo(() => {
    const map = new Map<string, { id: string; name: string; matches: BracketMatch[] }>();
    for (const m of bracket.matches) {
      // The match for third place shares the page of the final.
      const id = m.side === "third" ? "final-t" : `${m.side}-${m.round}`;
      const page = map.get(id) ?? { id, name: roundName(bracket, m.side, m.round), matches: [] };
      page.matches.push(m);
      map.set(id, page);
    }
    const list = [...map.values()];
    const third = list.findIndex((p) => p.id === "final-t");
    if (third >= 0) list.at(-1)!.matches.push(...list.splice(third, 1)[0]!.matches);
    return list;
  }, [bracket]);
  // Opens at the round being played, also when the results come in after the draw. Once somebody turns a page it stays theirs.
  const [turned, setTurned] = useState<number | null>(null);
  const now = pages.findIndex((p) => p.matches.some((m) => ["ready", "live"].includes(matches.get(m.id)!.status)));
  const page = Math.min(turned ?? (now < 0 ? (matches.get("F")?.winner ? pages.length - 1 : 0) : now), pages.length - 1);
  const strip = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  /** Set while the strip glides to a page on its own, so the pages it passes do not count. */
  const gliding = useRef(false);
  const rest = useRef(0);
  useEffect(() => () => window.clearTimeout(rest.current), []);

  useLayoutEffect(() => {
    const el = strip.current;
    const child = el?.children[page] as HTMLElement | undefined;
    if (!el || !child) return;
    const read = () => {
      setHeight(child.offsetHeight);
      if (turned === null) el.scrollLeft = page * el.clientWidth * onward(el);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(child);
    return () => ro.disconnect();
  }, [page, pages, turned]);
  const go = (next: number) => {
    const el = strip.current;
    const to = Math.max(0, Math.min(pages.length - 1, next));
    setTurned(to);
    if (!el) return;
    gliding.current = true;
    el.scrollTo({ left: to * el.clientWidth * onward(el), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const at = pages[page]!;
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border p-2">
        <Button
          variant="ghost"
          aria-label="Round before"
          disabled={page === 0}
          onClick={() => go(page - 1)}
          icon={
            <svg {...S} className="rtl:-scale-x-100">
              <path d="m9.75 4-4 4 4 4" />
            </svg>
          }
        />
        <div className="flex min-w-0 flex-1 justify-center">
          <Dropdown aria-label="Rounds" trigger={<DropdownButton variant="ghost" label={at.name} aria-label={`Round: ${at.name}`} className="font-semibold text-foreground" />} items={pages.map((p, i) => ({ id: String(i), label: p.name, kind: "radio" as const, checked: i === page }))} onSelect={(item) => go(Number(item.id))} />
        </div>
        <Button
          variant="ghost"
          aria-label="Next round"
          disabled={page === pages.length - 1}
          onClick={() => go(page + 1)}
          icon={
            <svg {...S} className="rtl:-scale-x-100">
              <path d="m6.25 4 4 4-4 4" />
            </svg>
          }
        />
      </div>
      <div
        ref={strip}
        role="group"
        aria-label={`${label}, ${at.name}`}
        onScroll={(e) => {
          const el = e.currentTarget;
          const p = Math.abs(el.scrollLeft) / (el.clientWidth || 1);
          const near = Math.round(p);
          // Wherever it comes to rest is the page, also when a glide was cut short or had nowhere to go.
          window.clearTimeout(rest.current);
          rest.current = window.setTimeout(() => {
            gliding.current = false;
            if (near !== page) setTurned(near);
          }, 160);
          if (gliding.current) {
            if (Math.abs(p - page) < 0.02) gliding.current = false;
          } else if (Math.abs(p - near) < 0.25 && near !== page) setTurned(near);
        }}
        onPointerDown={() => (gliding.current = false)}
        className="flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden overscroll-x-contain transition-[height] duration-(--su-dur-slow) ease-(--su-ease-out) [scrollbar-width:none] motion-reduce:transition-none [&::-webkit-scrollbar]:hidden"
        style={{ height }}
      >
        {pages.map((p, i) => (
          <div key={p.id} inert={i !== page} className="grid w-full flex-none snap-center snap-always gap-3 p-4">
            {p.matches.map((m) => (
              <div key={m.id}>
                {m.side === "third" && <h3 className="mt-2 text-[13px] font-semibold">Third place</h3>}
                {card(m)}
              </div>
            ))}
            {i === 0 && byes.length > 0 && <p className="mt-1 text-[12.5px] leading-relaxed text-pretty text-muted-foreground">Straight to the next round: {byes.join(", ")}.</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Entering a result ── */

function Editor({ match, state, a, b, bestOf, round, onSave, undone }: { match: BracketMatch; state: MatchState; a: BracketTeam; b: BracketTeam; bestOf: number; round: string; onSave: (result: MatchResult | null) => void; undone: (result: MatchResult | null) => number }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      aria-label={`Result of match ${match.number}`}
      className="w-[min(340px,calc(100vw-24px))] p-4"
      trigger={
        <button ref={trigger} type="button" data-stop="" tabIndex={-1} aria-label={state.result ? `Change the result, ${a.name} against ${b.name}` : `Enter the result, ${a.name} against ${b.name}`} className={cn("-me-0.5 flex h-6 flex-none cursor-pointer items-center rounded-md px-1 text-[11.5px] font-medium text-foreground underline decoration-border underline-offset-3 hover:decoration-foreground pointer-coarse:px-2", focusRing, "focus-visible:-outline-offset-1")}>
          {state.result ? "Edit" : "Enter score"}
        </button>
      }
    >
      <ResultForm title={`Match ${match.number}, ${round}`} was={state.result} a={a} b={b} bestOf={bestOf} undone={undone} onCancel={close} onSave={(r) => { onSave(r); close(); }} />
    </Popover>
  );
}

function ResultForm({ title, was, a, b, bestOf, undone, onSave, onCancel }: { title: string; was: MatchResult | null; a: BracketTeam; b: BracketTeam; bestOf: number; undone: (result: MatchResult | null) => number; onSave: (result: MatchResult | null) => void; onCancel: () => void }) {
  // A best of several is entered game by game, unless only the games won are known.
  const byGame = bestOf > 1 && !(was && !was.games);
  const [rows, setRows] = useState<[string, string][]>(() => {
    const cells = Array.from({ length: byGame ? bestOf : 1 }, (): [string, string] => ["", ""]);
    if (was) (byGame ? (was.games ?? []) : [[was.a, was.b] as const]).forEach((g, i) => (cells[i] = [String(g[0]), String(g[1])]));
    return cells;
  });
  const [through, setThrough] = useState<Slot | null>(was?.winner ?? null);
  const [live, setLive] = useState(!!was?.live);

  const filled = rows.filter(([x, y]) => x !== "" && y !== "").map(([x, y]) => [Number(x), Number(y)] as const);
  const need = Math.floor(bestOf / 2) + 1;
  const winsIn = (list: typeof filled) => list.reduce(([x, y], g) => [x + Number(g[0] > g[1]), y + Number(g[1] > g[0])] as const, [0, 0] as const);
  // A corrected game can decide the match earlier: the games after that were never played.
  const last = byGame ? filled.findIndex((_, i) => Math.max(...winsIn(filled.slice(0, i + 1))) >= need) : -1;
  const full = last < 0 ? filled : filled.slice(0, last + 1);
  const wins = winsIn(full);
  const [sa, sb] = byGame ? wins : (full[0] ?? [0, 0]);
  const decided = bestOf > 1 ? Math.max(sa, sb) >= need : sa !== sb || !!through;
  const running = live || (bestOf > 1 && !decided);
  // One more game is offered until somebody has won enough of them.
  const shown = byGame ? Math.min(bestOf, Math.max(1, decided ? full.length : full.length + 1)) : 1;
  const level = !byGame && bestOf === 1 && full.length > 0 && sa === sb;
  const result: MatchResult | null = full.length ? { a: sa, b: sb, ...(byGame && { games: full.slice(0, shown) }), ...(level && through && !live && { winner: through }), ...(running && { live: true }) } : null;
  const ready = !!result && (running || !!winnerOf(result, bestOf));
  const losing = result && ready ? undone(result) : 0;

  const set = (i: number, side: 0 | 1, value: string) => setRows((all) => all.map((r, j) => (j === i ? (side ? [r[0], digits(value)] : [digits(value), r[1]]) : r)));
  const bump = (e: KeyboardEvent, i: number, side: 0 | 1) => {
    const by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    set(i, side, String(Math.max(0, Number(rows[i]![side] || 0) + (rows[i]![side] === "" && by < 0 ? 0 : by))));
  };
  const field = (team: BracketTeam, side: 0 | 1) => (
    <div className="flex items-center gap-2">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium">{team.name}</span>
        {team.detail && <span className="block truncate text-[12px] text-muted-foreground">{team.detail}</span>}
      </span>
      {rows.slice(0, shown).map((r, i) => (
        <Input key={i} inputMode="numeric" autoComplete="off" aria-label={`${team.name}, ${byGame ? `game ${i + 1}` : "score"}`} className="w-11 flex-none px-1.5 [&_input]:text-center [&_input]:tabular-nums" value={r[side]} onChange={(e) => set(i, side, e.target.value)} onKeyDown={(e) => bump(e, i, side)} onFocus={(e) => e.target.select()} />
      ))}
    </div>
  );
  return (
    <form
      className="grid gap-3 text-[13px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSave(result);
      }}
    >
      <p className="font-semibold">{title}</p>
      {field(a, 0)}
      {field(b, 1)}
      {byGame && <p className="text-[12.5px] text-muted-foreground tabular-nums">{decided ? `${sa > sb ? a.name : b.name} won ${Math.max(sa, sb)} to ${Math.min(sa, sb)}.` : `Games ${sa} to ${sb}. ${need} wins it.`}</p>}
      {level && !live && (
        <div role="group" aria-label="Who goes through?" className="grid gap-1.5">
          <p className="text-[12.5px] text-muted-foreground">A draw. Who goes through?</p>
          <div className="grid grid-cols-2 gap-2">
            {([["a", a], ["b", b]] as const).map(([slot, t]) => (
              <Button key={slot} variant="secondary" size="sm" aria-pressed={through === slot} className={cn("min-w-0 justify-start", through === slot && "bg-muted shadow-[0_0_0_1.5px_var(--su-accent,var(--primary))] dark:bg-muted")} onClick={() => setThrough(slot)}>
                <span className="truncate">{t.name}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
      <Switch checked={running} disabled={bestOf > 1 && !decided} onCheckedChange={setLive} label="Still being played" />
      {losing > 0 && <p className="text-[12.5px] text-amber-700 dark:text-amber-300">Another team goes on, so {losing === 1 ? "1 later result is" : `${losing} later results are`} taken out.</p>}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        {was && (
          <Button variant="quiet" size="sm" className="me-auto" onClick={() => onSave(null)}>
            Take back
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!ready}>
          Save
        </Button>
      </div>
    </form>
  );
}

export default TournamentBracket;
