import { Masonry } from "@/components/ui/some-uiux/masonry/masonry";

export const title = "Photos";

// No width and height on purpose: each photo takes its height only once it loads, and the layout follows.
const PHOTOS = [
  { src: "/demo/workspace/harbour-morning.webp", alt: "Wooden boats moored at a stone quay at dawn", caption: "Harbour, early morning", crop: "aspect-[4/5]" },
  { src: "/demo/workspace/market-stalls.webp", alt: "Covered market stalls with fruit and vegetables", caption: "Saturday market", crop: "" },
  { src: "/demo/agents/foliage-blur.jpg", alt: "Out-of-focus green leaves", caption: "Foliage", crop: "" },
  { src: "/demo/workspace/bridge-dusk.webp", alt: "Stone bridge with lit lamps over a river at dusk", caption: "Bridge at dusk", crop: "" },
  { src: "/demo/workspace/kitchen-table.webp", alt: "A kitchen table with cups and plates", caption: "Kitchen table", crop: "aspect-square" },
  { src: "/demo/workspace/window-light.webp", alt: "Soft light through a window onto a wall", caption: "Window light", crop: "aspect-[3/4]" },
  { src: "/demo/workspace/notebook-flatlay.webp", alt: "An open notebook with a pen, seen from above", caption: "Notes", crop: "" },
  { src: "/demo/workspace/team-offsite.webp", alt: "A group of people talking around a table", caption: "Team offsite", crop: "aspect-[5/4]" },
];

export default function PhotosExample() {
  return (
    <div className="w-full py-2">
      <Masonry columns={{ 0: 2, 640: 3 }} gap={10} role="list" aria-label="Photos">
        {PHOTOS.map((p) => (
          <figure key={p.src} className="m-0 overflow-hidden rounded-[12px] border border-border bg-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.alt} loading="lazy" className={p.crop ? `block w-full object-cover ${p.crop}` : "block h-auto w-full"} />
            <figcaption className="px-3 py-2 text-[12.5px] text-muted-foreground">{p.caption}</figcaption>
          </figure>
        ))}
      </Masonry>
    </div>
  );
}
