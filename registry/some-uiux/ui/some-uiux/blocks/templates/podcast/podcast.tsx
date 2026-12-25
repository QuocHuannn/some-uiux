"use client";
/** @registry name="template-podcast" type="block" title="Podcast" description="The site of a short podcast about strange noises, where every episode is its noise spelled across the page and the letters are the sound." */

/**
 * PodcastTemplate: every episode is a noise, spelled across the page. The letters are the sound: press them and the
 * browser plays them, one lighting after the other. The field takes a noise or a word, so it finds the episode that is
 * like yours, or the second something was said.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import type { CardInputDetails } from "@/components/ui/some-uiux/card-input/card-input";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { clock } from "@/components/ui/some-uiux/episode-player/episode-player";
import { QRCode } from "@/components/ui/some-uiux/qr-code/qr-code";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Band, Deck, FAT, LINK, WRAP, type Ask, type Glow, type OnAir } from "./band";
import { looksLikeNoise, MAX_NOISE, sounds } from "./noise";
import { THERE_IT_GOES } from "./podcast-data";
import { look, marked, plural, type Episode, type Moment, type Show } from "./podcast-utils";
import { Bad, goodEmail, SendNoise, Support, type Gift, type SentNoise } from "./send";
import { followLinks, go, useFit, useFocusAfter, useHash, useNoise, usePlaces } from "./use-page";
import { episodeUrl } from "./voices";

export { THERE_IT_GOES } from "./podcast-data";
export { timed, type Episode, type Host, type Line, type Script, type Show } from "./podcast-utils";
export type { Gift, SentNoise } from "./send";

export interface PodcastTemplateProps {
  /** The show, its hosts and its episodes, newest first. Default: a made-up one about noises in houses. */
  show?: Show;
  /** Or a way to get it: the page shows itself loading, and a retry when this rejects. */
  load?: () => Promise<Show>;
  /** The address of an episode's sound, asked for on the first Play. Default its `src`, or the demo's notes. */
  getSound?: (episode: Episode, show: Show) => string | Promise<string>;
  /** Sends a noise. Reject with an Error to keep the form and show its message. */
  onSend?: (noise: SentNoise) => Promise<void>;
  /** Takes an address that wants a mail for each new episode. */
  onRemind?: (email: string) => Promise<void>;
  /** Charges the card. Reject with an Error to keep the form and show its message. */
  onSupport?: (gift: Gift, card: CardInputDetails) => Promise<void>;
  /** Seconds at which episodes were left, by id. The browser keeps them from then on. */
  defaultPlaces?: Record<string, number>;
  /** Where the places are kept in this browser. null keeps nothing. */
  storageKey?: string | null;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Six flat colours and black, like the spines of a shelf of tapes. At night the colour moves from the ground into the letters. */
const COLOURS: PaletteVars = { "--c1": "#ff7a5c", "--c2": "#ffc933", "--c3": "#7fd2ff", "--c4": "#bda8ff", "--c5": "#7fe3a4", "--c6": "#ffa3cc" };
const LIGHT: PaletteVars = {
  ...COLOURS,
  "--background": "#ffffff",
  "--foreground": "#16101f",
  "--card": "#ffffff",
  "--card-foreground": "#16101f",
  "--popover": "#ffffff",
  "--popover-foreground": "#16101f",
  "--muted": "#f6f4f9",
  "--muted-foreground": "#5b5368",
  "--border": "rgb(22 16 31 / 0.15)",
  "--input": "rgb(22 16 31 / 0.34)",
  "--secondary": "#ffffff",
  "--secondary-foreground": "#16101f",
  "--accent": "#efecf3",
  "--accent-foreground": "#16101f",
  "--primary": "#16101f",
  "--primary-foreground": "#ffffff",
  "--destructive": "#b3201c",
  "--ring": "#16101f",
  "--su-accent": "#16101f",
  "--su-accent-foreground": "#ffffff",
  "--alarm": "#b3201c",
  "--ink": "#16101f",
  "--stage": "#16101f",
  "--stage-ink": "#ffffff",
  "--stage-soft": "#c9c1d6",
  "--found": "#ffe48f",
};
const DARK: PaletteVars = {
  ...COLOURS,
  "--background": "#0e0a14",
  "--foreground": "#f3eff9",
  "--card": "#1b1524",
  "--card-foreground": "#f3eff9",
  "--popover": "#211a2c",
  "--popover-foreground": "#f3eff9",
  "--muted": "#292134",
  "--muted-foreground": "#b4aac4",
  "--border": "rgb(243 239 249 / 0.16)",
  "--input": "rgb(243 239 249 / 0.34)",
  "--secondary": "#2a2236",
  "--secondary-foreground": "#f3eff9",
  "--accent": "#292134",
  "--accent-foreground": "#f3eff9",
  "--primary": "#f3eff9",
  "--primary-foreground": "#16101f",
  "--destructive": "#ff9c94",
  "--ring": "#f3eff9",
  "--su-accent": "#f3eff9",
  "--su-accent-foreground": "#16101f",
  "--alarm": "#ffa39b",
  "--ink": "#f3eff9",
  "--stage": "#251d31",
  "--stage-ink": "#ffffff",
  "--stage-soft": "#bdb2cf",
  "--found": "#5a4705",
};
const STYLE = `${paletteCss("tapes", LIGHT, DARK)}
.su-band{--ground:var(--hue);--noise:var(--ink)}
:where(.dark) [data-palette="tapes"]:not([data-theme="light"]) .su-band,[data-palette="tapes"][data-theme="dark"] .su-band{--ground:color-mix(in oklab,var(--hue) 13%,#0e0a14);--noise:var(--hue);--su-accent:var(--hue);--primary:var(--hue)}
@keyframes su-show-in{from{opacity:0;transform:translateY(10px)}}
.su-show-in{animation:su-show-in 240ms ease-out}
@media (prefers-reduced-motion:reduce){.su-show-in{animation:none}}`;

/** Made once for each episode and kept, so playing it again starts at once. */
const made = new Map<string, Promise<string>>();
export const demoSound = (ep: Episode, show: Show) => {
  if (ep.src) return ep.src;
  const key = `${show.name}/${ep.id}`;
  const url = made.get(key) ?? episodeUrl(ep, show.hosts);
  made.set(key, url);
  return url;
};

export function PodcastTemplate({ show: given, load, theme = "auto", className, ...rest }: PodcastTemplateProps) {
  const [show, setShow] = useState<Show | null>(given ?? (load ? null : THERE_IT_GOES));
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const ask = useRef(load);
  useEffect(() => {
    if (given || !ask.current) return;
    let stale = false;
    ask.current().then(
      (s) => !stale && setShow(s),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [turn, given]);
  return (
    <div
      data-palette="tapes"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/show min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'Gill_Sans','Gill_Sans_Ultra_Bold','Arial_Black','Helvetica_Neue',sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{STYLE}</style>
      <MotionStyle />
      {show ? (
        <Page show={show} {...rest} />
      ) : (
        <main aria-busy={!failed} aria-label={failed ? undefined : "Finding the episodes"} className="min-h-dvh">
          {failed ? (
            <div className={cn(WRAP, "py-20")}>
              <h1 className={cn(FAT, "text-[44px] leading-none tracking-[-0.02em]")}>Silence.</h1>
              <p className="mt-4 max-w-[44ch] text-[17px] leading-relaxed">The list of episodes didn’t arrive. If you follow the show in an app, they’re all there too.</p>
              <Button
                size="lg"
                className="mt-6"
                onClick={() => {
                  setFailed(false);
                  setTurn((n) => n + 1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : (
            <>
              <div className={cn(WRAP, "py-10")}>
                <Skeleton className="h-16 w-full max-w-[40rem]" />
                <Skeleton className="mt-5 h-6 w-full max-w-[30rem]" />
              </div>
              {[0, 1, 2].map((i) => (
                <div key={i} className="border-t border-border">
                  <div className={cn(WRAP, "py-7")}>
                    <Skeleton className="h-5 w-56" />
                    <Skeleton className="mt-3 h-28 w-full" />
                  </div>
                </div>
              ))}
            </>
          )}
        </main>
      )}
    </div>
  );
}

function Page({ show, getSound = demoSound, onSend, onRemind, onSupport, defaultPlaces, storageKey }: Omit<PodcastTemplateProps, "load" | "theme" | "className" | "show"> & { show: Show }) {
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const noise = useNoise();
  const places = usePlaces(storageKey === undefined ? `su-podcast-${show.name}` : storageKey, defaultPlaces ?? {});
  const [text, setText] = useState("");
  const [yours, setYours] = useState("");
  const query = text.trim();
  const res = useMemo(() => look(show.episodes, query), [show.episodes, query]);
  const [air, setAir] = useState<OnAir | null>(null);
  const [glow, setGlow] = useState<Glow | null>(null);

  /* Which episode is open is the address: "#hum", or "#hum/62" for a moment in it. */
  const hash = useHash();
  // Opened from a link or with Back: there, but quiet.
  const quiet = useMemo<Ask>(() => {
    const [id = "", second = ""] = hash.split("/");
    return { id, at: /^\d+$/.test(second) ? Number(second) : undefined, play: false, n: 0 };
  }, [hash]);
  const openId = quiet.id;
  const open = show.episodes.find((e) => e.id === openId);
  const [ask, setAsk] = useState<Ask | null>(null);
  // Closed with Back: coming forward again should not start it.
  if (ask && !openId) setAsk(null);
  const el = (id: string) => root.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);

  const playFrom = (ep: Episode, from?: number) => {
    noise.stop();
    setAsk((a) => ({ id: ep.id, at: from, play: true, n: (a?.n ?? 0) + 1 }));
    go(ep.id);
    focusAfter(() => el(ep.id)?.querySelector<HTMLElement>("h3"), "start");
  };
  const close = (ep: Episode) => {
    setAsk(null);
    setLast(ep.id);
    go("");
    focusAfter(() => el(ep.id)?.querySelector<HTMLElement>("[data-toggle]"));
  };
  // A link to an episode lands on it.
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || !open) return;
    landed.current = true;
    if (!ask) focusAfter(() => root.current?.querySelector<HTMLElement>(`#${CSS.escape(open.id)} h3`), "start");
  }, [open, ask, focusAfter]);

  /** Paused from the bar, or by a noise: the bar stays, so there is something to carry on with. */
  const [held, setHeld] = useState(false);
  /* A noise never plays over an episode. */
  const quietAir = useCallback(() => {
    if (!air?.playing) return;
    air.toggle();
    setHeld(true);
  }, [air, setHeld]);
  const player = useMemo(
    () => ({
      ...noise,
      play: (id: string, t: string) => {
        quietAir();
        noise.play(id, t);
      },
    }),
    [noise, quietAir],
  );

  /* The bar at the bottom: only for an episode that plays somewhere you can't see it. */
  const [away, setAway] = useState(false);
  const airId = air?.id;
  useEffect(() => {
    const deck = airId ? root.current?.querySelector(`[data-deck="${CSS.escape(airId)}"]`) : null;
    if (!deck) return;
    const io = new IntersectionObserver(([e]) => {
      setAway(!e!.isIntersecting);
      if (e!.isIntersecting) setHeld(false);
    });
    io.observe(deck);
    return () => {
      io.disconnect();
      setAway(false);
      setHeld(false);
    };
  }, [airId]);

  const searching = query.length > 0;
  const list = searching ? (res.like.length ? res.like.map((m) => m.episode) : []) : show.episodes;
  // The open episode stays in the page whatever is searched for, so the sound goes on. Once closed it stays until the
  // search changes, so the button that closed it is not taken away.
  const [last, setLast] = useState<string | null>(null);
  const extra = open ?? (searching ? show.episodes.find((e) => e.id === last) : undefined);
  const bands = extra && !list.includes(extra) ? [...list, extra] : list;
  const newest = show.episodes[0];
  const field = useRef<HTMLInputElement>(null);
  const clear = () => {
    setText("");
    noise.stop();
    focusAfter(() => field.current);
  };

  return (
    <div ref={root} onClick={followLinks}>
      <header className={cn(WRAP, "pt-5")}>
        <nav aria-label="Page" className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-medium">
          {[
            ["episodes", "Episodes"],
            ["follow", "Follow"],
            ["send", "Send a noise"],
            ["support", "Chip in"],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className={cn(LINK, "py-1.5")}>
              {label}
            </a>
          ))}
        </nav>
        <div className="grid items-end gap-x-14 gap-y-4 pt-6 pb-7 @min-[60rem]/show:grid-cols-[minmax(0,1fr)_25rem] @min-[60rem]/show:pt-8">
          <h1 className={cn(FAT, "text-[52px] leading-[0.92] tracking-[-0.03em] text-balance [overflow-wrap:anywhere] @min-[44rem]/show:text-[88px]")}>{show.name}</h1>
          <div>
            <p className="max-w-[46ch] text-[17px] leading-relaxed text-pretty">{show.tagline}</p>
            {newest && (
              <Button size="lg" className="mt-4" onClick={() => playFrom(newest)}>
                Play the newest one
              </Button>
            )}
          </div>
        </div>
      </header>

      <main>
        <Spell show={show} field={field} text={text} onText={(t) => (setText(t), setLast(null))} noise={player} onClear={clear} />
        {searching && (
          <Result
            text={query}
            res={res}
            onClear={clear}
            onMoment={(m) => playFrom(m.episode, m.line.start)}
            onSend={() => {
              setYours(sounds(query) ? query.slice(0, MAX_NOISE) : "");
              focusAfter(() => root.current?.querySelector<HTMLElement>('[name="yours"]'), "center");
            }}
          />
        )}
        <section id="episodes" tabIndex={-1} aria-label={searching ? "Episodes found" : "Episodes"} className="outline-none">
          <ol>
            {bands.map((ep) => {
              const isOpen = open?.id === ep.id;
              return (
                <Band key={ep.id} show={show} ep={ep} noise={player} glow={isOpen ? glow : null} open={isOpen} place={places.places[ep.id] ?? 0} onPlay={() => playFrom(ep)} onClose={() => close(ep)}>
                  {isOpen && places.ready && (
                    <Deck
                      key={ep.id}
                      show={show}
                      ep={ep}
                      ask={ask?.id === ep.id ? ask : quiet}
                      place={places.places[ep.id] ?? 0}
                      getSound={(e) => getSound(e, show)}
                      onPlace={(s) => places.set(ep.id, s)}
                      onAir={setAir}
                      onGlow={setGlow}
                      onStart={noise.stop}
                    />
                  )}
                </Band>
              );
            })}
          </ol>
          {searching && res.like.length > 0 && (
            <div className={cn(WRAP, "py-6")}>
              <Button size="lg" variant="secondary" onClick={clear}>
                Show all {show.episodes.length} episodes
              </Button>
            </div>
          )}
        </section>

        <section aria-label="Who makes it" className={cn(WRAP, "grid gap-x-12 gap-y-8 pt-14 @min-[52rem]/show:grid-cols-3")}>
          {show.hosts.map((h) => (
            <div key={h.id}>
              <h2 className={cn(FAT, "text-[24px] leading-tight tracking-[-0.01em]")}>{h.name}</h2>
              <p className="mt-1 text-[16.500px] font-semibold">{h.trade}</p>
              <p className="mt-1.5 max-w-[44ch] text-[16.500px] leading-relaxed text-pretty">{h.about}</p>
            </div>
          ))}
          <p className="max-w-[44ch] text-[16.500px] leading-relaxed text-pretty @min-[52rem]/show:pt-1">{show.made}</p>
        </section>

        <section id="follow" tabIndex={-1} aria-labelledby="su-show-follow" className={cn(WRAP, "pt-16 outline-none")}>
          <Follow show={show} onRemind={onRemind} />
        </section>
        <section id="send" tabIndex={-1} aria-label="Send a noise" className={cn(WRAP, "pt-16 outline-none")}>
          <SendNoise show={show} noise={player} text={yours} onText={setYours} onSend={onSend} />
        </section>
        <section id="support" tabIndex={-1} aria-label="Chip in" className={cn(WRAP, "pt-16 pb-20 outline-none")}>
          <Support show={show} noise={player} onSupport={onSupport} />
        </section>
      </main>
      <footer className="border-t border-border">
        <p className={cn(WRAP, "py-6 text-[15px] leading-relaxed text-muted-foreground")}>
          {show.name}. {show.rhythm}.{" "}
          <a href={`mailto:${show.email}`} className={LINK}>
            {show.email}
          </a>
        </p>
      </footer>

      {air && away && (air.playing || held) && (
        <div role="region" aria-label={air.playing ? "Playing" : "Paused"} className="su-show-in sticky bottom-0 z-20 bg-(--stage) text-(--stage-ink)">
          <div className={cn(WRAP, "flex items-center gap-x-4 py-2.5")}>
            <button
              type="button"
              aria-label={air.playing ? "Pause" : "Carry on"}
              onClick={() => {
                setHeld(true);
                air.toggle();
              }}
              className={cn("grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-(--stage-ink) text-(--stage)", focusRing, "focus-visible:outline-(--stage-ink)")}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5">
                <path d={air.playing ? "M4 3h2.800v10H4ZM9.200 3H12v10H9.200Z" : "M4.500 2.800v10.400l9-5.200Z"} fill="currentColor" />
              </svg>
            </button>
            <p className="min-w-0 flex-1 truncate text-[15.500px] font-medium">{air.title}</p>
            <button type="button" onClick={() => focusAfter(() => el(air.id)?.querySelector<HTMLElement>("h3"), "start")} className={cn(LINK, "min-h-11 cursor-pointer text-[15.500px] focus-visible:outline-(--stage-ink)")}>
              Back to it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── The field you spell in ── */

function Spell({ show, field, text, onText, noise, onClear }: { show: Show; field: React.RefObject<HTMLInputElement | null>; text: string; onText: (t: string) => void; noise: ReturnType<typeof useNoise>; onClear: () => void }) {
  const { ref, size } = useFit<HTMLSpanElement>(text || show.examples[0]!, 40, 132, { within: true });
  const on = noise.id === "typed";
  const can = sounds(text);
  const play = () => (on ? noise.stop() : noise.play("typed", text));
  const px = size ?? 40;
  return (
    <form
      role="search"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (can) play();
      }}
      className="bg-(--stage) text-(--stage-ink)"
    >
      <div className={cn(WRAP, "py-5 @min-[44rem]/show:py-6")}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <label htmlFor="su-show-q" className="text-[17px] font-semibold">
            {show.question}
          </label>
          <ul aria-label="Try" className="flex flex-wrap gap-x-4 text-[15.500px] text-(--stage-soft)">
            {show.examples.map((x) => (
              <li key={x}>
                <button
                  type="button"
                  onClick={() => {
                    onText(x);
                    if (looksLikeNoise(x)) noise.play("typed", x);
                    field.current?.focus({ preventScroll: true });
                  }}
                  className={cn(LINK, "min-h-8 cursor-pointer hover:text-(--stage-ink) focus-visible:outline-(--stage-ink) pointer-coarse:min-h-11")}
                >
                  {x}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-1 h-[8.500rem] overflow-hidden @max-[44rem]/show:h-24">
          <span ref={ref} dir="ltr" aria-hidden="true" className={cn(FAT, "pointer-events-none absolute inset-y-0 left-0 flex items-center tracking-[-0.02em] whitespace-pre", !on && "invisible")} style={{ fontSize: px }}>
            {[...(text || show.examples[0]!)].map((c, i) => (
              <span key={i} data-now={on && noise.letter === i ? "" : undefined} className={cn("inline-block origin-bottom transition-[opacity,scale] duration-75 data-now:scale-y-[1.16] motion-reduce:transform-none", on && i > noise.past && "opacity-25")}>
                {c === " " ? "\u00a0" : c}
              </span>
            ))}
          </span>
          <input
            ref={field}
            id="su-show-q"
            dir="ltr"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={MAX_NOISE}
            value={text}
            placeholder={show.examples[0]}
            onChange={(e) => {
              if (on) noise.stop();
              onText(e.target.value);
            }}
            className={cn(FAT, "absolute inset-0 size-full bg-transparent tracking-[-0.02em] caret-(--c2) outline-none placeholder:text-(--stage-ink)/28", on && "text-transparent")}
            style={{ fontSize: px }}
          />
        </div>
        <div className="flex min-h-11 flex-wrap items-center gap-3 border-t border-current/30 pt-3" style={{ "--ring": "currentColor" } as CSSProperties}>
          {text ? (
            <>
              {can && (
                <Button type="submit" size="lg" className="bg-(--stage-ink) text-(--stage) hover:bg-(--stage-ink)/90">
                  {on ? "Stop" : "Hear it"}
                </Button>
              )}
              <button type="button" onClick={onClear} className={cn(LINK, "min-h-9 cursor-pointer px-1 text-[15.500px] pointer-coarse:min-h-11 focus-visible:outline-(--stage-ink)")}>
                Clear
              </button>
            </>
          ) : (
            <p className="text-[15.500px] text-(--stage-soft)">Repeat a letter to hold it. Capitals are louder. A full stop is a pause.</p>
          )}
        </div>
      </div>
    </form>
  );
}

/* ── What came of it ── */

function Result({ text, res, onClear, onMoment, onSend }: { text: string; res: ReturnType<typeof look>; onClear: () => void; onMoment: (m: Moment) => void; onSend: () => void }) {
  const [bare, setBare] = useState<Set<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const inEpisodes = new Set(res.said.map((m) => m.episode.id)).size;
  const title = res.said.length
    ? `“${text}” was said ${res.said.length === 1 ? "once" : `${res.said.length} times`}${res.said.length === 1 ? "" : ` in ${plural(inEpisodes, "episode")}`}.`
    : res.like.length
      ? `${looksLikeNoise(text) ? "" : `Nobody has said “${text}”. Heard as a noise, `}${looksLikeNoise(text) ? "It" : "it"}’s most like ${res.like.length === 1 ? "this one" : `these ${res.like.length}`}.`
      : looksLikeNoise(text)
        ? "We haven’t had that one."
        : `Nobody has said “${text}”.`;
  const none = !res.said.length && !res.like.length;
  return (
    <div ref={root} className={cn(WRAP, "py-7")}>
      <h2 role="status" className="max-w-[44ch] text-[23px] leading-snug font-bold tracking-[-0.015em] text-balance [overflow-wrap:anywhere]">
        {title}
      </h2>
      {none && (
        <>
          <p className="mt-2 max-w-[52ch] text-[16.500px] leading-relaxed">{res.noise && looksLikeNoise(text) ? "None of ours is spelled anything like it. Send it to us: that’s how every episode starts." : "Try another word, or spell the noise the way it sounds instead of naming it: not “knock”, but “tk tk”."}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {res.noise && (
              <Button size="lg" onClick={onSend}>
                Send it to us
              </Button>
            )}
            <Button size="lg" variant="secondary" onClick={onClear}>
              See all the noises
            </Button>
          </div>
        </>
      )}
      {res.said.length > 0 && (
        <ul className="mt-4 max-w-[62rem]">
          {res.said.map((m) => {
            const key = `${m.episode.id}-${m.line.start}`;
            const covered = m.spoils && !bare.has(key);
            return (
              <li key={key} className="border-t border-border">
                {covered ? (
                  <div className="grid grid-cols-[4.500rem_minmax(0,1fr)] items-baseline gap-x-3 py-3 text-[16.500px] leading-relaxed">
                    <span className="font-semibold tabular-nums">{clock(m.line.start)}</span>
                    <p>
                      <span className="text-muted-foreground">Said while giving the answer to episode {m.episode.number}, “{m.episode.title}”.</span>{" "}
                      <button type="button" className={cn(LINK, "cursor-pointer font-semibold")} onClick={() => (setBare(new Set([...bare, key])), focusAfter(() => root.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)))}>
                        Show it anyway
                      </button>
                    </p>
                  </div>
                ) : (
                  <button type="button" data-key={key} onClick={() => onMoment(m)} className={cn("group/m grid w-full cursor-pointer grid-cols-[4.500rem_minmax(0,1fr)] items-baseline gap-x-3 py-3 text-start text-[16.500px] leading-relaxed", focusRing, "focus-visible:-outline-offset-2")}>
                    <span className="flex items-center gap-1.5 font-semibold tabular-nums">
                      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 flex-none">
                        <path d="M3 1.500v13L14 8Z" fill="currentColor" />
                      </svg>
                      <span className="sr-only">Play from </span>
                      {clock(m.line.start)}
                    </span>
                    <span>
                      <span className="group-hover/m:underline group-hover/m:underline-offset-[3px]">
                        {marked(m.line.text, text).map((p, i) =>
                          p.on ? (
                            <mark key={i} className="rounded-[2px] bg-(--found) text-foreground">
                              {p.text}
                            </mark>
                          ) : (
                            p.text
                          ),
                        )}
                      </span>
                      <span className="block text-[15px] text-muted-foreground">
                        {m.episode.number}. {m.episode.title}
                      </span>
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ── Following ── */

function Follow({ show, onRemind }: { show: Show; onRemind?: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [bad, setBad] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const focusAfter = useFocusAfter();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBad(null);
    if (!goodEmail(email)) {
      setError("That isn’t a whole address yet");
      return form.current?.querySelector<HTMLElement>("input")?.focus();
    }
    setBusy(true);
    try {
      if (onRemind) await onRemind(email.trim());
      else await new Promise((r) => setTimeout(r, 500));
      setDone(email.trim());
      focusAfter(() => said.current);
    } catch (err) {
      setBad(err instanceof Error && err.message ? err.message : "That didn’t get through. Try again.");
    }
    setBusy(false);
  };
  return (
    <>
      <h2 id="su-show-follow" className={cn(FAT, "text-[34px] leading-[1.02] tracking-[-0.02em] @min-[44rem]/show:text-[52px]")}>
        Follow it in your own app
      </h2>
      <div className="mt-5 grid gap-x-16 gap-y-10 @min-[60rem]/show:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid gap-x-8 gap-y-5 @min-[36rem]/show:grid-cols-[auto_minmax(0,1fr)]">
          <QRCode value={show.feed} size={148} label="The show’s address" actions={[]} className="hidden @min-[36rem]/show:block" />
          <div className="min-w-0">
            <p className="max-w-[48ch] text-[16.500px] leading-relaxed">This is the show’s own address. Paste it into your podcast app, where you search for shows or under “Add a show by URL”. Nearly every app takes it.</p>
            <p className="mt-3 font-mono text-[15px] leading-relaxed [overflow-wrap:anywhere]">{show.feed}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <CopyButton value={show.feed} label="Copy the address" size="md" />
              <a href={show.feed.replace(/^https?:/, "podcast:")} className={cn(LINK, "py-1.5 text-[15.500px]")}>
                Open it on this phone
              </a>
            </div>
            <p className="mt-2 max-w-[48ch] text-[15px] leading-relaxed text-muted-foreground">The second one works on some phones only. If nothing happens, copy and paste.</p>
          </div>
        </div>
        {done ? (
          <div>
            <p ref={said} tabIndex={-1} className="max-w-[44ch] text-[16.500px] leading-relaxed outline-none">
              Done. One mail to <strong className="font-semibold [overflow-wrap:anywhere]">{done}</strong> for each new noise, and nothing in between.
            </p>
            <Button variant="secondary" className="mt-3" onClick={() => (setDone(null), setEmail(""), focusAfter(() => form.current?.querySelector<HTMLElement>("input")))}>
              Use another address
            </Button>
          </div>
        ) : (
          <form ref={form} noValidate onSubmit={submit} aria-label="Get a mail for each episode" className="max-w-[26rem]">
            <EmailInput
              size="lg"
              label="No app? Get a mail for each new one"
              autoComplete="email"
              value={email}
              onValueChange={(v) => {
                setEmail(v);
                setError(undefined);
              }}
              error={error}
              hint={`${show.rhythm}, with a link that plays it.`}
            />
            <Bad>{bad}</Bad>
            <Button type="submit" size="lg" variant="secondary" loading={busy} className="mt-1">
              Write to me
            </Button>
          </form>
        )}
      </div>
    </>
  );
}
