"use client";

import { useEffect, useId, useRef } from "react";

/*
 * The Adapters page's diagram: how a live run travels. The agent SDK runs on the server, `eventStream` writes its run
 * events as NDJSON, the browser's run store takes them in, and the components draw the store; a decision made in a
 * component goes back as `approval.resolve` to the server, where `waitForDecision` hands it to the SDK.
 *
 * Inline SVG in the page's own colours (tokens, so it follows light and dark). The dashes move along each edge in the
 * direction data flows; they stand still under reduced motion and pause while the diagram is off screen. A wide
 * layout from md, a stacked one below.
 */

interface Node {
  title: string;
  sub: string;
  x: number;
  y: number;
}

const CSS = `
@keyframes su-af-dash { to { stroke-dashoffset: -12; } }
.su-af-flow { stroke-dasharray: 6 6; animation: su-af-dash 0.9s linear infinite; }
.su-af-back { animation-duration: 1.2s; }
[data-paused] .su-af-flow { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .su-af-flow { animation: none; } }
`;

const TITLE = "How a live run flows";
const DESC =
  "On the server, your agent SDK runs and eventStream sends each run event as one line of NDJSON. In the browser, the run store takes the events in and the components draw it. When someone decides an approval, the component writes approval.resolve, which is posted back to the server, where waitForDecision passes it to the SDK.";

function Box({ n, w, h }: { n: Node; w: number; h: number }) {
  return (
    <g>
      <rect x={n.x} y={n.y} width={w} height={h} rx={12} className="fill-card stroke-border" strokeWidth={1} />
      <text x={n.x + w / 2} y={n.y + h / 2 - 4} textAnchor="middle" className="fill-foreground text-[13px] font-semibold">
        {n.title}
      </text>
      <text x={n.x + w / 2} y={n.y + h / 2 + 13} textAnchor="middle" className="fill-muted-foreground font-mono text-[10.5px]">
        {n.sub}
      </text>
    </g>
  );
}

/** A small label on a card-coloured pill, centred on (x, y), so it reads over a line. */
function Pill({ x, y, text, w }: { x: number; y: number; text: string; w: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - 10} width={w} height={20} rx={10} className="fill-background stroke-border" strokeWidth={1} />
      <text x={x} y={y + 3.5} textAnchor="middle" className="fill-muted-foreground font-mono text-[10.5px]">
        {text}
      </text>
    </g>
  );
}

function Label({ x, y, text, anchor = "middle" }: { x: number; y: number; text: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className="fill-muted-foreground font-mono text-[10.5px]">
      {text}
    </text>
  );
}

function Region({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <text x={x} y={y} className="fill-muted-foreground text-[10.5px] font-medium tracking-[0.08em] uppercase">
      {text}
    </text>
  );
}

const FORWARD = "stroke-sky-600 dark:stroke-sky-400";
const BACK = "stroke-emerald-600 dark:stroke-emerald-400";

function Markers({ id }: { id: string }) {
  return (
    <defs>
      <marker id={`${id}-f`} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
        <path d="M1 1 9 5 1 9z" className="fill-sky-600 dark:fill-sky-400" />
      </marker>
      <marker id={`${id}-b`} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
        <path d="M1 1 9 5 1 9z" className="fill-emerald-600 dark:fill-emerald-400" />
      </marker>
    </defs>
  );
}

const nodesAt = (pos: [number, number][]): Node[] =>
  [
    { title: "Agent SDK", sub: "your agent loop" },
    { title: "eventStream()", sub: "events as NDJSON" },
    { title: "Run store", sub: "run.emit(events)" },
    { title: "Components", sub: "<AgentGraph run>" },
  ].map((n, i) => ({ ...n, x: pos[i][0], y: pos[i][1] }));

/** From md: the four steps in a row, the decision path back underneath. */
function Wide({ id }: { id: string }) {
  const w = 140;
  const h = 64;
  const [a, b, c, d] = nodesAt([
    [8, 48],
    [216, 48],
    [444, 48],
    [652, 48],
  ]);
  const mid = a.y + h / 2;
  const back = 200;
  return (
    <svg viewBox="0 0 800 236" role="img" aria-labelledby={`${id}-t ${id}-d`} className="hidden h-auto w-full md:block">
      <title id={`${id}-t`}>{TITLE}</title>
      <desc id={`${id}-d`}>{DESC}</desc>
      <Markers id={id} />
      {[a, b, c, d].map((n) => (
        <Box key={n.title} n={n} w={w} h={h} />
      ))}
      <Region x={8} y={26} text="Server" />
      <Region x={444} y={26} text="Browser" />
      <line x1={400} y1={14} x2={400} y2={226} className="stroke-border" strokeDasharray="3 5" />
      <path d={`M${a.x + w + 4} ${mid}H${b.x - 6}`} fill="none" strokeWidth={1.75} className={`su-af-flow ${FORWARD}`} markerEnd={`url(#${id}-f)`} />
      <path d={`M${b.x + w + 4} ${mid}H${c.x - 6}`} fill="none" strokeWidth={1.75} className={`su-af-flow ${FORWARD}`} markerEnd={`url(#${id}-f)`} />
      <path d={`M${c.x + w + 4} ${mid}H${d.x - 6}`} fill="none" strokeWidth={1.75} className={`su-af-flow ${FORWARD}`} markerEnd={`url(#${id}-f)`} />
      <Label x={(a.x + w + b.x) / 2} y={mid - 10} text="send()" />
      <Pill x={400} y={mid - 22} text="NDJSON" w={64} />
      <Label x={(c.x + w + d.x) / 2} y={mid - 10} text="snapshot" />
      <path
        d={`M${d.x + w / 2} ${d.y + h + 4}V${back - 12}Q${d.x + w / 2} ${back} ${d.x + w / 2 - 12} ${back}H${a.x + w / 2 + 12}Q${a.x + w / 2} ${back} ${a.x + w / 2} ${back - 12}V${a.y + h + 8}`}
        fill="none"
        strokeWidth={1.75}
        className={`su-af-flow su-af-back ${BACK}`}
        markerEnd={`url(#${id}-b)`}
      />
      <Pill x={d.x + w / 2} y={back - 34} text="approval.resolve" w={128} />
      <Pill x={400} y={back} text="POST /api/decisions" w={150} />
      <Pill x={a.x + w / 2} y={back - 34} text="waitForDecision()" w={132} />
    </svg>
  );
}

/** Below md: the steps stacked, the decision path back up the right side. */
function Tall({ id }: { id: string }) {
  const w = 200;
  const h = 58;
  const [a, b, c, d] = nodesAt([
    [16, 34],
    [16, 140],
    [16, 278],
    [16, 384],
  ]);
  const cx = a.x + w / 2;
  const divider = 239;
  const right = 300;
  return (
    <svg viewBox="0 0 340 462" role="img" aria-labelledby={`${id}-tt ${id}-td`} className="mx-auto h-auto w-full max-w-[420px] md:hidden">
      <title id={`${id}-tt`}>{TITLE}</title>
      <desc id={`${id}-td`}>{DESC}</desc>
      <Markers id={`${id}s`} />
      {[a, b, c, d].map((n) => (
        <Box key={n.title} n={n} w={w} h={h} />
      ))}
      <Region x={16} y={22} text="Server" />
      <Region x={16} y={divider + 22} text="Browser" />
      <line x1={6} y1={divider} x2={334} y2={divider} className="stroke-border" strokeDasharray="3 5" />
      <path d={`M${cx} ${a.y + h + 4}V${b.y - 6}`} fill="none" strokeWidth={1.75} className={`su-af-flow ${FORWARD}`} markerEnd={`url(#${id}s-f)`} />
      <path d={`M${cx} ${b.y + h + 4}V${c.y - 6}`} fill="none" strokeWidth={1.75} className={`su-af-flow ${FORWARD}`} markerEnd={`url(#${id}s-f)`} />
      <path d={`M${cx} ${c.y + h + 4}V${d.y - 6}`} fill="none" strokeWidth={1.75} className={`su-af-flow ${FORWARD}`} markerEnd={`url(#${id}s-f)`} />
      <Label x={cx + 10} y={(a.y + h + b.y) / 2 + 4} text="send()" anchor="start" />
      <Pill x={cx + 46} y={divider} text="NDJSON" w={64} />
      <Label x={cx + 10} y={(c.y + h + d.y) / 2 + 4} text="snapshot" anchor="start" />
      <path
        d={`M${d.x + w + 4} ${d.y + h / 2}H${right - 12}Q${right} ${d.y + h / 2} ${right} ${d.y + h / 2 - 12}V${a.y + h / 2 + 12}Q${right} ${a.y + h / 2} ${right - 12} ${a.y + h / 2}H${a.x + w + 8}`}
        fill="none"
        strokeWidth={1.75}
        className={`su-af-flow su-af-back ${BACK}`}
        markerEnd={`url(#${id}s-b)`}
      />
      <g transform={`translate(${right} ${(a.y + d.y + h) / 2}) rotate(-90)`}>
        <rect x={-118} y={-10} width={236} height={20} rx={10} className="fill-background stroke-border" strokeWidth={1} />
        <text y={3.5} textAnchor="middle" className="fill-muted-foreground font-mono text-[10.5px]">
          approval.resolve → waitForDecision()
        </text>
      </g>
    </svg>
  );
}

export function AdapterFlow() {
  const id = `af${useId().replace(/[^\w-]/g, "")}`;
  const fig = useRef<HTMLElement>(null);

  // Animations pause while the figure is off screen.
  useEffect(() => {
    const el = fig.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-paused", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <figure ref={fig} data-paused="" className="my-8 rounded-2xl border bg-card p-4 sm:p-6">
      <style>{CSS}</style>
      <Wide id={id} />
      <Tall id={id} />
      <figcaption className="mt-4 border-t pt-3 text-[13px] leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Run events</span> stream from your server to the browser;{" "}
        <span className="font-medium text-emerald-700 dark:text-emerald-300">decisions</span> come back the other way.
      </figcaption>
    </figure>
  );
}
