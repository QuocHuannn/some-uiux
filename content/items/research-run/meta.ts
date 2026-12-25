import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "research-run",
  title: "Research Run",
  description:
    "A research thread you can watch work. A question turns into a few searches that run at once; each search ticks off with a result count, the pages it found line up with a ring that fills as they are read, and the whole process folds into a single line once writing starts. The answer then streams in with small numbered chips: point at one to tint the sentence it backs and its source, press it to bring the source into view. Every turn can be stopped, run again or copied with its sources, and follow-up questions add new turns below.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["A deep research or answer engine feature", "Internal knowledge search where every claim has to be checkable", "Any long streamed answer with sources and follow-ups", "Showing what an agent read before it answered"],
  examples: [
    { title: "Research Run", controls: ["Demo", "Start over"], registry: ["research-run", "button"] },
    { title: "Your pipeline", controls: ["Next answer", "Streams to the end Fails midway"], registry: ["research-run", "segmented-control"] },
  ],
  registry: ["research-run"],
  props: [
    {
      rows: [
        { name: "onAsk", type: "(question, history, signal) => AsyncIterable<ResearchEvent>", default: "scriptedResearch for the sample", description: "Runs one turn. Yield events in order (plan, searched, source, read, text, followUps, done); history holds the finished turns before this one. Stop, New thread, a rerun and unmount abort the signal. Throwing shows an alert in the turn with Try again." },
        { name: "ResearchEvent", type: "union", description: "{ type: \"plan\", queries } · { type: \"searched\", query, results } · { type: \"source\", source, query? } · { type: \"read\", id, progress 0–1 } · { type: \"text\", delta } · { type: \"followUps\", questions } · { type: \"done\" }. In the text, [2] points at the second source this turn produced." },
        { name: "ResearchSource", type: "{ id, title, domain, url?, snippet?, date? }", description: "The domain's first letter stands in as the mark. url is checked by safeHref and opens in a new tab from the source's details." },
        { name: "question", type: "string", default: "the library sample question", description: "The first question, asked on mount when autoStart is on." },
        { name: "autoStart", type: "boolean", default: "true", description: "Off opens on the empty state with the suggestions." },
        { name: "suggestions", type: "string[]", default: "three sample questions", description: "Buttons in the empty state." },
        { name: "pace", type: "number", default: "70", description: "Reveal speed before the stream has been measured; from then on it tracks how fast text arrives and hurries while a backlog waits." },
        { name: "onComplete", type: "(turn: ResearchTurn) => void", description: "Called when a turn's answer is fully on screen, with its question, queries, sources and answer markdown." },
        { name: "title", type: "string", default: "the first question", description: "Header text; also names the region." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. Height comes from --su-research-height (default 640px)." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of question, suggestions or onAsk is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Searches appear one after another, each spinner turns into a check with its result count, and the sources found pop in as letter marks on the search's row",
    "Every source shows a reading ring around its number, exposed to screen readers as \"reading, 60 percent\", that turns into the plain number once read",
    "The steps fold into \"Researched for 7s · 6 sources\" as soon as the first word lands; the toggle opens them again",
    "Text is buffered and drained at the measured arrival rate in whole words, faster while a backlog waits; each step is its own span that develops in once, so earlier lines never redraw",
    "A half-sent marker such as ** or [2 waits until it closes, so so formatting and chips show up complete",
    "Wider than 820px the newest turn's sources sit in a rail beside the thread; narrower, each turn has a strip of marks that opens the list in place",
    "While you sit at the bottom the thread follows new text; scroll away and it stops following, with a Jump to latest pill to return",
    "Stop keeps exactly the words on screen and drops the rest; Run again replaces the last turn in place",
  ],
  states: [
    { state: "Planning", moves: "Spinner and Planning searches", timing: "until the plan event" },
    { state: "Searching", moves: "Rows stagger in; spinners turn into checks; marks pop", timing: "200ms rows, 60ms apart" },
    { state: "Reading", moves: "Rings fill around the source numbers", timing: "300ms per update" },
    { state: "Writing", moves: "Steps fold; words develop in from a light blur", timing: "glide fold; 320ms per step" },
    { state: "Chip hover or focus", moves: "Sentence and source take a tint", timing: "150ms" },
    { state: "Chip press", moves: "Source scrolls into view and flashes", timing: "600ms flash" },
    { state: "Stopped / error", moves: "Action row swaps in place; error alert with Try again", timing: "instant" },
    { state: "Reduced motion", moves: "Whole words appear without fades; folds, rings and scrolling snap; spinners hold still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ai-answer", title: "AI Answer", note: "One answer with sources inside another page, without the thread." },
    { slug: "citations", title: "Citations", note: "Inline citation chips with previews for answers you render yourself." },
    { slug: "research-report", title: "Research Report", note: "A long report written section by section." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every turn is an article labelled with its question inside a named region, and the side list of sources is its own labelled landmark. While text arrives the answer reports aria-busy; a single polite status speaks the start, the finished answer and how many sources it cites, stops and copies, never each word.",
        "Each chip is a button called \"Source 2: …\", and focusing it tints the same sentence and source that hover does. The steps toggle, the source strip and every source row report aria-expanded, and collapsed panels are inert. In the message box Enter asks, Shift+Enter starts a new line and Escape halts the current turn.",
      ],
    },
    {
      title: "Streaming from your pipeline",
      paragraphs: [
        "Send each source before the text that cites it and put [n] straight after the sentence it supports. The renderer understands plain paragraphs, ### headings, bullet and numbered items, **bold**, `code` and [n]; other syntax stays literal.",
      ],
    },
  ],
  whenToUse: ["Answers whose readers want to see the pages behind them and verify claims one by one."],
  whenNotToUse: [
    "Open conversation without sources: use [Chat Thread](/docs/chat-thread).",
    "One cited answer inside another page: use [AI Answer](/docs/ai-answer).",
    "A long report built section by section: use [Research Report](/docs/research-report).",
  ],
};

export default meta;
