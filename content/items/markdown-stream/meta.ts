import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "markdown-stream",
  title: "Markdown Stream",
  description: "Renders the markdown a model writes while it streams in: headings, emphasis, inline and fenced code, nested and task lists, quotes, tables and safe links. No dependency, no raw HTML, and nothing jumps while tokens arrive.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Streamed chat replies",
    "Agent reports",
    "Release notes and docs snippets",
    "Tool output written in markdown"
  ],
  examples: [
    {
      title: "Markdown Stream",
      controls: ["Speed", "Slow · Normal · Fast"],
      registry: ["markdown-stream"],
    },
    {
      title: "Everything it renders",
      controls: [],
      registry: ["markdown-stream"],
    }
  ],
  registry: ["markdown-stream"],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The markdown. While streaming it may grow on every token; a text that changes completely (a regenerate) simply re-renders."
        },
        {
          name: "streaming",
          type: "boolean",
          default: "false",
          description: "The text is still arriving: a last line that is only a marker (\"-\", \"1.\", \"#\", a fence or table header being typed) is held back, unclosed **, *, ~~ and ` run to the end, a half-typed link shows its words without a target, and the region is aria-busy."
        },
        {
          name: "caret",
          type: "boolean",
          default: "true",
          description: "A thin caret after the last word while streaming (not after code or tables)."
        },
        {
          name: "renderCode",
          type: "(code, language, open) => ReactNode",
          description: "Render fenced code yourself, e.g. with Shiki. Default: the kit's Code Block, which follows the end of a fence that is still streaming."
        },
        {
          name: "codeProps",
          type: "Partial<CodeBlockProps>",
          description: "Props for the default Code Block, e.g. { lineNumbers: true, collapseAfter: 20 }. Pass a stable object (a constant or useMemo) so finished blocks are not re-rendered."
        },
        {
          name: "safeLink",
          type: "(href) => string | undefined",
          default: "safeHref",
          description: "Allow-list for link targets. A link it rejects keeps its words and loses its target."
        },
        {
          name: "external",
          type: "boolean",
          default: "true",
          description: "Open http and https links in a new tab (with noreferrer), announced as \"opens in a new tab\"."
        },
        {
          name: "aria-label / className",
          type: "string",
          description: "A name makes the root a labelled group (e.g. \"Assistant reply\"); classes go on the root (type size, colour)."
        }
      ]
    }
  ],
  handles: [
    "Parses headings (# and underlined), paragraphs with line breaks, **strong**, *em*, ~~strike~~, `code`, links, <autolinks> and bare URLs, with backslash escapes and snake_case left alone.",
    "Renders nested ordered and unordered lists (any start number), task lists with checked boxes, block quotes, horizontal rules and GFM tables with column alignment.",
    "Puts fenced code in the kit's Code Block with its language label, copy and wrap; a fence still streaming follows its last line.",
    "Holds back a last line that is only the start of a marker, so a dash never shows as text for one token and then turns into a bullet, and a table waits for its delimiter row.",
    "Re-renders only the block at the end while streaming: finished blocks keep their DOM, so selection and scroll position survive and nothing flickers.",
    "Shows raw HTML as text and passes every link through an allow-list, so model output cannot inject markup or a javascript: link."
  ],
  states: [
    { state: "Static text", moves: "Nothing. The markdown paints as it is", timing: "none" },
    { state: "New block while streaming", moves: "Fades in from 35%", timing: "280ms, ease out" },
    { state: "Streaming", moves: "The caret pulses after the last word", timing: "2s loop" },
    { state: "Reduced motion", moves: "No fade, the caret stays still", timing: "0ms" }
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "Installed with it. Every fenced block is a Code Block." },
    { slug: "message-actions", title: "Message Actions", note: "Put the bar under a reply once it has finished streaming." },
    { slug: "ai-answer", title: "AI Answer", note: "AI Answer is a whole answer card with sources and citations; use Markdown Stream for the body of a chat message." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Real elements: h1–h6, p, ul/ol with li, blockquote, table with th scope=\"col\", code and a.",
        "- The root is aria-busy while streaming, so a live region around it reads the reply once it settles instead of every token.",
        "- Task boxes are drawn, and their state is spoken as \"Done\" or \"To do\".",
        "- A table that is wider than its column scrolls sideways and then becomes a named, focusable region.",
        "- Links that open a new tab say so to screen readers."
      ]
    },
    {
      title: "What it does not do",
      paragraphs: [
        "- No raw HTML, footnotes, math, indented (unfenced) code or images: an image is shown as a link with its alt text, so a reply cannot load a remote file. Render those yourself if you need them.",
        "- The parser follows CommonMark where models use it and stays lenient elsewhere (nested list indents of two spaces work under numbered items)."
      ]
    }
  ],
  whenToUse: [
    "The body of an assistant message that arrives token by token.",
    "Any model or agent text written in markdown that you show as is."
  ],
  whenNotToUse: [
    "A whole answer card with sources and citations: use [AI Answer](/docs/ai-answer).",
    "Code alone: use [Code Block](/docs/code-block).",
    "Trusted, authored docs pages: use your MDX pipeline."
  ]
};

export default meta;
