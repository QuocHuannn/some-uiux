"use client";

import { useState } from "react";
import { CONTACT_FIELDS, columnsOf, parseTable, suggestMapping, tradeShowCsv } from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import { ColumnMapper } from "@/components/ui/some-uiux/blocks/crm/column-mapper/column-mapper";

export const title = "Column Mapper";

// The trade show list from the upload step: ten columns, one of them a guess from its values and one nothing fits.
const columns = columnsOf(parseTable(tradeShowCsv()).table);

export default function ColumnMapperExample() {
  const [mapping, setMapping] = useState(() => suggestMapping(columns, CONTACT_FIELDS, {}));
  return <ColumnMapper className="my-2" columns={columns} fields={CONTACT_FIELDS} value={mapping} onChange={setMapping} />;
}
