"use client";
/** @flow slug="scan-a-receipt" */

/**
 * Scan a receipt: Receipt Capture takes a photo or a file, streams the agent's reading and flags the field it is unsure
 * of; after Save, the Transactions List shows the expense in its day. Wire `read` to your reading model (stop when the
 * signal aborts), `onSave` to store the expense and put it in `transactions`, and `onRecategorize` to move rows.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/scan-a-receipt
 */
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ReceiptCapture, type ReceiptEvent, type ReceiptField, type ReceiptSample, type ReceiptSource } from "@/components/ui/some-uiux/blocks/expense/receipt-capture";
import { TransactionsList } from "@/components/ui/some-uiux/blocks/expense/transactions-list";
import type { ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";
import type { Day, Transaction } from "@/components/ui/some-uiux/blocks/expense/expense-utils";

export type ScanAReceiptStage = "capture" | "reading" | "review" | "saved";

export interface ScanAReceiptFlowProps {
  /** Reads the receipt: yields steps and fields. Stop when the signal aborts (Retake, or a new receipt). */
  read: (source: ReceiptSource, signal: AbortSignal) => AsyncIterable<ReceiptEvent>;
  /** Store the expense and add it to `transactions`. The flow moves to the list once it resolves. */
  onSave?: (fields: ReceiptField[], source: ReceiptSource) => void | Promise<void>;
  /** The keys you expect, in order. Default merchant, date, total, category, account. */
  fields?: string[];
  /** Fields under this confidence are flagged for a person. Default 0.85. */
  threshold?: number;
  /** Ready-made receipts to try. */
  samples?: ReceiptSample[];
  /** A sample read as soon as the flow opens. */
  defaultSample?: string;
  /** The capture card's heading. Default "New expense". */
  title?: ReactNode;
  /** The list the saved expense lands in, newest first. */
  transactions: Transaction[];
  /** The day the list is read on. */
  today: Day;
  /** Move rows to a category from the list. */
  onRecategorize?: (ids: string[], category: string) => void;
  /** Attach a receipt to a row that has none. */
  onAttachReceipt?: (transaction: Transaction) => void;
  /** Open a row of the list. */
  onOpen?: (transaction: Transaction) => void;
  /** The list's heading. Default "Activity". */
  listTitle?: ReactNode;
  categories?: ExpenseCategory[];
  currency?: string;
  locale?: string;
  /** Controlled stage. Leave it out and the flow keeps its own. "saved" shows the list; the other three show the capture card, which keeps its own phase. */
  stage?: ScanAReceiptStage;
  defaultStage?: ScanAReceiptStage;
  onStageChange?: (stage: ScanAReceiptStage) => void;
  className?: string;
}

/** Photograph a receipt, let the agent read it, check the field it is unsure of, save it and see it in the list. */
export function ScanAReceiptFlow({ read, onSave, fields, threshold, samples, defaultSample, title, transactions, today, onRecategorize, onAttachReceipt, onOpen, listTitle, categories, currency, locale, stage: stageProp, defaultStage = "capture", onStageChange, className }: ScanAReceiptFlowProps) {
  const [own, setOwn] = useState<ScanAReceiptStage>(defaultStage);
  const stage = stageProp ?? own;
  const go = (s: ScanAReceiptStage) => {
    setOwn(s);
    onStageChange?.(s);
  };
  // A new capture card for each "Add expense" from the list.
  const [round, setRound] = useState(0);

  // The capture card keeps its own phase; the flow follows it through the read so the stage reads true.
  async function* reading(source: ReceiptSource, signal: AbortSignal): AsyncGenerator<ReceiptEvent> {
    let over = false;
    const back = () => !over && go("capture");
    signal.addEventListener("abort", back, { once: true });
    go("reading");
    try {
      yield* read(source, signal);
      over = true;
      if (!signal.aborted) go("review");
    } catch (e) {
      over = true;
      if (!signal.aborted) go("capture");
      throw e;
    } finally {
      over = true;
      signal.removeEventListener("abort", back);
    }
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {stage === "saved" ? (
        <TransactionsList
          title={listTitle}
          transactions={transactions}
          today={today}
          categories={categories}
          currency={currency}
          locale={locale}
          onRecategorize={onRecategorize}
          onAttachReceipt={onAttachReceipt}
          onOpen={onOpen}
          onAdd={() => {
            setRound((r) => r + 1);
            go("capture");
          }}
        />
      ) : (
        <ReceiptCapture
          key={round}
          read={reading}
          fields={fields}
          threshold={threshold}
          samples={samples}
          defaultSample={round === 0 ? defaultSample : undefined}
          categories={categories}
          title={title}
          onSave={async (f, source) => {
            await onSave?.(f, source);
            go("saved");
          }}
        />
      )}
    </div>
  );
}

export default ScanAReceiptFlow;
