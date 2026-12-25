"use client";
/** @registry part-of="template-band" */
/* The table by the door: a record, a shirt and a whistle, drawn from above, each with what is left of it. */
import { useId, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import type { Band, Item } from "./band-data";
import type { Money } from "./basket";
import { DISPLAY } from "./shows";

/** The band's mark: a lifeguard's chair with nobody in it. */
const Chair = ({ fill }: { fill: string }) => (
  <g fill="none" stroke={fill} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path d="M34 34 22 116M66 34 78 116M31 58h38M27.5 82h45M24 104h52" />
    <path d="M30 34h40M34 34V10M34 14h32v20" />
  </g>
);

function Picture({ kind, name, title, vinyl }: { kind: Item["picture"]; name: string; title: string; vinyl?: string }) {
  const arc = useId();
  if (kind === "record")
    return (
      <svg viewBox="0 0 360 260" aria-hidden="true" className="block w-full overflow-visible">
        <g className="su-band-spin" style={{ transformOrigin: "232px 130px" }}>
          <circle cx="232" cy="130" r="112" fill={vinyl === "black" ? "#17120f" : "var(--vinyl)"} />
          {[100, 88, 76, 64, 52].map((r) => (
            <circle key={r} cx="232" cy="130" r={r} fill="none" stroke={vinyl === "black" ? "#3b332d" : "#0003"} strokeWidth="1.5" />
          ))}
          <circle cx="232" cy="130" r="36" fill="#fff4e8" />
          <path d="M232 98v14M232 148v14" stroke="#17120f" strokeWidth="3" />
          <circle cx="232" cy="130" r="4" fill="#17120f" />
        </g>
        <path d="M4 10h240v240H4Z" fill="#fff4e8" />
        {/* The pool: lanes, and the shallow end where the water stops. */}
        <path d="M4 10h240v150H4Z" fill="#17120f" />
        {[34, 64, 94, 124].map((y) => (
          <path key={y} d={`M4 ${y}h240`} stroke="var(--vinyl)" strokeWidth="4" strokeDasharray="10 6" />
        ))}
        <g transform="translate(172 88) scale(.62)">
          <Chair fill="var(--print)" />
        </g>
        <text x="18" y="196" fontSize="27" fontWeight="900" fill="#17120f" className="[font-stretch:condensed]" fontFamily="var(--display)" letterSpacing="-1" textLength={Math.min(210, name.length * 12.5)} lengthAdjust="spacingAndGlyphs">
          {name}
        </text>
        <text x="18" y="224" fontSize="18" fill="#17120f">
          {title}
        </text>
      </svg>
    );
  if (kind === "cassette")
    return (
      <svg viewBox="0 0 360 260" aria-hidden="true" className="block w-full overflow-visible">
        <path d="M44 40h272a12 12 0 0 1 12 12v156a12 12 0 0 1-12 12H44a12 12 0 0 1-12-12V52a12 12 0 0 1 12-12Z" fill="var(--vinyl)" />
        <path d="M54 58h252v104H54Z" fill="#fff4e8" />
        <path d="M108 112h144v38H108Z" fill="#17120f" />
        <circle cx="128" cy="131" r="13" fill="#fff4e8" />
        <circle cx="232" cy="131" r="13" fill="#fff4e8" />
        <path d="M96 220l14-40h140l14 40Z" fill="#17120f" opacity=".35" />
        <text x="66" y="88" fontSize="20" fontWeight="900" fill="#17120f">
          {name}
        </text>
        <text x="66" y="105" fontSize="13" fill="#17120f">
          {title}
        </text>
      </svg>
    );
  if (kind === "shirt")
    return (
      <svg viewBox="0 0 360 260" aria-hidden="true" className="block w-full overflow-visible">
        <path d="M126 12c18 22 90 22 108 0l66 24 34 74-46 20-18-30v150H90V100l-18 30-46-20 34-74Z" fill="var(--cloth)" />
        <path d="M126 12c18 22 90 22 108 0l-10-4c-18 14-70 14-88 0Z" fill="var(--cloth-in)" />
        <g transform="translate(136 72) scale(.88)">
          <Chair fill="var(--print)" />
        </g>
        <path id={arc} d="M112 212q68 18 136 0" fill="none" />
        <text fontSize="21" fontWeight="900" fill="var(--print)" fontFamily="var(--display)" className="[font-stretch:condensed]" textAnchor="middle">
          <textPath href={`#${arc}`} startOffset="50%">
            OFF DUTY
          </textPath>
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 360 260" aria-hidden="true" className="block w-full overflow-visible">
      <path d="M210 98C300 10 356 60 330 128S238 236 176 214 60 236 28 196" fill="none" stroke="var(--vinyl)" strokeWidth="7" strokeLinecap="round" />
      <path d="M96 92h118v34h-40a48 48 0 1 1-78 0Z" fill="var(--cloth)" />
      <path d="M96 92h26v18H96Z" fill="var(--cloth-in)" />
      <circle cx="135" cy="152" r="26" fill="var(--cloth-in)" />
      <circle cx="143" cy="158" r="11" fill="#d9b98c" />
      <circle cx="212" cy="98" r="9" fill="none" stroke="var(--cloth)" strokeWidth="6" />
    </svg>
  );
}

export interface MerchProps {
  band: Band;
  money: Money;
  inBasket: (id: string) => number;
  onAdd: (id: string, most: number) => void;
  onBasket: () => void;
}

export function Merch({ band, money, inBasket, onAdd, onBasket }: MerchProps) {
  return (
    <ul className="grid gap-x-12 gap-y-14 @min-[44rem]/band:grid-cols-2 @min-[76rem]/band:grid-cols-3">
      {band.items.map((item) => (
        <Thing key={item.id} band={band} item={item} money={money} inBasket={inBasket} onAdd={onAdd} onBasket={onBasket} />
      ))}
    </ul>
  );
}

function Thing({ band, item, money, inBasket, onAdd, onBasket }: MerchProps & { item: Item }) {
  const [variant, setVariant] = useState(item.variants.find((v) => v.stock)?.id ?? "");
  const v = item.variants.find((x) => x.id === variant);
  const id = `${item.id}:${variant}`;
  const has = inBasket(id);
  const most = v ? Math.min(item.most, v.stock) : 0;
  return (
    <li className="flex min-w-0 flex-col">
      <div className="max-w-[24rem]">
        <Picture kind={item.picture} name={band.name} title={band.record.title} vinyl={item.picture === "record" ? variant : undefined} />
      </div>
      <div className="mt-6 flex items-baseline justify-between gap-6 border-t-2 border-foreground pt-3">
        <h3 className={cn(DISPLAY, "text-[28px] leading-none")}>{item.name}</h3>
        <p className="text-[18px] font-semibold tabular-nums">{money(item.price)}</p>
      </div>
      <p className="mt-2 max-w-[44ch] text-[15px] leading-relaxed">{item.line}</p>
      {item.variants.length > 1 && (
        <RadioGroup className="mt-4" aria-label={`${item.choose ?? "Kind"}: ${item.name}`} orientation="horizontal" value={variant} onValueChange={setVariant} options={item.variants.map((x) => ({ value: x.id, label: x.stock ? x.name : `${x.name}, gone`, disabled: !x.stock }))} />
      )}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
        <Button size="lg" aria-disabled={!most || has >= most || undefined} onClick={() => has < most && onAdd(id, most)} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60">
          {!most ? "Sold out" : has >= most ? "That’s all of them" : "Add to basket"}
        </Button>
        {has > 0 && (
          <Button size="lg" variant="ghost" onClick={onBasket}>
            {has} in the basket
          </Button>
        )}
        {!has && v && v.stock > 0 && v.stock <= 5 && <span className="text-[14px] font-semibold">Last {v.stock}</span>}
      </div>
    </li>
  );
}
