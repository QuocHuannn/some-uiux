import type { ReactNode } from "react";
import { libraryNav } from "@/components/docs/library/library-data";
import { LibraryFrame } from "@/components/docs/library/library-frame";

/** Everything, each part and each category: one library. The frame stays while the wall changes. */
export default function LibraryLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Without script a phone shows a whole category: there is no button to ask for the rest. */}
      <noscript>
        <style>{".lib-later{display:block!important}.lib-more{display:none}"}</style>
      </noscript>
      <LibraryFrame nav={libraryNav()}>{children}</LibraryFrame>
    </>
  );
}
