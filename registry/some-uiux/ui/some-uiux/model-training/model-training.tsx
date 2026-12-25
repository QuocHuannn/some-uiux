"use client";
/** @registry name="model-training" type="ui" title="Model Training" description="A training run told in six steps: a batch enters a small network, signals make a guess, the error is measured and sent back, connections strengthen over the epochs while the loss curve falls, and a held-out check passes its target." */

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, Layers } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { useStory } from "@/components/ui/some-uiux/illustration-story/use-story";
import { StepScrubber, type ScrubberStep } from "@/components/ui/some-uiux/illustration-story/step-scrubber";
import { TRAINING_DURATIONS, lossAt, makeEdges, trainingFrame } from "./model-training-plan";

export interface ModelTrainingProps {
  /** What the model learns to tell apart, 2–4 classes. */
  classes?: string[];
  /** One labelled example shown on the data card; `label` is one of the classes. */
  sample?: { text: string; label: string };
  /** What one example is, plural ("tickets"). */
  unit?: string;
  /** Examples used for training and held back for the check. */
  samples?: number;
  heldOut?: number;
  batchSize?: number;
  /** Epochs the story runs; the readout and the chart count to it. */
  epochs?: number;
  /** Final loss, where the curve ends. It begins at ln(classes), what an even guess scores. */
  lossTo?: number;
  /** Held-out accuracy in percent, and the target it must reach. */
  accuracy?: number;
  target?: number;
  /** Units in the input and the hidden layer, 3–6 and 3–7. */
  inputs?: number;
  hidden?: number;
  /** Heading; also names the group. */
  title?: string;
  /** Pace multiplier; 0 holds the frame. */
  speed?: number;
  /** Holds the story; turning it off plays again. */
  paused?: boolean;
  /** Starts once half the card is on screen. With reduced motion it opens on the finished check and waits. */
  autoPlay?: boolean;
  /** Starts over after the check. */
  loop?: boolean;
  /** Shows the step scrubber and caption. */
  controls?: boolean;
  /** Accessible description of the drawing; written from the props when left out. */
  label?: string;
  className?: string;
  /** --su-training-accent colours signals, learned connections and the loss curve (default --chart-1). */
  style?: CSSProperties;
}

const fmt = new Intl.NumberFormat("en-US");
const STARTS = TRAINING_DURATIONS.map((_, i) => TRAINING_DURATIONS.slice(0, i).reduce((a, b) => a + b, 0));

function setText(el: Element | null | undefined, v: string) {
  if (el && el.textContent !== v) el.textContent = v;
}
function setAttr(el: Element | null | undefined, k: string, v: string) {
  if (el && el.getAttribute(k) !== v) el.setAttribute(k, v);
}

interface Geo {
  w: number;
  h: number;
  /** Node centres per layer. */
  nodes: [{ x: number; y: number }[], { x: number; y: number }[], { x: number; y: number }[]];
  /** Batch chip: from the data card above to the input layer, in the row's coordinates. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Loss chart size. */
  cw: number;
}

const CHART_H = 56;

export function ModelTraining({
  classes: classesIn = ["Billing", "Bug", "How-to"],
  sample = { text: "Export button closes the app", label: "Bug" },
  unit = "tickets",
  samples = 9240,
  heldOut = 1150,
  batchSize = 32,
  epochs = 20,
  lossTo = 0.21,
  accuracy = 91.8,
  target = 88,
  inputs: inputsIn = 4,
  hidden: hiddenIn = 5,
  title = "Training a ticket sorter",
  speed = 1,
  paused = false,
  autoPlay = true,
  loop = true,
  controls = true,
  label,
  className,
  style,
}: ModelTrainingProps) {
  const classKey = classesIn.slice(0, 4).join("\u0000");
  const classes = useMemo(() => {
    const c = classKey.split("\u0000");
    return c.length >= 2 ? c : ["Yes", "No"];
  }, [classKey]);
  const classCount = classes.length;
  const inputs = Math.round(Math.min(6, Math.max(3, inputsIn)));
  const hidden = Math.round(Math.min(7, Math.max(3, hiddenIn)));
  const expected = Math.max(0, classes.indexOf(sample.label));
  const lossFrom = Math.log(classCount);
  const passed = accuracy >= target;
  const edges = useMemo(() => makeEdges(inputs, hidden, classCount, expected), [inputs, hidden, classCount, expected]);
  const input = useMemo(() => ({ classes: classCount, expected, epochs, lossFrom, lossTo, accuracy }), [classCount, expected, epochs, lossFrom, lossTo, accuracy]);
  const expectedName = classes[expected]!;

  const steps: ScrubberStep[] = [
    { label: "Sample", text: `A batch of ${batchSize} labelled ${unit} enters the input layer.` },
    { label: "Guess", text: "Signals pass through the connections and the untrained network spreads its bets almost evenly." },
    { label: "Error", text: `The right answer was ${expectedName}, so the guess is scored: a loss of ${lossFrom.toFixed(2)}.` },
    { label: "Adjust", text: `The error travels back and each connection on the way to ${expectedName} is nudged up a little.` },
    { label: "Repeat", text: `Over ${epochs} epochs the useful connections thicken and the loss falls to ${lossTo.toFixed(2)}.` },
    { label: "Check", text: `On ${fmt.format(heldOut)} ${unit} it never saw, it scores ${accuracy}% against a ${target}% target.` },
  ];
  const description =
    label ??
    `${title}. Labelled ${unit} enter a small network in batches of ${batchSize}. At first it guesses ${classes.join(", ")} almost evenly, with a loss of ${lossFrom.toFixed(2)}. Each error is sent back and strengthens the connections that lead to the right class. Over ${epochs} epochs the loss falls to ${lossTo.toFixed(2)}. On ${fmt.format(heldOut)} held-back ${unit} it reaches ${accuracy}% accuracy, ${passed ? "passing" : "missing"} the ${target}% target.`;

  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const dataCard = useRef<HTMLDivElement>(null);
  const net = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const E = useRef<{ edge: SVGLineElement[]; sig: SVGCircleElement[]; node: SVGCircleElement[][]; prob: HTMLElement[]; bar: HTMLElement[]; mark: HTMLElement[] }>({ edge: [], sig: [], node: [[], [], []], prob: [], bar: [], mark: [] });
  const batchChip = useRef<HTMLSpanElement>(null);
  const lossText = useRef<HTMLSpanElement>(null);
  const lossNote = useRef<HTMLSpanElement>(null);
  const epochText = useRef<HTMLSpanElement>(null);
  const curve = useRef<SVGPathElement>(null);
  const head = useRef<SVGCircleElement>(null);
  const checkBox = useRef<HTMLDivElement>(null);
  const checkValue = useRef<HTMLSpanElement>(null);
  const checkState = useRef<HTMLSpanElement>(null);
  const checkRing = useRef<SVGCircleElement>(null);
  const [measured, setGeo] = useState<Geo | null>(null);
  // Measured for another network: drawn once the new one is measured.
  const geo = measured && [inputs, hidden, classCount].every((n, i) => measured.nodes[i]?.length === n) ? measured : null;

  useLayoutEffect(() => {
    const r = row.current;
    const n = net.current;
    const d = dataCard.current;
    const c = chart.current;
    if (!r || !n || !d || !c) return;
    const read = () => {
      const rb = r.getBoundingClientRect();
      const nb = n.getBoundingClientRect();
      const db = d.getBoundingClientRect();
      const w = nb.width;
      const h = Math.round(Math.min(190, Math.max(140, w * 0.5)));
      const col = (count: number, x: number) => Array.from({ length: count }, (_, k) => ({ x, y: Math.round(((k + 0.5) / count) * h * 10) / 10 }));
      const pad = 10;
      const nodes: Geo["nodes"] = [col(inputs, pad), col(hidden, Math.round(w / 2)), col(classCount, Math.round(w - pad))];
      const from = { x: db.left + Math.min(db.width / 2, 96) - rb.left, y: db.bottom - rb.top - 10 };
      const to = { x: nb.left - rb.left + pad, y: nb.top - rb.top + h / 2 };
      const next: Geo = { w, h, nodes, from, to, cw: c.getBoundingClientRect().width };
      setGeo((g) => (g && JSON.stringify(g) === JSON.stringify(next) ? g : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(r);
    ro.observe(c);
    return () => ro.disconnect();
  }, [inputs, hidden, classCount]);

  const curvePath = useMemo(() => {
    if (!geo) return "";
    const pts: string[] = [];
    for (let k = 0; k <= 40; k += 1) {
      const p = k / 40;
      const v = lossAt(p, lossFrom, lossTo);
      pts.push(`${k ? "L" : "M"} ${(p * geo.cw).toFixed(1)} ${(4 + (1 - v / lossFrom) * (CHART_H - 8)).toFixed(1)}`);
    }
    return pts.join(" ");
  }, [geo, lossFrom, lossTo]);

  const draw = useCallback(
    (at: number) => {
      const f = trainingFrame(at, STARTS, input);
      const R = E.current;
      // Connections: width and opacity follow the weight between its starting and learned value.
      edges.forEach((ed, k) => {
        const w = ed.w0 + (ed.w1 - ed.w0) * f.learn;
        const strong = Math.abs(w);
        setAttr(R.edge[k], "stroke-width", (0.6 + 2.2 * strong).toFixed(2));
        setAttr(R.edge[k], "stroke-opacity", (0.18 + 0.7 * strong).toFixed(3));
        setAttr(R.edge[k], "data-learned", String(w > 0.3 && f.learn > 0.3));
        const sig = R.sig[k];
        if (!sig || !geo) return;
        const fw = f.forward[ed.layer];
        const bw = f.backward[ed.layer];
        // Backward dashes only run along connections into the expected class and the hidden units feeding it.
        const back = bw !== null && (ed.layer === 1 ? ed.to === expected : true);
        const t = fw !== null ? fw : back ? 1 - bw! : null;
        if (t === null) {
          setAttr(sig, "opacity", "0");
          return;
        }
        const a = geo.nodes[ed.layer]![ed.from]!;
        const b = geo.nodes[ed.layer + 1]![ed.to]!;
        setAttr(sig, "cx", (a.x + (b.x - a.x) * t).toFixed(1));
        setAttr(sig, "cy", (a.y + (b.y - a.y) * t).toFixed(1));
        setAttr(sig, "opacity", Math.min(1, Math.min(t, 1 - t) * 8).toFixed(3));
        setAttr(sig, "data-back", String(fw === null));
      });
      R.node.forEach((layer, l) => layer.forEach((c) => setAttr(c, "fill-opacity", (0.12 + 0.88 * f.fill[l as 0 | 1 | 2]).toFixed(3))));
      for (let k = 0; k < classCount; k += 1) {
        const p = f.probs?.[k];
        setText(R.prob[k], p === undefined ? "–" : p.toFixed(2));
        if (R.bar[k]) R.bar[k]!.style.transform = `scaleX(${(p ?? 0).toFixed(4)})`;
        setAttr(R.mark[k], "data-on", String(f.marked && k === expected));
      }
      const chip = batchChip.current;
      if (chip && geo) {
        if (f.batch === null) chip.style.opacity = "0";
        else {
          const x = geo.from.x + (geo.to.x - geo.from.x) * f.batch;
          const y = geo.from.y + (geo.to.y - geo.from.y) * f.batch;
          chip.style.opacity = Math.min(1, Math.min(f.batch, 1 - f.batch) * 6).toFixed(3);
          chip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
        }
      }
      setText(lossText.current, f.loss === null ? "–" : f.loss.toFixed(2));
      setText(lossNote.current, f.note === "idle" ? "Nothing trained yet" : f.note === "guess" ? "First guess" : f.note === "batch" ? "On this batch" : f.note === "falling" ? "Dropping each epoch" : `After ${epochs} epochs`);
      setText(epochText.current, `${f.epoch} / ${epochs} epochs`);
      setAttr(curve.current, "stroke-dashoffset", (1 - f.curve).toFixed(4));
      const hd = head.current;
      if (hd && geo) {
        setAttr(hd, "opacity", f.curve > 0 ? "1" : "0");
        setAttr(hd, "cx", (f.curve * geo.cw).toFixed(1));
        const v = lossAt(f.curve, lossFrom, lossTo);
        setAttr(hd, "cy", (4 + (1 - v / lossFrom) * (CHART_H - 8)).toFixed(1));
      }
      const state = f.check.state === "done" ? (passed ? "passed" : "missed") : f.check.state;
      setAttr(checkBox.current, "data-state", state);
      setText(checkValue.current, f.check.state === "waiting" ? "–" : `${f.check.value.toFixed(1)}%`);
      setText(checkState.current, state === "waiting" ? "Not run" : state === "running" ? "Scoring" : state === "passed" ? "Passed" : "Below target");
      setAttr(checkRing.current, "stroke-dashoffset", (1 - f.check.value / 100).toFixed(4));
    },
    [geo, edges, input, expected, classCount, epochs, lossFrom, lossTo, passed],
  );

  const story = useStory({ root, durations: TRAINING_DURATIONS, draw, speed, paused, autoPlay, loop });

  return (
    <div
      ref={root}
      role="group"
      aria-label={title}
      data-su-ill="model-training"
      data-live={story.live}
      style={{ "--su-training-accent": "var(--chart-1)", "--su-story-accent": "var(--su-training-accent)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <div className="p-4 @min-[480px]:p-6">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        <div role="img" aria-label={description} className="mt-4">
          <div ref={row} className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-5 @min-[600px]:gap-x-6">
            <div ref={dataCard} className="col-span-2 flex flex-col gap-2 rounded-[10px] bg-muted/50 p-3 shadow-[0_0_0_1px_var(--border)] @min-[520px]:flex-row @min-[520px]:items-center @min-[520px]:justify-between @min-[520px]:gap-4">
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="flex size-6 flex-none items-center justify-center rounded-[7px] bg-card text-muted-foreground shadow-[0_0_0_1px_var(--border)] [&_svg]:size-3.5">
                  <Layers />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] leading-4 font-medium">Labelled {unit}</span>
                  <span className="block truncate text-[11.5px] leading-4 text-muted-foreground tabular-nums">
                    {fmt.format(samples)} to learn from · {fmt.format(heldOut)} held back
                  </span>
                </span>
              </span>
              <span className="flex min-w-0 items-center gap-2 rounded-[7px] bg-card px-2 py-1.5 text-[12px] leading-4 shadow-[0_0_0_1px_var(--border)] @min-[520px]:max-w-[55%]">
                <span className="min-w-0 flex-1 truncate">“{sample.text}”</span>
                <span className="flex-none rounded-full bg-muted px-1.5 text-[11px] leading-4 text-muted-foreground">{expectedName}</span>
              </span>
            </div>
            <div ref={net} className="min-w-0 self-center">
              {geo && (
                <svg aria-hidden="true" width={geo.w} height={geo.h} className="block overflow-visible">
                  {edges.map((ed, k) => {
                    const a = geo.nodes[ed.layer]![ed.from]!;
                    const b = geo.nodes[ed.layer + 1]![ed.to]!;
                    return (
                      <line
                        key={k}
                        ref={(el) => {
                          if (el) E.current.edge[k] = el;
                        }}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        strokeLinecap="round"
                        data-learned="false"
                        className="stroke-muted-foreground transition-[stroke] duration-(--su-dur-slow) data-[learned=true]:stroke-(--su-training-accent) motion-reduce:transition-none"
                      />
                    );
                  })}
                  {edges.map((_, k) => (
                    <circle
                      key={k}
                      ref={(el) => {
                        if (el) E.current.sig[k] = el;
                      }}
                      r={2.5}
                      opacity={0}
                      data-back="false"
                      className="fill-(--su-training-accent) data-[back=true]:fill-amber-500"
                    />
                  ))}
                  {geo.nodes.map((layer, l) =>
                    layer.map((p, k) => (
                      <circle
                        key={`${l}-${k}`}
                        ref={(el) => {
                          if (el) E.current.node[l]![k] = el;
                        }}
                        cx={p.x}
                        cy={p.y}
                        r={l === 1 ? 7 : 6}
                        fillOpacity={0.12}
                        strokeWidth={1.5}
                        className="fill-(--su-training-accent) stroke-(--su-training-accent)"
                      />
                    )),
                  )}
                </svg>
              )}
            </div>
            <ul aria-hidden="true" className="flex w-[6.5rem] flex-col justify-center gap-2.5 self-center @min-[600px]:w-[8.5rem]">
              {classes.map((c, k) => (
                <li key={c} className="flex flex-col gap-1">
                  <span className="flex items-center gap-1.5 text-[12px] leading-4">
                    <span className="min-w-0 flex-1 truncate font-medium">{c}</span>
                    <span
                      ref={(el) => {
                        if (el) E.current.mark[k] = el;
                      }}
                      data-on="false"
                      className="hidden text-emerald-700 data-[on=true]:inline-flex dark:text-emerald-400 [&_svg]:size-3"
                    >
                      <Check strokeWidth={3} />
                    </span>
                    <span
                      ref={(el) => {
                        if (el) E.current.prob[k] = el;
                      }}
                      className="flex-none text-muted-foreground tabular-nums"
                    />
                  </span>
                  <span className="relative block h-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
                    <span
                      ref={(el) => {
                        if (el) E.current.bar[k] = el;
                      }}
                      className="absolute inset-0 origin-left rounded-full bg-(--su-training-accent)"
                      style={{ transform: "scaleX(0)" }}
                    />
                  </span>
                </li>
              ))}
            </ul>
            <span ref={batchChip} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10 rounded-full bg-card px-2 py-0.5 text-[11.5px] leading-4 font-medium whitespace-nowrap tabular-nums opacity-0 shadow-[0_0_0_1.5px_var(--su-training-accent),0_2px_6px_-2px_color-mix(in_oklab,var(--foreground)_25%,transparent)]">
              {batchSize} {unit}
            </span>
          </div>

          <div aria-hidden="true" className="mt-5 grid gap-3 @min-[520px]:grid-cols-[minmax(0,1fr)_16.5rem]">
            <div className="flex flex-col gap-2 rounded-[10px] p-3 shadow-[0_0_0_1px_var(--border)]">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-[12px] leading-4 text-muted-foreground">Loss</span>
                <span ref={epochText} className="text-[12px] leading-4 text-muted-foreground tabular-nums" />
              </span>
              <span className="flex items-baseline gap-2">
                <span ref={lossText} className="text-[20px] leading-6 font-semibold tabular-nums" />
                <span ref={lossNote} className="min-w-0 truncate text-[12px] leading-4 text-muted-foreground" />
              </span>
              <div ref={chart} className="relative h-14">
                {geo && (
                  <svg width={geo.cw} height={CHART_H} className="block overflow-visible">
                    <line x1={0} x2={geo.cw} y1={CHART_H - 0.5} y2={CHART_H - 0.5} stroke="var(--border)" />
                    <path ref={curve} d={curvePath} fill="none" stroke="var(--su-training-accent)" strokeWidth={2} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
                    <circle ref={head} r={3.5} opacity={0} className="fill-(--su-training-accent) stroke-card" strokeWidth={2} />
                  </svg>
                )}
              </div>
            </div>
            <div ref={checkBox} data-state="waiting" className="group/check flex items-center gap-3 rounded-[10px] p-3 shadow-[0_0_0_1px_var(--border)]">
              <svg width="40" height="40" viewBox="0 0 40 40" className="flex-none -rotate-90">
                <circle cx="20" cy="20" r="16" fill="none" stroke="var(--border)" strokeWidth="4" />
                <circle ref={checkRing} cx="20" cy="20" r="16" fill="none" strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" className="stroke-(--su-training-accent) group-data-[state=missed]/check:stroke-amber-500 group-data-[state=passed]/check:stroke-emerald-600 dark:group-data-[state=passed]/check:stroke-emerald-400" />
                <line x1="36" x2="40" y1="20" y2="20" stroke="var(--foreground)" strokeWidth="1.5" transform={`rotate(${(target / 100) * 360} 20 20)`} />
              </svg>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] leading-4 text-muted-foreground">Held-out check</span>
                <span ref={checkValue} className="block text-[17px] leading-6 font-semibold tabular-nums" />
                <span className="block text-[11.5px] leading-4 text-muted-foreground tabular-nums">
                  Needs {target}% ·{" "}
                  <span
                    ref={checkState}
                    className="group-data-[state=missed]/check:font-medium group-data-[state=missed]/check:text-amber-700 group-data-[state=passed]/check:font-medium group-data-[state=passed]/check:text-emerald-700 group-data-[state=running]/check:text-foreground dark:group-data-[state=missed]/check:text-amber-400 dark:group-data-[state=passed]/check:text-emerald-400"
                  />
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
      {controls && (
        <div className="border-t border-border px-4 py-3 @min-[480px]:px-6">
          <StepScrubber
            steps={steps}
            step={story.step}
            playing={story.playing}
            onToggle={story.toggle}
            onStep={story.go}
            labels={{ play: "Play", pause: "Pause", group: "Training steps" }}
            stepName={(i, n, l) => `Step ${i + 1} of ${n}: ${l}`}
          />
        </div>
      )}
    </div>
  );
}
