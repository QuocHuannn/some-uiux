"use client";

import { useState } from "react";
import { Pagination } from "@/components/ui/some-uiux/pagination";

export const title = "Pagination";

export default function PaginationExample() {
  const [page, setPage] = useState(7);
  const [pageSize, setPageSize] = useState(20);

  return (
    <div className="flex flex-col gap-10 py-4">
      <Pagination
        page={page}
        onPageChange={setPage}
        total={1243}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        noun="runs"
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Pagination size="sm" pageCount={3} defaultPage={2} />
        <Pagination size="sm" variant="compact" pageCount={12} defaultPage={3} />
      </div>
    </div>
  );
}
