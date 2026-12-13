"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ComputerUseViewer, type ViewerAction, type ViewerFrame } from "@/components/ui/some-uiux/computer-use-viewer/computer-use-viewer";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Approval } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Computer Use Viewer";

/* ── The drawn screens: a small invoices app, laid out at 960 x 600. ── */
const GREY = "rgb(107, 114, 128)";
const LINE = "rgb(229, 231, 235)";
const INK = "rgb(31, 41, 55)";
const at = (left: number, top: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left, top, ...extra });

const PILL = {
  Paid: { background: "rgb(236, 253, 245)", color: "rgb(4, 120, 87)" },
  Open: { background: "rgb(239, 246, 255)", color: "rgb(29, 78, 216)" },
  Overdue: { background: "rgb(254, 242, 242)", color: "rgb(185, 28, 28)" },
} as const;
type Status = keyof typeof PILL;
const INVOICES: { id: string; customer: string; amount: string; due: string; status: Status }[] = [
  { id: "INV-2051", customer: "Alder Studio", amount: "$860.00", due: "Nov 18", status: "Paid" },
  { id: "INV-2049", customer: "Quill & Co", amount: "$2,400.00", due: "Nov 21", status: "Open" },
  { id: "INV-2043", customer: "Harbor Tools", amount: "$1,240.00", due: "Oct 24", status: "Overdue" },
  { id: "INV-2040", customer: "Ferro Labs", amount: "$310.00", due: "Oct 20", status: "Paid" },
  { id: "INV-2038", customer: "Northgate Bakery", amount: "$540.00", due: "Oct 12", status: "Overdue" },
  { id: "INV-2031", customer: "Pine Row Dental", amount: "$1,980.00", due: "Oct 02", status: "Overdue" },
];

const Pill = ({ s, size = 12 }: { s: Status; size?: number }) => <span style={{ ...PILL[s], borderRadius: 999, padding: "3px 10px", fontSize: size, fontWeight: 600 }}>{s}</span>;

function Chrome({ children }: { children: ReactNode }) {
  return (
    <div style={{ position: "relative", width: 960, height: 600, background: "rgb(255, 255, 255)", color: INK, fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: 14, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 960, height: 44, background: "rgb(243, 244, 246)", borderBottom: `1px solid ${LINE}` }}>
        {[16, 34, 52].map((l) => (
          <span key={l} style={at(l, 16, { width: 12, height: 12, borderRadius: 6, background: "rgb(209, 213, 219)" })} />
        ))}
        <span style={at(96, 9, { width: 420, height: 26, borderRadius: 13, background: "rgb(255, 255, 255)", border: `1px solid ${LINE}`, color: GREY, fontSize: 12.5, lineHeight: "24px", paddingLeft: 14 })}>ledgerly.test/invoices</span>
      </div>
      <div style={at(0, 44, { width: 176, height: 556, borderRight: `1px solid ${LINE}`, background: "rgb(250, 250, 250)" })}>
        <div style={at(20, 20, { fontWeight: 700, fontSize: 16 })}>Ledgerly</div>
        {["Invoices", "Customers", "Reports", "Settings"].map((t, i) => (
          <div key={t} style={at(10, 62 + 38 * i, { width: 156, height: 32, borderRadius: 8, padding: "0 12px", lineHeight: "32px", background: i === 0 ? LINE : "none", fontWeight: i === 0 ? 600 : 400, color: i === 0 ? INK : GREY })}>
            {t}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}

function List({ filter, menu }: { filter: "All" | "Overdue"; menu?: boolean }) {
  const rows = filter === "All" ? INVOICES : INVOICES.filter((r) => r.status === "Overdue");
  return (
    <Chrome>
      <div style={at(208, 68, { fontSize: 24, fontWeight: 700 })}>Invoices</div>
      <div style={at(208, 112, { fontSize: 13, fontWeight: 500, width: 124, height: 30, border: `1px solid ${filter === "All" ? LINE : INK}`, borderRadius: 8, lineHeight: "28px", paddingLeft: 12 })}>Status: {filter}</div>
      <div style={at(208, 160, { width: 704, height: 28, borderBottom: `1px solid ${LINE}`, color: GREY, fontSize: 12, lineHeight: "28px" })}>
        {([["Invoice", 0], ["Customer", 160], ["Amount", 400], ["Due", 520], ["Status", 610]] as const).map(([t, l]) => (
          <span key={t} style={at(l, 0)}>{t}</span>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={r.id} style={at(208, 188 + 48 * i, { width: 704, height: 48, borderBottom: `1px solid ${LINE}`, lineHeight: "48px" })}>
          <span style={at(0, 0, { fontWeight: 600 })}>{r.id}</span>
          <span style={at(160, 0)}>{r.customer}</span>
          <span style={at(400, 0)}>{r.amount}</span>
          <span style={at(520, 0, { color: r.status === "Overdue" ? "rgb(185, 28, 28)" : GREY })}>{r.due}</span>
          <span style={at(604, 0)}>
            <Pill s={r.status} />
          </span>
        </div>
      ))}
      {menu && (
        <div style={at(208, 148, { width: 160, height: 124, background: "rgb(255, 255, 255)", border: `1px solid ${LINE}`, borderRadius: 10, boxShadow: "rgba(0, 0, 0, 0.12) 0px 8px 24px", padding: 6 })}>
          {["All", "Open", "Overdue", "Paid"].map((t) => (
            <div key={t} style={{ height: 28, lineHeight: "28px", padding: "0 10px", borderRadius: 6, fontSize: 13, background: t === "Overdue" ? "rgb(243, 244, 246)" : "none", fontWeight: t === "Overdue" ? 600 : 400 }}>
              {t}
            </div>
          ))}
        </div>
      )}
    </Chrome>
  );
}

const btnDark: CSSProperties = { background: INK, color: "rgb(255, 255, 255)", borderRadius: 8, textAlign: "center", fontWeight: 600, fontSize: 13.5 };

function Detail({ dialog, toast }: { dialog?: "empty" | "written"; toast?: boolean }) {
  return (
    <Chrome>
      <div style={at(208, 68, { color: GREY, fontSize: 13 })}>Invoices / INV-2043</div>
      <div style={at(208, 96, { fontSize: 24, fontWeight: 700 })}>Harbor Tools</div>
      <div style={at(208, 148, { width: 704, height: 120, border: `1px solid ${LINE}`, borderRadius: 12 })}>
        {([["Amount", "$1,240.00", 24], ["Due", "Oct 24", 244], ["Status", null, 464]] as const).map(([k, v, l]) => (
          <div key={k} style={at(l, 24)}>
            <div style={{ color: GREY, fontSize: 12 }}>{k}</div>
            <div style={{ marginTop: 8, fontSize: 20, fontWeight: 700 }}>{v ?? <Pill s="Overdue" />}</div>
          </div>
        ))}
        <div style={at(24, 90, { color: GREY, fontSize: 12.5 })}>14 days overdue. No reminder sent yet.</div>
      </div>
      <div style={at(208, 300, { width: 144, height: 34, lineHeight: "34px", ...btnDark })}>Send reminder</div>
      {dialog && (
        <>
          <div style={at(176, 44, { width: 784, height: 556, background: "rgba(17, 24, 39, 0.35)" })} />
          <div style={at(280, 150, { width: 480, height: 270, background: "rgb(255, 255, 255)", borderRadius: 14, boxShadow: "rgba(0, 0, 0, 0.25) 0px 20px 50px" })}>
            <div style={at(24, 20, { fontSize: 17, fontWeight: 700 })}>Email a reminder</div>
            <div style={at(24, 48, { color: GREY, fontSize: 12.5 })}>To billing@harbortools.test</div>
            <div style={at(24, 78, { width: 432, height: 104, border: `1px solid ${LINE}`, borderRadius: 8, padding: "10px 12px", fontSize: 13.5, lineHeight: "20px", color: dialog === "empty" ? "rgb(156, 163, 175)" : INK })}>
              {dialog === "empty" ? "Write a message" : MESSAGE}
            </div>
            <div style={at(262, 208, { width: 80, height: 34, border: `1px solid ${LINE}`, borderRadius: 8, textAlign: "center", lineHeight: "32px", fontWeight: 600, fontSize: 13.5 })}>Cancel</div>
            <div style={at(352, 208, { width: 104, height: 34, lineHeight: "34px", ...btnDark })}>Send</div>
          </div>
        </>
      )}
      {toast && <div style={at(560, 530, { width: 360, height: 44, background: INK, color: "rgb(255, 255, 255)", borderRadius: 10, lineHeight: "44px", paddingLeft: 16, fontSize: 13.5 })}>Reminder sent to billing@harbortools.test</div>}
    </Chrome>
  );
}

const MESSAGE = "Hi Harbor Tools, a reminder that INV-2043 ($1,240.00) was due on Oct 24. Reply here if you need a new link.";

const FRAMES: ViewerFrame[] = [
  { id: "f1", alt: "Invoices list, all statuses.", render: <List filter="All" /> },
  { id: "f2", alt: "Invoices list with the status menu open.", render: <List filter="All" menu /> },
  { id: "f3", alt: "Invoices filtered to overdue: three rows.", render: <List filter="Overdue" /> },
  { id: "f4", alt: "Invoice INV-2043 for Harbor Tools, overdue.", render: <Detail /> },
  { id: "f5", alt: "Reminder email dialog, empty.", render: <Detail dialog="empty" /> },
  { id: "f6", alt: "Reminder email dialog with the message written.", render: <Detail dialog="written" /> },
  { id: "f7", alt: "Invoice INV-2043 with a Reminder sent notice.", render: <Detail toast /> },
];

const ACTIONS: ViewerAction[] = [
  { id: "a1", kind: "click", label: 'Click "Status: All"', frame: "f1", x: 270 / 960, y: 127 / 600, at: 2000 },
  { id: "a2", kind: "click", label: 'Pick "Overdue"', frame: "f2", x: 254 / 960, y: 224 / 600, at: 4000 },
  { id: "a3", kind: "click", label: "Open INV-2043", frame: "f3", x: 420 / 960, y: 212 / 600, at: 7000 },
  { id: "a4", kind: "click", label: 'Click "Send reminder"', frame: "f4", x: 280 / 960, y: 317 / 600, at: 10000 },
  { id: "a5", kind: "type", label: "Write the reminder", frame: "f5", x: 430 / 960, y: 270 / 600, text: MESSAGE, at: 13000 },
  { id: "a6", kind: "click", label: 'Click "Send" (emails the customer)', frame: "f6", x: 684 / 960, y: 375 / 600, at: 16000, risk: "high", approval: "ap-send" },
];

const AGENT: Actor = { id: "collector", type: "agent", label: "Collector", model: "Atlas 5" };
const APPROVAL: Approval = {
  id: "ap-send",
  actor: "collector",
  title: "Email a payment reminder to Harbor Tools",
  detail: `To: billing@harbortools.test\n\n${MESSAGE}`,
  requestedAt: 0,
};

const HINT = "Approve or deny the Send step, pause, or take over and click the screen.";

export default function ComputerUseViewerExample() {
  const [run, setRun] = useState(0);
  const [actions, setActions] = useState<ViewerAction[]>(ACTIONS);
  // The request is stamped after mount so server and client markup agree.
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [log, setLog] = useState(HINT);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- stamped after mount
  useEffect(() => setApprovals([{ ...APPROVAL, requestedAt: Date.now() }]), [run]);

  const reset = () => {
    setRun((r) => r + 1);
    setActions(ACTIONS);
    setLog(HINT);
  };

  return (
    <>
      <div className="py-2">
        <ComputerUseViewer
          key={run}
          frames={FRAMES}
          actions={actions}
          agent={AGENT}
          target="Browser"
          title="Invoices - Ledgerly"
          approvals={approvals}
          onModeChange={(m) => setLog(`onModeChange("${m}")`)}
          onFrameClick={({ x, y }) => setLog(`onFrameClick({ x: ${x.toFixed(2)}, y: ${y.toFixed(2)} })`)}
          onDecision={(a, decision) => {
            setLog(`onDecision("${a.id}", "${decision}")`);
            setApprovals((list) => list.map((x) => (x.id === a.id ? { ...x, decision, decidedAt: Date.now() } : x)));
            setActions((list) => [
              ...list,
              decision === "approved"
                ? { id: "a7", kind: "wait", label: "Reminder sent: confirm the notice", frame: "f7", at: 19000 }
                : { id: "a7", kind: "wait", label: "Stopped: you denied sending", frame: "f6", at: 19000 },
            ]);
          }}
        />
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 font-mono text-[12.5px] text-muted-foreground">{log}</p>
          <Button variant="secondary" size="sm" onClick={reset}>
            Reset demo
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
