"use client";
/** @registry name="hero-statement" type="block" title="Hero Statement" description="A product-led hero: a large headline with the lead, buttons and a quiet install line tied to it, and under it a calm strip of real components in small cards, cropped at the edge. align start or center, strip on or off. Builds on hero." */

/**
 * Hero, statement: a large headline with the lead, the actions and a quiet install line (no chip) tied to it, and
 * under it a calm strip of real components in small cards. On the start-aligned layout the strip begins at the
 * content edge and runs off the right edge (cropped, scrolls sideways); centred, it sits in the content width and
 * centres when it fits. Pass no `strip` for a text-only statement.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Actions, Backdrop, Eyebrow, Lead, Proof, Title, type HeroCopy } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { commandText } from "@/components/ui/some-uiux/blocks/marketing/marketing-utils";

export interface HeroStatementProps extends Omit<HeroCopy, "facts" | "commandCycle"> {
  /** Centred or left-aligned. Default "start". */
  align?: "start" | "center";
  /** The strip under the copy: one node per card (real components; the card frame is yours, e.g. a bordered Card). Omit for text only. */
  strip?: ReactNode[];
  /** Accessible name of the strip. Default "Product preview". */
  stripLabel?: string;
  /** Opt-in: behind everything, one of our Backgrounds sized to fill. */
  background?: ReactNode;
  /** Called after the install command is copied. */
  onCommandCopy?: () => void;
  className?: string;
}

/** The install line: `$ command` in quiet mono with a copy icon. Click the command or the icon to copy. */
function QuietCommand({ command, onCopy }: { command: string; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await writeClipboard(commandText(command));
      setCopied(true);
      onCopy?.();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <div className="flex max-w-full min-w-0 items-center gap-1 font-mono text-[13px] text-muted-foreground">
      <span aria-hidden="true" className="select-none">
        $
      </span>
      <button type="button" onClick={copy} title="Copy command" className={cn("min-w-0 cursor-pointer overflow-hidden rounded text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", focusRing)}>
        <code className="block overflow-hidden pr-4 whitespace-nowrap [mask-image:linear-gradient(90deg,#000_calc(100%-1rem),transparent)]">{commandText(command)}</code>
      </button>
      <button type="button" onClick={copy} aria-label={copied ? "Copied" : "Copy command"} className={cn("grid size-7 flex-none cursor-pointer place-items-center rounded-[8px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}>
        {copied ? (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
            <path d="M10.75 5.25v-1.5a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
          </svg>
        )}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}

export function HeroStatement({ eyebrow, title, as, rotate, rotateAuto, lead, primary, secondary, proof, command, align = "start", strip, stripLabel = "Product preview", background, onCommandCopy, className }: HeroStatementProps) {
  const center = align === "center";
  const cards = strip?.length ? strip : null;
  return (
    <section data-slot="hero" data-variant="statement" data-align={align} data-strip={cards ? "on" : "off"} className={cn("relative isolate overflow-hidden [container-type:inline-size]", className)}>
      <Backdrop>{background}</Backdrop>
      <div className={cn("mx-auto flex max-w-6xl flex-col px-4 pt-16 sm:px-6 sm:pt-24", cards ? "pb-0" : "pb-16 sm:pb-24", center ? "items-center text-center" : "items-start text-left")}>
        {eyebrow && <Eyebrow eyebrow={eyebrow} />}
        <Title title={title} rotate={rotate} rotateAuto={rotateAuto} as={as} className={cn("max-w-4xl text-[48px] leading-[1.04] sm:text-[56px] lg:text-[64px]", eyebrow && "mt-6")} />
        <Lead balance={center} className="mt-6">
          {lead}
        </Lead>
        {(primary || secondary) && (
          <div className="mt-8">
            <Actions primary={primary} secondary={secondary} center={center} />
          </div>
        )}
        {proof && <Proof proof={proof} center={center} className="mt-3" />}
        {command && (
          <div className={cn("mt-4 flex w-full min-w-0", center ? "justify-center" : "justify-start")}>
            <QuietCommand command={command} onCopy={onCommandCopy} />
          </div>
        )}
      </div>
      {cards && (
        <div
          role="group"
          aria-label={stripLabel}
          className={cn(
            "mt-14 w-full overflow-x-auto pb-3 [scrollbar-width:none] sm:mt-16 [&::-webkit-scrollbar]:hidden",
            center ? "mx-auto max-w-6xl px-4 sm:px-6" : "[mask-image:linear-gradient(90deg,#000_calc(100%-5rem),transparent)]",
          )}
        >
          <ul className={cn("flex w-max items-start gap-4", center ? "min-w-full sm:justify-center" : "pr-16 pl-4 sm:pl-[max(1.5rem,calc((100cqw-72rem)/2+1.5rem))]")}>
            {cards.map((card, i) => (
              <li key={i} className="w-[19.5rem] flex-none sm:w-80">
                {card}
              </li>
            ))}
          </ul>
        </div>
      )}
      {cards && <div aria-hidden="true" className="h-16 sm:h-24" />}
    </section>
  );
}

export default HeroStatement;
