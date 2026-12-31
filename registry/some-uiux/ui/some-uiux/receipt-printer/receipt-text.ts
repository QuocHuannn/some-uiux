/** @registry part-of="receipt-printer" */
/** The receipt as data: sums, money, a plain-text copy, and the built-in ways to keep it. No React. */

export interface ReceiptLine {
  id: string;
  name: string;
  /** A second, quieter line: a size, a date, a seat. */
  detail?: string;
  /** Default 1. */
  quantity?: number;
  /** Price of one, in the smallest unit of the currency (cents for USD, dong for VND). */
  amount: number;
}

/** What is added to or taken off the lines: delivery, tax, a discount (negative). */
export interface ReceiptAdjustment {
  id: string;
  label: string;
  /** In the smallest unit of the currency. Negative takes off. */
  amount: number;
}

export interface ReceiptDetail {
  label: string;
  value: string;
}

export interface ReceiptData {
  merchant: string;
  details: readonly ReceiptDetail[];
  lines: readonly ReceiptLine[];
  adjustments: readonly ReceiptAdjustment[];
  /** Lines and adjustments together, in the smallest unit. */
  total: number;
  /** The total as printed: "$38.40". */
  totalText: string;
  /** The whole receipt as plain text, 36 characters wide. */
  text: string;
}

/** Whole units only, and never a minus zero. */
const whole = (v: number) => Math.round(v) + 0;
export const lineTotal = (l: ReceiptLine) => whole(l.amount * (l.quantity ?? 1));

export interface ReceiptFormat {
  /** An amount in the smallest unit as money. The digits come from the currency: 2 for USD, 0 for JPY and VND, 3 for KWD. */
  money: (amount: number) => string;
  /** How many of a line: "2", or "0,35" of something weighed. */
  count: (quantity: number) => string;
}

export function receiptFormat(currency: string, locale: string): ReceiptFormat {
  const f = new Intl.NumberFormat(locale, { style: "currency", currency });
  const unit = 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2);
  const plain = new Intl.NumberFormat(locale);
  return { money: (amount) => f.format(amount / unit), count: (quantity) => plain.format(quantity) };
}

const WIDE = 36;
/** Rows of at most `room` characters; a word longer than that is cut. */
function wrap(text: string, room = WIDE): string[] {
  const rows: string[] = [];
  let row = "";
  for (let word of text.split(" ")) {
    if (row && row.length + 1 + word.length > room) {
      rows.push(row);
      row = "";
    }
    for (; word.length > room; word = word.slice(room)) rows.push(word.slice(0, room));
    row = row ? `${row} ${word}` : word;
  }
  return [...rows, row];
}
/** A long name wraps and the amount stands on its last row; a long value gets rows of its own. */
const pair = (left: string, right: string) => {
  if (right.length > 24) return [...wrap(left), ...wrap(right, WIDE - 2).map((r) => r.padStart(WIDE))];
  const rows = wrap(left, WIDE - right.length - 1);
  return [...rows.slice(0, -1), rows.at(-1)!.padEnd(WIDE - right.length) + right];
};
const centre = (text: string) => wrap(text).map((r) => " ".repeat(Math.floor((WIDE - r.length) / 2)) + r);

export interface ReceiptWords {
  subtotal: string;
  total: string;
}

export function readReceipt(r: Pick<ReceiptData, "merchant" | "details" | "lines" | "adjustments"> & { note?: string; code?: string }, { money, count }: ReceiptFormat, words: ReceiptWords): ReceiptData & { subtotal: number } {
  const subtotal = r.lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const adjustments = r.adjustments.map((a) => ({ ...a, amount: whole(a.amount) }));
  const total = adjustments.reduce((sum, a) => sum + a.amount, subtotal);
  const rule = "-".repeat(WIDE);
  const text = [
    ...centre(r.merchant),
    ...(r.details.length ? [rule, ...r.details.flatMap((d) => pair(d.label, d.value))] : []),
    rule,
    ...r.lines.flatMap((l) => [...pair((l.quantity ?? 1) === 1 ? l.name : `${count(l.quantity!)} x ${l.name}`, money(lineTotal(l))), ...(l.detail ? wrap(l.detail, WIDE - 2).map((d) => `  ${d}`) : [])]),
    rule,
    ...(adjustments.length ? [...pair(words.subtotal, money(subtotal)), ...adjustments.flatMap((a) => pair(a.label, money(a.amount)))] : []),
    ...pair(words.total, money(total)),
    ...(r.note ? [rule, ...centre(r.note)] : []),
    ...(r.code ? centre(r.code) : []),
  ].join("\n");
  return { merchant: r.merchant, details: r.details, lines: r.lines, adjustments, subtotal, total, totalText: money(total), text };
}

/** Bars for the foot of the receipt, drawn from the code so the same code gives the same bars. Decoration: it does not scan. */
export function bars(code: string): { x: number; w: number }[] {
  const out: { x: number; w: number }[] = [];
  let h = 2166136261;
  for (let x = 0, i = 0; x < 160; i++) {
    h = Math.imul(h ^ code.charCodeAt(i % code.length), 16777619) >>> 0;
    const w = 1 + ((h >>> 7) % 3);
    out.push({ x, w });
    x += w + 1 + ((h >>> 13) % 3);
  }
  return out.filter((b) => b.x + b.w <= 160);
}

export function downloadText(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Prints the text alone, from a frame of its own, so the page around it stays off the paper. */
export function printText(text: string, title: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.append(frame);
    const win = frame.contentWindow;
    const doc = frame.contentDocument;
    if (!win || !doc) {
      frame.remove();
      reject(new Error("print unavailable"));
      return;
    }
    doc.title = title;
    const pre = doc.createElement("pre");
    pre.style.cssText = "font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;margin:0;white-space:pre-wrap";
    pre.textContent = text;
    doc.body.append(pre);
    win.addEventListener("afterprint", () => setTimeout(() => frame.remove(), 0));
    win.print();
    resolve();
  });
}
