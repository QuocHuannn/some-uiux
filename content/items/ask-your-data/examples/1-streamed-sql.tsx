"use client";

import { AskYourData } from "@/components/ui/some-uiux/ask-your-data/ask-your-data";
import { BAKERY_SOURCE, BAKERY_SUGGESTIONS, demoRunQuery, demoWriteSql } from "./demo-data";

export const title = "Streamed SQL, opens as a trend";

/** A model that streams its SQL in small chunks: the panel grows with them instead of reserving its size. */
async function* streamSql(question: string, ctx: { signal: AbortSignal }) {
  const sql = await demoWriteSql(question, ctx);
  for (const part of sql.match(/[\s\S]{1,9}/g) ?? []) {
    await new Promise((r) => setTimeout(r, 28));
    if (ctx.signal.aborted) return;
    yield part;
  }
}

export default function StreamedSqlExample() {
  return <AskYourData className="mx-auto" source={BAKERY_SOURCE} suggestions={BAKERY_SUGGESTIONS} writeSql={streamSql} runQuery={demoRunQuery} defaultView="lines" simulated />;
}
