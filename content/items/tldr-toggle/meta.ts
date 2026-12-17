import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tldr-toggle",
  title: "TL;DR Toggle",
  description: "A long read that can shrink itself. A switch beside the title offers Article, TL;DR and Takeaways. Picking a short version streams the AI version into the card where the article was, while the card's height follows the words. Takeaways each link back to the paragraph they were drawn from: the card returns to the article, scrolls there and briefly lights the paragraph up. Shorter and Longer in the footer change how much it keeps, results are remembered so flipping back is instant, and Stop, Escape, Rewrite and Try again after a failure are built in.",
  section: "Components",
  category: "Chat",
  usedFor: ["Long blog posts, release notes and reports in a product", "Help-centre and policy pages where readers want the gist first", "Research or meeting write-ups that people skim before reading", "Checking an AI summary against the text it came from"],
  examples: [
    { title: "TL;DR Toggle", controls: ["Failure", "Make the next run fail"], registry: ["tldr-toggle", "switch"] },
    { title: "Without a model", controls: ["Text", "Committee note Nothing written yet"], registry: ["tldr-toggle", "segmented-control"] },
  ],
  registry: ["tldr-toggle"],
  props: [
    {
      rows: [
        { name: "article", type: "{ title, paragraphs: { id, text }[], source?, author?, date?, readingTime? }", description: "What the card shows and condenses. Takeaways point back at paragraph ids, so keep them stable. readingTime defaults to words ÷ 230; no paragraphs gives a quiet empty card." },
        { name: "summarize", type: "(request) => Promise<string | TldrTakeaway[]> | AsyncIterable<string | TldrTakeaway>", description: "Your model call. request carries mode (brief or takeaways), level, words (the budget), count, the article and an AbortSignal. Resolve a finished string or a list of { text, source }, or stream: strings for a TL;DR; for takeaways, an object opens each one and strings extend it. Without it, lead sentences are picked from the article and nothing is sent." },
        { name: "model", type: "{ name: string; mark?: ReactNode }", default: '{ name: "Lumen Swift 2" }', description: "Named in the footer next to the result." },
        { name: "mode / defaultMode / onModeChange", type: '"article" | "brief" | "takeaways"', default: '"article"', description: "Which view is open. A takeaway's jump link switches to article and calls onModeChange too." },
        { name: "level / defaultLevel / onLevelChange", type: "1–5", default: "2", description: "Shorter and Longer step through about 25, 45, 70, 95 or 120 words for a TL;DR, or 2 to 6 takeaways. Each press is one request (or a remembered result)." },
        { name: "onComplete", type: "({ mode, level, text, takeaways?, words }) => void", description: "A finished result, for caching on your side or analytics. Stopped and failed runs never call it." },
        { name: "onJump", type: "(paragraphId) => void", description: "A takeaway's link was used, before the card scrolls." },
        { name: "autoPlay", type: "boolean", default: "false", description: "Open the TL;DR once the card has been half visible for a second, unless the reader already pressed, typed or tabbed into it. That run makes no announcements." },
        { name: "simulated", type: "boolean", default: "true without summarize", description: "Adds Simulated, nothing was sent to the announcements and the error text." },
        { name: "className", type: "string", description: "On the root article." },
      ],
    },
  ],
  handles: [
    "Words leave a buffer three to six at a time every 34ms and fade in over 140ms; nothing slides, so the paragraph never jitters while it grows",
    "As words arrive the card grows on the kit glide spring, measured by one ResizeObserver; a width change or a jump cuts straight to the final height",
    "Every request has its own AbortController: another view, another level, Stop, Escape or unmounting cancels it, and only the newest run can write to the card",
    "Finished results are kept per view and level for the current article, so going back is one 160ms crossfade with no request; Rewrite drops that one result and asks again",
    "A jump returns to the article, lands the height at once, scrolls the paragraph to the middle of the screen, moves focus to it and fades a tint in and out over 1.1s",
    "Stop, Try again and Rewrite are one button whose label changes in reserved width, so focus and the pointer never lose their target",
    "Autoplay waits until the card is half on screen for a second and gives up for good once someone presses, types or tabs inside it",
  ],
  states: [
    { state: "Article", moves: "The text itself, no footer", timing: "-" },
    { state: "Reading", moves: "A shimmering line says how many paragraphs are being read", timing: "160ms crossfade in" },
    { state: "Writing", moves: "Words fade in; the footer label shimmers; Rewrite turns into Stop", timing: "34ms ticks, 140ms fade" },
    { state: "Done", moves: "Check, the word or takeaway count and the model; jump links appear under takeaways", timing: "160ms swap" },
    { state: "Stopped", moves: "What arrived stays; the footer says where it stopped", timing: "instant" },
    { state: "Failed", moves: "An alert with the reason in the body, Try again in the footer", timing: "instant" },
    { state: "Reduced motion", moves: "Text lands as it arrives with no fades, the height snaps, the jump scroll is instant; the tint still marks the paragraph", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ai-translate", title: "AI Translate", note: "The same streaming and caching for one message in another language." },
    { slug: "resolve-summary", title: "Resolve Summary", note: "A summary written when a comment thread closes, rather than a reader's view of a long article." },
    { slug: "shimmer-text", title: "Shimmer text", note: "The reading and writing labels." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is an article labelled by its heading. The view switch is a radio group with arrow keys. Shorter and Longer sit in a group named Detail, each named with the target it moves to (Shorter: ≈25 words), and stay focusable at the ends with aria-disabled. The card is aria-busy while text streams.",
        "A polite status region speaks when a run starts, finishes, stops, fails or comes from memory, never per chunk, and the autoplayed run stays silent. Each jump link is named after its takeaway and paragraph number, and moves focus to the paragraph it scrolls to. Status always pairs an icon with words. Escape anywhere in the card stops a stream.",
      ],
    },
    {
      title: "Wiring a real model",
      paragraphs: [
        "Send the paragraphs with their ids and ask for takeaways as JSON lines of { source, text }; yield one object per line and the card paces the words. Pass words or count to the model rather than a vague length, and pass the signal to fetch so a switch really cancels the call.",
      ],
    },
  ],
  whenToUse: ["A long piece of writing inside a product that many readers only need the gist of, with a way to check each point against the source."],
  whenNotToUse: [
    "Questions about the text: use [AI Answer](/docs/ai-answer).",
    "A digest of many documents: use [Catch Up](/docs/catch-up).",
    "Text of a paragraph or two, where a summary saves nobody time.",
  ],
};

export default meta;
