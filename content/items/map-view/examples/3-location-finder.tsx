"use client";

import { useMemo, useState } from "react";
import { MapView, type MapPoint } from "@/components/ui/some-uiux/map-view/map-view";
import { MapPanel } from "@/components/ui/some-uiux/map-view/map-panel";

export const title = "Location finder";

type Kind = "Coworking" | "Café" | "Library";
interface Place extends MapPoint {
  kind: Kind;
  open: boolean;
  price: string;
  address: string;
  note: string;
}

const p = (id: string, name: string, kind: Kind, price: string, open: boolean, address: string, note: string, lat: number, lng: number): Place => ({
  id,
  label: name,
  description: `${kind}, ${price}, ${open ? "open now" : "closed"}`,
  status: open ? "online" : "idle",
  pill: price,
  kind,
  open,
  price,
  address,
  note,
  lat,
  lng,
});

const PLACES: Place[] = [
  p("p1", "Atrio Works", "Coworking", "€18", true, "Rua Augusta 24", "Day pass, phone booths", 38.711, -9.1437),
  p("p2", "Second Floor", "Coworking", "€22", true, "Rua da Madalena 90", "Quiet floor, lockers", 38.7148, -9.1519),
  p("p3", "Grão Café", "Café", "€4", true, "Rua do Alecrim 12", "Fast wifi, long tables", 38.7189, -9.1465),
  p("p4", "Biblioteca Norte", "Library", "Free", false, "Av. da República 3", "Reopens at 09:00", 38.7365, -9.1499),
  p("p5", "Riverside Desk", "Coworking", "€25", true, "Cais do Sodré 7", "River view, meeting rooms", 38.7068, -9.1575),
  p("p6", "Mesa Lenta", "Café", "€5", false, "Rua do Poço 31", "Reopens at 08:00", 38.7244, -9.1558),
  p("p7", "Hub Oriente", "Coworking", "€15", true, "Parque das Nações 2", "Open plan, parking", 38.7745, -9.0986),
  p("p8", "Biblioteca Sul", "Library", "Free", true, "Rua Sul 15", "Study rooms", 38.7075, -9.1679),
  p("p9", "Torra", "Café", "€4", true, "Rua Torta 8", "Plenty of sockets", 38.7396, -9.1437),
];

const TILE: Record<Kind, string> = {
  Coworking: "from-indigo-500/25 to-sky-500/15",
  Café: "from-amber-500/25 to-rose-500/15",
  Library: "from-emerald-500/25 to-teal-500/15",
};
const GREEN = "oklch(0.72 0.17 152)";
const GREY = "oklch(0.6 0.01 260)";

export default function Example() {
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");
  const [view, setView] = useState<"list" | "grid">("list");
  const [openOnly, setOpenOnly] = useState(false);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return PLACES.filter((x) => (f === "all" || x.kind === f) && (!openOnly || x.open) && (!t || `${x.label} ${x.address}`.toLowerCase().includes(t)));
  }, [q, f, openOnly]);
  return (
    <div className="w-full p-3 sm:p-4">
      <MapView
        aria-label="Places to work map"
        className="h-[600px] sm:h-[600px]"
        points={shown}
        selected={selected}
        onSelect={setSelected}
        padding={{ left: 372 }}
        selectZoom={15}
        popup={(pt) => {
          const x = pt as Place;
          return (
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold">{x.label}</span>
                <span className="text-sm font-semibold tabular-nums">{x.price}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {x.kind} · {x.address}
              </p>
              <p className="text-[13px]">
                <span className="font-medium" style={{ color: x.open ? GREEN : GREY }}>
                  {x.open ? "Open now" : "Closed"}
                </span>
                <span className="text-muted-foreground"> · {x.note}</span>
              </p>
            </div>
          );
        }}
      >
        <MapPanel
          title="Places to work"
          subtitle={`${shown.length} of ${PLACES.length} places`}
          items={shown.map((x) => ({
            id: x.id,
            label: x.label,
            description: `${x.kind} · ${x.open ? "Open now" : "Closed"}`,
            meta: x.price,
            color: x.open ? GREEN : GREY,
            thumbnail: (
              <span className={`grid size-full place-items-center bg-gradient-to-br text-[16px] font-semibold text-foreground/70 ${TILE[x.kind]}`}>{x.label?.[0]}</span>
            ),
          }))}
          selected={selected}
          onSelect={setSelected}
          query={{ value: q, onChange: setQ, placeholder: "Search by name or street" }}
          filters={{ value: f, onChange: setF, options: ["All", "Coworking", "Café", "Library"].map((l) => ({ value: l === "All" ? "all" : l, label: l })) }}
          grid={{ value: view, onChange: setView }}
          footer={
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="size-3.5 accent-primary [color-scheme:light] dark:[color-scheme:dark]" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
              Open now only
            </label>
          }
        />
      </MapView>
    </div>
  );
}
