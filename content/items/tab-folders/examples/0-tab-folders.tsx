"use client";

import { BookText, CalendarRange, FileSpreadsheet, Handshake, Megaphone, ShieldAlert, Mail } from "lucide-react";
import { TabFolders, type FolderTab } from "@/components/ui/some-uiux/tab-folders/tab-folders";

export const title = "Tab Folders";
export const flush = true;

/** A small grant application open as tabs. Our own documents and figures. */
const DOCS: (FolderTab & { body: string; meta: string })[] = [
  { id: "brief", title: "Project brief", icon: <BookText />, meta: "2 pages · edited 10 min ago", body: "A mobile tool library for three river villages: one van, 140 tools, a lending day each week." },
  { id: "budget", title: "Budget", icon: <FileSpreadsheet />, meta: "Sheet · 14 lines", body: "Van lease and insurance take 61% of the ask; tools and repairs 27%; volunteer travel the rest." },
  { id: "timeline", title: "Timeline", icon: <CalendarRange />, meta: "9 milestones", body: "Fit-out in March, first lending day in April, a repair workshop every second Saturday from May." },
  { id: "partners", title: "Partners", icon: <Handshake />, meta: "4 organisations", body: "The parish hall hosts storage; the secondary school's workshop does sharpening and small fixes." },
  { id: "risks", title: "Risks", icon: <ShieldAlert />, meta: "6 open", body: "Tool loss is capped by a deposit; winter road closures move the lending day indoors." },
  { id: "letters", title: "Letters of support", icon: <Mail />, meta: "3 of 5 received", body: "Received from the school, the hall committee and the allotment society; two still due." },
  { id: "press", title: "Press note", icon: <Megaphone />, meta: "Draft", body: "One paragraph for the local paper, held until the funder confirms." },
];

export default function TabFoldersExample() {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-3 px-4 py-10">
      <TabFolders tabs={DOCS} label="Open documents" defaultActive="brief" nameFolder={(t) => (t.length > 1 ? `${t[0]!.title.split(" ")[0]} +${t.length - 1}` : t[0]!.title)}>
        {(active) => {
          const doc = DOCS.find((d) => d.id === active) ?? DOCS[0]!;
          return (
            <div className="grid min-h-44 content-start gap-1.5 px-4 pb-5 pt-4">
              <h3 className="text-[15px] font-semibold tracking-tight">{doc.title}</h3>
              <p className="text-[12px] text-muted-foreground">{doc.meta}</p>
              <p className="mt-1 text-[13.5px] leading-6 text-foreground/85">{doc.body}</p>
            </div>
          );
        }}
      </TabFolders>
      <p className="text-center text-[12px] text-muted-foreground">Shift or Ctrl click tabs (Space from the keyboard), then Group or Ctrl G.</p>
    </div>
  );
}
