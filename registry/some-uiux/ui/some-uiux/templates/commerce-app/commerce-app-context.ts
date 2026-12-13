/**
 * What every screen of the Commerce App gets from the template: the one dataset, the derived maps, the route
 * helpers and every write (each one runs your handler, then changes the shared state, so all screens follow).
 */
import type { Approval } from "@/lib/some-uiux/types";
import type { GroundedSentence, GroundedSource } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import type { CommerceRoute, Customer, CustomerStats, Order, OrderEvent, Product, Screen } from "./commerce-app-data";

export interface CommerceEmail {
  to: string;
  subject: string;
  body: string;
  order?: Order;
}

export interface CommerceAnswer {
  sentences: GroundedSentence[];
  sources: GroundedSource[];
}

export interface CommerceHandlers {
  /** A refund was approved. amount is in cents. Throw to show that it failed. */
  onRefund?: (order: Order, amount: number, reason: string) => void | Promise<void>;
  /** A reply, a status update or a back-in-stock note was approved and sent. Default: a stand-in. */
  onSendEmail?: (email: CommerceEmail) => void | Promise<void>;
  /** Buys labels and returns the tracking numbers by order no. Default: a stand-in. */
  onBuyLabels?: (orders: Order[]) => Promise<Record<string, string>>;
  /** A product was saved. */
  onSaveProduct?: (product: Product) => void | Promise<void>;
  /** The agent writes a product description. Pass the signal to your request. Default: a stand-in. */
  onDraftCopy?: (product: Product, signal: AbortSignal) => Promise<string>;
  /** Answers Ask with citations. A source whose url is a #/ route opens that screen. Default: scripted answers. */
  onAsk?: (question: string, screen: Screen, signal: AbortSignal) => Promise<CommerceAnswer>;
}

/** The agent's refund proposal for one order. */
export interface RefundProposal {
  amount: number;
  /** The line on the approval card. */
  title: string;
  /** Why, in sentences. */
  reason: string;
  requestedAt: number;
  state: "pending" | "approved" | "denied";
}

export type RebookState = "pending" | "running" | "done" | "declined";

export type ToastFn = (t: { title: string; description?: string; tone?: "neutral" | "success" | "warning" | "danger"; action?: { label: string; onClick: () => void } }) => void;

export interface Ctx {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  productById: Map<string, Product>;
  customerById: Map<string, Customer>;
  stats: Map<string, CustomerStats>;
  images?: Record<string, string>;
  /** Follow a link to another screen. */
  go: (route: CommerceRoute) => void;
  toast: ToastFn;
  updateOrders: (fn: (all: Order[]) => Order[]) => void;
  updateProducts: (fn: (all: Product[]) => Product[]) => void;
  /** The next time stamp of the demo clock, for events added on the page. */
  tick: () => string;
  addOrderEvent: (no: string, e: Omit<OrderEvent, "id" | "at">) => void;
  refunds: Record<string, RefundProposal>;
  /** Approve a refund: runs onRefund, then the order, its badges and its history change everywhere. */
  approveRefund: (no: string) => Promise<void>;
  denyRefund: (no: string) => void;
  sendEmail: (email: CommerceEmail) => Promise<void>;
  buyLabels: (nos: string[]) => Promise<Record<string, string>>;
  saveProduct: (product: Product) => Promise<void>;
  draftCopy: (product: Product, signal: AbortSignal) => Promise<string>;
  /** The drafted status updates for late orders, kept while you move between screens. */
  updates: Approval[] | null;
  setUpdates: (next: Approval[] | null | ((prev: Approval[] | null) => Approval[] | null)) => void;
  rebook: RebookState;
  approveRebook: () => Promise<void>;
  declineRebook: () => void;
  /** Overview inbox items marked done. */
  dismissed: string[];
  dismiss: (id: string) => void;
  /** Notes written on a customer. */
  customerNotes: Record<string, OrderEvent[]>;
  addCustomerNote: (id: string, text: string) => void;
}

const PATH: Record<Screen, string> = { overview: "overview", orders: "orders", order: "orders", products: "products", product: "products", shipping: "shipping", customers: "customers", customer: "customers" };

/** The address of a route: #/orders/LV-20482. */
export function routeHref(r: CommerceRoute): string {
  const base = `#/${PATH[r.screen]}`;
  return r.id && (r.screen === "order" || r.screen === "product" || r.screen === "customer") ? `${base}/${encodeURIComponent(r.id)}` : base;
}

/** Reads "#/orders/LV-20482" (or "/orders/LV-20482") back into a route; null when it is not one. */
export function parseRoute(path: string): CommerceRoute | null {
  const [head, id] = path.replace(/^#?\/?/, "").split("/");
  const record: Record<string, Screen> = { orders: "order", products: "product", customers: "customer" };
  if (head === "overview" || head === "shipping") return { screen: head };
  if (head in record) return id ? { screen: record[head], id: decodeURIComponent(id) } : { screen: head as Screen };
  return null;
}
