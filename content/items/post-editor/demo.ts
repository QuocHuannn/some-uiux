import { COVER_PALETTES, coverSvg } from "@/components/ui/some-uiux/blocks/content/content-table-utils";
import type { MediaAsset } from "@/components/ui/some-uiux/blocks/content/media-library-utils";
import type { AiCommand, PostDraft, RespondFn } from "@/components/ui/some-uiux/blocks/content/post-editor-utils";

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const COVER: MediaAsset = {
  id: "cover-weekly",
  name: "weekly-cover.svg",
  url: coverSvg(...COVER_PALETTES[2]),
  kind: "image",
  size: 42 * 1024,
  updatedAt: Date.UTC(2026, 10, 20),
  width: 1200,
  height: 630,
  alt: "A calendar page with every Thursday ringed",
  usage: 1,
};

export const BODY = [
  "A weekly release is not a faster release. It is a smaller one, and the smaller size is what changed how we work. Before the change we shipped when a feature was done, which meant some weeks brought nothing and other weeks brought six things at once, and nobody could say what was live without checking.",
  "## What we did before",
  "We shipped when a feature was done. Some weeks that meant nothing, and some weeks it meant six things at once, with one person left holding the notes.",
  "## What changed",
  "Every Thursday we cut what is ready. What is not ready waits a week. Nobody argues about a date, because the date is always the next Thursday.",
  "- Smaller changes are easier to review.\n- A bad release is easier to undo.\n- The changelog writes itself from the week.",
  "Read more about [how we write a changelog](/blog/changelog-people-read) and the [original proposal](https://example.com/proposal).",
].join("\n\n");

export const STRONG_DRAFT: PostDraft = {
  title: "Why we moved to weekly releases",
  slug: "weekly-releases",
  description: "How a fixed Thursday release changed review, rollback and the changelog for a small team.",
  body: BODY,
  tags: ["engineering", "process"],
  cover: COVER,
  scheduledAt: null,
};

export const EMPTY_DRAFT: PostDraft = { title: "", slug: "", description: "", body: "", tags: [], cover: null, scheduledAt: null };

export const TAG_OPTIONS = ["engineering", "process", "product", "design", "culture", "growth"];

/** A stand-in for the model: canned answers per action. */
export const demoAssist = (fail: () => boolean): RespondFn => async (message, { selection, action, signal }) => {
  await sleep(900, signal);
  if (fail()) throw new Error("The assistant did not answer. Try again.");
  if (action === "shorten" && selection) return selection.split(/(?<=[.!?])\s+/)[0].replace(/,.*$/, ".");
  if (action === "rewrite" && selection) return `In short: ${selection.charAt(0).toLowerCase()}${selection.slice(1)}`;
  if (action === "continue" || /continue/i.test(message)) return "That is the whole change: smaller releases, a fixed day, and a changelog nobody has to write by hand.";
  return `Here is a draft for “${message}”: ${selection || "a short paragraph in the same voice as the rest of the post."}`;
};

export const demoSuggestNext = async (_text: string, { signal }: { signal: AbortSignal }) => {
  await sleep(600, signal);
  return "Releases stopped being an event, and that left more time for the work itself.";
};

export const demoCommand = async (command: AiCommand, { signal }: { text: string; signal: AbortSignal }) => {
  await sleep(700, signal);
  switch (command) {
    case "summarise":
      return "A weekly Thursday release made changes smaller, reviews easier and rollbacks routine.";
    case "tone":
      return "We ship every Thursday now, and honestly, it is calmer for everyone.";
    case "translate":
      return "Un lanzamiento semanal no es un lanzamiento más rápido, sino uno más pequeño.";
    default:
      return "The next step is to let the changelog write itself from the week.";
  }
};
