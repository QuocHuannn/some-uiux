import type { SeoCheck, SeoInput } from "@/components/ui/some-uiux/blocks/content/seo-panel-utils";

export const STRONG_POST: SeoInput = {
  title: "Why we moved to weekly releases",
  description: "How a fixed Thursday release changed review, rollback and the changelog for a small team.",
  slug: "weekly-releases",
  body: [
    "A weekly release is not a faster release. It is a smaller one.",
    "",
    "![A calendar with every Thursday ringed](/demo/workspace/notebook-flatlay.webp)",
    "",
    "## What we did before",
    "",
    "We shipped when a feature was done.",
    "",
    "## What changed",
    "",
    "Every Thursday we cut what is ready. Read more about [how we write a changelog](/blog/changelog) and the [original proposal](https://rfc.example.org/weekly).",
  ].join("\n"),
  hasCover: false,
};

export const WEAK_POST: SeoInput = {
  title: "Releases",
  description: "",
  slug: "Weekly Releases!",
  body: "We changed how we release.\n\n![](/demo/workspace/notebook-flatlay.webp)",
  hasCover: false,
};

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** A stand-in for a model call: canned fixes for the demo post. */
export async function demoSuggest(check: SeoCheck, input: SeoInput, signal?: AbortSignal, fail = false): Promise<string> {
  await sleep(900, signal);
  if (fail) throw new Error("Could not reach the suggestion service.");
  switch (check.id) {
    case "title":
      return "Releases: what changed and why it matters";
    case "description":
      return "A short look at what we changed, what it cost, and what a small team gains from it.";
    case "slug":
      return slugify(input.title) || "untitled-post";
    case "headings":
      return "Add two second-level headings, for example What we did before and What changed.";
    case "alt":
      return "Describe the cover in one sentence, such as 'A path through a garden in early light'.";
    default:
      return "Link to a related post on your site, and to the source you cite.";
  }
}
