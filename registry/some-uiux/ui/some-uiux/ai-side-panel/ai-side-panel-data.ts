/** Types, the word diff and the scripted sample for AI Side Panel. The brief and its numbers are invented. */

export type PageBlock =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; label?: string; text: string }
  | { id: string; type: "table"; label?: string; columns: string[]; rows: string[][] };

export interface PanelPage {
  title: string;
  /** One muted line under the title. */
  meta?: string;
  blocks: PageBlock[];
}

export interface PanelSelection {
  blockId: string;
  /** The block's label or heading, for the chip. */
  label?: string;
  text: string;
}

export interface PanelChange {
  blockId: string;
  after: PageBlock;
}

export interface AppliedChange extends PanelChange {
  before: PageBlock;
}

export interface PanelRequest {
  prompt: string;
  page: PanelPage;
  selection?: PanelSelection;
  signal: AbortSignal;
}

export interface PanelReply {
  /** A whole string, or deltas as they arrive. */
  text: string | AsyncIterable<string>;
  change?: PanelChange;
}

export type DiffPart = { kind: "same" | "del" | "ins"; text: string };

/** Word diff by longest common subsequence; whitespace stays attached to the word before it. */
export function wordDiff(a: string, b: string): DiffPart[] {
  const A = a.match(/\S+\s*/g) ?? [];
  const B = b.match(/\S+\s*/g) ?? [];
  const key = (w: string) => w.trim();
  const n = A.length;
  const m = B.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = key(A[i]) === key(B[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffPart[] = [];
  const push = (kind: DiffPart["kind"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (key(A[i]) === key(B[j])) {
      push("same", B[j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) push("del", A[i++]);
    else push("ins", B[j++]);
  }
  while (i < n) push("del", A[i++]);
  while (j < m) push("ins", B[j++]);
  return out;
}

export const blockLabel = (b: PageBlock | undefined) => (!b ? "the page" : b.type === "heading" ? b.text : (b.label ?? (b.type === "table" ? "Table" : "Paragraph")));

export const SAMPLE_PAGE: PanelPage = {
  title: "Guest Wi-Fi for caf\u00e9s",
  meta: "Product brief \u00b7 Owner: Rafa Ortiz \u00b7 Updated 3 Dec",
  blocks: [
    {
      id: "summary",
      type: "paragraph",
      label: "Summary",
      text: "We want to build a guest Wi-Fi product that caf\u00e9 owners can set up on their own in an afternoon, so that their customers are able to get online quickly with a simple sign-in page, and so that the owners themselves can see how many people actually use it and how long they stay in the caf\u00e9 each visit.",
    },
    { id: "h-measures", type: "heading", text: "How we will know it works" },
    {
      id: "targets",
      type: "paragraph",
      label: "Targets",
      text: "Owners finish setup in under 30 minutes without calling support. Guests are online in two taps, and at least 40% of venues look at the visit report every week by the end of the first quarter.",
    },
    { id: "h-plans", type: "heading", text: "Plans" },
    {
      id: "plans",
      type: "table",
      label: "Plans",
      columns: ["Plan", "Venues", "Monthly"],
      rows: [
        ["Corner", "1", "$15"],
        ["Street", "Up to 5", "$45"],
        ["City", "Unlimited", "$110"],
      ],
    },
  ],
};

export const SAMPLE_SUGGESTIONS = ["Who is this product for?", "Turn the targets into a checklist", "Add a setup fee row to the plans"];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

const yearly = (monthly: string) => {
  const n = Number(monthly.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? `$${Math.round(n * 10).toLocaleString("en-US")}` : "\u2014";
};

/** A scripted assistant for the demo. The first question it has no script for fails once, to show the error state. */
export function createScriptedResponder() {
  let failedOnce = false;
  return async ({ prompt, page, selection, signal }: PanelRequest): Promise<PanelReply> => {
    await wait(650, signal);
    const p = prompt.toLowerCase();
    const find = (id: string) => page.blocks.find((b) => b.id === id);
    const target = selection ? find(selection.blockId) : undefined;
    if (/short|tight|trim|concise/.test(p)) {
      const block = target && target.type === "paragraph" ? target : find("summary");
      if (block && block.type === "paragraph") {
        const shorter =
          block.id === "summary"
            ? "A guest Wi-Fi product caf\u00e9 owners set up themselves in an afternoon: customers get online through a simple sign-in page, and owners see how many people use it and how long they stay."
            : block.text
                .replace(/\s*\([^)]*\)/g, "")
                .split(/(?<=\.)\s+/)
                .slice(0, 1)
                .join(" ");
        return { text: `Here is a shorter ${blockLabel(block).toLowerCase()}. It keeps the who, the setup time and what owners get, and drops the repeated "so that".`, change: { blockId: block.id, after: { ...block, text: shorter } } };
      }
    }
    if (/checklist|bullet|list/.test(p)) {
      const block = find("targets");
      if (block && block.type === "paragraph") {
        return {
          text: "Here are the targets as three checks you can tick off at the end of the quarter, each with the number kept as it was.",
          change: { blockId: block.id, after: { ...block, text: "\u2610 Setup takes an owner under 30 minutes, with no support call.  \u2610 A guest is online after two taps.  \u2610 40% of venues open the visit report every week by the end of Q1." } },
        };
      }
    }
    if (/setup fee|fee row|installation/.test(p)) {
      const t = find("plans");
      if (t && t.type === "table") {
        return {
          text: "I added a one-off setup fee as its own row. It is the same for every plan, so the monthly prices stay untouched.",
          change: { blockId: t.id, after: { ...t, rows: [...t.rows, ["Setup fee", "Per venue", "$25 once"]] } },
        };
      }
    }
    if (/year|annual/.test(p)) {
      const t = find("plans");
      if (t && t.type === "table") {
        const at = t.columns.findIndex((c) => /month/i.test(c));
        return {
          text: "I added a Yearly column priced at ten months, so a year of any plan costs two months less than paying monthly.",
          change: { blockId: t.id, after: { ...t, columns: [...t.columns, "Yearly"], rows: t.rows.map((r) => [...r, yearly(r[at] ?? "")]) } },
        };
      }
    }
    if (/who|for whom|audience|customer/.test(p) && !selection) {
      return { text: "Independent caf\u00e9 owners with one to a handful of venues, who want guest Wi-Fi without hiring an installer. Their guests are the second audience: the brief promises them a two-tap sign-in, and owners get a weekly report on visits." };
    }
    if (/what|about|summar|explain/.test(p) && !selection) {
      return { text: `${page.title} describes a self-serve guest Wi-Fi product: half an hour to set up, two taps for guests, a weekly visit report, and three plans from one venue to unlimited.` };
    }
    if (selection) {
      return { text: `That passage comes from ${blockLabel(target)}. In short: "${selection.text.slice(0, 90)}${selection.text.length > 90 ? "\u2026" : ""}" Ask me to shorten it or rewrite it and I will propose an edit you can review.` };
    }
    if (!failedOnce) {
      failedOnce = true;
      throw new Error("No answer came back within 20 seconds.");
    }
    return { text: "This preview only knows a few scripted requests. Try one of the suggestions, or select a passage on the page and ask about it." };
  };
}
