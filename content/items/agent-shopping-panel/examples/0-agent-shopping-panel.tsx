"use client";

import { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentShoppingPanel, type ShoppingCartLine, type ShoppingMessage, type ShoppingProduct } from "@/components/ui/some-uiux/agent-shopping-panel/agent-shopping-panel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { ProductArt, ProductArtSvg } from "@/components/ui/some-uiux/templates/storefront/storefront-art";
import { colorOf, FREE_SHIPPING, inStock, productInStock, PRODUCTS, SHIPPING, usd, type Product } from "@/components/ui/some-uiux/templates/storefront/storefront-data";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Shopping Panel";
export const flush = true;

/* ── The demo catalogue: the Storefront template's products, with its drawings as pictures ── */

function toResult(p: Product): ShoppingProduct {
  const options = [
    { name: "Colour", values: p.colors.map((c) => ({ value: c.name, swatch: c.hex, available: p.sizes ? p.sizes.some((s) => inStock(p, c.name, s)) : inStock(p, c.name) })) },
    ...(p.sizes ? [{ name: p.sizeLabel ?? "Size", values: p.sizes.map((s) => ({ value: s, available: p.colors.some((c) => inStock(p, c.name, s)) })) }] : []),
  ];
  return {
    id: p.id,
    name: p.name,
    subtitle: p.details[0],
    price: p.price,
    compareAt: p.compareAt,
    rating: p.rating,
    reviews: p.reviews,
    badge: p.badge,
    available: productInStock(p),
    options: p.colors.length > 1 || p.sizes ? options : undefined,
    media: (sel) => <ProductArt kind={p.kind} color={colorOf(p, sel.Colour ?? p.colors[0].name).hex} />,
  };
}

/** A product with no options: Add to cart adds it at once. */
const GIFT_CARD: ShoppingProduct = {
  id: "gift-card",
  name: "Gift card",
  subtitle: "Sent by email, never expires",
  price: 25,
  badge: "Instant",
  media: (
    <span className="grid size-full place-items-center bg-[color-mix(in_oklab,#c98b67_16%,var(--muted))]">
      <span className="flex aspect-[8/5] w-3/5 flex-col justify-between rounded-lg bg-[#2b2d33] p-2.5 text-[#f2efe9] shadow-md">
        <span className="text-[10px] font-semibold tracking-wide">LARKSPUR</span>
        <span className="text-[15px] font-semibold tabular-nums">$25</span>
      </span>
    </span>
  ),
};

/** A tiny stand-in for the agent: finds products by words and a budget, reads the cart, prepares checkout. */
function answer(q: string, cart: ShoppingCartLine[]): { steps: ThinkingStep[]; reply: Omit<Extract<ShoppingMessage, { role: "assistant" }>, "id" | "role"> } {
  const text = q.toLowerCase();
  if (/\b(check ?out|place|pay)\b/.test(text)) {
    const subtotal = cart.reduce((s, l) => s + l.price * l.quantity, 0);
    if (!cart.length) return { steps: [{ id: "c", kind: "step", title: "Reading your cart" }], reply: { text: "Your cart is empty, so there is nothing to check out yet. Tell me what you need." } };
    const shipping = subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
    return {
      steps: [
        { id: "c", kind: "step", title: "Reading your cart" },
        { id: "s", kind: "step", title: "Working out shipping" },
      ],
      reply: { text: shipping ? `Here is your order. Add ${usd(FREE_SHIPPING - subtotal)} more and shipping is free.` : "Here is your order. Shipping is free.", checkout: { shipping } },
    };
  }
  if (/\bcart\b/.test(text)) return { steps: [{ id: "c", kind: "step", title: "Reading your cart" }], reply: { text: cart.length ? "Here is your cart. Change a quantity or remove anything." : "Your cart is empty. Ask me for something and I will add it.", cart: cart.length > 0 } };

  const budget = Number(text.match(/(?:under|below|less than)\s*\$?(\d+)/)?.[1] ?? Infinity);
  const words = text.replace(/(?:under|below|less than)\s*\$?\d+/, "").split(/[^a-z]+/).filter((w) => w.length > 2 && !["for", "the", "and", "something", "want", "need", "show", "find", "with", "some", "gift", "present", "please"].includes(w));
  const gift = /\b(gift|present)\b/.test(text);
  const found = PRODUCTS.filter((p) => p.price <= budget)
    .filter((p) => !words.length || words.some((w) => `${p.name} ${p.category} ${p.colors.map((c) => c.name).join(" ")} ${p.summary}`.toLowerCase().includes(w.replace(/s$/, ""))))
    .sort((a, b) => (gift ? b.rating - a.rating : a.rank - b.rank))
    .slice(0, 6);
  const steps: ThinkingStep[] = [
    { id: "q", kind: "search", title: `Searching the catalogue for “${q.trim()}”` },
    { id: "s", kind: "step", title: "Checking stock and prices" },
  ];
  const results = [...(gift && GIFT_CARD.price <= budget ? [GIFT_CARD] : []), ...found.map(toResult)];
  if (!results.length) return { steps, reply: { text: `I could not find anything for “${q.trim()}”. Try a mug, a bag, or a gift under $40.` } };
  return {
    steps,
    reply: {
      text: `${results.length === 1 ? "One thing fits" : `${results.length} things fit`}${Number.isFinite(budget) ? ` under ${usd(budget)}` : ""}. ${results.some((p) => p.options) ? "Choose options to add the ones that come in colours or sizes." : "Add any of them to your cart."}`,
      products: results,
    },
  };
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** A cart line's picture: the drawing as a node for the cart card, and as an image (data URL) for the order receipt. */
const art = (id: string, color: string) => {
  const p = PRODUCTS.find((x) => x.id === id)!;
  const hex = colorOf(p, color).hex;
  return {
    media: <ProductArt kind={p.kind} color={hex} />,
    image: `data:image/svg+xml;utf8,${encodeURIComponent(renderToStaticMarkup(<ProductArtSvg kind={p.kind} color={hex} size={80} />))}`,
  };
};

const SUGGESTIONS = ["A mug under $30", "Something for a hike", "A gift under $40", "Show my cart"];

const MID: { messages: ShoppingMessage[]; cart: ShoppingCartLine[] } = (() => {
  const mugs = PRODUCTS.filter((p) => ["stoneware-mug", "glass-carafe", "steel-bottle"].includes(p.id)).map(toResult);
  return {
    messages: [
      { id: "u1", role: "user", text: "Something for the kitchen" },
      {
        id: "a1",
        role: "assistant",
        steps: [
          { id: "q", kind: "search", title: "Searching the catalogue for “Something for the kitchen”", status: "done" },
          { id: "s", kind: "step", title: "Checking stock and prices", status: "done" },
        ],
        text: "3 things fit. Choose options to add the ones that come in colours or sizes.",
        products: mugs,
      },
    ],
    cart: [{ id: "heavyweight-tee|Stone|M", name: "Heavyweight tee", variant: "Stone · M", price: 42, quantity: 1, ...art("heavyweight-tee", "Stone") }],
  };
})();

export default function Example() {
  const [start, setStart] = useState<"empty" | "mid">("empty");
  const [fails, setFails] = useState(false);
  const [messages, setMessages] = useState<ShoppingMessage[]>([]);
  const [cart, setCart] = useState<ShoppingCartLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const timers = useRef<number[]>([]);
  const turn = useRef<{ id: string; q: string } | null>(null);
  const cartRef = useRef(cart);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const patch = (id: string, fn: (m: Extract<ShoppingMessage, { role: "assistant" }>) => Extract<ShoppingMessage, { role: "assistant" }>) =>
    setMessages((all) => all.map((m) => (m.id === id && m.role === "assistant" ? fn(m) : m)));

  const run = (q: string, id: string, fail = fails) => {
    turn.current = { id, q };
    setBusy(true);
    const { steps, reply } = answer(q, cartRef.current);
    const at = Date.now();
    patch(id, () => ({ id, role: "assistant", status: "thinking", steps: [{ ...steps[0], status: "running", startedAt: at }] }));
    if (steps[1]) later(700, () => patch(id, (m) => ({ ...m, steps: [{ ...steps[0], status: "done", startedAt: at, endedAt: Date.now() }, { ...steps[1], status: "running", startedAt: Date.now() }] })));
    later(steps[1] ? 1400 : 800, () => {
      const done = steps.map((s) => ({ ...s, status: "done" as const }));
      if (fail) patch(id, (m) => ({ ...m, status: "error", steps: done.slice(0, 1).map((s) => ({ ...s, status: "failed" as const })), error: "The catalogue did not answer. Try again in a moment." }));
      else patch(id, (m) => ({ ...m, status: "done", steps: done, ...reply }));
      setBusy(false);
      turn.current = null;
    });
  };

  const send = (q: string) => {
    const n = Date.now();
    setMessages((all) => [...all, { id: `u${n}`, role: "user", text: q }, { id: `a${n}`, role: "assistant", status: "thinking" }]);
    run(q, `a${n}`);
  };

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const t = turn.current;
    if (t) patch(t.id, (m) => ({ ...m, status: "stopped", steps: m.steps?.map((s) => (s.status === "running" ? { ...s, status: "failed" } : s)) }));
    setBusy(false);
    turn.current = null;
  };

  const retry = () => {
    const last = [...messages].reverse().find((m) => m.role === "user");
    const a = messages[messages.length - 1];
    if (!last || last.role !== "user" || a?.role !== "assistant") return;
    setFails(false);
    patch(a.id, (m) => ({ id: m.id, role: "assistant", status: "thinking" }));
    run(last.text, a.id, false);
  };

  const reset = (to: "empty" | "mid") => {
    stop();
    setMessages(to === "mid" ? MID.messages : []);
    setCart(to === "mid" ? MID.cart : []);
    setNote("");
  };

  return (
    <>
      <div className="relative flex h-[38rem] overflow-hidden bg-[color-mix(in_srgb,var(--muted)_45%,var(--background))]">
        {/* The store behind the panel; its cart count follows what the agent adds. */}
        <div className="hidden min-w-0 flex-1 flex-col md:flex">
          <div className="flex h-14 flex-none items-center gap-2 border-b bg-background px-5">
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-[8px] bg-foreground text-[13px] font-semibold text-background">
              L
            </span>
            <span className="text-[14px] font-semibold">Larkspur</span>
            <span className="ml-auto rounded-full bg-muted px-2.5 py-1 text-[12px] text-muted-foreground tabular-nums">Cart · {cart.reduce((n, l) => n + l.quantity, 0)}</span>
          </div>
          <div aria-hidden="true" className="grid min-h-0 flex-1 grid-cols-3 content-start gap-4 overflow-hidden p-5 xl:grid-cols-4">
            {PRODUCTS.slice(0, 8).map((p) => (
              <div key={p.id} className="flex flex-col gap-2">
                <ProductArt kind={p.kind} color={p.colors[0].hex} className="aspect-[4/5] rounded-xl opacity-70" />
                <div className="h-2.5 w-2/3 rounded-full bg-foreground/10" />
              </div>
            ))}
          </div>
          <p aria-live="polite" className="px-5 text-[12.5px] text-muted-foreground">
            {note}
          </p>
        </div>
        <AgentShoppingPanel
          className="border-l md:w-[25rem] md:flex-none"
          messages={messages}
          busy={busy}
          onSend={send}
          onStop={stop}
          onRetry={retry}
          suggestions={SUGGESTIONS}
          cart={cart}
          onAddToCart={async (p, sel) => {
            await wait(350);
            const product = PRODUCTS.find((x) => x.id === p.id);
            const variant = Object.values(sel).join(" · ") || undefined;
            const id = `${p.id}|${Object.values(sel).join("|")}`;
            const pic = product ? art(product.id, sel.Colour ?? product.colors[0].name) : { media: typeof p.media === "function" ? p.media(sel) : p.media };
            setCart((all) => (all.some((l) => l.id === id) ? all.map((l) => (l.id === id ? { ...l, quantity: Math.min(10, l.quantity + 1) } : l)) : [...all, { id, name: p.name, variant, price: p.price, quantity: 1, ...pic }]));
          }}
          onQuantityChange={(id, q) => setCart((all) => all.map((l) => (l.id === id ? { ...l, quantity: q } : l)))}
          onRemove={(id) => setCart((all) => all.filter((l) => l.id !== id))}
          onOpenProduct={(p) => setNote(`Opened ${p.name} in the store.`)}
          onPlaceOrder={async () => {
            await wait(900);
            const items = cartRef.current;
            setMessages((all) => {
              const i = all.map((m) => m.role === "assistant" && !!m.checkout && !m.checkout.submitted).lastIndexOf(true);
              return all.map((m, j) => (j === i && m.role === "assistant" ? { ...m, checkout: { ...m.checkout, items, submitted: true, orderId: "#1042" } } : m));
            });
            setCart([]);
          }}
          onClear={() => reset("empty")}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Start">
            <SegmentedControl
              size="sm"
              aria-label="Start"
              value={start}
              onValueChange={(v) => {
                setStart(v as "empty" | "mid");
                reset(v as "empty" | "mid");
              }}
              options={[
                { value: "empty", label: "Empty" },
                { value: "mid", label: "Mid-conversation" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Catalogue">
            <SegmentedControl
              size="sm"
              aria-label="Catalogue"
              value={fails ? "fails" : "answers"}
              onValueChange={(v) => setFails(v === "fails")}
              options={[
                { value: "answers", label: "Answers" },
                { value: "fails", label: "Next turn fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
