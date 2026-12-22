import { NextLink as Link } from "@/components/docs/next-link";
import type { Counts } from "../data";
import { InstallCommand } from "../install-command";
import { SITE_URL } from "@/lib/site";
import { CONTAINER, FOCUS, Section } from "../section";
import { CtaAurora, CtaStage, MagneticAction } from "./cta-stage";

/**
 * The last word: a dark stage in both themes (its own `dark` scope, so every token inside is the dark one), light
 * rays from above, a lit floor that answers a press, the headline lit from inside, one action that leans toward the
 * pointer, and a prompt to hand to an agent.
 */
export function ClosingCta({ counts }: { counts: Counts }) {
  return (
    <Section id="start" labelledBy="cta-h" className="isolate">
      <div className={CONTAINER}>
        <div className="rounded-[38px] bg-foreground/[0.03] p-2 ring-1 ring-foreground/[0.07] ring-inset">
          <div className="dark overflow-hidden rounded-[30px] bg-background text-foreground shadow-[0_40px_80px_-40px_rgb(0_0_0/0.6)]">
            <CtaStage className="px-6 pt-20 pb-24 text-center sm:px-12 sm:pt-24 sm:pb-28">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--su-accent,#7c6cff)_22%,transparent),transparent_70%)]" />
              <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {counts.total} items · MIT
              </p>
              <h2 id="cta-h" className="mx-auto mt-7 max-w-4xl text-balance text-[44px] leading-[1.02] font-semibold tracking-[-0.045em] sm:text-[68px] lg:text-[84px]">
                Build the <CtaAurora>product</CtaAurora>, not the UI kit
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
                All {counts.total} items are free and open source. You or your agent install them in one command, and they stay yours.
              </p>
              <div className="mt-10 flex flex-col items-center gap-6">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
                  <MagneticAction href="/docs/installation">Get started</MagneticAction>
                  <Link href="/docs/gallery" className={`rounded-full px-4 py-2 pointer-coarse:py-3 text-[15px] font-semibold text-foreground/85 underline decoration-foreground/25 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground ${FOCUS}`}>
                    Browse the gallery
                  </Link>
                </div>
                <InstallCommand prompt command={`Build my site with some-uiux. Read ${SITE_URL}/llms.txt, pick a template that fits, and add it with the shadcn CLI.`} className="max-w-[520px] bg-card/70 font-sans" />
              </div>
            </CtaStage>
          </div>
        </div>
      </div>
    </Section>
  );
}
