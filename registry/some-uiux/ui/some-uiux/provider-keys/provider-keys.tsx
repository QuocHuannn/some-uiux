"use client";
/** @registry name="provider-keys" type="ui" title="Provider Keys" description="Bring your own keys: one row per model provider with the key masked to its start and last 4 characters, where it may be used, a monthly spend limit, when it was last used and a connection test; plus the proxy keys you hand to apps and teammates, each with its own spend and request limits and a secret shown once." */
/**
 * ProviderKeys: the model-provider keys a workspace brings (BYOK) and the proxy keys issued on top of them.
 *
 * Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/vault/{vaultPage.tsx,
 * limitsCell.tsx} @9254d10. Modified by some-uiux: one row per provider including the unconnected ones, scope,
 * per-key monthly limit, last used and status, a connection test, replace and limit dialogs, limit bars on proxy keys.
 */
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { cn } from "@/lib/some-uiux/utils";
import { AddKeyDialog, ConfirmDialog, LimitDialog, ProxyKeyDialog, ReplaceKeyDialog } from "./provider-keys-dialogs";
import {
  currencySymbol,
  keyPrefix,
  limitText,
  maskKey,
  monogramOf,
  money,
  timeAgo,
  type KeyTestResult,
  type ModelProvider,
  type NewProviderKey,
  type NewProxyKey,
  type ProviderKey,
  type ProxyKey,
} from "./provider-keys-utils";

export * from "./provider-keys-utils";

export interface ProviderKeysProps {
  /** Every provider the gateway can call, in the order to list them. Providers with no key get a Not connected row. */
  providers: ModelProvider[];
  defaultKeys: ProviderKey[];
  defaultProxyKeys?: ProxyKey[];
  /** Choices for "Use for". Default ["All projects"]. */
  scopes?: string[];
  /** The clock "last used" counts from. Pass a fixed value so the server and the browser agree. */
  now: number;
  timeZone?: string;
  locale?: string;
  currency?: string;
  /** Skeleton rows while the keys load. */
  loading?: boolean;
  /** Test pressed (and after a key is added or replaced). Leave out to hide Test. */
  onTest?: (key: ProviderKey) => Promise<KeyTestResult>;
  /** Add key submitted. Return the stored key (id, prefix, last4…), or nothing to keep the one built here. Throw to show the message. */
  onAddKey?: (input: NewProviderKey) => Promise<Partial<ProviderKey> | void> | void;
  /** Replace or limit saved. Throw to show the message. */
  onUpdateKey?: (key: ProviderKey, change: { key?: string; monthlyLimit?: number | null }) => Promise<void> | void;
  /** Delete confirmed. Proxy keys that run on it are removed with it. */
  onDeleteKey?: (key: ProviderKey) => Promise<void> | void;
  /** Create submitted. Return the new key's secret; it is shown once. Default: a random key made in the browser (for demos). */
  onCreateProxyKey?: (input: NewProxyKey) => Promise<string> | string;
  onRevokeProxyKey?: (key: ProxyKey) => Promise<void> | void;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

type DialogState =
  | { kind: "add"; providerId?: string }
  | { kind: "limit" | "replace" | "delete"; keyId: string; snap: ProviderKey }
  | { kind: "proxy" }
  | { kind: "revoke"; proxyId: string; snap: ProxyKey };

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const PLUS = "M8 3.5v9M3.5 8h9";
const MORE = "M3.5 8h.01M8 8h.01M12.5 8h.01";
const KEY = "M10 3.5a2.5 2.5 0 1 1-1.8 4.2L4 12v1.5H2.5V12l4.3-4.2A2.5 2.5 0 0 1 10 3.5zM10.5 5.5h.01";
const PULSE = "M1.5 8h3l1.5-3.5 3 7L10.5 8h4";

const STATUS = {
  ok: { label: "Connected", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  failing: { label: "Failing", dot: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  untested: { label: "Not tested", dot: "bg-muted-foreground/50", text: "text-muted-foreground" },
} as const;

function Mark({ provider, muted }: { provider: ModelProvider; muted?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("grid size-8 flex-none place-items-center rounded-[9px] border text-[11.5px] font-semibold tracking-tight", muted ? "border-dashed text-muted-foreground" : "bg-muted/60 text-foreground")}>
      {monogramOf(provider)}
    </span>
  );
}

function Bar({ used, max }: { used: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (used / max) * 100) : 0;
  return (
    <span aria-hidden="true" className="block h-1 w-full overflow-hidden rounded-full bg-muted">
      <span className={cn("block h-full rounded-full", pct >= 100 ? "bg-red-500 dark:bg-red-400" : pct >= 80 ? "bg-amber-500 dark:bg-amber-400" : "bg-[color:var(--su-accent,var(--primary))]")} style={{ width: `${pct}%` }} />
    </span>
  );
}

function randomSecret(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `pk_live_${Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("")}`;
}

/** The provider keys of a workspace and the proxy keys issued on them. */
export function ProviderKeys({
  providers,
  defaultKeys,
  defaultProxyKeys = [],
  scopes = ["All projects"],
  now,
  timeZone = "UTC",
  locale = "en-US",
  currency = "USD",
  loading = false,
  onTest,
  onAddKey,
  onUpdateKey,
  onDeleteKey,
  onCreateProxyKey,
  onRevokeProxyKey,
  title = "Provider keys",
  description = "Your own keys for each model provider. Requests run on your accounts, inside the limits you set here.",
  className,
}: ProviderKeysProps) {
  const uid = useId();
  const [keys, setKeys] = useState(defaultKeys);
  const [proxies, setProxies] = useState(defaultProxyKeys);
  const [testing, setTesting] = useState<string[]>([]);
  const [dialog, setDialog] = useState<(DialogState & { open: boolean; seq: number }) | null>(null);
  const [announce, setAnnounce] = useState("");

  const providerOf = (k: ProviderKey) => providers.find((p) => p.id === k.providerId) ?? { id: k.providerId, name: k.providerId };
  const labelOf = (k: ProviderKey) => `${providerOf(k).name} · ${k.name}`;
  const open = (d: DialogState) => setDialog((cur) => ({ ...d, open: true, seq: (cur?.seq ?? 0) + 1 }));
  const close = () => setDialog((d) => (d ? { ...d, open: false } : d));
  // The live key, or the copy taken when the dialog opened, so a dialog keeps its content while it closes after a delete.
  const target = dialog && "keyId" in dialog ? (keys.find((k) => k.id === dialog.keyId) ?? dialog.snap) : undefined;
  const addRef = useRef<HTMLButtonElement>(null);
  // Ids of keys made here: unique for the life of the block, whatever is deleted in between.
  const seq = useRef(0);
  const moneyFormat = useMemo(() => ({ symbol: currencySymbol(currency, locale), locale }), [currency, locale]);
  const createRef = useRef<HTMLButtonElement>(null);
  const fmtLimit = (n: number) => money(n, currency, locale);

  const test = async (key: ProviderKey) => {
    if (!onTest) return;
    setTesting((t) => [...t, key.id]);
    setAnnounce(`Testing ${labelOf(key)}`);
    let result: KeyTestResult;
    try {
      result = await onTest(key);
    } catch (e) {
      result = { ok: false, message: e instanceof Error ? e.message : "No answer from the provider." };
    }
    setKeys((ks) => ks.map((k) => (k.id === key.id ? { ...k, status: result.ok ? "ok" : "failing", statusMessage: result.ok ? (result.latencyMs != null ? `Answered in ${result.latencyMs} ms` : undefined) : result.message } : k)));
    setTesting((t) => t.filter((id) => id !== key.id));
    setAnnounce(`${labelOf(key)}: ${result.ok ? `connected${result.latencyMs != null ? `, answered in ${result.latencyMs} ms` : ""}` : `failed. ${result.message ?? ""}`}`);
  };

  const addKey = async (input: NewProviderKey) => {
    const stored = (await onAddKey?.(input)) || {};
    const key: ProviderKey = {
      id: `${uid}-key-${++seq.current}`,
      providerId: input.providerId,
      name: input.name,
      prefix: keyPrefix(input.key),
      last4: input.key.slice(-4),
      scope: input.scope,
      limit: input.monthlyLimit != null ? { amount: input.monthlyLimit, spent: 0 } : null,
      lastUsed: null,
      status: "untested",
      ...stored,
    };
    setKeys((ks) => [...ks, key]);
    close();
    setAnnounce(`${labelOf(key)} added.`);
    void test(key);
  };

  const providerRows = providers.map((p) => ({ provider: p, keys: keys.filter((k) => k.providerId === p.id) }));
  const connected = providerRows.filter((r) => r.keys.length > 0).length;
  const failing = keys.filter((k) => k.status === "failing").length;

  const keyMenu = (k: ProviderKey) => (
    <Menu
      aria-label={`${labelOf(k)} actions`}
      align="end"
      trigger={<Button variant="ghost" size="sm" aria-label={`${labelOf(k)} actions`} icon={glyph(MORE, "size-4 [stroke-width:2.6]")} />}
      items={[
        { id: "limit", label: k.limit ? "Change limit" : "Set a limit" },
        { id: "replace", label: "Replace key" },
        { id: "delete", label: "Delete key", danger: true },
      ]}
      onSelect={(item) => open({ kind: item.id as "limit" | "replace" | "delete", keyId: k.id, snap: k })}
    />
  );

  const H = "text-[13.5px] font-semibold";
  const usingTarget = target ? proxies.filter((p) => p.providerKeyId === target.id) : [];
  const revokeTarget = dialog?.kind === "revoke" ? (proxies.find((p) => p.id === dialog.proxyId) ?? dialog.snap) : undefined;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <Button ref={addRef} size="sm" variant="secondary" icon={glyph(PLUS)} className="shrink-0" disabled={loading || providers.length === 0} onClick={() => open({ kind: "add" })}>
          Add key
        </Button>
      </header>
      <p className="px-4 pt-2 pb-3 text-[12.5px] text-muted-foreground sm:px-5">
        {loading ? "Loading keys" : `${connected} of ${providers.length} providers connected${failing ? ` · ${failing} failing` : ""}`}
      </p>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      {loading ? (
        <ul aria-hidden="true" className="flex flex-col border-t">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 border-b px-4 py-3.5 last:border-b-0 sm:px-5">
              <Skeleton className="size-8 rounded-[9px]" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-7 w-14" />
            </li>
          ))}
        </ul>
      ) : (
        <ul aria-label="Providers" className="flex flex-col border-t">
          {providerRows.map(({ provider, keys: pk }) =>
            pk.length === 0 ? (
              <li key={provider.id} className="flex items-center gap-3 border-b px-4 py-3 sm:px-5">
                <Mark provider={provider} muted />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{provider.name}</p>
                  <p className="text-[12.5px] text-muted-foreground">Not connected</p>
                </div>
                <Button size="xs" variant="secondary" aria-label={`Add a ${provider.name} key`} onClick={() => open({ kind: "add", providerId: provider.id })}>
                  Add key
                </Button>
              </li>
            ) : (
              pk.map((k) => {
                const s = STATUS[k.status ?? "untested"];
                const busy = testing.includes(k.id);
                return (
                  <li key={k.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 border-b px-4 py-3 sm:px-5 @[40rem]:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] @[40rem]:items-center">
                    <Mark provider={provider} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {provider.name} <span className="font-normal text-muted-foreground">· {k.name}</span>
                      </p>
                      <p className="truncate font-mono text-[12px] text-muted-foreground">
                        <span aria-hidden="true">{maskKey(k.prefix, k.last4)}</span>
                        <span className="sr-only">Key ending in {k.last4.split("").join(" ")}</span>
                      </p>
                    </div>
                    <div className="col-span-2 col-start-2 row-start-2 min-w-0 @[40rem]:col-span-1 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      <p className="truncate text-[12.5px]">
                        <span className="text-muted-foreground">For </span>
                        {k.scope}
                      </p>
                      {k.limit ? (
                        <div className="mt-1 flex flex-col gap-1">
                          <span className="text-[12px] text-muted-foreground tabular-nums">
                            {fmtLimit(k.limit.spent)} of {fmtLimit(k.limit.amount)}
                            <span className="sr-only"> spent this month</span>
                          </span>
                          <Bar used={k.limit.spent} max={k.limit.amount} />
                        </div>
                      ) : (
                        <p className="text-[12px] text-muted-foreground">No monthly limit</p>
                      )}
                    </div>
                    <div className="col-span-2 col-start-2 row-start-3 min-w-0 @[40rem]:col-span-1 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      <p className={cn("flex items-center gap-1.5 text-[12.5px] font-medium", s.text)}>
                        <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", s.dot)} />
                        {busy ? <span className="text-muted-foreground">Testing…</span> : s.label}
                      </p>
                      <p className="line-clamp-2 text-[12px] text-muted-foreground">
                        {k.status === "failing" && k.statusMessage ? k.statusMessage : k.lastUsed ? `Used ${timeAgo(k.lastUsed, now, locale, timeZone)}` : "Never used"}
                      </p>
                    </div>
                    <div className="col-start-3 row-start-1 flex items-center gap-1 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      {onTest && (
                        <Button size="xs" variant="secondary" icon={glyph(PULSE, "size-3.5")} loading={busy} aria-label={`Test ${labelOf(k)}`} onClick={() => void test(k)}>
                          Test
                        </Button>
                      )}
                      {keyMenu(k)}
                    </div>
                  </li>
                );
              })
            ),
          )}
        </ul>
      )}

      <div className="flex items-start justify-between gap-3 px-4 pt-5 pb-3 sm:px-5">
        <div className="min-w-0">
          <h3 id={`${uid}-proxy`} className={H}>
            Proxy keys
          </h3>
          <p className="mt-0.5 max-w-[60ch] text-[12.5px] leading-relaxed text-muted-foreground">Keys you hand to apps and teammates. They call models through the gateway on one of the keys above, inside their own limits.</p>
        </div>
        <Button ref={createRef} size="sm" variant="secondary" icon={glyph(PLUS)} className="shrink-0" disabled={loading || keys.length === 0} onClick={() => open({ kind: "proxy" })}>
          Create
        </Button>
      </div>
      {!loading && proxies.length === 0 ? (
        <div className="border-t">
          <Empty
            size="sm"
            className="py-8"
            icon={glyph(KEY, "size-5")}
            title="No proxy keys yet"
            description={keys.length ? "Create one per app or teammate, so each has its own limits and can be revoked alone." : "Add a provider key first; proxy keys run on it."}
          />
        </div>
      ) : (
        !loading && (
          <ul aria-labelledby={`${uid}-proxy`} className="flex flex-col border-t">
            {proxies.map((p) => {
              const base = keys.find((k) => k.id === p.providerKeyId);
              return (
                <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 border-b px-4 py-3 last:border-b-0 sm:px-5 @[40rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] @[40rem]:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      <span className="font-mono">{maskKey("pk_live_", p.last4)}</span> · on {base ? labelOf(base) : "a deleted key"}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {p.createdBy} · {p.lastUsed ? `used ${timeAgo(p.lastUsed, now, locale, timeZone)}` : "never used"}
                    </p>
                  </div>
                  <div className="col-span-2 row-start-2 flex min-w-0 flex-col gap-2 @[40rem]:col-span-1 @[40rem]:row-start-auto">
                    {p.limits.length === 0 ? (
                      <p className="text-[12px] text-muted-foreground">No limits</p>
                    ) : (
                      p.limits.map((l, i) => (
                        <div key={i} className="flex flex-col gap-1">
                          <span className="text-[12px] text-muted-foreground tabular-nums">{limitText(l, currency, locale)}</span>
                          <Bar used={l.used} max={l.quota} />
                        </div>
                      ))
                    )}
                  </div>
                  <Button size="xs" variant="ghost" className="col-start-2 row-start-1 @[40rem]:col-start-auto @[40rem]:row-start-auto" aria-label={`Revoke ${p.name}`} onClick={() => open({ kind: "revoke", proxyId: p.id, snap: p })}>
                    Revoke
                  </Button>
                </li>
              );
            })}
          </ul>
        )
      )}
      <div className="h-1.5" />

      {dialog?.kind === "add" && (
        <AddKeyDialog key={dialog.seq} open={dialog.open} onClose={close} providers={providers} scopes={scopes} providerId={dialog.providerId} onSubmit={addKey} money={moneyFormat} />
      )}
      {dialog?.kind === "limit" && target && (
        <LimitDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          target={target}
          label={labelOf(target)}
          money={moneyFormat}
          onSubmit={async (amount) => {
            await onUpdateKey?.(target, { monthlyLimit: amount });
            setKeys((ks) => ks.map((k) => (k.id === target.id ? { ...k, limit: amount != null ? { amount, spent: k.limit?.spent ?? 0 } : null } : k)));
            close();
            setAnnounce(amount != null ? `${labelOf(target)} limited to ${fmtLimit(amount)} a month.` : `${labelOf(target)} has no spend limit.`);
          }}
        />
      )}
      {dialog?.kind === "replace" && target && (
        <ReplaceKeyDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          target={target}
          provider={providerOf(target)}
          onSubmit={async (key) => {
            await onUpdateKey?.(target, { key });
            const next: ProviderKey = { ...target, prefix: keyPrefix(key), last4: key.slice(-4), status: "untested", statusMessage: undefined };
            setKeys((ks) => ks.map((k) => (k.id === target.id ? next : k)));
            close();
            setAnnounce(`${labelOf(target)} replaced.`);
            void test(next);
          }}
        />
      )}
      {dialog?.kind === "delete" && target && (
        <ConfirmDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          title={`Delete ${labelOf(target)}?`}
          description={
            usingTarget.length
              ? `Requests stop using it at once. ${usingTarget.length === 1 ? "1 proxy key runs" : `${usingTarget.length} proxy keys run`} on it and ${usingTarget.length === 1 ? "is" : "are"} revoked too: ${usingTarget.map((p) => p.name).join(", ")}.`
              : "Requests stop using it at once. This cannot be undone."
          }
          action="Delete key"
          onConfirm={async () => {
            await onDeleteKey?.(target);
            setKeys((ks) => ks.filter((k) => k.id !== target.id));
            setProxies((ps) => ps.filter((p) => p.providerKeyId !== target.id));
            close();
            // Its row (and the menu that opened this) is gone: hand focus to the section's first action.
            requestAnimationFrame(() => addRef.current?.focus());
            setAnnounce(`${labelOf(target)} deleted.`);
          }}
        />
      )}
      {dialog?.kind === "proxy" && (
        <ProxyKeyDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          keys={keys}
          labelOf={labelOf}
          money={moneyFormat}
          onSubmit={async (input) => {
            const secret = onCreateProxyKey ? await onCreateProxyKey(input) : randomSecret();
            const id = `${uid}-proxy-${++seq.current}`;
            setProxies((ps) => [...ps, { id, name: input.name, providerKeyId: input.providerKeyId, last4: secret.slice(-4), limits: input.limits.map((l) => ({ ...l, used: 0 })), createdBy: "You", lastUsed: null }]);
            setAnnounce(`${input.name} created. Copy its key now; it is not shown again.`);
            return secret;
          }}
        />
      )}
      {dialog?.kind === "revoke" && revokeTarget && (
        <ConfirmDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          title={`Revoke ${revokeTarget.name}?`}
          description="Apps using it get refused from the next request. This cannot be undone."
          action="Revoke key"
          onConfirm={async () => {
            await onRevokeProxyKey?.(revokeTarget);
            setProxies((ps) => ps.filter((p) => p.id !== revokeTarget.id));
            close();
            requestAnimationFrame(() => createRef.current?.focus());
            setAnnounce(`${revokeTarget.name} revoked.`);
          }}
        />
      )}
    </section>
  );
}

export default ProviderKeys;
