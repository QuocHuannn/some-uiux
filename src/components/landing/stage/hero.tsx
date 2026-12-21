import type { CSSProperties } from "react";
import Link from "next/link";
import { Highlighter } from "@/components/ui/some-uiux/highlighter/highlighter";
import { Magnetic } from "@/components/ui/some-uiux/magnetic/magnetic";
import { SITE_URL } from "@/lib/site";
import { AgentSetup, type AgentSetupOption } from "../agent-setup";
import type { Counts, ReleaseTeaser, SiteType } from "../data";
import { FOCUS, INSTALL_COMMAND } from "../section";
import { HeroGlow, HeroMotion, HeroRipple, HeroShader, HeroWord } from "./hero-motion";
import { HeroScene } from "./hero-scene";
import { STAGE_CSS } from "./stage-styles";

/** The components the hero's scene is built from, linked under it. */
const PARTS = [
  { slug: "chat-composer", title: "Chat Composer" },
  { slug: "thinking-state", title: "Thinking State" },
  { slug: "tool-call-card", title: "Tool Call Card" },
  { slug: "ai-answer", title: "AI Answer" },
  { slug: "agent-plan", title: "Agent Plan" },
];
/** The palette of the hero's light, shared with the glow behind the scene. */
const AURORA = ["var(--su-accent, #7c6cff)", "var(--chart-1)", "var(--chart-3)"];
/** The shader backdrop's colour spots: the same palette, with the page colour between them so it stays airy. */
const MESH = ["var(--su-accent, #7c6cff)", "background", "chart-1", "background", "chart-3"];

const pill =
  "group/cta inline-flex h-12 items-center gap-3 rounded-full text-[15px] font-medium whitespace-nowrap transition-[transform,box-shadow,background-color] duration-(--su-dur) ease-(--su-ease-out) active:scale-[0.98]";
const step = (i: number) => ({ "--su-i": i }) as CSSProperties;

/**
 * The first screen: the pitch on the left and a live agent run on the right (stacked below 1024px), short enough that
 * the UI wall's first row shows above the fold. The headline names the kinds of site the templates cover, one at a
 * time (`sites`, from the content index); the run on the right is where the kit goes deepest, AI. The headline and lead
 * paint at once (they only slide, never fade), so they are visible on the first paint and count for LCP.
 */
export function Hero({ counts, sites, skills, release }: { counts: Counts; sites: SiteType[]; skills: number; release?: ReleaseTeaser }) {
  const setup: AgentSetupOption[] = [
    ...(skills > 0
      ? [
          {
            id: "skills",
            label: "Teach your agent",
            text: `npx shadcn@latest add ${SITE_URL}/r/some-uiux-skills.json`,
            hint: `${skills} skills for Claude Code, Codex and other agents.`,
          },
        ]
      : []),
    { id: "item", label: "Add an item", text: INSTALL_COMMAND, hint: "Agent Plan, as source files in your repo." },
    {
      id: "prompt",
      label: "Prompt",
      text: `Build my landing page from some-uiux blocks. Read ${SITE_URL}/llms.txt and add each item with the shadcn CLI.`,
      prompt: true,
      hint: "Paste it into Cursor, Claude Code or any agent.",
    },
  ];
  return (
    <HeroMotion>
      <style href="su-landing-stage" precedence="default">
        {STAGE_CSS}
      </style>
      <HeroRipple className="border-b border-foreground/[0.06]">
        {/* The light under the ripple: a still mesh, the slow shader backdrop over it, and a broad wash of page colour
            behind the copy so the lead stays at AA contrast over any colour of the light. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(55%_60%_at_72%_10%,color-mix(in_oklab,var(--su-accent,#7c6cff)_16%,transparent),transparent_70%),radial-gradient(40%_45%_at_95%_60%,color-mix(in_oklab,var(--chart-3)_10%,transparent),transparent_70%),radial-gradient(45%_50%_at_5%_20%,color-mix(in_oklab,var(--chart-1)_10%,transparent),transparent_70%)]" />
          <HeroShader colors={MESH} />
          <div className="absolute inset-0 bg-[radial-gradient(130%_58%_at_50%_30%,var(--background)_35%,color-mix(in_oklab,var(--background)_92%,transparent)_50%,transparent_85%)] lg:bg-[radial-gradient(56%_75%_at_24%_52%,var(--background)_48%,color-mix(in_oklab,var(--background)_92%,transparent)_62%,transparent_92%)]" />
        </div>
        {/* Over the ripple: it fades into the page below. The ripple itself thins out under the copy (a mask on its layer,
            in the stage CSS), so body text stays at AA contrast over any dot. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-[5] h-[34%] bg-[linear-gradient(transparent,var(--background))]" />

        <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-4 pt-10 pb-12 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10 lg:pt-6 lg:pb-4 xl:gap-14">
          <div className="flex min-w-0 flex-col items-start">
            {release && (
              <Link
                href="/docs/whats-new"
                style={step(0)}
                className={`su-rise group/pill inline-flex h-8 max-w-full items-center gap-2 rounded-full bg-card py-1 pr-3 pl-1 text-[13px] shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)] transition-shadow duration-(--su-dur) ease-(--su-ease-out) hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_22%,transparent),0_1px_2px_rgb(0_0_0/0.04)] ${FOCUS}`}
              >
                <span className="rounded-full bg-[color-mix(in_oklab,var(--su-accent,#7c6cff)_14%,transparent)] px-2 py-0.5 text-[12px] font-semibold text-[color-mix(in_oklab,var(--su-accent,#7c6cff)_80%,var(--foreground))] tabular-nums">
                  v{release.version}
                </span>
                <span className="truncate text-muted-foreground transition-colors duration-(--su-dur-fast) group-hover/pill:text-foreground">{release.title}</span>
                <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/pill:translate-x-0.5">
                  →
                </span>
              </Link>
            )}

            <h1 style={step(1)} className="su-slide mt-6 text-[38px] leading-[1.04] font-semibold tracking-[-0.045em] min-[400px]:text-[42px] sm:text-[60px] lg:mt-5 lg:text-[48px] xl:mt-6 xl:text-[58px]">
              Your agent’s UI kit{" "}
              <br />
              for{" "}
              <HeroWord
                words={sites.map((s) => s.phrase)}
                className="bg-[linear-gradient(100deg,color-mix(in_oklab,var(--su-accent,#7c6cff)_88%,var(--foreground)),color-mix(in_oklab,var(--chart-1)_60%,var(--su-accent,#7c6cff))_70%)] bg-clip-text pr-[0.04em] text-transparent dark:bg-[linear-gradient(100deg,color-mix(in_oklab,var(--su-accent,#7c6cff)_70%,var(--foreground)),color-mix(in_oklab,var(--chart-1)_55%,var(--foreground))_70%)]"
              />
            </h1>

            <p style={step(2)} className="su-slide mt-5 max-w-[560px] text-[17px] leading-7 text-pretty text-[color-mix(in_oklab,var(--muted-foreground)_80%,var(--foreground))] sm:text-[18px] sm:leading-8 lg:mt-4 xl:mt-5">
              {counts.total} React components, blocks and templates. You or your coding agent{" "}
              <Highlighter action="underline" color="var(--su-accent, #7c6cff)" strokeWidth={2.5} delay={900} trigger="mount" className="text-foreground">
                copy them into your repo
              </Highlighter>{" "}
              with the shadcn CLI, and they take on your shadcn/ui theme.
            </p>

            {/* The actions. A later first step (a style kit to pick) goes first in this row. */}
            <div style={step(3)} className="su-rise mt-8 flex flex-wrap items-center gap-3 lg:mt-6 xl:mt-7">
              <Magnetic strength={0.25} range={36}>
                <Link
                  href="/docs/gallery"
                  className={`${pill} bg-foreground pr-1.5 pl-6 text-background shadow-[0_1px_2px_rgb(0_0_0/0.12),0_12px_32px_-12px_color-mix(in_oklab,var(--su-accent,#7c6cff)_60%,transparent)] hover:shadow-[0_1px_2px_rgb(0_0_0/0.12),0_16px_40px_-10px_color-mix(in_oklab,var(--su-accent,#7c6cff)_75%,transparent)] ${FOCUS}`}
                >
                  Browse the gallery
                  <span
                    aria-hidden="true"
                    className="grid size-9 place-items-center rounded-full bg-background/15 transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-px group-hover/cta:scale-105"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                      <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" />
                    </svg>
                  </span>
                </Link>
              </Magnetic>
              <Link href="/docs/installation" className={`${pill} bg-card/70 px-6 text-foreground ring-1 ring-foreground/12 ring-inset hover:bg-card ${FOCUS}`}>
                Get started
              </Link>
            </div>

            <div style={step(4)} className="su-rise mt-6 w-full max-w-[600px] lg:mt-5 xl:mt-6">
              <AgentSetup options={setup} />
            </div>

            {/* The kinds of site as a grid of even rows (two columns on a phone, three from 640px), so no chip is left
                alone on a line at any width. */}
            {sites.length > 0 && (
              <nav aria-labelledby="hero-sites" style={step(5)} className="su-rise mt-6 w-full max-w-[520px] lg:mt-5 xl:mt-6">
                <span id="hero-sites" className="block text-[13px] font-medium text-[color-mix(in_oklab,var(--muted-foreground)_80%,var(--foreground))]">
                  Templates for
                </span>
                <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {sites.map((s) => (
                    <li key={s.href} className="min-w-0">
                      <Link
                        href={s.href}
                        className={`flex h-7 items-center justify-between gap-1.5 rounded-full bg-card/70 px-3 text-[13px] whitespace-nowrap text-foreground/85 ring-1 ring-foreground/10 ring-inset transition-[background-color,box-shadow,color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-card hover:text-foreground hover:ring-foreground/25 pointer-coarse:h-11 pointer-coarse:px-3.5 ${FOCUS}`}
                      >
                        {s.label}
                        <span className="text-[12px] text-muted-foreground tabular-nums">{s.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>

          <figure aria-labelledby="hero-scene-caption" className="min-w-0">
            <div className="relative">
              {/* A slow coloured glow behind the window, bleeding past its edges. */}
              <div aria-hidden="true" className="absolute inset-x-[6%] top-[8%] bottom-0 isolate rounded-[48px] opacity-60 dark:opacity-80">
                <HeroGlow colors={AURORA} />
              </div>
              <div className="relative rounded-[28px] bg-background/40 p-2 shadow-[0_40px_120px_-48px_rgb(0_0_0/0.45)] ring-1 ring-foreground/[0.08] ring-inset">
                <div className="h-[480px] overflow-hidden rounded-[20px] border shadow-[0_1px_2px_rgb(0_0_0/0.04)] lg:h-[392px] xl:h-[440px]">
                  <HeroScene />
                </div>
              </div>
            </div>
            {/* A step stronger than muted, like the lead: it sits in the scene card's shadow. */}
            <figcaption id="hero-scene-caption" className="mt-3 text-[12.5px] text-pretty text-[color-mix(in_oklab,var(--muted-foreground)_60%,var(--foreground))]">
              <span className="font-medium text-foreground">Deepest on AI: {counts.ai} blocks for chat, agents, tool calls and reviews.</span> This run plays by itself, rendered by the kit’s own{" "}
              {PARTS.map((p, i) => (
                <span key={p.slug}>
                  {i > 0 && (i === PARTS.length - 1 ? " and " : ", ")}
                  <Link
                    href={`/docs/${p.slug}`}
                    className={`rounded-[4px] text-foreground/80 underline decoration-foreground/20 underline-offset-[3px] hover:text-foreground hover:decoration-foreground ${FOCUS}`}
                  >
                    {p.title}
                  </Link>
                </span>
              ))}
              , not a video.
            </figcaption>
          </figure>
        </div>
      </HeroRipple>
    </HeroMotion>
  );
}
