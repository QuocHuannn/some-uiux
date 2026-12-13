export type SeoLevel = "pass" | "warn" | "fail";
export type SeoCheckId = "title" | "description" | "slug" | "headings" | "alt" | "links";
export type SeoField = "title" | "description" | "slug";

export interface SeoInput {
  title: string;
  description: string;
  slug: string;
  /** Markdown. */
  body: string;
  hasCover?: boolean;
  coverAlt?: string;
}

export interface SeoCheck {
  id: SeoCheckId;
  label: string;
  level: SeoLevel;
  detail: string;
  /** What to do about it. */
  advice: string;
  /** The post field a suggestion for this check writes to; headings, alt and links have none. */
  field?: SeoField;
}

export const SEO_LEVEL_WORD: Record<SeoLevel, string> = { pass: "Passed", warn: "To improve", fail: "Failing" };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Headings, images and links read from a Markdown body. */
export function readMarkdown(body: string, siteHost = "") {
  const text = body.replace(/```[\s\S]*?```/g, "");
  const headings = (text.match(/^##\s+\S.*$/gm) ?? []).length;
  const images = [...text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)].map((m) => ({ alt: m[1].trim(), src: m[2] }));
  const stripped = text.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  const links = [...stripped.matchAll(/\[[^\]]+\]\(([^)\s]+)[^)]*\)/g)].map((m) => m[1]);
  let internal = 0;
  let external = 0;
  for (const href of links) {
    if (/^(https?:)?\/\//i.test(href)) {
      const host = href.replace(/^(https?:)?\/\//i, "").split(/[/?#]/)[0].replace(/^www\./, "");
      if (siteHost && host === siteHost) internal++;
      else external++;
    } else if (!/^(mailto:|tel:|#)/i.test(href)) internal++;
  }
  return { headings, images, internal, external };
}

export const isGoodSlug = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 60;

/** The six checks. Pure: use it for a publish guard or a CI step. */
export function seoChecks(input: SeoInput, siteHost = ""): SeoCheck[] {
  const title = input.title.trim();
  const desc = input.description.trim();
  const slug = input.slug.trim();
  const md = readMarkdown(input.body, siteHost);

  const tl = title.length;
  const titleCheck: SeoCheck =
    tl >= 30 && tl <= 60
      ? { id: "title", label: "Title length", level: "pass", detail: `${tl} characters, aim for 30 to 60`, advice: "", field: "title" }
      : {
          id: "title",
          label: "Title length",
          level: tl === 0 || tl < 20 || tl > 70 ? "fail" : "warn",
          detail: `${plural(tl, "character")}, aim for 30 to 60`,
          advice: tl > 60 ? "Cut it back so a search result does not truncate it." : "Say what the post gives the reader. Short titles waste the space in a search result.",
          field: "title",
        };

  const dl = desc.length;
  const descCheck: SeoCheck =
    dl >= 70 && dl <= 160
      ? { id: "description", label: "Meta description", level: "pass", detail: `${dl} characters, aim for 70 to 160`, advice: "", field: "description" }
      : dl === 0
        ? { id: "description", label: "Meta description", level: "fail", detail: "No description", advice: "Write one or two sentences that tell a searcher what they will learn.", field: "description" }
        : {
            id: "description",
            label: "Meta description",
            level: dl < 40 || dl > 200 ? "fail" : "warn",
            detail: `${plural(dl, "character")}, aim for 70 to 160`,
            advice: dl > 160 ? "Trim it so a search result shows all of it." : "Write one or two sentences that tell a searcher what they will learn.",
            field: "description",
          };

  const slugCheck: SeoCheck = !slug
    ? { id: "slug", label: "URL slug", level: "fail", detail: "No slug", advice: "Use lowercase words joined by hyphens, under 60 characters.", field: "slug" }
    : isGoodSlug(slug)
      ? { id: "slug", label: "URL slug", level: "pass", detail: `/${slug}`, advice: "", field: "slug" }
      : { id: "slug", label: "URL slug", level: "warn", detail: `/${slug}`, advice: "Use lowercase words joined by hyphens, under 60 characters.", field: "slug" };

  const h = md.headings;
  const headingsCheck: SeoCheck =
    h >= 2
      ? { id: "headings", label: "Headings", level: "pass", detail: `${h} section headings`, advice: "" }
      : h === 1
        ? { id: "headings", label: "Headings", level: "warn", detail: "1 section heading", advice: "Break the post into sections with second-level headings, at least two." }
        : { id: "headings", label: "Headings", level: "fail", detail: "No section headings", advice: "Break the post into sections with second-level headings, at least two." };

  const imgs = md.images.length + (input.hasCover ? 1 : 0);
  const missing = md.images.filter((i) => !i.alt).length + (input.hasCover && !input.coverAlt?.trim() ? 1 : 0);
  const altAdvice = "Describe each image in a short sentence for people who cannot see it.";
  const altCheck: SeoCheck =
    imgs === 0
      ? { id: "alt", label: "Image alt text", level: "warn", detail: "No images", advice: altAdvice }
      : missing === 0
        ? { id: "alt", label: "Image alt text", level: "pass", detail: imgs === 1 ? "All 1 image has alt text" : `All ${imgs} images have alt text`, advice: "" }
        : { id: "alt", label: "Image alt text", level: "fail", detail: `${missing} of ${imgs} missing alt text`, advice: altAdvice };

  const { internal, external } = md;
  const linksCheck: SeoCheck =
    internal > 0 && external > 0
      ? { id: "links", label: "Links", level: "pass", detail: `${internal} internal, ${external} external`, advice: "" }
      : internal + external === 0
        ? { id: "links", label: "Links", level: "fail", detail: "No links", advice: "Link to at least one related post on your site and one source you cite." }
        : { id: "links", label: "Links", level: "warn", detail: `${internal} internal, ${external} external`, advice: "Link to at least one related post on your site and one source you cite." };

  return [titleCheck, descCheck, slugCheck, headingsCheck, altCheck, linksCheck];
}

/** 0 to 100: a pass counts one, a warning half. */
export function seoScore(checks: SeoCheck[]): number {
  if (checks.length === 0) return 0;
  const sum = checks.reduce((n, c) => n + (c.level === "pass" ? 1 : c.level === "warn" ? 0.5 : 0), 0);
  return Math.round((sum / checks.length) * 100);
}

export const scoreVerdict = (score: number) => (score >= 90 ? "Ready to publish" : score >= 60 ? "Almost there" : "Needs work");
export const scoreTone = (score: number): "red" | "amber" | "emerald" => (score >= 90 ? "emerald" : score >= 60 ? "amber" : "red");
