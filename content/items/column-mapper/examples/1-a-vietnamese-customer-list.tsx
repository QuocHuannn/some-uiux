"use client";

import { useMemo, useState } from "react";
import { CONTACT_FIELDS, columnsOf, parseTable, suggestMapping, validateRows, vietnameseCsv } from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import { ColumnMapper } from "@/components/ui/some-uiux/blocks/crm/column-mapper/column-mapper";

export const title = "A Vietnamese customer list";

const { table } = parseTable(vietnameseCsv({ tidy: true }));
const columns = columnsOf(table);

export default function VietnameseColumnMapperExample() {
  const [mapping, setMapping] = useState(() => suggestMapping(columns, CONTACT_FIELDS, { locale: "vi", country: "VN" }));
  // The phone fixes come from validating the rows through this mapping.
  const phoneFixes = useMemo(() => validateRows(table, mapping, CONTACT_FIELDS, { country: "VN" }).phoneFixes, [mapping]);
  return <ColumnMapper className="my-2" columns={columns} fields={CONTACT_FIELDS} value={mapping} onChange={setMapping} country="VN" phoneFixes={phoneFixes} />;
}
